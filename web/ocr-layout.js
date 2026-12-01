// checkup-brief — web/ocr-layout.js
// 把 PaddleOCR 的文字框按阅读顺序拼回“一行一项”。
// 体检表通常一格一个框；解析器按行取指标，所以同一行要按 x 拼起来。
// 浏览器 <script> 和 Node require 都能用。纯函数，不联网。
'use strict';

function pointXY(p) {
  if (Array.isArray(p)) return [Number(p[0]), Number(p[1])];
  if (p && typeof p === 'object') return [Number(p.x), Number(p.y)];
  return null;
}

// items: [{ text, poly: [[x, y], ...] }]
// 返回用换行拼好的纯文本。
function boxesToLines(items) {
  const boxes = [];
  for (const it of items || []) {
    const s = String((it && it.text) || '').trim();
    if (!s) continue;
    const pts = (it.poly || []).map(pointXY).filter((p) => p && Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (!pts.length) continue;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const x = Math.min.apply(null, xs);
    const y = Math.min.apply(null, ys);
    const r = Math.max.apply(null, xs);
    const b = Math.max.apply(null, ys);
    boxes.push({ x, y, r, b, h: Math.max(1, b - y), s });
  }
  boxes.sort((a, c) => a.y - c.y || a.x - c.x);
  const rows = [];
  for (const box of boxes) {
    const cy = (box.y + box.b) / 2;
    let best = null;
    let bestDist = Infinity;
    for (const row of rows) {
      const dist = Math.abs(cy - row.cy);
      const limit = Math.max(row.h, box.h) * 0.5;
      if (dist <= limit && dist < bestDist) {
        best = row;
        bestDist = dist;
      }
    }
    if (!best) {
      rows.push({ cy, h: box.h, cells: [box] });
    } else {
      const n = best.cells.length;
      best.cy = (best.cy * n + cy) / (n + 1);
      best.h = Math.max(best.h, box.h);
      best.cells.push(box);
    }
  }
  rows.sort((a, c) => a.cy - c.cy);
  const lines = [];
  for (const row of rows) {
    row.cells.sort((a, c) => a.x - c.x);
    let line = '';
    let end = null;
    for (const cell of row.cells) {
      if (end != null) {
        const gap = cell.x - end;
        if (gap > row.h * 0.45) line += '  ';
        else if (gap > row.h * 0.12) line += ' ';
      }
      line += cell.s;
      end = cell.r;
    }
    const trimmed = line.trim();
    if (trimmed) lines.push(trimmed);
  }
  return lines.join('\n');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { boxesToLines };
}
if (typeof globalThis !== 'undefined') {
  globalThis.boxesToLines = boxesToLines;
}
