import { degrees, EncryptedPDFError, PDFDocument, rgb, StandardFonts } from "pdf-lib";

export interface PdfInputFile {
  name: string;
  bytes: Uint8Array;
}

export interface PdfLimits {
  /** Maximum single file size in bytes. Default: 50 MB. */
  maxFileBytes?: number;
  /** Maximum combined bytes when merging. Default: 100 MB. */
  maxTotalBytes?: number;
  /** Maximum files per merge. Default: 50. */
  maxFiles?: number;
  /** Maximum total pages allowed in output. Default: 500. */
  maxPages?: number;
}

export type PdfErrorCode =
  | "EMPTY_INPUT"
  | "NOT_A_PDF"
  | "FILE_TOO_LARGE"
  | "TOO_MANY_FILES"
  | "TOO_MANY_PAGES"
  | "ENCRYPTED_PDF"
  | "CORRUPT_PDF"
  | "INVALID_PAGE_RANGE"
  | "UNSUPPORTED_IMAGE";

export interface PdfFailure {
  ok: false;
  code: PdfErrorCode;
  message: string;
}

export type PdfInspectResult =
  | { ok: true; pageCount: number; bytes: number }
  | PdfFailure;

export type PdfOutputResult =
  | { ok: true; bytes: Uint8Array; pageCount: number; fileCount: number }
  | PdfFailure;

import { parsePageRanges, type PageRangeResult } from "./pageRanges.js";
import { computePdfCompressionStats, type PdfCompressionStats } from "./stats.js";

export { parsePageRanges, type PageRangeResult, computePdfCompressionStats, type PdfCompressionStats };

const DEFAULT_MAX_FILE_BYTES = 50 * 1024 * 1024;
const DEFAULT_MAX_TOTAL_BYTES = 100 * 1024 * 1024;
const DEFAULT_MAX_FILES = 50;
const DEFAULT_MAX_PAGES = 500;

/** Checks whether bytes begin with a valid PDF signature (%PDF-). */
export function isPdfHeader(bytes: Uint8Array): boolean {
  if (!(bytes instanceof Uint8Array) || bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

function classifyLoadError(err: unknown, label: string): PdfFailure {
  if (
    err instanceof EncryptedPDFError ||
    (err instanceof Error && /encrypt/i.test(err.message))
  ) {
    return {
      ok: false,
      code: "ENCRYPTED_PDF",
      message: `"${label}" is password-protected or encrypted. Decrypt it first before merging or splitting.`,
    };
  }
  return {
    ok: false,
    code: "CORRUPT_PDF",
    message: `"${label}" could not be parsed as a valid PDF file.`,
  };
}

/** Validates and inspects page count of a PDF without modifying it. */
export async function inspectPdf(
  bytes: Uint8Array,
  limits: PdfLimits = {},
  label = "PDF",
): Promise<PdfInspectResult> {
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return {
      ok: false,
      code: "EMPTY_INPUT",
      message: `"${label}" is empty.`,
    };
  }
  if (bytes.length > maxFileBytes) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: `"${label}" exceeds the maximum file size limit.`,
    };
  }
  if (!isPdfHeader(bytes)) {
    return {
      ok: false,
      code: "NOT_A_PDF",
      message: `"${label}" does not start with a valid %PDF- header.`,
    };
  }
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    const pageCount = doc.getPageCount();
    return {
      ok: true,
      pageCount,
      bytes: bytes.length,
    };
  } catch (err) {
    return classifyLoadError(err, label);
  }
}

