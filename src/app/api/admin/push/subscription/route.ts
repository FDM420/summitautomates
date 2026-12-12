import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { pushSubscriptions } from "@/lib/db/schema";
import { isAllowedPushEndpoint } from "@/lib/push/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };

const KEY = /^[A-Za-z0-9_-]{8,200}={0,2}$/;

/**
 * Save this device's push subscription for the signed-in user (upsert on
 * endpoint, so re-enabling or a different user on the same device just
 * reassigns the row). Body: PushSubscription.toJSON().
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  const p256dh = typeof body?.keys?.p256dh === "string" ? body.keys.p256dh : "";
  const auth = typeof body?.keys?.auth === "string" ? body.keys.auth : "";
  if (endpoint.length > 2048 || !isAllowedPushEndpoint(endpoint) || !KEY.test(p256dh) || !KEY.test(auth)) {
    return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  }
  const userAgent = request.headers.get("user-agent")?.slice(0, 300) ?? null;

  await db
    .insert(pushSubscriptions)
    .values({ userId: user.id, endpoint, p256dh, auth, userAgent })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId: user.id, p256dh, auth, userAgent, failureCount: 0 },
    });

  return NextResponse.json({ ok: true });
}

/** Turn alerts off for this device. Body: { endpoint }. */
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (!endpoint) return NextResponse.json({ error: "endpoint required" }, { status: 400 });

  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, user.id)));
  return NextResponse.json({ ok: true });
}
