import {
  inspectPdf,
  mergePdfs,
  splitPdf,
  type PdfInputFile,
  type PdfInspectResult,
  type PdfOutputResult,
} from "../packages/pdf/src";

export type PdfWorkerRequest =
  | { id: number; action: "inspect"; name: string; bytes: Uint8Array }
  | { id: number; action: "merge"; files: PdfInputFile[] }
  | { id: number; action: "split"; name: string; bytes: Uint8Array; range: string };

export type PdfWorkerResponse =
  | { id: number; action: "inspect"; result: PdfInspectResult }
  | { id: number; action: "merge"; result: PdfOutputResult }
  | { id: number; action: "split"; result: PdfOutputResult };

self.onmessage = async ({ data }: MessageEvent<PdfWorkerRequest>) => {
  try {
    if (data.action === "inspect") {
      const result = await inspectPdf(data.bytes, {}, data.name);
      self.postMessage({
        id: data.id,
        action: "inspect",
        result,
      } satisfies PdfWorkerResponse);
      return;
    }
    if (data.action === "merge") {
      const result = await mergePdfs(data.files);
      self.postMessage({
        id: data.id,
        action: "merge",
        result,
      } satisfies PdfWorkerResponse);
      return;
    }
    const result = await splitPdf(data.bytes, data.range, {}, data.name);
    self.postMessage({
      id: data.id,
      action: "split",
      result,
    } satisfies PdfWorkerResponse);
  } catch {
    self.postMessage({
      id: data.id,
      action: data.action,
      result: {
        ok: false,
        code: "CORRUPT_PDF",
        message: "PDF processing failed unexpectedly.",
      },
    } satisfies PdfWorkerResponse);
  }
};

self.postMessage("ready");
