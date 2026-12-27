export interface TextStats {
  words: number;
  characters: number;
  codePoints: number;
  bytes: number;
  lines: number;
  nonSpace: number;
}

export interface TextCleanupOptions {
  /** Normalize CRLF, CR, U+2028, and U+2029 to LF (\n). Default: true. */
  normalizeLineEndings?: boolean;
  /** Trim leading and trailing spaces/tabs from each line. Default: true. */
  trimLines?: boolean;
  /** Collapse consecutive spaces/tabs inside each line to a single space. Default: false. */
  collapseSpaces?: boolean;
  /** Collapse 2 or more consecutive blank lines into one blank line. Default: true. */
  collapseBlankLines?: boolean;
  /** Remove all empty or whitespace-only lines. Default: false. */
  removeEmptyLines?: boolean;
  /** Remove duplicate lines while preserving the first occurrence. Default: false. */
  deduplicateLines?: boolean;
  /** Compare duplicates case-sensitively when deduplicating. Default: true. */
  caseSensitive?: boolean;
  /** Optional deterministic line sorting. Default: "none". */
  sortLines?: "none" | "asc" | "desc";
  /** Trim leading and trailing whitespace around the entire document. Default: true. */
  trimOuter?: boolean;
}

export interface TextCleanupStats {
  inputLines: number;
  outputLines: number;
  removedLines: number;
  removedDuplicates: number;
  changed: boolean;
}

export interface TextCleanupResult {
  output: string;
  stats: TextCleanupStats;
}

export interface LineDiffOptions {
  /** Ignore case differences when comparing lines. Default: false. */
  ignoreCase?: boolean;
  /** Trim leading/trailing spaces and tabs when comparing lines. Default: false. */
  ignoreWhitespace?: boolean;
  /** Maximum lines allowed per input side to bound runtime and memory. Default: 5000. */
  maxLines?: number;
}

export type DiffLineType = "equal" | "added" | "removed";

export interface DiffLine {
  type: DiffLineType;
  text: string;
  oldLine?: number;
  newLine?: number;
}

export interface LineDiffStats {
  added: number;
  removed: number;
  unchanged: number;
  totalLines: number;
}

export type LineDiffResult =
  | { ok: true; lines: DiffLine[]; stats: LineDiffStats; unified: string }
  | { ok: false; error: string };

/** Counts extended grapheme clusters without normalizing line endings. */
export function countText(input: string, locale = "en"): TextStats {
  if (typeof input !== "string") throw new TypeError("Expected a string");
  const result = {
    words: 0,
    characters: 0,
    codePoints: 0,
    bytes: new TextEncoder().encode(input).length,
    lines: input ? 1 : 0,
    nonSpace: 0,
  };
  for (const part of new Intl.Segmenter(locale, {
    granularity: "word",
  }).segment(input)) {
    if (part.isWordLike) result.words++;
  }
  for (const { segment } of new Intl.Segmenter(locale).segment(input)) {
    result.characters++;
    if (!/^\s+$/u.test(segment)) result.nonSpace++;
    if (/^[\r\n\u2028\u2029]/u.test(segment)) result.lines++;
    result.codePoints += Array.from(segment).length;
  }
  return result;
}

function splitLines(text: string): string[] {
  return text === "" ? [] : text.split("\n");
}

function normalizeEol(text: string): string {
  return text.replace(/\r\n|\r|\u2028|\u2029/g, "\n");
}

/** Cleans up text using configurable, composable pure transformations. */
export function cleanupText(
  input: string,
  options: TextCleanupOptions = {},
): TextCleanupResult {
  if (typeof input !== "string") throw new TypeError("Expected a string");
  const {
    normalizeLineEndings = true,
    trimLines = true,
    collapseSpaces = false,
    collapseBlankLines = true,
    removeEmptyLines = false,
    deduplicateLines = false,
    caseSensitive = true,
    sortLines = "none",
    trimOuter = true,
  } = options;

  const working = normalizeLineEndings ? normalizeEol(input) : input;
  const inputLines = splitLines(working).length;
  let lines = working === "" ? [] : working.split("\n");

  if (trimLines) {
    lines = lines.map((line) => line.replace(/^[ \t]+|[ \t]+$/g, ""));
  }

  if (collapseSpaces) {
    lines = lines.map((line) => {
      if (trimLines) {
        return line.replace(/[ \t]{2,}/g, " ");
      }
      const match = line.match(/^([ \t]*)(.*)$/s);
      if (!match) return line;
      return match[1] + match[2].replace(/[ \t]{2,}/g, " ");
    });
  }

  let removedDuplicates = 0;
  if (deduplicateLines) {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const line of lines) {
      const key = caseSensitive ? line : line.toLowerCase();
      // Preserve intentional blank lines unless removeEmptyLines is also enabled.
      if (line === "" && !removeEmptyLines) {
        unique.push(line);
        continue;
      }
      if (seen.has(key)) {
        removedDuplicates++;
      } else {
        seen.add(key);
        unique.push(line);
      }
    }
    lines = unique;
  }

  if (removeEmptyLines) {
    lines = lines.filter((line) => line.trim().length > 0);
  } else if (collapseBlankLines) {
    const collapsed: string[] = [];
    let blankRun = 0;
    for (const line of lines) {
      if (line.trim().length === 0) {
        blankRun++;
        if (blankRun <= 1) collapsed.push("");
      } else {
        blankRun = 0;
        collapsed.push(line);
      }
    }
    lines = collapsed;
  }

  if (sortLines === "asc" || sortLines === "desc") {
    const factor = sortLines === "asc" ? 1 : -1;
    lines = [...lines].sort((a, b) => {
      if (a < b) return -1 * factor;
      if (a > b) return 1 * factor;
      return 0;
    });
  }

  let output = lines.join("\n");
  if (trimOuter) {
    output = output.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, "").trim();
  }

  const outputLines = splitLines(output).length;
  return {
    output,
    stats: {
      inputLines,
      outputLines,
      removedLines: Math.max(0, inputLines - outputLines),
      removedDuplicates,
      changed: output !== input,
    },
  };
}

