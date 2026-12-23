// Yeetzo: guarda la pantalla para abrir rápido; los videos y datos siempre vienen del servidor
const C = 'yeetzo-v50';
const BASE = ['./', 'index.html', 'estilos.css?v=44', 'silueta.js?v=1', 'kondi-saluda.webp', 'app.js?v=50', 'icono-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Fotos de SkyFanz guardadas con la dirección del servidor anterior
  if(u.hostname==='skynet-red.onrender.com'&&u.pathname.startsWith('/m/'))return e.respondWith(fetch('https://skyfanz.apps.skynetgenesis.com'+u.pathname+u.search,{mode:e.request.mode==='cors'?'cors':'no-cors',credentials:'omit'}));
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});

// Notificaciones del teléfono
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { texto: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Yeetzo', { body: d.texto || '', icon: 'icono-192.png', badge: 'icono-192.png', data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL((e.notification.data || {}).url || '/', self.location.origin).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } return clients.openWindow(url); }));
});
