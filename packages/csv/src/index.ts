export type CsvDelimiter = "," | ";" | "\t" | "|";

export interface CsvParseOptions {
  /** Field delimiter. Default: ",". */
  delimiter?: CsvDelimiter;
  /** Treat first row as header names for csvToJson. Default: true. */
  hasHeader?: boolean;
  /** Skip completely empty lines between records. Default: true. */
  skipEmptyLines?: boolean;
  /** Maximum input length in UTF-16 code units. Default: 2_000_000. */
  maxLength?: number;
  /** Maximum parsed data rows. Default: 50_000. */
  maxRows?: number;
  /** Maximum columns allowed per row. Default: 500. */
  maxColumns?: number;
}

export interface CsvToJsonOptions extends CsvParseOptions {
  /** JSON indentation spaces (0–8). Default: 2. */
  indent?: number;
}

export interface CsvSerializeOptions {
  /** Output delimiter. Default: ",". */
  delimiter?: CsvDelimiter;
  /** Include header row when serializing objects. Default: true. */
  includeHeader?: boolean;
  /** Prefix risky formula cells (=, +, -, @, tab, CR) with a single quote ('). */
  neutralizeFormulas?: boolean;
  /** Row separator. Default: "\n". */
  lineEnding?: "\n" | "\r\n";
}

export type CsvWarningCode =
  | "BOM_STRIPPED"
  | "ROW_LENGTH_MISMATCH"
  | "DUPLICATE_HEADER"
  | "FORMULA_RISK";

export interface CsvWarning {
  code: CsvWarningCode;
  message: string;
  row?: number;
  column?: number;
}

export interface CsvError {
  code:
    | "INVALID_TYPE"
    | "MAX_LENGTH_EXCEEDED"
    | "MAX_ROWS_EXCEEDED"
    | "MAX_COLUMNS_EXCEEDED"
    | "UNCLOSED_QUOTE"
    | "UNEXPECTED_QUOTE";
  message: string;
  line: number;
  column: number;
}

export interface CsvStats {
  bytes: number;
  rows: number;
  columns: number;
  formulaRisks: number;
}

export type CsvParseResult =
  | {
      ok: true;
      rows: string[][];
      headers: string[];
      stats: CsvStats;
      warnings: CsvWarning[];
    }
  | { ok: false; error: CsvError };

export type CsvTransformResult =
  | {
      ok: true;
      output: string;
      stats: CsvStats;
      warnings: CsvWarning[];
      neutralizedCount?: number;
    }
  | { ok: false; error: CsvError };

const DEFAULT_MAX_LENGTH = 2_000_000;
const DEFAULT_MAX_ROWS = 50_000;
const DEFAULT_MAX_COLUMNS = 500;
const PLAIN_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

/** Returns true if a cell could be interpreted as a spreadsheet formula. */
export function isFormulaRisk(value: string): boolean {
  if (!value) return false;
  const first = value[0];
  if (
    first !== "=" &&
    first !== "+" &&
    first !== "-" &&
    first !== "@" &&
    first !== "\t" &&
    first !== "\r"
  ) {
    return false;
  }
  // Allow plain negative/positive numeric values like -42 or -3.14.
  if ((first === "-" || first === "+") && PLAIN_NUMBER.test(value.trim())) {
    return false;
  }
  return true;
}

function makeHeaders(firstRow: string[]): {
  headers: string[];
  warnings: CsvWarning[];
} {
  const counts = new Map<string, number>();
  const warnings: CsvWarning[] = [];
  const headers = firstRow.map((raw, idx) => {
    const base = raw.trim() || `column_${idx + 1}`;
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    if (seen === 0) return base;
    const unique = `${base}_${seen + 1}`;
    warnings.push({
      code: "DUPLICATE_HEADER",
      row: 1,
      column: idx + 1,
      message: `Duplicate header "${base}" renamed to "${unique}".`,
    });
    return unique;
  });
  return { headers, warnings };
}