/** Merges multiple unencrypted PDF files sequentially into a single PDF document. */
export async function mergePdfs(
  files: PdfInputFile[],
  limits: PdfLimits = {},
): Promise<PdfOutputResult> {
  const maxFiles = limits.maxFiles ?? DEFAULT_MAX_FILES;
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxTotalBytes = limits.maxTotalBytes ?? DEFAULT_MAX_TOTAL_BYTES;
  const maxPages = limits.maxPages ?? DEFAULT_MAX_PAGES;

  if (!Array.isArray(files) || files.length === 0) {
    return {
      ok: false,
      code: "EMPTY_INPUT",
      message: "Select at least two PDF files to merge.",
    };
  }
  if (files.length > maxFiles) {
    return {
      ok: false,
      code: "TOO_MANY_FILES",
      message: `Cannot merge more than ${maxFiles} PDF files at once.`,
    };
  }

  let totalBytes = 0;
  for (const file of files) {
    if (!file.bytes || file.bytes.length === 0) {
      return { ok: false, code: "EMPTY_INPUT", message: `"${file.name}" is empty.` };
    }
    if (file.bytes.length > maxFileBytes) {
      return {
        ok: false,
        code: "FILE_TOO_LARGE",
        message: `"${file.name}" exceeds the per-file size limit.`,
      };
    }
    if (!isPdfHeader(file.bytes)) {
      return {
        ok: false,
        code: "NOT_A_PDF",
        message: `"${file.name}" does not appear to be a valid PDF file.`,
      };
    }
    totalBytes += file.bytes.length;
    if (totalBytes > maxTotalBytes) {
      return {
        ok: false,
        code: "FILE_TOO_LARGE",
        message: "Combined PDF size exceeds the safe browser limit.",
      };
    }
  }

  const merged = await PDFDocument.create();
  let totalPages = 0;

  for (const file of files) {
    let source: PDFDocument;
    let count: number;
    try {
      source = await PDFDocument.load(file.bytes, { updateMetadata: false });
      count = source.getPageCount();
    } catch (err) {
      return classifyLoadError(err, file.name);
    }
    totalPages += count;
    if (totalPages > maxPages) {
      return {
        ok: false,
        code: "TOO_MANY_PAGES",
        message: `Merged PDF exceeds the ${maxPages}-page safety limit.`,
      };
    }
    try {
      const copied = await merged.copyPages(source, source.getPageIndices());
      for (const page of copied) {
        merged.addPage(page);
      }
    } catch (err) {
      return classifyLoadError(err, file.name);
    }
  }

  try {
    const output = await merged.save();
    return {
      ok: true,
      bytes: output,
      pageCount: totalPages,
      fileCount: files.length,
    };
  } catch {
    return {
      ok: false,
      code: "CORRUPT_PDF",
      message: "Failed to write the merged PDF document.",
    };
  }
}

/** Extracts selected pages (1-based range string) from a single PDF into a new PDF. */
export async function splitPdf(
  bytes: Uint8Array,
  pageRangeSpec: string,
  limits: PdfLimits = {},
  label = "PDF",
): Promise<PdfOutputResult> {
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxPages = limits.maxPages ?? DEFAULT_MAX_PAGES;
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return { ok: false, code: "EMPTY_INPUT", message: `"${label}" is empty.` };
  }
  if (bytes.length > maxFileBytes) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: `"${label}" exceeds the per-file size limit.`,
    };
  }
  if (!isPdfHeader(bytes)) {
    return {
      ok: false,
      code: "NOT_A_PDF",
      message: `"${label}" does not appear to be a valid PDF file.`,
    };
  }

  let source: PDFDocument;
  let totalPages: number;
  try {
    source = await PDFDocument.load(bytes, { updateMetadata: false });
    totalPages = source.getPageCount();
  } catch (err) {
    return classifyLoadError(err, label);
  }

  const range = parsePageRanges(pageRangeSpec, totalPages, maxPages);
  if (!range.ok) return range;

  try {
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(source, range.indices);
    for (const page of copied) {
      outDoc.addPage(page);
    }
    const output = await outDoc.save();
    return {
      ok: true,
      bytes: output,
      pageCount: range.indices.length,
      fileCount: 1,
    };
  } catch {
    return {
      ok: false,
      code: "CORRUPT_PDF",
      message: `Failed to extract pages from "${label}".`,
    };
  }
}

export type PdfPageSize = "fit" | "a4" | "letter";
export type PdfOrientation = "auto" | "portrait" | "landscape";

export interface PdfImageInput {
  name: string;
  mime: "image/png" | "image/jpeg";
  bytes: Uint8Array;
}

export interface ImagesToPdfOptions {
  pageSize?: PdfPageSize;
  orientation?: PdfOrientation;
  /** Uniform margin in PDF points (72 pt = 1 in). Default: 24 pt. */
  margin?: number;
}

