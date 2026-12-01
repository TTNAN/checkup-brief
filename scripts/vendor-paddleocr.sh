#!/bin/sh
# 重新把 PaddleOCR.js、ONNX Runtime WASM 和 PP-OCRv6_small 模型放进 web/vendor/paddleocr/。
# 给维护者用。演示页本身没有 npm 依赖，用户不需要跑这个脚本。
# 只做健康科普，不做诊断，不能替代医生。
set -eu
cd "$(dirname "$0")/.."
ROOT=$(pwd)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

SDK_VERSION=0.4.2
ORT_VERSION=1.24.3
DET_URL=https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_small_det_onnx_infer.tar
REC_URL=https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_small_rec_onnx_infer.tar

cd "$WORK"
npm init -y >/dev/null
npm install --silent "@paddleocr/paddleocr-js@${SDK_VERSION}" "onnxruntime-web@${ORT_VERSION}" esbuild@0.25.12
printf '%s\n' 'export { PaddleOCR } from "@paddleocr/paddleocr-js";' > entry.mjs
npx esbuild entry.mjs \
  --bundle --format=esm --platform=browser --target=es2022 --legal-comments=none \
  --external:fs --external:path \
  --alias:onnxruntime-web="$WORK/node_modules/onnxruntime-web/dist/ort.wasm.min.mjs" \
  --outfile="$WORK/paddleocr.mjs"

node --input-type=module - "$WORK/paddleocr.mjs" << 'JS'
import fs from 'fs';
const file = process.argv[2];
let text = fs.readFileSync(file, 'utf8');
const urls = [
  'https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv5_mobile_det_onnx_infer.tar',
  'https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv5_mobile_rec_onnx_infer.tar',
  'https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_small_det_onnx_infer.tar',
  'https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_small_rec_onnx_infer.tar',
  'https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_tiny_det_onnx_infer.tar',
  'https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_tiny_rec_onnx_infer.tar',
  'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.3/dist/',
];
for (const url of urls) {
  if (!text.includes(url)) throw new Error('expected URL missing: ' + url);
  text = text.split(url).join('local-only:');
}
if (/bcebos\.com|jsdelivr\.net|unpkg\.com/.test(text)) {
  throw new Error('CDN host remains in the bundle');
}
fs.writeFileSync(file, text);
JS

DEST="$ROOT/web/vendor/paddleocr"
mkdir -p "$DEST/ort" "$DEST/models" "$DEST/licenses"
cp "$WORK/paddleocr.mjs" "$DEST/paddleocr.mjs"
cp "$WORK/node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs" "$DEST/ort/"
cp "$WORK/node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm" "$DEST/ort/"
cp "$WORK/node_modules/@techstark/opencv-js/LICENSE" "$DEST/licenses/opencv-Apache-2.0.txt"
cp "$WORK/node_modules/js-yaml/LICENSE" "$DEST/licenses/js-yaml-MIT.txt"
curl -fsSL "$DET_URL" -o "$DEST/models/PP-OCRv6_small_det_onnx_infer.tar"
curl -fsSL "$REC_URL" -o "$DEST/models/PP-OCRv6_small_rec_onnx_infer.tar"
echo "vendored into $DEST"
echo "If these bytes changed, bump OCR_REV in web/import.js and web/ocr-cache.js."