function normalizeForCompare(
  line: string,
  ignoreCase: boolean,
  ignoreWhitespace: boolean,
): string {
  let result = ignoreWhitespace ? line.replace(/^[ \t]+|[ \t]+$/g, "") : line;
  if (ignoreCase) result = result.toLowerCase();
  return result;
}

/**
 * Computes a deterministic line-by-line diff with Myers/LCS bounds.
 * Normalizes line endings (CRLF/CR -> LF) before comparing.
 */
export function diffLines(
  original: string,
  modified: string,
  options: LineDiffOptions = {},
): LineDiffResult {
  if (typeof original !== "string" || typeof modified !== "string") {
    throw new TypeError("Expected string inputs");
  }
  const ignoreCase = Boolean(options.ignoreCase);
  const ignoreWhitespace = Boolean(options.ignoreWhitespace);
  const maxLines = options.maxLines ?? 5000;
  if (!Number.isInteger(maxLines) || maxLines < 1) {
    throw new RangeError("maxLines must be a positive integer");
  }

  const aLines = splitLines(normalizeEol(original));
  const bLines = splitLines(normalizeEol(modified));
  if (aLines.length > maxLines || bLines.length > maxLines) {
    return {
      ok: false,
      error: `Input exceeds maximum of ${maxLines.toLocaleString("en-US")} lines per side.`,
    };
  }

  const aNorm = aLines.map((l) =>
    normalizeForCompare(l, ignoreCase, ignoreWhitespace),
  );
  const bNorm = bLines.map((l) =>
    normalizeForCompare(l, ignoreCase, ignoreWhitespace),
  );

  // Trim common prefix and suffix to keep DP matrix minimal for real-world edits.
  let prefix = 0;
  while (
    prefix < aNorm.length &&
    prefix < bNorm.length &&
    aNorm[prefix] === bNorm[prefix]
  ) {
    prefix++;
  }

  let aEnd = aNorm.length;
  let bEnd = bNorm.length;
  while (
    aEnd > prefix &&
    bEnd > prefix &&
    aNorm[aEnd - 1] === bNorm[bEnd - 1]
  ) {
    aEnd--;
    bEnd--;
  }

  const midA = aEnd - prefix;
  const midB = bEnd - prefix;
  if (midA * midB > 4_000_000) {
    return {
      ok: false,
      error:
        "Texts differ too broadly to compute a full line diff in this browser tab. Try comparing smaller sections.",
    };
  }

  const lines: DiffLine[] = [];
  for (let i = 0; i < prefix; i++) {
    lines.push({
      type: "equal",
      text: aLines[i],
      oldLine: i + 1,
      newLine: i + 1,
    });
  }

  // Standard LCS table on the differing middle slice only.
  const stride = midB + 1;
  const dp = new Uint32Array((midA + 1) * stride);
  for (let i = midA - 1; i >= 0; i--) {
    const row = i * stride;
    const nextRow = (i + 1) * stride;
    const aVal = aNorm[prefix + i];
    for (let j = midB - 1; j >= 0; j--) {
      if (aVal === bNorm[prefix + j]) {
        dp[row + j] = dp[nextRow + j + 1] + 1;
      } else {
        const down = dp[nextRow + j];
        const right = dp[row + j + 1];
        dp[row + j] = down >= right ? down : right;
      }
    }
  }

  let i = 0;
  let j = 0;
  while (i < midA && j < midB) {
    if (aNorm[prefix + i] === bNorm[prefix + j]) {
      lines.push({
        type: "equal",
        text: aLines[prefix + i],
        oldLine: prefix + i + 1,
        newLine: prefix + j + 1,
      });
      i++;
      j++;
    } else if (dp[(i + 1) * stride + j] >= dp[i * stride + j + 1]) {
      lines.push({
        type: "removed",
        text: aLines[prefix + i],
        oldLine: prefix + i + 1,
      });
      i++;
    } else {
      lines.push({
        type: "added",
        text: bLines[prefix + j],
        newLine: prefix + j + 1,
      });
      j++;
    }
  }
  while (i < midA) {
    lines.push({
      type: "removed",
      text: aLines[prefix + i],
      oldLine: prefix + i + 1,
    });
    i++;
  }
  while (j < midB) {
    lines.push({
      type: "added",
      text: bLines[prefix + j],
      newLine: prefix + j + 1,
    });
    j++;
  }

  for (let k = 0; k < aLines.length - aEnd; k++) {
    lines.push({
      type: "equal",
      text: aLines[aEnd + k],
      oldLine: aEnd + k + 1,
      newLine: bEnd + k + 1,
    });
  }

  let added = 0;
  let removed = 0;
  let unchanged = 0;
  for (const entry of lines) {
    if (entry.type === "added") added++;
    else if (entry.type === "removed") removed++;
    else unchanged++;
  }

  const unified = lines
    .map((entry) => {
      const marker =
        entry.type === "added" ? "+" : entry.type === "removed" ? "-" : " ";
      return `${marker} ${entry.text}`;
    })
    .join("\n");

  return {
    ok: true,
    lines,
    stats: {
      added,
      removed,
      unchanged,
      totalLines: lines.length,
    },
    unified,
  };
}