export interface ImagePdfLayout {
  pageWidth: number;
  pageHeight: number;
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

// Standard PDF page dimensions in points (72 pt / inch)
const PAGE_DIMENSIONS: Record<"a4" | "letter", [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/** Computes PDF page dimensions and aspect-fit placement for one image. */
export function computeImagePdfLayout(
  imgWidth: number,
  imgHeight: number,
  options: ImagesToPdfOptions = {},
): ImagePdfLayout {
  const safeW = Math.max(1, Number.isFinite(imgWidth) ? imgWidth : 1);
  const safeH = Math.max(1, Number.isFinite(imgHeight) ? imgHeight : 1);
  const pageSize = options.pageSize ?? "a4";
  const orientation = options.orientation ?? "auto";
  const margin = Math.max(
    0,
    Math.min(144, Number.isFinite(options.margin) ? (options.margin as number) : 24),
  );

  if (pageSize === "fit") {
    return {
      pageWidth: safeW + margin * 2,
      pageHeight: safeH + margin * 2,
      drawX: margin,
      drawY: margin,
      drawWidth: safeW,
      drawHeight: safeH,
    };
  }

  const [baseW, baseH] = PAGE_DIMENSIONS[pageSize];
  const isLandscape =
    orientation === "landscape" ||
    (orientation === "auto" && safeW > safeH);
  const pageWidth = isLandscape ? baseH : baseW;
  const pageHeight = isLandscape ? baseW : baseH;
  const availW = Math.max(1, pageWidth - margin * 2);
  const availH = Math.max(1, pageHeight - margin * 2);
  const scale = Math.min(availW / safeW, availH / safeH);
  const drawWidth = safeW * scale;
  const drawHeight = safeH * scale;
  return {
    pageWidth,
    pageHeight,
    drawX: (pageWidth - drawWidth) / 2,
    drawY: (pageHeight - drawHeight) / 2,
    drawWidth,
    drawHeight,
  };
}

/** Combines PNG and JPEG images into a single PDF document (one image per page). */
export async function imagesToPdf(
  images: PdfImageInput[],
  options: ImagesToPdfOptions = {},
  limits: PdfLimits = {},
): Promise<PdfOutputResult> {
  const maxFiles = limits.maxFiles ?? DEFAULT_MAX_FILES;
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxTotalBytes = limits.maxTotalBytes ?? DEFAULT_MAX_TOTAL_BYTES;

  if (!Array.isArray(images) || images.length === 0) {
    return {
      ok: false,
      code: "EMPTY_INPUT",
      message: "Add at least one PNG, JPEG, or WebP image.",
    };
  }
  if (images.length > maxFiles) {
    return {
      ok: false,
      code: "TOO_MANY_FILES",
      message: `Cannot combine more than ${maxFiles} images at once.`,
    };
  }

  let totalBytes = 0;
  for (const img of images) {
    if (!(img.bytes instanceof Uint8Array) || img.bytes.length === 0) {
      return {
        ok: false,
        code: "EMPTY_INPUT",
        message: `"${img.name}" is empty.`,
      };
    }
    if (img.bytes.length > maxFileBytes) {
      return {
        ok: false,
        code: "FILE_TOO_LARGE",
        message: `"${img.name}" exceeds the per-file size limit.`,
      };
    }
    if (img.mime !== "image/png" && img.mime !== "image/jpeg") {
      return {
        ok: false,
        code: "UNSUPPORTED_IMAGE",
        message: `"${img.name}" must be encoded as PNG or JPEG before embedding.`,
      };
    }
    totalBytes += img.bytes.length;
    if (totalBytes > maxTotalBytes) {
      return {
        ok: false,
        code: "FILE_TOO_LARGE",
        message: "Combined image size exceeds the safe browser limit.",
      };
    }
  }

  try {
    const doc = await PDFDocument.create();
    for (const img of images) {
      const embedded =
        img.mime === "image/png"
          ? await doc.embedPng(img.bytes)
          : await doc.embedJpg(img.bytes);
      const layout = computeImagePdfLayout(
        embedded.width,
        embedded.height,
        options,
      );
      const page = doc.addPage([layout.pageWidth, layout.pageHeight]);
      page.drawImage(embedded, {
        x: layout.drawX,
        y: layout.drawY,
        width: layout.drawWidth,
        height: layout.drawHeight,
      });
    }
    const output = await doc.save();
    return {
      ok: true,
      bytes: output,
      pageCount: images.length,
      fileCount: images.length,
    };
  } catch {
    return {
      ok: false,
      code: "UNSUPPORTED_IMAGE",
      message: "One or more images could not be embedded into the PDF.",
    };
  }
}

/** Removes the specified 0-based pages from a PDF while keeping at least one page. */
export async function removePdfPages(
  bytes: Uint8Array,
  indicesToRemove: number[],
  limits: PdfLimits = {},
  label = "PDF",
): Promise<PdfOutputResult> {
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxPages = limits.maxPages ?? DEFAULT_MAX_PAGES;
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return { ok: false, code: "EMPTY_INPUT", message: `"${label}" is empty.` };
  }
  if (bytes.length > maxFileBytes) {
    return { ok: false, code: "FILE_TOO_LARGE", message: `"${label}" exceeds the per-file size limit.` };
  }
  if (!isPdfHeader(bytes)) {
    return { ok: false, code: "NOT_A_PDF", message: `"${label}" does not appear to be a valid PDF file.` };
  }
  let source: PDFDocument;
  let totalPages: number;
  try {
    source = await PDFDocument.load(bytes, { updateMetadata: false });
    totalPages = source.getPageCount();
  } catch (err) {
    return classifyLoadError(err, label);
  }
  if (totalPages > maxPages) {
    return { ok: false, code: "TOO_MANY_PAGES", message: `PDF exceeds the ${maxPages}-page safety limit.` };
  }
  const removeSet = new Set(
    indicesToRemove.filter((i) => Number.isInteger(i) && i >= 0 && i < totalPages),
  );
  if (removeSet.size === 0) {
    return { ok: false, code: "INVALID_PAGE_RANGE", message: "Select at least one page to remove." };
  }
  const keepIndices: number[] = [];
  for (let i = 0; i < totalPages; i++) {
    if (!removeSet.has(i)) keepIndices.push(i);
  }
  if (keepIndices.length === 0) {
    return { ok: false, code: "INVALID_PAGE_RANGE", message: "At least one page must remain in the PDF." };
  }
  try {
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(source, keepIndices);
    for (const page of copied) outDoc.addPage(page);
    const output = await outDoc.save();
    return { ok: true, bytes: output, pageCount: keepIndices.length, fileCount: 1 };
  } catch {
    return { ok: false, code: "CORRUPT_PDF", message: `Failed to remove pages from "${label}".` };
  }
}

export interface PageRotation {
  pageIndex: number;
  /** Clockwise rotation delta in degrees (multiples of 90). */
  deltaDegrees: number;
}

/** Rotates selected pages of a PDF by multiples of 90 degrees clockwise. */
export async function rotatePdfPages(
  bytes: Uint8Array,
  rotations: PageRotation[],
  limits: PdfLimits = {},
  label = "PDF",
): Promise<PdfOutputResult> {
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxPages = limits.maxPages ?? DEFAULT_MAX_PAGES;
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return { ok: false, code: "EMPTY_INPUT", message: `"${label}" is empty.` };
  }
  if (bytes.length > maxFileBytes) {
    return { ok: false, code: "FILE_TOO_LARGE", message: `"${label}" exceeds the per-file size limit.` };
  }
  if (!isPdfHeader(bytes)) {
    return { ok: false, code: "NOT_A_PDF", message: `"${label}" does not appear to be a valid PDF file.` };
  }
  let doc: PDFDocument;
  let totalPages: number;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
    totalPages = doc.getPageCount();
  } catch (err) {
    return classifyLoadError(err, label);
  }
  if (totalPages > maxPages) {
    return { ok: false, code: "TOO_MANY_PAGES", message: `PDF exceeds the ${maxPages}-page safety limit.` };
  }
  const pages = doc.getPages();
  for (const rot of rotations) {
    if (!Number.isInteger(rot.pageIndex) || rot.pageIndex < 0 || rot.pageIndex >= totalPages) {
      return { ok: false, code: "INVALID_PAGE_RANGE", message: `Invalid page index ${rot.pageIndex}.` };
    }
    const normalized = ((Math.round(rot.deltaDegrees) % 360) + 360) % 360;
    if (normalized % 90 !== 0) {
      return { ok: false, code: "INVALID_PAGE_RANGE", message: "Rotation must be a multiple of 90 degrees." };
    }
    if (normalized !== 0) {
      const page = pages[rot.pageIndex];
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + normalized) % 360));
    }
  }
  try {
    const output = await doc.save();
    return { ok: true, bytes: output, pageCount: totalPages, fileCount: 1 };
  } catch {
    return { ok: false, code: "CORRUPT_PDF", message: `Failed to rotate pages in "${label}".` };
  }
}

