export interface JsonOptions {
  /** Maximum input length in UTF-16 code units. Default: 2_000_000. */
  maxLength?: number;
  /** Maximum container nesting depth. Default: 256. */
  maxDepth?: number;
}

export interface FormatOptions extends JsonOptions {
  /** Number of spaces (0–8) or "\t". Default: 2. */
  indent?: number | "\t";
  /** Sort object keys lexicographically (stable for duplicate keys). */
  sortKeys?: boolean;
  /** Append a trailing LF newline when output is non-empty. */
  trailingNewline?: boolean;
}

export type JsonErrorCode =
  | "INVALID_TYPE"
  | "EMPTY_INPUT"
  | "BOM_NOT_ALLOWED"
  | "MAX_LENGTH_EXCEEDED"
  | "MAX_DEPTH_EXCEEDED"
  | "UNEXPECTED_CHARACTER"
  | "UNEXPECTED_EOF"
  | "TRAILING_DATA"
  | "TRAILING_COMMA"
  | "UNTERMINATED_STRING"
  | "INVALID_ESCAPE"
  | "INVALID_UNICODE_ESCAPE"
  | "UNESCAPED_CONTROL_CHAR"
  | "INVALID_NUMBER"
  | "INVALID_LITERAL"
  | "EXPECTED_KEY"
  | "EXPECTED_COLON"
  | "EXPECTED_COMMA_OR_END";

export interface JsonError {
  code: JsonErrorCode;
  message: string;
  line: number;
  column: number;
  offset: number;
  excerpt: string;
}

export interface JsonWarning {
  code: "DUPLICATE_KEY";
  message: string;
  key: string;
  line: number;
  column: number;
  offset: number;
}

export interface JsonStats {
  bytes: number;
  maxDepth: number;
  objects: number;
  arrays: number;
  keys: number;
  strings: number;
  numbers: number;
  booleans: number;
  nulls: number;
  largeNumbers: number;
}

export interface JsonObjectEntry {
  key: JsonStringNode;
  value: JsonNode;
}

export interface JsonObjectNode {
  type: "object";
  entries: JsonObjectEntry[];
}

export interface JsonArrayNode {
  type: "array";
  items: JsonNode[];
}

export interface JsonStringNode {
  type: "string";
  value: string;
  raw: string;
}

export interface JsonNumberNode {
  type: "number";
  raw: string;
  precisionRisk: boolean;
}

export interface JsonBooleanNode {
  type: "boolean";
  value: boolean;
}

export interface JsonNullNode {
  type: "null";
}

export type JsonNode =
  | JsonObjectNode
  | JsonArrayNode
  | JsonStringNode
  | JsonNumberNode
  | JsonBooleanNode
  | JsonNullNode;

export type JsonParseResult =
  | { ok: true; value: JsonNode; stats: JsonStats; warnings: JsonWarning[] }
  | { ok: false; error: JsonError };

export type JsonValidationResult =
  | { ok: true; stats: JsonStats; warnings: JsonWarning[] }
  | { ok: false; error: JsonError };

export type JsonTransformResult =
  | { ok: true; output: string; stats: JsonStats; warnings: JsonWarning[] }
  | { ok: false; error: JsonError };

const DEFAULT_MAX_LENGTH = 2_000_000;
const DEFAULT_MAX_DEPTH = 256;
const MIN_SAFE_BIGINT = BigInt(Number.MIN_SAFE_INTEGER);
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const INTEGER_PATTERN = /^-?(?:0|[1-9]\d*)$/;

function isHexDigit(code: number): boolean {
  return (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x46) ||
    (code >= 0x61 && code <= 0x66)
  );
}

function isWhitespace(code: number): boolean {
  return code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d;
}

function isDigit(code: number): boolean {
  return code >= 0x30 && code <= 0x39;
}

function formatExcerpt(input: string, line: number, column: number): string {
  const lines = input.split(/\r\n|\r|\n/);
  const target = lines[line - 1] ?? "";
  const maxWidth = 72;
  let start = 0;
  if (column > 52 && target.length > maxWidth) {
    start = Math.min(column - 36, target.length - maxWidth);
  }
  const slice = target.slice(start, start + maxWidth);
  const caretCol = Math.max(0, Math.min(slice.length, column - 1 - start));
  const prefix = start > 0 ? "…" : "";
  const suffix = start + maxWidth < target.length ? "…" : "";
  return `${prefix}${slice}${suffix}\n${" ".repeat(prefix.length + caretCol)}^`;
}

