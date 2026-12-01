// checkup-brief — tests/ocr-cache.test.js
// 锁住两件容易回退的事：悬停不下载 OCR；缓存版本号和 Pages 头在同一处。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function revOf(source) {
  const match = source.match(/const OCR_REV = '([^']+)'/);
  assert.ok(match, 'missing OCR_REV');
  return match[1];
}

test('悬停只预热 pdf.js，不会启动 OCR', () => {
  const app = read('web/app.js');
  const importer = read('web/import.js');
  assert.equal(/warmUpImport\([^)]*ocr/.test(app), false);
  const warmStart = importer.indexOf('function warmUp');
  const warmEnd = importer.indexOf('window.importReportFile');
  assert.ok(warmStart !== -1 && warmEnd > warmStart);
  const warm = importer.slice(warmStart, warmEnd);
  assert.equal(warm.includes('getOcr'), false);
  assert.match(warm, /kind === 'pdf'/);
  assert.match(app, /dataset\.sample === 'pdf'/);
});

test('缓存版本号一致，Pages 对 OCR 文件给长期缓存', () => {
  const importer = read('web/import.js');
  const worker = read('web/ocr-cache.js');
  const rev = revOf(importer);
  assert.equal(revOf(worker), rev);
  assert.match(importer, new RegExp("checkup-ocr-' \\+ OCR_REV"));
  assert.match(worker, /checkup-ocr-/);
  const headers = read('_headers');
  assert.match(headers, /\/web\/vendor\/paddleocr\/\*/);
  assert.match(headers, /max-age=31536000/);
  assert.match(headers, /immutable/);
  assert.equal(worker.includes('caches.add'), false);
});