/** Reorders all pages of a PDF according to a 0-based index array. */
export async function reorderPdfPages(
  bytes: Uint8Array,
  order: number[],
  limits: PdfLimits = {},
  label = "PDF",
): Promise<PdfOutputResult> {
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxPages = limits.maxPages ?? DEFAULT_MAX_PAGES;
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return { ok: false, code: "EMPTY_INPUT", message: `"${label}" is empty.` };
  }
  if (bytes.length > maxFileBytes) {
    return { ok: false, code: "FILE_TOO_LARGE", message: `"${label}" exceeds the per-file size limit.` };
  }
  if (!isPdfHeader(bytes)) {
    return { ok: false, code: "NOT_A_PDF", message: `"${label}" does not appear to be a valid PDF file.` };
  }
  let source: PDFDocument;
  let totalPages: number;
  try {
    source = await PDFDocument.load(bytes, { updateMetadata: false });
    totalPages = source.getPageCount();
  } catch (err) {
    return classifyLoadError(err, label);
  }
  if (totalPages > maxPages) {
    return { ok: false, code: "TOO_MANY_PAGES", message: `PDF exceeds the ${maxPages}-page safety limit.` };
  }
  if (!Array.isArray(order) || order.length === 0 || order.length > maxPages) {
    return { ok: false, code: "INVALID_PAGE_RANGE", message: "Provide a valid page order." };
  }
  for (const idx of order) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= totalPages) {
      return { ok: false, code: "INVALID_PAGE_RANGE", message: `Page ${idx + 1} is out of bounds.` };
    }
  }
  try {
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(source, order);
    for (const page of copied) outDoc.addPage(page);
    const output = await outDoc.save();
    return { ok: true, bytes: output, pageCount: order.length, fileCount: 1 };
  } catch {
    return { ok: false, code: "CORRUPT_PDF", message: `Failed to reorder pages in "${label}".` };
  }
}

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-center"
  | "top-right"
  | "top-left";

