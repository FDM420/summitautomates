import { createReadStream } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { whatsappMessages } from "@/lib/db/schema";
import { downloadMedia, getMediaInfo } from "./graph";

/**
 * Media storage on a local volume (Railway persistent volume).
 *
 * Meta's media URLs expire in ~5 minutes and media ids in ~30 days, so on first
 * sight we copy the bytes onto our own disk and store ONLY the relative key
 * (e.g. "whatsapp/media/<id>.jpg"). The key format is unchanged from the old
 * Cloud Storage layout, so existing DB rows keep working; only the bytes now
 * live on the mounted volume at MEDIA_DIR instead of a bucket.
 *
 * There is no signed-URL concept on a plain volume, so signedReadUrl always
 * returns null and the media route streams the bytes through the app (which it
 * already did as its fallback path). Any failure leaves `media_key = meta:<id>`
 * so it can be retried later.
 */
const MEDIA_DIR = process.env.MEDIA_DIR?.trim() || "/data/media";

/** Resolve a stored key to an absolute path, refusing anything that would
 *  escape MEDIA_DIR (keys are app-controlled, but never trust a path join). */
function fullPath(key: string): string {
  const base = path.resolve(MEDIA_DIR);
  const p = path.resolve(base, key);
  if (p !== base && !p.startsWith(base + path.sep)) {
    throw new Error("media key escapes MEDIA_DIR");
  }
  return p;
}

/** "audio/ogg; codecs=opus" → "audio/ogg". */
export function bareMime(mime: string | undefined | null): string {
  return (mime ?? "application/octet-stream").split(";")[0].trim().toLowerCase();
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/3gpp": "3gp",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/amr": "amr",
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "text/plain": "txt",
};

/** ext → mime, for inferring content-type when streaming a stored file. */
const MIME_BY_EXT: Record<string, string> = Object.fromEntries(
  Object.entries(EXT).map(([mime, ext]) => [ext, mime]),
);

export function extForMime(mime: string): string {
  const m = bareMime(mime);
  return EXT[m] ?? (m.split("/")[1]?.replace(/[^a-z0-9]/g, "") || "bin");
}

export function storageConfigured(): boolean {
  return Boolean(MEDIA_DIR);
}

async function writeKey(key: string, bytes: Buffer): Promise<void> {
  const p = fullPath(key);
  await mkdir(path.dirname(p), { recursive: true });
  await writeFile(p, bytes);
}

/**
 * Copy an inbound Meta media object onto our volume and update the message row.
 * Idempotent: if the row already has a non-`meta:` key, it's a no-op.
 */
export async function rehostInboundMedia(
  messageId: string,
  mediaId: string,
): Promise<boolean> {
  try {
    const [row] = await db
      .select({ mediaKey: whatsappMessages.mediaKey })
      .from(whatsappMessages)
      .where(eq(whatsappMessages.id, messageId))
      .limit(1);
    if (row?.mediaKey && !row.mediaKey.startsWith("meta:")) return true;

    const info = await getMediaInfo(mediaId);
    if (!info?.url) return false;
    const bytes = await downloadMedia(info.url);
    if (!bytes) return false;

    const mime = bareMime(info.mime_type);
    const key = `whatsapp/media/${messageId}.${extForMime(mime)}`;
    await writeKey(key, bytes);

    await db
      .update(whatsappMessages)
      .set({
        mediaKey: key,
        mediaMime: mime,
        mediaSizeBytes: info.file_size ?? bytes.length,
        mediaSha256: info.sha256 ?? null,
        updatedAt: new Date(),
      })
      .where(eq(whatsappMessages.id, messageId));
    return true;
  } catch (error) {
    console.error("[media] rehost failed:", error);
    return false;
  }
}

/** RFC 6266 Content-Disposition with an ASCII fallback + UTF-8 real name. */
export function contentDisposition(filename: string | null | undefined, key: string): string {
  const ext = key.split(".").pop() ?? "bin";
  const safe = (filename ?? "").replace(/[\r\n"\\]/g, "").trim();
  if (!safe) return "inline";
  return `inline; filename="file.${ext}"; filename*=UTF-8''${encodeURIComponent(safe)}`;
}

/**
 * No signed URLs on a plain volume — always null, so the media route streams
 * the bytes through the app (its existing fallback path).
 */
export async function signedReadUrl(
  _key: string,
  _minutes = 5,
  _filename?: string | null,
): Promise<string | null> {
  return null;
}

/** Stream a stored object's bytes from the volume. */
export async function readObject(
  key: string,
): Promise<{ stream: ReadableStream; contentType: string; size?: number } | null> {
  try {
    const p = fullPath(key);
    const info = await stat(p);
    if (!info.isFile()) return null;
    const ext = key.split(".").pop()?.toLowerCase() ?? "";
    const stream = Readable.toWeb(createReadStream(p)) as ReadableStream;
    return {
      stream,
      contentType: MIME_BY_EXT[ext] ?? "application/octet-stream",
      size: info.size,
    };
  } catch (error) {
    // ENOENT is expected for historical media that never landed on this volume.
    if ((error as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.error("[media] readObject failed:", error);
    }
    return null;
  }
}

/** Prove the runtime can write + read + delete on the volume. */
export async function storageSelfTest(): Promise<{
  ok: boolean;
  bucket: string | null;
  signing?: boolean;
  error?: string;
}> {
  const key = `whatsapp/tmp/selftest-${Date.now()}.txt`;
  const p = fullPath(key);
  try {
    await writeKey(key, Buffer.from("ok"));
    const info = await stat(p);
    await readFile(p);
    // No signed URLs on a volume; the route streams bytes instead.
    return { ok: info.size > 0, bucket: MEDIA_DIR, signing: false };
  } catch (error) {
    return {
      ok: false,
      bucket: MEDIA_DIR,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    await rm(p).catch(() => {});
  }
}

/** Save bytes we produced ourselves (CRM uploads). Returns the object key. */
export async function saveOutboundMedia(
  messageId: string,
  bytes: Buffer,
  mime: string,
): Promise<string | null> {
  try {
    const m = bareMime(mime);
    const key = `whatsapp/outbound/${messageId}.${extForMime(m)}`;
    await writeKey(key, bytes);
    return key;
  } catch (error) {
    console.error("[media] saveOutboundMedia failed:", error);
    return null;
  }
}
