# 第三方依赖（本地打包，不走 CDN）

为了“断网可用、不上传任何东西”，PDF 解析和 OCR 用到的库都直接放在仓库里，只在你导入 PDF / 图片时才按需加载。

| 目录 | 来源 | 版本 | 许可证 |
| --- | --- | --- | --- |
| `pdfjs/` | [pdfjs-dist](https://github.com/mozilla/pdf.js)（含 cmaps、jbig2 / openjpeg wasm） | 6.5.438 | Apache-2.0 |
| `paddleocr/paddleocr.mjs` | [@paddleocr/paddleocr-js](https://github.com/PaddlePaddle/PaddleOCR/tree/main/paddleocr-js)（内含 OpenCV.js、js-yaml、clipper-lib） | 0.4.2 | Apache-2.0（见 `paddleocr/LICENSE.md`） |
| `paddleocr/ort/` | [onnxruntime-web](https://github.com/microsoft/onnxruntime) 的 `ort-wasm-simd-threaded`（页面固定单线程，不要求 COOP/COEP） | 1.24.3 | MIT |
| `paddleocr/models/` | 官方 PP-OCRv6_small 检测 + 识别 ONNX tar（简体中文、繁体、英文、数字同一套） | paddle3.0.0 | Apache-2.0 |

照片和扫描页用 **PP-OCRv6_small**，不用 PP-OCRv5 mobile，也不用 PP-OCRv6 tiny：官方多场景指标里，small 的印刷中文 90.5%、印刷英文 93.3%，都高于 v5 mobile（86.0% / 86.0%）；tiny 更小但印刷中文只有 86.7%。PP-OCRv6 medium 不在这个浏览器 SDK 的内置模型里。两个 tar 和 WASM 加起来大约 53 MB，只在选了照片或扫到没有文字层的 PDF 时才从本站下载。`_headers` 让这些文件在 Cloudflare Pages 上长期缓存；页面里的 Cache Storage 在 `python3 -m http.server` 上同样记住它们。换文件时把 `web/import.js` 和 `web/ocr-cache.js` 里的 `OCR_REV` 一起加 1。

重新打包的步骤在 `scripts/vendor-paddleocr.sh`。运行中的页面只读 `web/vendor/paddleocr/`，不会访问模型 CDN。
