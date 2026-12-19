const CACHE = 'pto-v20';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-any-192.png', './icon-any-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Trang chính: lấy bản mới khi có mạng, mất mạng thì dùng bản đã lưu.
// Phông chữ và tệp khác: dùng bản đã lưu, không có thì tải và lưu lại.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Chỉ lưu tệp của app và phông Google; YouTube và trang ngoài đi thẳng ra mạng (không lưu bản cũ).
  const u = new URL(req.url);
  if (u.origin !== location.origin && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  // Mạng chậm quá 2,5 giây thì mở ngay bản đã lưu (bản mới vẫn tải ngầm và lưu cho lần sau).
  if (req.mode === 'navigate') {
    const net = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); } return r; });
    const slow = new Promise(ok => setTimeout(ok, 2500)).then(() => caches.match('./index.html')).then(hit => hit || net);
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match('./index.html')));
    e.waitUntil(net.catch(() => {}));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  }).catch(() => hit)));
});
