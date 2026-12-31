// Web sürümü: uygulama dosyaları çevrimdışı açılır (telefon uygulamasında kullanılmaz).
const AD = 'ky-6'
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(['./', 'index.html', 'css/stil.css', 'js/data.js', 'js/okunus.js', 'js/sure-sn.js', 'js/icerik.js', 'js/dualar.js', 'js/namaz.js', 'js/ezber.js', 'js/ses.js', 'js/arka.js', 'js/hafiza.js', 'js/app.js', 'fonts/hafs.ttf', 'icon.svg'])).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== AD).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return
  e.respondWith(fetch(e.request).then(r => { if (r.status === 200) { const k = r.clone(); caches.open(AD).then(c => c.put(e.request, k)) } return r }).catch(() => caches.match(e.request)))
})
