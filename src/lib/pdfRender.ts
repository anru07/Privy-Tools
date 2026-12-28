import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from "pdfjs-dist";

let sharedWorker: Worker | null = null;
let workerConfigured = false;

export function preloadPdfRenderWorker(): void {
  if (typeof window === "undefined" || workerConfigured) return;
  try {
    const workerUrl = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    );
    sharedWorker = new Worker(workerUrl, { type: "module" });
    GlobalWorkerOptions.workerPort = sharedWorker;
    workerConfigured = true;
  } catch {
    workerConfigured = false;
  }
}

export function disposePdfRenderWorker(): void {
  if (!sharedWorker) return;
  try {
    sharedWorker.terminate();
  } catch {
    // ignore
  }
  sharedWorker = null;
  GlobalWorkerOptions.workerPort = null;
  workerConfigured = false;
}

function ensureWorker() {
  if (!workerConfigured) preloadPdfRenderWorker();
}

export interface RenderedPdfPage {
  pageNumber: number; // 1-based
  blobUrl: string;
  width: number;
  height: number;
}

export interface OpenedPdf {
  doc: PDFDocumentProxy;
  destroy: () => Promise<void>;
}

export async function openPdfForRender(
  bytes: Uint8Array,
): Promise<OpenedPdf> {
  ensureWorker();
  // Always clone bytes so PDF.js worker transfer never detaches the caller's Uint8Array.
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const task = getDocument({
    data: copy,
    useSystemFonts: true,
    stopAtErrors: false,
  });
  const doc = await task.promise;
  return {
    doc,
    destroy: async () => {
      await task.destroy();
    },
  };
}

export async function renderPdfPageToBlob(
  doc: PDFDocumentProxy,
  pageNumber: number,
  options: { scale?: number; mime?: "image/png" | "image/jpeg"; quality?: number } = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  const scale = options.scale ?? 0.35;
  const mime = options.mime ?? "image/png";
  const quality = options.quality ?? 0.9;
  const page = await doc.getPage(pageNumber);
  try {
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable.");
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error("Could not encode rendered PDF page."));
          },
          mime,
          mime === "image/jpeg" ? quality : undefined,
        );
      });
      return { blob, width: canvas.width, height: canvas.height };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    page.cleanup();
  }
}

export async function renderPdfThumbnails(
  bytes: Uint8Array,
  maxThumbnails = 60,
): Promise<{ pageCount: number; thumbnails: RenderedPdfPage[] }> {
  const opened = await openPdfForRender(bytes);
  try {
    const count = opened.doc.numPages;
    const limit = Math.min(count, maxThumbnails);
    const thumbnails: RenderedPdfPage[] = [];
    for (let p = 1; p <= limit; p++) {
      const rendered = await renderPdfPageToBlob(opened.doc, p, {
        scale: 0.32,
        mime: "image/jpeg",
        quality: 0.72,
      });
      thumbnails.push({
        pageNumber: p,
        blobUrl: URL.createObjectURL(rendered.blob),
        width: rendered.width,
        height: rendered.height,
      });
    }
    return { pageCount: count, thumbnails };
  } finally {
    await opened.destroy();
  }
}


export interface ExtractedPageText {
  pageNumber: number;
  text: string;
  charCount: number;
}

export async function extractPdfText(
  bytes: Uint8Array,
  maxPages = 500,
): Promise<{
  pageCount: number;
  pages: ExtractedPageText[];
  totalChars: number;
  likelyScanned: boolean;
}> {
  const opened = await openPdfForRender(bytes);
  try {
    const count = Math.min(opened.doc.numPages, maxPages);
    const pages: ExtractedPageText[] = [];
    let totalChars = 0;
    for (let p = 1; p <= count; p++) {
      const page = await opened.doc.getPage(p);
      try {
        const content = await page.getTextContent();
        const parts: string[] = [];
        for (const item of content.items) {
          if ("str" in item && typeof item.str === "string") {
            parts.push(item.str);
            if ("hasEOL" in item && item.hasEOL) parts.push("\n");
            else parts.push(" ");
          }
        }
        const text = parts
          .join("")
          .replace(/[ \t]+\n/g, "\n")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
        totalChars += text.length;
        pages.push({ pageNumber: p, text, charCount: text.length });
      } finally {
        page.cleanup();
      }
    }
    return {
      pageCount: opened.doc.numPages,
      pages,
      totalChars,
      likelyScanned: opened.doc.numPages > 0 && totalChars / count < 15,
    };
  } finally {
    await opened.destroy();
  }
}

export interface StructuredPdfLine {
  text: string;
  fontSize: number;
  pageNumber: number;
}

/** Extracts PDF lines grouped by baseline Y coordinate with approximate font sizes. */
export async function extractPdfStructuredLines(
  bytes: Uint8Array,
  maxPages = 200,
): Promise<{
  pageCount: number;
  lines: StructuredPdfLine[];
  likelyScanned: boolean;
}> {
  const opened = await openPdfForRender(bytes);
  try {
    const count = Math.min(opened.doc.numPages, maxPages);
    const allLines: StructuredPdfLine[] = [];
    let totalChars = 0;
    for (let p = 1; p <= count; p++) {
      const page = await opened.doc.getPage(p);
      try {
        const content = await page.getTextContent();
        const buckets: Array<{ y: number; items: Array<{ x: number; str: string; size: number }> }> = [];
        for (const raw of content.items) {
          if (!("str" in raw) || typeof raw.str !== "string" || !raw.str.trim()) continue;
          const tr = Array.isArray(raw.transform) ? raw.transform : [1, 0, 0, 1, 0, 0];
          const x = Number(tr[4] ?? 0);
          const y = Number(tr[5] ?? 0);
          const size = Math.max(6, Math.hypot(Number(tr[0] ?? 0), Number(tr[1] ?? 0)) || 11);
          const existing = buckets.find((b) => Math.abs(b.y - y) <= size * 0.45);
          if (existing) {
            existing.items.push({ x, str: raw.str, size });
          } else {
            buckets.push({ y, items: [{ x, str: raw.str, size }] });
          }
        }
        buckets.sort((a, b) => b.y - a.y);
        for (const b of buckets) {
          b.items.sort((a, c) => a.x - c.x);
          const text = b.items
            .map((i) => i.str)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();
          if (!text) continue;
          const avgSize =
            b.items.reduce((sum, i) => sum + i.size, 0) / b.items.length;
          totalChars += text.length;
          allLines.push({ text, fontSize: avgSize, pageNumber: p });
        }
      } finally {
        page.cleanup();
      }
    }
    return {
      pageCount: opened.doc.numPages,
      lines: allLines,
      likelyScanned: opened.doc.numPages > 0 && totalChars / count < 15,
    };
  } finally {
    await opened.destroy();
  }
}
