// sw.js — Kajian Study
// Simpan semua fail app supaya Kajian Study boleh dipasang dan dibuka tanpa internet.
// Bila mana-mana fail app diubah, naikkan nombor VERSI supaya telefon ambil fail baharu.
// Semua app sayaz06.github.io berkongsi storan cache yang sama, jadi skrip ini hanya sentuh cache 'kajianstudy-' sendiri.
var VERSI = 1;
var AWALAN = 'kajianstudy-';
var CACHE = AWALAN + 'v' + VERSI;
var SKOP = new URL('./', self.location).pathname;
var FAIL_WAJIB = ['./', 'index.html'];
var FAIL_LAIN = ['manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FAIL_WAJIB).then(function () {
      // Logo tidak menghalang app dipasang; dicuba lagi semasa app dibuka
      return Promise.all(FAIL_LAIN.map(function (f) { return c.add(f)['catch'](function () {}); }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nama) {
    return Promise.all(nama.filter(function (n) {
      return n.indexOf(AWALAN) === 0 && n !== CACHE;
    }).map(function (n) { return caches['delete'](n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // Hanya fail app sendiri
  if (url.origin !== self.location.origin || url.pathname.indexOf(SKOP) !== 0) return;

  if (req.mode === 'navigate') {
    // Laman: ambil dari internet dahulu supaya kemas kini terus nampak, guna simpanan bila tiada internet
    e.respondWith(fetch(req).then(function (res) {
      if (res && res.ok) {
        var salinan = res.clone();
        caches.open(CACHE).then(function (c) { c.put('index.html', salinan); });
      }
      return res;
    })['catch'](function () {
      return caches.open(CACHE).then(function (c) {
        return c.match('index.html').then(function (r) { return r || c.match('./'); });
      });
    }));
    return;
  }

  // Fail lain (logo, manifest): guna simpanan dahulu
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (r) {
      return r || fetch(req).then(function (res) {
        if (res && res.ok && res.status === 200) c.put(req, res.clone());
        return res;
      });
    });
  }));
});
