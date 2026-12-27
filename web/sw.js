const cacheName = 'study-room-oss-v1';
const files = ['/', '/index.html','/app.mjs','/storage.mjs','/quiz.mjs','/bank.mjs','/study.mjs','/cloze.mjs',
  '/question-quality.mjs','/theme.mjs','/dock.mjs','/newyear.mjs','/style.css','/season.css','/newyear.css',
  '/tower.svg','/skyline.svg','/manifest.webmanifest'];
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(
  keys.filter(key => key.startsWith('study-room-oss-') && key !== cacheName).map(key => caches.delete(key))))));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !files.includes(url.pathname)) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.open(cacheName)).match(url.pathname)));
});