export type PageNumberFormat = "n" | "n-of-total" | "page-n" | "page-n-of-total";

export interface PageNumberOptions {
  position?: PageNumberPosition;
  format?: PageNumberFormat;
  startNumber?: number;
  skipFirstPage?: boolean;
  fontSize?: number;
  margin?: number;
}

/** Stamps crisp vector page numbers onto PDF pages using Helvetica. */
export async function addPdfPageNumbers(
  bytes: Uint8Array,
  options: PageNumberOptions = {},
  limits: PdfLimits = {},
  label = "PDF",
): Promise<PdfOutputResult> {
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxPages = limits.maxPages ?? DEFAULT_MAX_PAGES;
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return { ok: false, code: "EMPTY_INPUT", message: `"${label}" is empty.` };
  }
  if (bytes.length > maxFileBytes) {
    return { ok: false, code: "FILE_TOO_LARGE", message: `"${label}" exceeds the per-file size limit.` };
  }
  if (!isPdfHeader(bytes)) {
    return { ok: false, code: "NOT_A_PDF", message: `"${label}" does not appear to be a valid PDF file.` };
  }
  let doc: PDFDocument;
  let totalPages: number;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
    totalPages = doc.getPageCount();
  } catch (err) {
    return classifyLoadError(err, label);
  }
  if (totalPages > maxPages) {
    return { ok: false, code: "TOO_MANY_PAGES", message: `PDF exceeds the ${maxPages}-page safety limit.` };
  }

  const position = options.position ?? "bottom-center";
  const format = options.format ?? "page-n-of-total";
  const startNumber =
    Number.isInteger(options.startNumber) && (options.startNumber as number) >= 0
      ? (options.startNumber as number)
      : 1;
  const skipFirst = Boolean(options.skipFirstPage);
  const fontSize = Math.max(8, Math.min(32, options.fontSize ?? 11));
  const margin = Math.max(12, Math.min(72, options.margin ?? 24));

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const displayTotal = startNumber + totalPages - 1;

  for (let i = 0; i < totalPages; i++) {
    if (skipFirst && i === 0) continue;
    const page = pages[i];
    const { width, height } = page.getSize();
    const num = startNumber + i;
    const text =
      format === "n"
        ? String(num)
        : format === "n-of-total"
          ? `${num} / ${displayTotal}`
          : format === "page-n"
            ? `Page ${num}`
            : `Page ${num} of ${displayTotal}`;
    const textW = font.widthOfTextAtSize(text, fontSize);
    const x = position.endsWith("left")
      ? margin
      : position.endsWith("right")
        ? Math.max(margin, width - margin - textW)
        : Math.max(margin, (width - textW) / 2);
    const y = position.startsWith("top")
      ? Math.max(margin, height - margin - fontSize)
      : margin;
    page.drawText(text, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.16, 0.16, 0.16),
    });
  }

  try {
    const output = await doc.save();
    return { ok: true, bytes: output, pageCount: totalPages, fileCount: 1 };
  } catch {
    return { ok: false, code: "CORRUPT_PDF", message: `Failed to add page numbers to "${label}".` };
  }
}

