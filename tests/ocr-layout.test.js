// checkup-brief — tests/ocr-layout.test.js
// 文字框还原成行。只用编出来的坐标，不含真实报告。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { boxesToLines } = require('../web/ocr-layout.js');

const box = (text, x, y, w, h) => ({
  text,
  poly: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]],
});

test('同一行从左到右，下一行另起一行', () => {
  const text = boxesToLines([
    box('6.12', 200, 10, 60, 20),
    box('总胆固醇', 10, 12, 70, 20),
    box('尿酸', 10, 50, 40, 20),
    box('452', 200, 48, 50, 24),
  ]);
  assert.equal(text, '总胆固醇  6.12\n尿酸  452');
});

test('贴在一起的框不插空格，稍微分开插一个空格', () => {
  const text = boxesToLines([
    box('mmol', 10, 0, 40, 20),
    box('/L', 50, 0, 20, 20),
    box('U', 78, 0, 12, 20),
  ]);
  assert.equal(text, 'mmol/L U');
});

test('空结果和没有坐标的框会被丢掉', () => {
  assert.equal(boxesToLines([]), '');
  assert.equal(boxesToLines([{ text: '  ', poly: [[0, 0], [1, 0], [1, 1], [0, 1]] }, { text: '孤儿' }]), '');
});
