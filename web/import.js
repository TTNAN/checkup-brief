// checkup-brief — web/import.js
// 本地导入 PDF / 图片 / 文本，返回可以交给 parseReportText 的纯文字。
//   importReportFile(file, onProgress) -> Promise<{ text, method, pages }>
//     method: 'text'（.txt）| 'pdf-text'（PDF 自带文字层）| 'pdf-ocr'（扫描件 PDF）| 'image-ocr'（照片 / 截图）
//     onProgress({ stage, progress })：stage = 'load' | 'read' | 'ocr'，progress 0–1
//
// 原则：所有库都在 web/vendor/ 里，只在需要时才加载；文件不离开浏览器。
//   - PDF：pdf.js 抽文字层，并按坐标还原成“一行一项”；某页几乎没字 → 当扫描件，渲染成图再 OCR。
//   - 图片 / 扫描页：PaddleOCR.js，PP-OCRv6_small 检测 + 识别（简体中文、繁体、英文、数字同一套模型）。
//     模型 tar 和 ONNX Runtime WASM 都在 vendor/paddleocr/，不请求模型 CDN。
//     只在真正要识别时才下载。再次访问优先用本站 Cache Storage；Pages 上这些文件也带长期 Cache-Control。
// 只做健康科普，不做诊断，不能替代医生。
'use strict';

