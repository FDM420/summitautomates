import { and, eq, inArray, sql } from "drizzle-orm";
import webpush from "web-push";
import { db } from "@/lib/db";
import { contacts, pushSubscriptions, users } from "@/lib/db/schema";

/**
 * Web Push for the installable CRM app (phone / desktop alerts).
 *
 * Config (Railway service variables):
 *   VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY — generated once with
 *   `npx web-push generate-vapid-keys`; rotating them invalidates every
 *   device's subscription (the app re-subscribes on next open).
 *   VAPID_SUBJECT — contact URL for push services (mailto:…).
 *
 * Everything here is best-effort: it never throws, so a push-service hiccup can
 * never break the WhatsApp webhook that triggered it.
 */

export type PushPayload = {
  title: string;
  body: string;
  /** Path the notification opens, e.g. /admin/inbox?c=<contactId>. */
  url: string;
  /** Same tag = replaces the previous notification instead of stacking. */
  tag?: string;
  /** Keep on screen until tapped (incoming calls). */
  requireInteraction?: boolean;
};

type SendResult = { sent: number; failed: number; removed: number };

/** Push services we deliver to. Blocks SSRF via a crafted "endpoint". */
const PUSH_HOST_SUFFIXES = [
  "fcm.googleapis.com", // Chrome, Edge on Android, Samsung Internet
  "push.services.mozilla.com", // Firefox
  "push.apple.com", // Safari / iOS home-screen apps
  "notify.windows.com", // Edge on Windows
];

export function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return PUSH_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
  } catch {
    return false;
  }
}

export function vapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY?.trim() || null;
}

let configured: boolean | null = null;
function ensureConfigured(): boolean {
  if (configured !== null) return configured;
  const pub = vapidPublicKey();
  const priv = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!pub || !priv) {
    console.warn("[push] VAPID keys not set — CRM alerts are disabled");
    configured = false;
    return false;
  }
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:admin@summitautomates.com";
  try {
    webpush.setVapidDetails(subject, pub, priv);
    configured = true;
  } catch (error) {
    console.error("[push] invalid VAPID configuration:", error);
    configured = false;
  }
  return configured;
}

/**
 * Deliver a notification to every active team member's devices, or only to
 * `userId`'s. Dead subscriptions (404/410 from the push service) are deleted.
 */
export async function sendPush(
  payload: PushPayload,
  opts: { userId?: string; ttlSeconds?: number } = {},
): Promise<SendResult> {
  const result: SendResult = { sent: 0, failed: 0, removed: 0 };
  if (!ensureConfigured()) return result;

  try {
    const rows = await db
      .select({
        id: pushSubscriptions.id,
        endpoint: pushSubscriptions.endpoint,
        p256dh: pushSubscriptions.p256dh,
        auth: pushSubscriptions.auth,
      })
      .from(pushSubscriptions)
      .innerJoin(users, eq(users.id, pushSubscriptions.userId))
      .where(
        opts.userId
          ? and(eq(users.active, true), eq(pushSubscriptions.userId, opts.userId))
          : eq(users.active, true),
      );
    if (rows.length === 0) return result;

    const body = JSON.stringify(payload);
    const outcomes = await Promise.allSettled(
      rows.map((r) =>
        webpush.sendNotification(
          { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } },
          body,
          { TTL: opts.ttlSeconds ?? 12 * 60 * 60, urgency: "high", timeout: 10_000 },
        ),
      ),
    );

    const ok: string[] = [];
    const gone: string[] = [];
    const failed: string[] = [];
    outcomes.forEach((o, i) => {
      const id = rows[i].id;
      if (o.status === "fulfilled") return ok.push(id);
      const status = (o.reason as { statusCode?: number })?.statusCode;
      if (status === 404 || status === 410) gone.push(id);
      else {
        failed.push(id);
        console.error("[push] delivery failed:", status ?? "", String((o.reason as Error)?.message ?? o.reason).slice(0, 200));
      }
    });

    if (ok.length) {
      await db
        .update(pushSubscriptions)
        .set({ lastSuccessAt: new Date(), failureCount: 0 })
        .where(inArray(pushSubscriptions.id, ok));
    }
    if (gone.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, gone));
    if (failed.length) {
      await db
        .update(pushSubscriptions)
        .set({ failureCount: sql`${pushSubscriptions.failureCount} + 1` })
        .where(inArray(pushSubscriptions.id, failed));
    }

    result.sent = ok.length;
    result.removed = gone.length;
    result.failed = failed.length;
  } catch (error) {
    console.error("[push] send error:", error);
  }
  return result;
}

/** Inbox-list preview tokens ("[image]") → readable notification text. */
function friendlyPreview(preview: string): string {
  const doc = /^\[document: (.*)\]$/.exec(preview);
  if (doc) return `📄 ${doc[1]}`;
  const map: Record<string, string> = {
    "[image]": "📷 Photo",
    "[video]": "🎥 Video",
    "[voice message]": "🎤 Voice message",
    "[audio]": "🎵 Audio",
    "[sticker]": "Sticker",
    "[location]": "📍 Location",
    "[contact card]": "👤 Contact card",
    "[interactive]": "Tapped a button",
    "[button reply]": "Tapped a button",
    "[unsupported]": "Sent a message WhatsApp can't show here",
  };
  return map[preview] ?? preview;
}

async function contactLabel(contactId: string, fallback: string): Promise<string> {
  try {
    const [row] = await db
      .select({ name: contacts.displayName, phone: contacts.phone })
      .from(contacts)
      .where(eq(contacts.id, contactId))
      .limit(1);
    return row?.name?.trim() || row?.phone || fallback;
  } catch {
    return fallback;
  }
}

/** A customer messaged the CRM number. */
export async function notifyInboundMessage(
  contactId: string,
  msg: { waId: string; profileName: string | null; preview: string },
): Promise<void> {
  const name = await contactLabel(contactId, msg.profileName || `+${msg.waId}`);
  await sendPush({
    title: name,
    body: friendlyPreview(msg.preview) || "New WhatsApp message",
    url: `/admin/inbox?c=${contactId}`,
    tag: `wa-${contactId}`,
  });
}

/** A customer is calling the CRM number on WhatsApp. */
export async function notifyIncomingCall(contactId: string, waId: string): Promise<void> {
  const name = await contactLabel(contactId, `+${waId}`);
  await sendPush(
    {
      title: "Incoming WhatsApp call",
      body: `${name} is calling. Open the CRM to answer.`,
      url: `/admin/inbox?c=${contactId}`,
      tag: `call-${contactId}`,
      requireInteraction: true,
    },
    { ttlSeconds: 60 }, // useless once the ring is over
  );
}
