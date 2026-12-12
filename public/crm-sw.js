/* Summit CRM service worker — registered by the CRM with scope /admin/.
 *
 * Only job: show push alerts (new WhatsApp messages / incoming calls) and open
 * the right inbox thread when one is tapped. No fetch handler and no caching:
 * the CRM is always live data, so it never serves stale pages offline.
 */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "Summit CRM";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/crm/icon-192.png",
      badge: "/crm/badge-96.png",
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      requireInteraction: data.requireInteraction === true,
      data: { url: data.url || "/admin/inbox" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    (event.notification.data && event.notification.data.url) || "/admin/inbox",
    self.location.origin,
  );
  if (target.origin !== self.location.origin) return;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (new URL(client.url).pathname.startsWith("/admin")) {
          await client.focus();
          if ("navigate" in client) {
            try {
              await client.navigate(target.href);
            } catch {
              /* uncontrolled tab — focusing it is enough */
            }
          }
          return;
        }
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
