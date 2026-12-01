# PaddleOCR.js 本地副本的许可证

识别在浏览器里跑。这一目录是随仓库分发的 SDK、运行时和模型，页面不会再去模型 CDN 下载。

| 文件 | 来源 | 版本 | 许可证 |
| --- | --- | --- | --- |
| `paddleocr.mjs` | [@paddleocr/paddleocr-js](https://github.com/PaddlePaddle/PaddleOCR/tree/main/paddleocr-js)（打进包的还有 OpenCV.js、js-yaml、clipper-lib） | 0.4.2 | Apache-2.0；OpenCV.js Apache-2.0；js-yaml MIT；clipper-lib BSL-1.0 |
| `ort/ort-wasm-simd-threaded.*` | [onnxruntime-web](https://github.com/microsoft/onnxruntime) | 1.24.3 | MIT |
| `models/PP-OCRv6_small_det_onnx_infer.tar` | 官方推理包，见下方地址 | paddle3.0.0 / PP-OCRv6_small | Apache-2.0（与 PaddleOCR 项目相同） |
| `models/PP-OCRv6_small_rec_onnx_infer.tar` | 同上 | 同上 | 同上 |

检测、识别模型的原始地址（只在打包时下载一次，运行时不访问）：

- https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_small_det_onnx_infer.tar
- https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/PP-OCRv6_small_rec_onnx_infer.tar

SHA-256：

- det `d218f6fbf0f1c23d2161bd6ac7f5eaa6104fa89955c09290497e31008e2618e4`
- rec `d267ab077a44a0eedb1ea8f8c542d263f211de8e9d7a029bf9fcfff7e5a88fb1`

`paddleocr.mjs` 里默认的模型 CDN 地址已去掉，必须由页面传入上面这两个本地 tar。ONNX Runtime 的 WASM 从 `ort/` 加载，线程数固定为 1，这样不需要 `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy`。

全文见 `licenses/`。Apache-2.0 全文在 `licenses/opencv-Apache-2.0.txt`（OpenCV.js 与 PaddleOCR.js、模型同属 Apache-2.0）。