function isPrecisionLossRisk(raw: string): boolean {
  if (INTEGER_PATTERN.test(raw)) {
    const big = BigInt(raw);
    return big < MIN_SAFE_BIGINT || big > MAX_SAFE_BIGINT;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) return true;
  const match = raw.match(/^-?(\d+)(?:\.(\d+))?(?:[eE][+-]?\d+)?$/);
  if (!match) return true;
  const sig = `${match[1]}${match[2] ?? ""}`.replace(/^0+/, "").replace(/0+$/, "");
  if (sig.length === 0) return false;
  if (num === 0) return true; // Underflow to 0 for non-zero value.
  return sig.length > 15;
}

class ParseFailure extends Error {
  constructor(
    public readonly code: JsonErrorCode,
    message: string,
    public readonly offset: number,
    public readonly line: number,
    public readonly column: number,
  ) {
    super(message);
  }
}

class StrictJsonParser {
  private pos = 0;
  private line = 1;
  private column = 1;
  private readonly len: number;
  private readonly maxDepth: number;
  public readonly warnings: JsonWarning[] = [];
  public readonly stats: JsonStats;

  constructor(
    private readonly input: string,
    maxDepth: number,
  ) {
    this.len = input.length;
    this.maxDepth = maxDepth;
    this.stats = {
      bytes: new TextEncoder().encode(input).length,
      maxDepth: 0,
      objects: 0,
      arrays: 0,
      keys: 0,
      strings: 0,
      numbers: 0,
      booleans: 0,
      nulls: 0,
      largeNumbers: 0,
    };
  }

  private fail(
    code: JsonErrorCode,
    message: string,
    offset = this.pos,
    line = this.line,
    column = this.column,
  ): never {
    throw new ParseFailure(code, message, offset, line, column);
  }

  private advance(): number {
    const ch = this.input.charCodeAt(this.pos++);
    if (ch === 0x0d) {
      if (this.pos < this.len && this.input.charCodeAt(this.pos) === 0x0a) {
        this.pos++;
      }
      this.line++;
      this.column = 1;
      return 0x0a;
    }
    if (ch === 0x0a) {
      this.line++;
      this.column = 1;
      return ch;
    }
    this.column++;
    return ch;
  }

  private skipWhitespace(): void {
    while (this.pos < this.len && isWhitespace(this.input.charCodeAt(this.pos))) {
      this.advance();
    }
  }

  public parse(): JsonNode {
    this.skipWhitespace();
    if (this.pos >= this.len) {
      this.fail("EMPTY_INPUT", "Input is empty. Provide a valid JSON value.");
    }
    if (this.input.charCodeAt(this.pos) === 0xfeff) {
      this.fail(
        "BOM_NOT_ALLOWED",
        "Unexpected UTF-8 BOM at start of input. RFC 8259 JSON must not begin with a BOM.",
      );
    }
    const root = this.parseValue(0);
    this.skipWhitespace();
    if (this.pos < this.len) {
      const ch = this.input[this.pos];
      this.fail(
        "TRAILING_DATA",
        `Unexpected character '${ch}' after the end of the JSON value.`,
      );
    }
    return root;
  }

  private parseValue(depth: number): JsonNode {
    this.skipWhitespace();
    if (this.pos >= this.len) {
      this.fail("UNEXPECTED_EOF", "Unexpected end of JSON input.");
    }
    const ch = this.input.charCodeAt(this.pos);
    switch (ch) {
      case 0x7b: // {
        return this.parseObject(depth + 1);
      case 0x5b: // [
        return this.parseArray(depth + 1);
      case 0x22: // "
        return this.parseString(true);
      case 0x74: // t
        return this.parseLiteral("true", { type: "boolean", value: true });
      case 0x66: // f
        return this.parseLiteral("false", { type: "boolean", value: false });
      case 0x6e: // n
        return this.parseLiteral("null", { type: "null" });
      default:
        if (ch === 0x2d || isDigit(ch)) {
          return this.parseNumber();
        }
        this.fail(
          "UNEXPECTED_CHARACTER",
          this.describeUnexpectedChar(this.input.charAt(this.pos)),
        );
    }
  }

