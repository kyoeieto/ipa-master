const CACHE_NAME = 'ipa-master-v60';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './css/style.css',
  './js/courses.js',
  './js/storage.js',
  './js/cloud.js',
  './js/data/sg/terms.js',
  './js/data/sg/terms-deep.js',
  './js/data/sg/terms-s-study.js',
  './js/data/sg/terms-s-study2.js',
  './js/data/sg/terms-s-study3.js',
  './js/data/sg/terms-ab-study1.js',
  './js/data/sg/terms-ab-study2.js',
  './js/data/sg/terms-ab-study3.js',
  './js/data/sg/terms-ab-study4.js',
  './js/data/sg/terms-extra-traps.js',
  './js/data/sg/terms-index1.js',
  './js/data/sg/terms-index2.js',
  './js/data/sg/terms-solo.js',
  './js/data/sg/terms-idx-sec1.js',
  './js/data/sg/terms-idx-sec2.js',
  './js/data/sg/terms-idx-tech.js',
  './js/data/sg/terms-idx-mgmt.js',
  './js/data/sg/acronyms.js',
  './js/data/sg/diagrams.js',
  './js/data/sg/qa-sec1.js',
  './js/data/sg/qa-sec2.js',
  './js/data/sg/qa-rel.js',
  './js/data/sg/qb-cases.js',
  './js/data/fe/fe-solo-arch.js',
  './js/data/fe/fe-solo-os-algo.js',
  './js/data/fe/fe-solo-tech.js',
  './js/data/fe/fe-solo-mgmt.js',
  './js/data/fe/fe-arch.js',
  './js/data/fe/fe-algo.js',
  './js/data/fe/fe-tech.js',
  './js/data/fe/fe-mgmt-strat.js',
  './js/data/am/am-pack.js',
  './js/data/aidev/c01.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
