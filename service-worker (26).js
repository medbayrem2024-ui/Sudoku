/* خدمة العمل دون اتصال لـ «مغامرة السودوكو»
   ← عند تعديل أي ملف في اللعبة غيّر رقم VERSION ليحصل اللاعبون على النسخة الجديدة. */
var VERSION='v39';
var CACHE = 'sudoku-adventure-' + VERSION;
var SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './hero.png',
  './cairo-400.woff2',
  './cairo-700.woff2',
  './cairo-800.woff2',
  './cairo-900.woff2',
  './tajawal-400.woff2',
  './tajawal-700.woff2',
  './tajawal-800.woff2',
  './tajawal-900.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      /* نضيف كل ملف على حدة كي لا يفشل التثبيت بسبب ملف ناقص */
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('sudoku-adventure-') === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function putCopy(req, res) {
  if (res && (res.ok || res.type === 'opaque')) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); });
  }
  return res;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  /* الصفحة: الشبكة أولاً، ثم النسخة المخزنة دون اتصال */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) { return putCopy('./index.html', res); })
        .catch(function () { return caches.match('./index.html').then(function (r) { return r || caches.match('./'); }); })
    );
    return;
  }

  /* ملفات الموقع نفسه (أيقونات، صورة QR...): المخزن أولاً مع تحديث بالخلفية */
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) { return putCopy(req, res); }).catch(function () { return hit; });
        return hit || net;
      })
    );
    return;
  }

  /* خطوط Google: تُخزَّن عند أول تحميل لتعمل دون اتصال */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) { return putCopy(req, res); }).catch(function () { return hit; });
        return hit || net;
      })
    );
  }
});