  private describeUnexpectedChar(ch: string): string {
    if (ch === "'") {
      return "Single quotes are not valid in JSON. Use double quotes (\").";
    }
    if (ch === "/") {
      return "Comments are not allowed in strict RFC 8259 JSON.";
    }
    if (ch === "+") {
      return "Leading '+' is not allowed on JSON numbers.";
    }
    if (ch === ".") {
      return "Numbers must have a leading digit before '.' (for example, 0.5).";
    }
    return `Unexpected character '${ch}' while parsing JSON value.`;
  }

  private parseObject(depth: number): JsonObjectNode {
    if (depth > this.maxDepth) {
      this.fail(
        "MAX_DEPTH_EXCEEDED",
        `Maximum nesting depth of ${this.maxDepth} exceeded.`,
      );
    }
    if (depth > this.stats.maxDepth) this.stats.maxDepth = depth;
    this.stats.objects++;
    this.advance(); // {
    const entries: JsonObjectEntry[] = [];
    const seen = new Set<string>();
    this.skipWhitespace();
    if (this.pos < this.len && this.input.charCodeAt(this.pos) === 0x7d) {
      this.advance();
      return { type: "object", entries };
    }
    while (true) {
      this.skipWhitespace();
      if (this.pos >= this.len) {
        this.fail("UNEXPECTED_EOF", "Unterminated object: expected '}' or key.");
      }
      const keyStartOffset = this.pos;
      const keyStartLine = this.line;
      const keyStartCol = this.column;
      const ch = this.input.charCodeAt(this.pos);
      if (ch === 0x7d) {
        this.fail(
          "TRAILING_COMMA",
          "Trailing comma before '}' is not valid in JSON.",
        );
      }
      if (ch !== 0x22) {
        this.fail(
          "EXPECTED_KEY",
          ch === 0x27
            ? "Object keys must use double quotes (\"), not single quotes."
            : "Expected a double-quoted property name.",
        );
      }
      const key = this.parseString(false);
      this.stats.keys++;
      if (seen.has(key.value)) {
        this.warnings.push({
          code: "DUPLICATE_KEY",
          key: key.value,
          line: keyStartLine,
          column: keyStartCol,
          offset: keyStartOffset,
          message: `Duplicate object key "${key.value}".`,
        });
      } else {
        seen.add(key.value);
      }
      this.skipWhitespace();
      if (this.pos >= this.len) {
        this.fail("UNEXPECTED_EOF", "Expected ':' after object property name.");
      }
      if (this.input.charCodeAt(this.pos) !== 0x3a) {
        this.fail(
          "EXPECTED_COLON",
          `Expected ':' after property name "${key.value}".`,
        );
      }
      this.advance(); // :
      const value = this.parseValue(depth);
      entries.push({ key, value });
      this.skipWhitespace();
      if (this.pos >= this.len) {
        this.fail("UNEXPECTED_EOF", "Unterminated object: expected ',' or '}'.");
      }
      const sep = this.input.charCodeAt(this.pos);
      if (sep === 0x2c) {
        this.advance();
        continue;
      }
      if (sep === 0x7d) {
        this.advance();
        return { type: "object", entries };
      }
      this.fail(
        "EXPECTED_COMMA_OR_END",
        `Expected ',' or '}' after object property value, found '${this.input.charAt(this.pos)}'.`,
      );
    }
  }

