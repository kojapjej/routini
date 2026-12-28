// كل إصدار يُحفظ كاملاً على الجهاز ثم يحل محل القديم مرة واحدة، فيعمل بلا إنترنت ولا تختلط ملفات نسختين.
// بيانات الشخص ليست هنا، فلا يمسها التحديث. رقم الإصدار يحسبه tools/github.mjs من محتوى الملفات.
const V = '61771c1aaa', C = 'pos-' + V, F = 'posfonts-1', FONT = 'https://fonts.googleapis.com/css2?family=Alexandria:wght@300;400;500;600;700&display=swap';
const FILES = ['./', 'css/style.css', 'js/store.js', 'js/google.js', 'js/parse.js', 'js/book.js', 'js/maps.js', 'js/arrange.js', 'js/plan.js', 'js/advisor.js', 'js/scene3d.js', 'js/doors.js', 'js/city.js', 'js/install.js', 'js/app.js', 'js/pdf.js', 'manifest.webmanifest', 'icons/app-192.png', 'icons/app-512.png', 'icons/mask-512.png', 'icons/apple-180.png'];
const home = new URL('./', location.href).href;
async function save() {
  const c = await caches.open(C);
  await Promise.all(FILES.map(async f => { const r = await fetch(f + '?v=' + V, { cache: 'reload' }); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(new URL(f, location.href).href, r); }));
}
async function fonts() { // الخط تحسين فقط، وفشله لا يوقف التثبيت
  try {
    const c = await caches.open(F); if (await c.match(FONT)) return;
    const r = await fetch(FONT); if (!r.ok) return; const css = await r.clone().text();
    await Promise.all([...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]))].map(async u => { const x = await fetch(u); if (x.ok) await c.put(u, x); })); await c.put(FONT, r);
  } catch (e) { /* يُحمّل لاحقاً */ }
}
addEventListener('install', e => e.waitUntil(save().then(fonts).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pos-') && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (q.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  if (font) { e.respondWith(caches.open(F).then(async c => (await c.match(q.url)) || fetch(q).then(r => { if (r.ok || r.type === 'opaque') c.put(q.url, r.clone()); return r; }))); return; }
  const key = u.origin + u.pathname, page = key === home || key === home + 'index.html';
  e.respondWith(caches.open(C).then(async c => (await c.match(page ? home : key)) || fetch(q)));
});