export interface LosslessOptimizeOptions {
  /** Use PDF object streams (FlateDecode) to compact object tables. Default: true. */
  useObjectStreams?: boolean;
  /** Optional: clear Producer/Creator/Author/Title/Subject/Keywords info fields. Default: false. */
  stripInfoMetadata?: boolean;
}

/**
 * Losslessly optimizes PDF structure using object streams while preserving
 * selectable text, hyperlinks, annotations, and vector sharpness.
 */
export async function optimizePdfLossless(
  bytes: Uint8Array,
  options: LosslessOptimizeOptions = {},
  limits: PdfLimits = {},
  label = "PDF",
): Promise<PdfOutputResult> {
  const maxFileBytes = limits.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;
  const maxPages = limits.maxPages ?? DEFAULT_MAX_PAGES;
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return { ok: false, code: "EMPTY_INPUT", message: `"${label}" is empty.` };
  }
  if (bytes.length > maxFileBytes) {
    return { ok: false, code: "FILE_TOO_LARGE", message: `"${label}" exceeds the per-file size limit.` };
  }
  if (!isPdfHeader(bytes)) {
    return { ok: false, code: "NOT_A_PDF", message: `"${label}" does not appear to be a valid PDF file.` };
  }
  let doc: PDFDocument;
  let totalPages: number;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
    totalPages = doc.getPageCount();
  } catch (err) {
    return classifyLoadError(err, label);
  }
  if (totalPages > maxPages) {
    return { ok: false, code: "TOO_MANY_PAGES", message: `PDF exceeds the ${maxPages}-page safety limit.` };
  }
  if (options.stripInfoMetadata) {
    doc.setTitle("");
    doc.setAuthor("");
    doc.setSubject("");
    doc.setKeywords([]);
    doc.setProducer("");
    doc.setCreator("");
  }
  try {
    const output = await doc.save({
      useObjectStreams: options.useObjectStreams ?? true,
      addDefaultPage: false,
      objectsPerTick: 100,
    });
    return { ok: true, bytes: output, pageCount: totalPages, fileCount: 1 };
  } catch {
    return { ok: false, code: "CORRUPT_PDF", message: `Failed to optimize "${label}".` };
  }
}
