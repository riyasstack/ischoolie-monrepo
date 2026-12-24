/*
 * iSchoolie's push alerts in the browser (docs/NOTIFICATIONS.md). Shows the alert a push brings
 * and opens the right page when it's tapped. Nothing else: no caching, no offline pages.
 *
 * A push says only what kind of thing happened ("New reply or mention"), never who or what was
 * said, and links to a page by id. It is encrypted for this browser by the server.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** Only pages of this site: a push can't send someone elsewhere. */
function sitePath(url) {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\") ? url : "/notifications";
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" ? data.title.slice(0, 60) : "iSchoolie";
  const body = typeof data.body === "string" ? data.body.slice(0, 200) : "You have new alerts";
  const tag = typeof data.tag === "string" ? data.tag.slice(0, 40) : "ischoolie";
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      // A newer alert of the same kind replaces the older one, and still makes a sound.
      renotify: true,
      icon: "/brand/icon-192.png",
      data: { url: sitePath(data.url) },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(sitePath(event.notification.data && event.notification.data.url), self.location.origin).href;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const page of open) {
        if (new URL(page.url).origin !== self.location.origin) continue;
        await page.focus();
        try {
          await page.navigate(target);
          return;
        } catch {
          break;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
