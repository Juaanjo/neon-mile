'use strict';

const base = new URL(self.registration.scope);
const cachePrefix = 'neon-mile-app:' + base.pathname + ':';
const cacheName = cachePrefix + 'cce5a8cc2e0d5dc3';
const files = [
 "index.html",
 "neon-mile.webmanifest",
 "pwa.js",
 "assets/vice-beach-route.js?v=01366-crop",
 "assets/progress-sync-config.js?v=neon-beta1",
 "assets/landmarks.js?v=0137",
 "assets/poi-photo-index.js",
 "assets/community-objectives.js?v=0121",
 "assets/game-locations.js?v=0139",
 "assets/app-icon-vi-48.png",
 "assets/app-icon-vi-180.png",
 "assets/app-icon-vi-192.png",
 "assets/app-icon-vi-512.png",
 "assets/app-icon-vi-maskable-512.png",
 "assets/neon-mile-mark.png",
 "assets/neon-mile-wordmark.png",
 "assets/vehicle-guide-data.json?v=01363",
 "assets/day/0/0_0.jpg",
 "assets/day/0/0_1.jpg",
 "assets/day/0/0_2.jpg",
 "assets/day/0/1_0.jpg",
 "assets/day/0/1_1.jpg",
 "assets/day/0/1_2.jpg",
 "assets/day/0/2_0.jpg",
 "assets/day/0/2_1.jpg",
 "assets/day/0/2_2.jpg",
 "assets/day/0/3_0.jpg",
 "assets/day/0/3_1.jpg",
 "assets/day/0/3_2.jpg",
 "assets/tiles/0/0_0.jpg",
 "assets/tiles/0/0_1.jpg",
 "assets/tiles/0/0_2.jpg",
 "assets/tiles/0/1_0.jpg",
 "assets/tiles/0/1_1.jpg",
 "assets/tiles/0/1_2.jpg",
 "assets/tiles/0/2_0.jpg",
 "assets/tiles/0/2_1.jpg",
 "assets/tiles/0/2_2.jpg",
 "assets/tiles/0/3_0.jpg",
 "assets/tiles/0/3_1.jpg",
 "assets/tiles/0/3_2.jpg"
];
const shellURL = new URL('index.html',base).href;
const shellFiles = new Set(files.map(path => new URL(path,base).href));

self.addEventListener('install', event => {
 event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll(files.map(path => new Request(new URL(path,base),{cache:'reload'})));
 })());
});

self.addEventListener('activate', event => {
 event.waitUntil((async () => {
  for (const key of await caches.keys()) {
   if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
 })());
});

async function fetchAppPage(request) {
 const controller = new AbortController();
 const timeout = setTimeout(() => controller.abort(),4000);
 try {
  const response = await fetch(request,{signal:controller.signal});
  if (response.ok || response.status < 500) return response;
 } catch {
  // Loading from the installed copy also works when a connected network has no internet.
 } finally {
  clearTimeout(timeout);
 }
 const cache = await caches.open(cacheName);
 return await cache.match(shellURL) || Response.error();
}

self.addEventListener('fetch', event => {
 const request = event.request;
 if (request.method !== 'GET') return;
 const url = new URL(request.url);
 if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
 if (request.mode === 'navigate' && (url.pathname === base.pathname || url.pathname === base.pathname + 'index.html')) {
  event.respondWith(fetchAppPage(request));
 } else if (url.href !== shellURL && shellFiles.has(url.href)) {
  event.respondWith((async () => {
   const cache = await caches.open(cacheName);
   const response = await cache.match(request);
   return response || fetch(request);
  })());
 }
});
