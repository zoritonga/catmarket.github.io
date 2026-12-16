// Avisos del panel de Cat Market: ventas, cambios de stock y pedidos de la web.
// Solo muestra notificaciones; no guarda ni intercepta nada de la página.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || "Cat Market", {
      body: d.body || "", icon: "/panel-icono.jpg", data: { url: d.url || "/admin.html" },
      ...(d.tag ? { tag: d.tag, renotify: true } : {}),
    }),
    // si el panel está abierto, que se actualice solo
    self.clients.matchAll({ type: "window" }).then(ws => ws.forEach(w => w.postMessage({ inv: "refrescar" }))),
  ]));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/admin.html", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => new URL(c.url).pathname.startsWith("/admin"));
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});
