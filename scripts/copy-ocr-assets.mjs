import fs from "node:fs";
import path from "node:path";

/**
 * Copies only the minimal required self-hosted Tesseract.js worker, WASM LSTM
 * core wrappers (selected automatically by browser capability), and MIT-licensed
 * language models (eng, mal, hin) into public/ocr/ so OCR runs 100% same-origin
 * with zero third-party CDN requests.
 */
const root = process.cwd();
const outDir = path.join(root, "public", "ocr");
const langDir = path.join(outDir, "lang");
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(langDir, { recursive: true });

const copies = [
  ["node_modules/tesseract.js/dist/worker.min.js", "worker.min.js"],
  ["node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js", "tesseract-core-lstm.wasm.js"],
  ["node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"],
  ["node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"],
  ["node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "lang/eng.traineddata.gz"],
  ["node_modules/@tesseract.js-data/mal/4.0.0_best_int/mal.traineddata.gz", "lang/mal.traineddata.gz"],
  ["node_modules/@tesseract.js-data/hin/4.0.0_best_int/hin.traineddata.gz", "lang/hin.traineddata.gz"],
];

let total = 0;
for (const [srcRel, dstRel] of copies) {
  const src = path.join(root, srcRel);
  const dst = path.join(outDir, dstRel);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing OCR asset: ${srcRel}`);
  }
  fs.copyFileSync(src, dst);
  total += fs.statSync(dst).size;
}

console.log(
  `Copied ${copies.length} self-hosted OCR assets to public/ocr/ (${(total / 1024 / 1024).toFixed(2)} MB total on disk; each browser downloads only 1 core + 1 language model).`,
);
