import { EncryptedPDFError, PDFDocument } from "pdf-lib";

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
  | "INVALID_PAGE_RANGE";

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

export type PageRangeResult =
  | { ok: true; indices: number[] }
  | PdfFailure;

const DEFAULT_MAX_FILE_BYTES = 50 * 1024 * 1024;
const DEFAULT_MAX_TOTAL_BYTES = 100 * 1024 * 1024;
const DEFAULT_MAX_FILES = 50;
const DEFAULT_MAX_PAGES = 500;
const MAX_RANGE_SPEC_LENGTH = 2_000;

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

/**
 * Parses 1-based page range expressions such as "1-3, 5, 8-10" into
 * 0-based page indices (enforcing maxPages before allocating indices).
 */
export function parsePageRanges(
  spec: string,
  totalPages: number,
  maxPages: number = DEFAULT_MAX_PAGES,
): PageRangeResult {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    return {
      ok: false,
      code: "INVALID_PAGE_RANGE",
      message: "Document has no valid pages to select.",
    };
  }
  if (!Number.isInteger(maxPages) || maxPages < 1) {
    return {
      ok: false,
      code: "INVALID_PAGE_RANGE",
      message: "maxPages must be a positive integer.",
    };
  }
  if (typeof spec !== "string") {
    return {
      ok: false,
      code: "INVALID_PAGE_RANGE",
      message: 'Enter a page selection such as "1-3, 5".',
    };
  }
  const trimmed = spec.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: "INVALID_PAGE_RANGE",
      message: 'Enter a page selection such as "1-3, 5".',
    };
  }
  if (trimmed.length > MAX_RANGE_SPEC_LENGTH) {
    return {
      ok: false,
      code: "INVALID_PAGE_RANGE",
      message: `Page selection text is too long (max ${MAX_RANGE_SPEC_LENGTH.toLocaleString("en-US")} characters).`,
    };
  }

  const indices: number[] = [];
  const parts = trimmed.split(",");
  if (parts.length > maxPages) {
    return {
      ok: false,
      code: "TOO_MANY_PAGES",
      message: `Selected pages exceed the ${maxPages}-page safety limit.`,
    };
  }
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) {
      return {
        ok: false,
        code: "INVALID_PAGE_RANGE",
        message: `Empty entry found in "${spec}". Use commas like "1-3, 5".`,
      };
    }
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Number.parseInt(rangeMatch[1], 10);
      const end = Number.parseInt(rangeMatch[2], 10);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        return {
          ok: false,
          code: "INVALID_PAGE_RANGE",
          message: `Range "${part}" is out of bounds (document has ${totalPages} page${totalPages === 1 ? "" : "s"}).`,
        };
      }
      if (start > end) {
        return {
          ok: false,
          code: "INVALID_PAGE_RANGE",
          message: `Range "${part}" is reversed. Start page must be less than or equal to end page.`,
        };
      }
      const span = end - start + 1;
      if (indices.length + span > maxPages) {
        return {
          ok: false,
          code: "TOO_MANY_PAGES",
          message: `Selected pages exceed the ${maxPages}-page safety limit.`,
        };
      }
      for (let p = start; p <= end; p++) {
        indices.push(p - 1);
      }
      continue;
    }

    if (/^\d+$/.test(part)) {
      const page = Number.parseInt(part, 10);
      if (page < 1 || page > totalPages) {
        return {
          ok: false,
          code: "INVALID_PAGE_RANGE",
          message: `Page ${page} is out of bounds (document has ${totalPages} page${totalPages === 1 ? "" : "s"}).`,
        };
      }
      if (indices.length + 1 > maxPages) {
        return {
          ok: false,
          code: "TOO_MANY_PAGES",
          message: `Selected pages exceed the ${maxPages}-page safety limit.`,
        };
      }
      indices.push(page - 1);
      continue;
    }

    return {
      ok: false,
      code: "INVALID_PAGE_RANGE",
      message: `Invalid page token "${part}". Use numbers and hyphens like "1-3, 5".`,
    };
  }

  return { ok: true, indices };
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