/** Parses strict RFC 4180 CSV into rows with safety and integrity warnings. */
export function parseCsv(
  input: string,
  options: CsvParseOptions = {},
): CsvParseResult {
  if (typeof input !== "string") {
    return {
      ok: false,
      error: {
        code: "INVALID_TYPE",
        message: "Expected a string input.",
        line: 1,
        column: 1,
      },
    };
  }

  const delimiter = options.delimiter ?? ",";
  const hasHeader = options.hasHeader ?? true;
  const skipEmptyLines = options.skipEmptyLines ?? true;
  const maxLength = options.maxLength ?? DEFAULT_MAX_LENGTH;
  const maxRows = options.maxRows ?? DEFAULT_MAX_ROWS;
  const maxColumns = options.maxColumns ?? DEFAULT_MAX_COLUMNS;

  if (input.length > maxLength) {
    return {
      ok: false,
      error: {
        code: "MAX_LENGTH_EXCEEDED",
        message: `Input exceeds maximum length of ${maxLength.toLocaleString("en-US")} characters.`,
        line: 1,
        column: 1,
      },
    };
  }

  const warnings: CsvWarning[] = [];
  let text = input;
  if (text.startsWith("\uFEFF")) {
    text = text.slice(1);
    warnings.push({
      code: "BOM_STRIPPED",
      row: 1,
      column: 1,
      message: "Leading UTF-8 BOM was removed before parsing.",
    });
  }

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldStarted = false;
  let quoteStartLine = 1;
  let quoteStartCol = 1;
  let line = 1;
  let col = 1;
  let maxColSeen = 0;

  const pushRow = (): CsvError | null => {
    const isEmpty = row.length === 1 && row[0] === "" && !fieldStarted;
    if (skipEmptyLines && isEmpty) {
      row = [];
      field = "";
      fieldStarted = false;
      return null;
    }
    if (rows.length >= maxRows) {
      return {
        code: "MAX_ROWS_EXCEEDED",
        message: `CSV exceeds maximum of ${maxRows.toLocaleString("en-US")} rows.`,
        line,
        column: col,
      };
    }
    if (row.length > maxColSeen) maxColSeen = row.length;
    rows.push(row);
    row = [];
    field = "";
    fieldStarted = false;
    return null;
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
          col += 2;
        } else {
          inQuotes = false;
          col++;
        }
      } else if (ch === "\r") {
        field += "\r";
        if (text[i + 1] === "\n") {
          field += "\n";
          i++;
        }
        line++;
        col = 1;
      } else if (ch === "\n") {
        field += "\n";
        line++;
        col = 1;
      } else {
        field += ch;
        col++;
      }
      continue;
    }

    if (ch === '"') {
      if (field.length > 0 || fieldStarted) {
        return {
          ok: false,
          error: {
            code: "UNEXPECTED_QUOTE",
            message:
              'Unexpected quote inside an unquoted field. Wrap the field in double quotes and escape quotes as "".',
            line,
            column: col,
          },
        };
      }
      inQuotes = true;
      fieldStarted = true;
      quoteStartLine = line;
      quoteStartCol = col;
      col++;
      continue;
    }

    if (ch === delimiter) {
      if (row.length + 1 >= maxColumns) {
        return {
          ok: false,
          error: {
            code: "MAX_COLUMNS_EXCEEDED",
            message: `CSV exceeds maximum of ${maxColumns.toLocaleString("en-US")} columns.`,
            line,
            column: col,
          },
        };
      }
      row.push(field);
      field = "";
      fieldStarted = false;
      col++;
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      const err = pushRow();
      if (err) return { ok: false, error: err };
      line++;
      col = 1;
      continue;
    }

    field += ch;
    fieldStarted = true;
    col++;
  }

  if (inQuotes) {
    return {
      ok: false,
      error: {
        code: "UNCLOSED_QUOTE",
        message: "Unclosed double-quoted field.",
        line: quoteStartLine,
        column: quoteStartCol,
      },
    };
  }

  if (field.length > 0 || row.length > 0 || fieldStarted) {
    row.push(field);
    const err = pushRow();
    if (err) return { ok: false, error: err };
  }

  let formulaRisks = 0;
  const expectedCols = rows[0]?.length ?? 0;
  for (let r = 0; r < rows.length; r++) {
    const current = rows[r];
    if (expectedCols > 0 && current.length !== expectedCols) {
      warnings.push({
        code: "ROW_LENGTH_MISMATCH",
        row: r + 1,
        message: `Row ${r + 1} has ${current.length} column(s), expected ${expectedCols}.`,
      });
    }
    for (let c = 0; c < current.length; c++) {
      if (isFormulaRisk(current[c])) {
        formulaRisks++;
        if (warnings.length < 25) {
          warnings.push({
            code: "FORMULA_RISK",
            row: r + 1,
            column: c + 1,
            message: `Row ${r + 1}, Column ${c + 1} starts with a potential spreadsheet formula prefix.`,
          });
        }
      }
    }
  }

  let headers: string[] = [];
  if (hasHeader && rows.length > 0) {
    const headerInfo = makeHeaders(rows[0]);
    headers = headerInfo.headers;
    warnings.push(...headerInfo.warnings);
  }

  return {
    ok: true,
    rows,
    headers,
    stats: {
      bytes: new TextEncoder().encode(input).length,
      rows: hasHeader && rows.length > 0 ? rows.length - 1 : rows.length,
      columns: maxColSeen,
      formulaRisks,
    },
    warnings,
  };
}

/** Converts RFC 4180 CSV into formatted JSON while preserving cell strings losslessly. */
export function csvToJson(
  input: string,
  options: CsvToJsonOptions = {},
): CsvTransformResult {
  const indent = options.indent ?? 2;
  if (!Number.isInteger(indent) || indent < 0 || indent > 8) {
    throw new RangeError("indent must be an integer from 0 to 8");
  }
  const hasHeader = options.hasHeader ?? true;
  const parsed = parseCsv(input, options);
  if (!parsed.ok) return parsed;

  if (parsed.rows.length === 0) {
    return {
      ok: true,
      output: "[]",
      stats: parsed.stats,
      warnings: parsed.warnings,
    };
  }

  let data: unknown;
  if (hasHeader) {
    const headers = parsed.headers;
    data = parsed.rows.slice(1).map((row) => {
      const obj: Record<string, string> = {};
      for (let i = 0; i < headers.length; i++) {
        obj[headers[i]] = row[i] ?? "";
      }
      for (let i = headers.length; i < row.length; i++) {
        obj[`extra_${i + 1}`] = row[i];
      }
      return obj;
    });
  } else {
    data = parsed.rows;
  }

  return {
    ok: true,
    output: JSON.stringify(data, null, indent),
    stats: parsed.stats,
    warnings: parsed.warnings,
  };
}

