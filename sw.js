// الشبكة أولاً ثم النسخة المحفوظة، حتى يصل كل تحديث ويعمل الموقع بلا إنترنت
const C = 'pos-5', FILES = ['./', 'css/style.css', 'js/store.js', 'js/google.js', 'js/parse.js', 'js/book.js', 'js/maps.js', 'js/arrange.js', 'js/plan.js', 'js/advisor.js', 'js/scene3d.js', 'js/doors.js', 'js/city.js', 'js/app.js', 'manifest.webmanifest', 'icons/192.png', 'icons/512.png'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pos-') && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  const net = () => fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; });
  e.respondWith(font ? caches.match(e.request).then(m => m || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: true })));
});
