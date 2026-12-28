import {
  addPdfPageNumbers,
  imagesToPdf,
  inspectPdf,
  mergePdfs,
  optimizePdfLossless,
  removePdfPages,
  reorderPdfPages,
  rotatePdfPages,
  splitPdf,
  type ImagesToPdfOptions,
  type LosslessOptimizeOptions,
  type PageNumberOptions,
  type PageRotation,
  type PdfImageInput,
  type PdfInputFile,
  type PdfInspectResult,
  type PdfOutputResult,
} from "../packages/pdf/src";

export type PdfWorkerRequest =
  | { id: number; action: "inspect"; name: string; bytes: Uint8Array }
  | { id: number; action: "merge"; files: PdfInputFile[] }
  | { id: number; action: "split"; name: string; bytes: Uint8Array; range: string }
  | {
      id: number;
      action: "imagesToPdf";
      images: PdfImageInput[];
      options: ImagesToPdfOptions;
    }
  | {
      id: number;
      action: "removePages";
      name: string;
      bytes: Uint8Array;
      indices: number[];
    }
  | {
      id: number;
      action: "rotatePages";
      name: string;
      bytes: Uint8Array;
      rotations: PageRotation[];
    }
  | {
      id: number;
      action: "reorderPages";
      name: string;
      bytes: Uint8Array;
      order: number[];
    }
  | {
      id: number;
      action: "pageNumbers";
      name: string;
      bytes: Uint8Array;
      options: PageNumberOptions;
    }
  | {
      id: number;
      action: "compressLossless";
      name: string;
      bytes: Uint8Array;
      options: LosslessOptimizeOptions;
    };

export type PdfWorkerResponse =
  | { id: number; action: "inspect"; result: PdfInspectResult }
  | { id: number; action: "merge"; result: PdfOutputResult }
  | { id: number; action: "split"; result: PdfOutputResult }
  | { id: number; action: "imagesToPdf"; result: PdfOutputResult }
  | { id: number; action: "removePages"; result: PdfOutputResult }
  | { id: number; action: "rotatePages"; result: PdfOutputResult }
  | { id: number; action: "reorderPages"; result: PdfOutputResult }
  | { id: number; action: "pageNumbers"; result: PdfOutputResult }
  | { id: number; action: "compressLossless"; result: PdfOutputResult };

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
    if (data.action === "imagesToPdf") {
      const result = await imagesToPdf(data.images, data.options);
      self.postMessage({
        id: data.id,
        action: "imagesToPdf",
        result,
      } satisfies PdfWorkerResponse);
      return;
    }
    if (data.action === "removePages") {
      const result = await removePdfPages(data.bytes, data.indices, {}, data.name);
      self.postMessage({
        id: data.id,
        action: "removePages",
        result,
      } satisfies PdfWorkerResponse);
      return;
    }
    if (data.action === "rotatePages") {
      const result = await rotatePdfPages(data.bytes, data.rotations, {}, data.name);
      self.postMessage({
        id: data.id,
        action: "rotatePages",
        result,
      } satisfies PdfWorkerResponse);
      return;
    }
    if (data.action === "reorderPages") {
      const result = await reorderPdfPages(data.bytes, data.order, {}, data.name);
      self.postMessage({
        id: data.id,
        action: "reorderPages",
        result,
      } satisfies PdfWorkerResponse);
      return;
    }
    if (data.action === "pageNumbers") {
      const result = await addPdfPageNumbers(data.bytes, data.options, {}, data.name);
      self.postMessage({
        id: data.id,
        action: "pageNumbers",
        result,
      } satisfies PdfWorkerResponse);
      return;
    }
    if (data.action === "compressLossless") {
      const result = await optimizePdfLossless(data.bytes, data.options, {}, data.name);
      self.postMessage({
        id: data.id,
        action: "compressLossless",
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