function escapeCsvCell(
  value: string,
  delimiter: CsvDelimiter,
  neutralizeFormulas: boolean,
): { cell: string; neutralized: boolean; risky: boolean } {
  const risky = isFormulaRisk(value);
  let out = value;
  let neutralized = false;
  if (neutralizeFormulas && risky) {
    out = `'${out}`;
    neutralized = true;
  }
  const needsQuotes =
    out.includes(delimiter) ||
    out.includes('"') ||
    out.includes("\n") ||
    out.includes("\r");
  if (needsQuotes) {
    out = `"${out.replace(/"/g, '""')}"`;
  }
  return { cell: out, neutralized, risky };
}

/**
 * Serializes rows (array of string arrays or array of string-keyed objects)
 * into RFC 4180 CSV with optional spreadsheet formula neutralization.
 */
export function jsonRowsToCsv(
  input: Array<Record<string, string> | string[]>,
  options: CsvSerializeOptions = {},
): CsvTransformResult {
  if (!Array.isArray(input)) {
    return {
      ok: false,
      error: {
        code: "INVALID_TYPE",
        message: "Expected an array of objects or arrays.",
        line: 1,
        column: 1,
      },
    };
  }
  const delimiter = options.delimiter ?? ",";
  const includeHeader = options.includeHeader ?? true;
  const neutralizeFormulas = options.neutralizeFormulas ?? false;
  const lineEnding = options.lineEnding ?? "\n";

  if (input.length === 0) {
    return {
      ok: true,
      output: "",
      stats: { bytes: 0, rows: 0, columns: 0, formulaRisks: 0 },
      warnings: [],
      neutralizedCount: 0,
    };
  }

  const lines: string[] = [];
  const warnings: CsvWarning[] = [];
  let formulaRisks = 0;
  let neutralizedCount = 0;
  let columns = 0;

  if (Array.isArray(input[0])) {
    for (let r = 0; r < input.length; r++) {
      const rowArr = input[r];
      if (!Array.isArray(rowArr)) {
        return {
          ok: false,
          error: {
            code: "INVALID_TYPE",
            message: `Row ${r + 1} must be an array when using array-of-arrays mode.`,
            line: r + 1,
            column: 1,
          },
        };
      }
      if (rowArr.length > columns) columns = rowArr.length;
      const cells = rowArr.map((raw, c) => {
        const res = escapeCsvCell(String(raw ?? ""), delimiter, neutralizeFormulas);
        if (res.risky) {
          formulaRisks++;
          if (warnings.length < 25) {
            warnings.push({
              code: "FORMULA_RISK",
              row: r + 1,
              column: c + 1,
              message: `Row ${r + 1}, Column ${c + 1} starts with a potential spreadsheet formula prefix.`,
            });
          }
        }
        if (res.neutralized) neutralizedCount++;
        return res.cell;
      });
      lines.push(cells.join(delimiter));
    }
  } else {
    const headerSet = new Set<string>();
    for (const item of input) {
      if (item && typeof item === "object" && !Array.isArray(item)) {
        for (const key of Object.keys(item)) headerSet.add(key);
      } else {
        return {
          ok: false,
          error: {
            code: "INVALID_TYPE",
            message: "All rows must be plain objects with key-value fields.",
            line: 1,
            column: 1,
          },
        };
      }
    }
    const headers = Array.from(headerSet);
    columns = headers.length;
    if (includeHeader) {
      lines.push(
        headers
          .map((h) => escapeCsvCell(h, delimiter, neutralizeFormulas).cell)
          .join(delimiter),
      );
    }
    for (let r = 0; r < input.length; r++) {
      const rec = input[r] as Record<string, string>;
      const cells = headers.map((h, c) => {
        const raw = Object.prototype.hasOwnProperty.call(rec, h)
          ? String(rec[h] ?? "")
          : "";
        const res = escapeCsvCell(raw, delimiter, neutralizeFormulas);
        if (res.risky) {
          formulaRisks++;
          if (warnings.length < 25) {
            warnings.push({
              code: "FORMULA_RISK",
              row: r + 1,
              column: c + 1,
              message: `Row ${r + 1}, Column ${c + 1} starts with a potential spreadsheet formula prefix.`,
            });
          }
        }
        if (res.neutralized) neutralizedCount++;
        return res.cell;
      });
      lines.push(cells.join(delimiter));
    }
  }

  const output = lines.join(lineEnding);
  return {
    ok: true,
    output,
    stats: {
      bytes: new TextEncoder().encode(output).length,
      rows: input.length,
      columns,
      formulaRisks,
    },
    warnings,
    neutralizedCount,
  };
}
