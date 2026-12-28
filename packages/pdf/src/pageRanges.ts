export type PageRangeErrorCode = "INVALID_PAGE_RANGE" | "TOO_MANY_PAGES";

export type PageRangeResult =
  | { ok: true; indices: number[] }
  | { ok: false; code: PageRangeErrorCode; message: string };

const DEFAULT_MAX_PAGES = 500;
const MAX_RANGE_SPEC_LENGTH = 2_000;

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
