// checkup-brief — web/ocr-cache.js
// 只缓存本站的 PaddleOCR 文件（SDK、模型 tar、ORT WASM）。
// 不预下载：安装时什么模型都不拉，等页面真的去取这些 URL 再存。
// OCR_REV 必须和 web/import.js 里的一致。换了文件就一起加 1。
'use strict';

const OCR_REV = '1';
const OCR_CACHE = 'checkup-ocr-' + OCR_REV;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.indexOf('checkup-ocr-') === 0 && key !== OCR_CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function fromCacheOrNetwork(request) {
  const cache = await caches.open(OCR_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok && res.status === 200 && res.type !== 'opaque') {
    try { await cache.put(request, res.clone()); } catch (err) { /* 配额不够仍把网络响应交回去 */ }
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  let url;
  try { url = new URL(event.request.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/vendor/paddleocr/') === -1) return;
  event.respondWith(fromCacheOrNetwork(event.request));
});
