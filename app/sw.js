// Service worker MatLex (PWA). Naikkan versi bila fail berubah.
const CACHE = 'matlex-1.0.4';
const CORE = ['./', './index.html', './manifest.json', './css/matlex.css', './css/fonts.css', './vendor/jsQR.js',
  './js/build.js', './js/splash.js', './js/i18n.js', './js/offline-qa.js', './js/qa/chat.js', './js/qa/knowledge.js', './js/qa/matlex.js', './js/apps-data.js', './js/core.js', './js/face.js', './js/sound.js', './js/speech.js', './js/tasks.js', './js/prayer.js',
  './js/link.js', './js/camera.js', './js/tools.js', './js/brain.js', './js/deck.js', './js/meeting.js',
  './js/status.js', './js/solat-kira.js', './js/audiotest.js', './js/ui.js', './js/settings.js', './js/app.js', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/logo.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
    .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