(function () {
  const SCRIPT_URL = document.currentScript ? document.currentScript.src : location.href;
  const BASE = new URL('vendor/', SCRIPT_URL).href;
  // 换了模型、WASM 或 paddleocr.mjs 就加 1。查询串和缓存名一起变，旧的长期缓存不会继续被用。
  const OCR_REV = '1';
  const OCR_CACHE = 'checkup-ocr-' + OCR_REV;
  // 长边超过这个值就缩小。体检单小字多，比 SDK 默认的 960 留得更清楚；再大 WASM 内存会紧。
  const OCR_MAX_SIDE = 1920;
  const DET_NAME = 'PP-OCRv6_small_det';
  const REC_NAME = 'PP-OCRv6_small_rec';
  let pdfjsPromise = null;
  let ocrPromise = null;
  let progressCb = () => {};

  function localUrl(path) {
    return new URL(path, BASE).href;
  }

  function loadPdfJs() {
    if (!pdfjsPromise) {
      pdfjsPromise = import(BASE + 'pdfjs/pdf.min.mjs').then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = BASE + 'pdfjs/pdf.worker.min.mjs';
        return lib;
      });
    }
    return pdfjsPromise;
  }

  function requestUrl(input) {
    if (typeof input === 'string') return input;
    if (input instanceof URL) return input.href;
    if (input && typeof input.url === 'string') return input.url;
    return '';
  }

  function assertSameOrigin(raw) {
    if (!raw) return;
    const abs = new URL(raw, location.href);
    if (abs.protocol === 'blob:' || abs.protocol === 'data:') return;
    if (abs.origin !== location.origin) {
      throw new Error('OCR asset must stay on this site: ' + abs.href);
    }
  }

  // 模型下载走调用方传入的 fetch；ONNX Runtime 用全局 fetch 拉 WASM。两边都拦外站。
  // 两个模型 tar + ORT wasm 的字节数，只用来画进度条，避免并行下载时百分比往回跳。
  const OCR_ASSET_BYTES = 9891840 + 21319680 + 12361745;

  function versioned(url) {
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 'v=' + OCR_REV;
  }

  function isOcrAsset(raw) {
    try {
      const url = new URL(raw, location.href);
      return url.origin === location.origin && url.pathname.indexOf('/vendor/paddleocr/') !== -1;
    } catch (err) {
      return false;
    }
  }

  function assetBytes(raw) {
    const name = String(raw).split('?')[0].split('/').pop();
    if (name === DET_NAME + '_onnx_infer.tar') return 9891840;
    if (name === REC_NAME + '_onnx_infer.tar') return 21319680;
    if (name === 'ort-wasm-simd-threaded.wasm') return 12361745;
    return 0;
  }

  async function cachedOcrResponse(raw) {
    if (!isOcrAsset(raw) || !('caches' in window)) return null;
    try {
      return (await (await caches.open(OCR_CACHE)).match(raw)) || null;
    } catch (err) {
      return null;
    }
  }

  async function storeOcrResponse(raw, res) {
    if (!isOcrAsset(raw) || !res || !res.ok || res.status !== 200 || !res.body || !('caches' in window)) return;
    try {
      await (await caches.open(OCR_CACHE)).put(raw, res.clone());
    } catch (err) { /* 配额不够或无痕模式：这次仍用网络响应 */ }
  }

  function guardFetch(orig) {
    const state = { loaded: 0 };
    const note = (bytes) => {
      if (!bytes) return;
      state.loaded += bytes;
      progressCb({ stage: 'load', progress: Math.max(0.02, Math.min(0.98, state.loaded / OCR_ASSET_BYTES)) });
    };
    return async function fetchLocal(input, init) {
      const raw = requestUrl(input);
      assertSameOrigin(raw);
      const hit = await cachedOcrResponse(raw);
      if (hit) {
        note(assetBytes(raw) || Number(hit.headers.get('content-length')) || 0);
        return hit;
      }
      const res = await orig(input, init);
      const len = Number(res.headers.get('content-length')) || 0;
      if (!res.ok || !res.body || !len) {
        await storeOcrResponse(raw, res);
        return res;
      }
      await storeOcrResponse(raw, res);
      const reader = res.body.getReader();
      const parts = [];
      let size = 0;
      while (true) {
        const step = await reader.read();
        if (step.done) break;
        parts.push(step.value);
        size += step.value.byteLength;
        state.loaded += step.value.byteLength;
        progressCb({ stage: 'load', progress: Math.max(0.02, Math.min(0.98, state.loaded / OCR_ASSET_BYTES)) });
      }
      const body = new Uint8Array(size);
      let off = 0;
      for (const part of parts) {
        body.set(part, off);
        off += part.byteLength;
      }
      return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
    };
  }

  function getOcr() {
    if (!ocrPromise) {
      ocrPromise = (async () => {
        progressCb({ stage: 'load', progress: 0.02 });
        await prepareOcrCache();
        const detUrl = versioned(localUrl('paddleocr/models/' + DET_NAME + '_onnx_infer.tar'));
        const recUrl = versioned(localUrl('paddleocr/models/' + REC_NAME + '_onnx_infer.tar'));
        const wasmMjs = versioned(localUrl('paddleocr/ort/ort-wasm-simd-threaded.mjs'));
        const wasmBin = versioned(localUrl('paddleocr/ort/ort-wasm-simd-threaded.wasm'));
        assertSameOrigin(detUrl);
        assertSameOrigin(recUrl);
        assertSameOrigin(wasmMjs);
        assertSameOrigin(wasmBin);
        const origFetch = window.fetch.bind(window);
        const fetchLocal = guardFetch(origFetch);
        window.fetch = fetchLocal;
        try {
          const { PaddleOCR } = await import(versioned(localUrl('paddleocr/paddleocr.mjs')));
          const ocr = await PaddleOCR.create({
            textDetectionModelName: DET_NAME,
            textDetectionModelAsset: { url: detUrl },
            textRecognitionModelName: REC_NAME,
            textRecognitionModelAsset: { url: recUrl },
            fetch: fetchLocal,
            ortOptions: {
              backend: 'wasm',
              wasmPaths: { mjs: wasmMjs, wasm: wasmBin },
              // 1 个线程：不依赖 SharedArrayBuffer / COOP / COEP，静态站和 python http.server 都能跑。
              numThreads: 1,
              simd: true,
            },
          });
          progressCb({ stage: 'load', progress: 1 });
          return ocr;
        } finally {
          window.fetch = origFetch;
        }
      })();
      ocrPromise.catch(() => { ocrPromise = null; });
    }
    return ocrPromise;
  }

  // 大图先缩到长边 OCR_MAX_SIDE，避免把整张手机原图塞进 WASM。
  function fitCanvas(source, width, height) {
    const longSide = Math.max(width, height) || 1;
    const scale = Math.min(1, OCR_MAX_SIDE / longSide);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(width * scale));
    c.height = Math.max(1, Math.round(height * scale));
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(source, 0, 0, c.width, c.height);
    return c;
  }

  async function ocrCanvas(canvas) {
    const ocr = await getOcr();
    progressCb({ stage: 'ocr', progress: 0.05 });
    const origFetch = window.fetch.bind(window);
    window.fetch = guardFetch(origFetch);
    try {
      const [result] = await ocr.predict(canvas, {
        textDetLimitSideLen: OCR_MAX_SIDE,
        textDetLimitType: 'max',
        textDetMaxSideLimit: 4000,
      });
      progressCb({ stage: 'ocr', progress: 1 });
      return boxesToLines(result && result.items);
    } finally {
      window.fetch = origFetch;
    }
  }

  // PDF 文字层 → 按 y 坐标分行、按 x 排序，列之间用两个空格隔开。
  function itemsToLines(items) {
    const rows = [];
    for (const it of items) {
      if (!it.str || !it.str.trim()) continue;
      const x = it.transform[4];
      const y = it.transform[5];
      const h = Math.abs(it.transform[3]) || it.height || 10;
      let row = rows.find((r) => Math.abs(r.y - y) < h * 0.5);
      if (!row) { row = { y, h, cells: [] }; rows.push(row); }
      row.cells.push({ x, w: it.width, s: it.str });
    }
    rows.sort((a, b) => b.y - a.y);
    return rows.map((r) => {
      r.cells.sort((a, b) => a.x - b.x);
      let line = '';
      let end = null;
      for (const c of r.cells) {
        if (end != null) line += c.x - end > r.h * 0.6 ? '  ' : '';
        line += c.s;
        end = c.x + c.w;
      }
      return line.trim();
    });
  }

  async function importPdf(file) {
    progressCb({ stage: 'load', progress: 0 });
    const pdfjs = await loadPdfJs();
    const doc = await pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      cMapUrl: BASE + 'pdfjs/cmaps/',
      cMapPacked: true,
      wasmUrl: BASE + 'pdfjs/wasm/',
      useSystemFonts: true,
      isEvalSupported: false,
    }).promise;
    const out = [];
    let ocrPages = 0;
    for (let p = 1; p <= doc.numPages; p++) {
      progressCb({ stage: 'read', progress: (p - 1) / doc.numPages });
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const lines = itemsToLines(content.items);
      const chars = lines.join('').replace(/\s/g, '').length;
      if (chars >= 30) {
        out.push(...lines);
      } else {
        // 几乎没有文字层：扫描件，按长边渲染后 OCR。识别模型吃原图，不做灰度拉伸。
        ocrPages++;
        const base = page.getViewport({ scale: 1 });
        const longSide = Math.max(base.width, base.height) || 1;
        const viewport = page.getViewport({ scale: Math.min(3, OCR_MAX_SIDE / longSide) });
        const c = document.createElement('canvas');
        c.width = viewport.width;
        c.height = viewport.height;
        await page.render({ canvasContext: c.getContext('2d'), viewport, canvas: c }).promise;
        out.push(await ocrCanvas(c));
      }
    }
    progressCb({ stage: 'read', progress: 1 });
    return { text: out.join('\n'), method: ocrPages ? 'pdf-ocr' : 'pdf-text', pages: doc.numPages };
  }

  async function importImage(file) {
    progressCb({ stage: 'load', progress: 0 });
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = fitCanvas(bitmap, bitmap.width, bitmap.height);
      const text = await ocrCanvas(canvas);
      return { text, method: 'image-ocr', pages: 1 };
    } finally {
      if (bitmap.close) bitmap.close();
    }
  }

  async function importReportFile(file, onProgress) {
    progressCb = onProgress || (() => {});
    const name = (file.name || '').toLowerCase();
    const type = file.type || '';
    if (type === 'application/pdf' || name.endsWith('.pdf')) return importPdf(file);
    if (type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|gif)$/.test(name)) return importImage(file);
    return { text: await file.text(), method: 'text', pages: 1 };
  }

  // pdf.js 不大，悬停 PDF 示例时可以先加载。OCR 大约 50 MB，不在悬停时下载。
  function warmUp(kind) {
    if (kind === 'pdf') loadPdfJs().catch(() => {});
  }

  // 注册本站缓存。只拉这个很小的脚本，不拉模型。识别开始前会等到它接管页面，这样第一次下载也能被存下来。
  let ocrCacheReady = null;
  function prepareOcrCache() {
    if (ocrCacheReady) return ocrCacheReady;
    ocrCacheReady = (async () => {
      if (!('serviceWorker' in navigator)) return false;
      let sawChange = false;
      const onChange = () => { sawChange = true; };
      navigator.serviceWorker.addEventListener('controllerchange', onChange);
      try {
        await navigator.serviceWorker.register(new URL('ocr-cache.js', SCRIPT_URL).href);
        await navigator.serviceWorker.ready;
        if (navigator.serviceWorker.controller || sawChange) return true;
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 1500);
          navigator.serviceWorker.addEventListener('controllerchange', () => {
            clearTimeout(timer);
            resolve();
          }, { once: true });
        });
        return !!navigator.serviceWorker.controller;
      } catch (err) {
        return false;
      } finally {
        navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      }
    })();
    return ocrCacheReady;
  }

  window.importReportFile = importReportFile;
  window.warmUpImport = warmUp;
  prepareOcrCache();
})();