  private parseArray(depth: number): JsonArrayNode {
    if (depth > this.maxDepth) {
      this.fail(
        "MAX_DEPTH_EXCEEDED",
        `Maximum nesting depth of ${this.maxDepth} exceeded.`,
      );
    }
    if (depth > this.stats.maxDepth) this.stats.maxDepth = depth;
    this.stats.arrays++;
    this.advance(); // [
    const items: JsonNode[] = [];
    this.skipWhitespace();
    if (this.pos < this.len && this.input.charCodeAt(this.pos) === 0x5d) {
      this.advance();
      return { type: "array", items };
    }
    while (true) {
      this.skipWhitespace();
      if (this.pos >= this.len) {
        this.fail("UNEXPECTED_EOF", "Unterminated array: expected ']' or value.");
      }
      if (this.input.charCodeAt(this.pos) === 0x5d) {
        this.fail(
          "TRAILING_COMMA",
          "Trailing comma before ']' is not valid in JSON.",
        );
      }
      items.push(this.parseValue(depth));
      this.skipWhitespace();
      if (this.pos >= this.len) {
        this.fail("UNEXPECTED_EOF", "Unterminated array: expected ',' or ']'.");
      }
      const sep = this.input.charCodeAt(this.pos);
      if (sep === 0x2c) {
        this.advance();
        continue;
      }
      if (sep === 0x5d) {
        this.advance();
        return { type: "array", items };
      }
      this.fail(
        "EXPECTED_COMMA_OR_END",
        `Expected ',' or ']' after array item, found '${this.input.charAt(this.pos)}'.`,
      );
    }
  }

  private parseString(countAsValue: boolean): JsonStringNode {
    const startOffset = this.pos;
    const startLine = this.line;
    const startCol = this.column;
    this.advance(); // opening "
    let value = "";
    let chunkStart = this.pos;
    while (this.pos < this.len) {
      const ch = this.input.charCodeAt(this.pos);
      if (ch === 0x22) {
        value += this.input.slice(chunkStart, this.pos);
        this.advance(); // closing "
        const raw = this.input.slice(startOffset, this.pos);
        if (countAsValue) this.stats.strings++;
        return { type: "string", value, raw };
      }
      if (ch === 0x5c) {
        value += this.input.slice(chunkStart, this.pos);
        const escOffset = this.pos;
        const escLine = this.line;
        const escCol = this.column;
        this.advance(); // \
        if (this.pos >= this.len) {
          this.fail("UNTERMINATED_STRING", "Unterminated escape sequence in string.");
        }
        const esc = this.input.charCodeAt(this.pos);
        switch (esc) {
          case 0x22:
            value += '"';
            this.advance();
            break;
          case 0x5c:
            value += "\\";
            this.advance();
            break;
          case 0x2f:
            value += "/";
            this.advance();
            break;
          case 0x62:
            value += "\b";
            this.advance();
            break;
          case 0x66:
            value += "\f";
            this.advance();
            break;
          case 0x6e:
            value += "\n";
            this.advance();
            break;
          case 0x72:
            value += "\r";
            this.advance();
            break;
          case 0x74:
            value += "\t";
            this.advance();
            break;
          case 0x75: {
            this.advance(); // u
            const hexStart = this.pos;
            for (let i = 0; i < 4; i++) {
              if (
                this.pos >= this.len ||
                !isHexDigit(this.input.charCodeAt(this.pos))
              ) {
                this.fail(
                  "INVALID_UNICODE_ESCAPE",
                  "Invalid \\uXXXX Unicode escape sequence.",
                  escOffset,
                  escLine,
                  escCol,
                );
              }
              this.advance();
            }
            const codeUnit = Number.parseInt(
              this.input.slice(hexStart, hexStart + 4),
              16,
            );
            value += String.fromCharCode(codeUnit);
            break;
          }
          default:
            this.fail(
              "INVALID_ESCAPE",
              `Invalid escape sequence '\\${this.input.charAt(this.pos)}' in string.`,
              escOffset,
              escLine,
              escCol,
            );
        }
        chunkStart = this.pos;
        continue;
      }
      if (ch < 0x20) {
        this.fail(
          "UNESCAPED_CONTROL_CHAR",
          `Unescaped control character (U+${ch.toString(16).toUpperCase().padStart(4, "0")}) in string.`,
        );
      }
      this.pos++;
      this.column++;
    }
    this.fail(
      "UNTERMINATED_STRING",
      "Unterminated string literal.",
      startOffset,
      startLine,
      startCol,
    );
  }

