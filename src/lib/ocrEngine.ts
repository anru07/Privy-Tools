import { createWorker, type Worker as TesseractWorker } from "tesseract.js";
import { appUrl } from "./paths";

export type OcrLanguage = "eng" | "mal" | "hin";

export interface OcrLanguageInfo {
  code: OcrLanguage;
  label: string;
  modelBytes: number;
  engineBytes: number;
}

export const OCR_LANGUAGES: readonly OcrLanguageInfo[] = [
  { code: "eng", label: "English", modelBytes: 2_952_873, engineBytes: 3_905_767 },
  { code: "mal", label: "Malayalam (മലയാളം)", modelBytes: 2_794_667, engineBytes: 3_905_767 },
  { code: "hin", label: "Hindi (हिन्दी)", modelBytes: 1_389_692, engineBytes: 3_905_767 },
];

export interface OcrProgress {
  status: string;
  progress: number; // 0..1
}

export interface OcrSession {
  run: (image: File | Blob) => Promise<{ text: string; confidence: number }>;
  cancel: () => Promise<void>;
}

/**
 * Creates a self-hosted, zero-CDN Tesseract.js OCR session that loads WASM
 * cores and language models strictly from same-origin /ocr/ paths.
 */
export function createOcrSession(
  lang: OcrLanguage,
  onProgress: (p: OcrProgress) => void,
): OcrSession {
  let activeWorker: TesseractWorker | null = null;
  let cancelled = false;

  return {
    async run(image: File | Blob) {
      cancelled = false;
      const origin = window.location.origin;
      const worker = await createWorker(lang, 1, {
        workerPath: origin + appUrl("/ocr/worker.min.js"),
        corePath: origin + appUrl("/ocr"),
        langPath: origin + appUrl("/ocr/lang"),
        workerBlobURL: false,
        gzip: true,
        cacheMethod: "none",
        errorHandler: (err) => {
          throw err instanceof Error ? err : new Error(String(err));
        },
        logger: (m) => {
          if (cancelled) return;
          if (typeof m.progress === "number") {
            onProgress({ status: m.status, progress: m.progress });
          }
        },
      });
      if (cancelled) {
        await worker.terminate();
        throw new Error("OCR cancelled.");
      }
      activeWorker = worker;
      try {
        const result = await worker.recognize(image);
        if (cancelled) {
          throw new Error("OCR cancelled.");
        }
        return {
          text: result.data.text.trim(),
          confidence: Math.round(result.data.confidence ?? 0),
        };
      } finally {
        activeWorker = null;
        await worker.terminate();
      }
    },
    async cancel() {
      cancelled = true;
      if (activeWorker) {
        const w = activeWorker;
        activeWorker = null;
        await w.terminate();
      }
    },
  };
}
