import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { sendPush, vapidPublicKey } from "@/lib/push/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Send a test alert to the signed-in user's own devices. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!vapidPublicKey()) {
    return NextResponse.json({ error: "Alerts are not configured on the server" }, { status: 503 });
  }

  const result = await sendPush(
    {
      title: "Summit CRM alerts are on",
      body: "You'll get a notification here when a customer messages or calls the CRM WhatsApp number.",
      url: "/admin/inbox",
      tag: "crm-test",
    },
    { userId: user.id, ttlSeconds: 300 },
  );
  return NextResponse.json(result);
}