  private parseNumber(): JsonNumberNode {
    const startOffset = this.pos;
    const startLine = this.line;
    const startCol = this.column;

    if (this.input.charCodeAt(this.pos) === 0x2d) {
      this.pos++;
      this.column++;
      if (this.pos >= this.len || !isDigit(this.input.charCodeAt(this.pos))) {
        this.fail(
          "INVALID_NUMBER",
          "Invalid number: expected a digit after '-'.",
          startOffset,
          startLine,
          startCol,
        );
      }
    }

    if (this.input.charCodeAt(this.pos) === 0x30) {
      this.pos++;
      this.column++;
      if (this.pos < this.len && isDigit(this.input.charCodeAt(this.pos))) {
        this.fail(
          "INVALID_NUMBER",
          "Leading zeros are not allowed in JSON numbers.",
          startOffset,
          startLine,
          startCol,
        );
      }
    } else if (isDigit(this.input.charCodeAt(this.pos))) {
      while (this.pos < this.len && isDigit(this.input.charCodeAt(this.pos))) {
        this.pos++;
        this.column++;
      }
    } else {
      this.fail(
        "INVALID_NUMBER",
        "Invalid JSON number.",
        startOffset,
        startLine,
        startCol,
      );
    }

    if (this.pos < this.len && this.input.charCodeAt(this.pos) === 0x2e) {
      this.pos++;
      this.column++;
      if (this.pos >= this.len || !isDigit(this.input.charCodeAt(this.pos))) {
        this.fail(
          "INVALID_NUMBER",
          "Invalid number: expected a digit after decimal point '.'.",
          startOffset,
          startLine,
          startCol,
        );
      }
      while (this.pos < this.len && isDigit(this.input.charCodeAt(this.pos))) {
        this.pos++;
        this.column++;
      }
    }

    if (
      this.pos < this.len &&
      (this.input.charCodeAt(this.pos) === 0x65 ||
        this.input.charCodeAt(this.pos) === 0x45)
    ) {
      this.pos++;
      this.column++;
      if (
        this.pos < this.len &&
        (this.input.charCodeAt(this.pos) === 0x2b ||
          this.input.charCodeAt(this.pos) === 0x2d)
      ) {
        this.pos++;
        this.column++;
      }
      if (this.pos >= this.len || !isDigit(this.input.charCodeAt(this.pos))) {
        this.fail(
          "INVALID_NUMBER",
          "Invalid number: expected a digit in exponent.",
          startOffset,
          startLine,
          startCol,
        );
      }
      while (this.pos < this.len && isDigit(this.input.charCodeAt(this.pos))) {
        this.pos++;
        this.column++;
      }
    }

    const raw = this.input.slice(startOffset, this.pos);
    const precisionRisk = isPrecisionLossRisk(raw);
    this.stats.numbers++;
    if (precisionRisk) this.stats.largeNumbers++;
    return { type: "number", raw, precisionRisk };
  }

  private parseLiteral<T extends JsonBooleanNode | JsonNullNode>(
    expected: string,
    node: T,
  ): T {
    const startOffset = this.pos;
    const startLine = this.line;
    const startCol = this.column;
    for (let i = 0; i < expected.length; i++) {
      if (
        this.pos >= this.len ||
        this.input.charCodeAt(this.pos) !== expected.charCodeAt(i)
      ) {
        this.fail(
          "INVALID_LITERAL",
          `Invalid token. Expected '${expected}'.`,
          startOffset,
          startLine,
          startCol,
        );
      }
      this.pos++;
      this.column++;
    }
    if (node.type === "boolean") this.stats.booleans++;
    else this.stats.nulls++;
    return node;
  }
}

function resolveOptions(options?: JsonOptions) {
  const maxLength = options?.maxLength ?? DEFAULT_MAX_LENGTH;
  const maxDepth = options?.maxDepth ?? DEFAULT_MAX_DEPTH;
  if (!Number.isInteger(maxLength) || maxLength < 1) {
    throw new RangeError("maxLength must be a positive integer");
  }
  if (!Number.isInteger(maxDepth) || maxDepth < 1) {
    throw new RangeError("maxDepth must be a positive integer");
  }
  return { maxLength, maxDepth };
}

function makeError(
  input: string,
  code: JsonErrorCode,
  message: string,
  offset = 0,
  line = 1,
  column = 1,
): JsonError {
  return {
    code,
    message,
    line,
    column,
    offset,
    excerpt: input ? formatExcerpt(input, line, column) : "",
  };
}

/** Parses strict RFC 8259 JSON without losing precision on large numbers. */
export function parseJson(
  input: string,
  options?: JsonOptions,
): JsonParseResult {
  if (typeof input !== "string") {
    return {
      ok: false,
      error: makeError("", "INVALID_TYPE", "Expected a string input."),
    };
  }
  const { maxLength, maxDepth } = resolveOptions(options);
  if (input.length > maxLength) {
    return {
      ok: false,
      error: makeError(
        "",
        "MAX_LENGTH_EXCEEDED",
        `Input exceeds maximum length of ${maxLength.toLocaleString("en-US")} UTF-16 units.`,
      ),
    };
  }
  const parser = new StrictJsonParser(input, maxDepth);
  try {
    const value = parser.parse();
    return { ok: true, value, stats: parser.stats, warnings: parser.warnings };
  } catch (err) {
    if (err instanceof ParseFailure) {
      return {
        ok: false,
        error: makeError(input, err.code, err.message, err.offset, err.line, err.column),
      };
    }
    throw err;
  }
}

/** Validates strict RFC 8259 JSON and returns summary statistics and warnings. */
export function validateJson(
  input: string,
  options?: JsonOptions,
): JsonValidationResult {
  const result = parseJson(input, options);
  if (!result.ok) return result;
  return { ok: true, stats: result.stats, warnings: result.warnings };
}

function serializeNode(
  node: JsonNode,
  unit: string,
  depth: number,
  sortKeys: boolean,
): string {
  switch (node.type) {
    case "null":
      return "null";
    case "boolean":
      return node.value ? "true" : "false";
    case "number":
      return node.raw;
    case "string":
      return node.raw;
    case "array": {
      if (node.items.length === 0) return "[]";
      if (!unit) {
        return `[${node.items.map((item) => serializeNode(item, "", 0, sortKeys)).join(",")}]`;
      }
      const innerIndent = unit.repeat(depth + 1);
      const outerIndent = unit.repeat(depth);
      const items = node.items.map(
        (item) => `${innerIndent}${serializeNode(item, unit, depth + 1, sortKeys)}`,
      );
      return `[\n${items.join(",\n")}\n${outerIndent}]`;
    }
    case "object": {
      if (node.entries.length === 0) return "{}";
      const ordered = sortKeys
        ? node.entries
            .map((entry, index) => ({ entry, index }))
            .sort((a, b) => {
              if (a.entry.key.value < b.entry.key.value) return -1;
              if (a.entry.key.value > b.entry.key.value) return 1;
              return a.index - b.index;
            })
            .map((item) => item.entry)
        : node.entries;
      if (!unit) {
        return `{${ordered
          .map(
            (e) =>
              `${e.key.raw}:${serializeNode(e.value, "", 0, sortKeys)}`,
          )
          .join(",")}}`;
      }
      const innerIndent = unit.repeat(depth + 1);
      const outerIndent = unit.repeat(depth);
      const props = ordered.map(
        (e) =>
          `${innerIndent}${e.key.raw}: ${serializeNode(e.value, unit, depth + 1, sortKeys)}`,
      );
      return `{\n${props.join(",\n")}\n${outerIndent}}`;
    }
  }
}

/** Formats valid JSON while preserving exact number lexemes and string escapes. */
export function formatJson(
  input: string,
  options?: FormatOptions,
): JsonTransformResult {
  const indent = options?.indent ?? 2;
  let unit: string;
  if (indent === "\t") {
    unit = "\t";
  } else if (Number.isInteger(indent) && indent >= 0 && indent <= 8) {
    unit = " ".repeat(indent);
  } else {
    throw new RangeError('indent must be an integer from 0 to 8, or "\\t"');
  }
  const parsed = parseJson(input, options);
  if (!parsed.ok) return parsed;
  let output = serializeNode(parsed.value, unit, 0, Boolean(options?.sortKeys));
  if (options?.trailingNewline) output += "\n";
  return {
    ok: true,
    output,
    stats: parsed.stats,
    warnings: parsed.warnings,
  };
}

/** Minifies valid JSON while preserving exact number lexemes and string escapes. */
export function minifyJson(
  input: string,
  options?: JsonOptions,
): JsonTransformResult {
  return formatJson(input, { ...options, indent: 0, trailingNewline: false });
}
