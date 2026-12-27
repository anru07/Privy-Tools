import {
  csvToJson,
  jsonRowsToCsv,
  type CsvDelimiter,
  type CsvError,
  type CsvStats,
  type CsvWarning,
} from "../packages/csv/src";
import { parseJson, type JsonNode } from "../packages/json/src";

export type CsvWorkerMode = "csv-to-json" | "json-to-csv";

export interface CsvWorkerRequest {
  id: number;
  mode: CsvWorkerMode;
  value: string;
  delimiter: CsvDelimiter;
  hasHeader: boolean;
  neutralizeFormulas: boolean;
}

export interface CsvWorkerResponse {
  id: number;
  mode: CsvWorkerMode;
  ok: boolean;
  output?: string;
  stats?: CsvStats;
  warnings?: CsvWarning[];
  neutralizedCount?: number;
  error?: { code: string; message: string; line: number; column: number };
}

function nodeToCell(node: JsonNode): string {
  switch (node.type) {
    case "null":
      return "";
    case "boolean":
      return node.value ? "true" : "false";
    case "number":
      return node.raw; // Preserves arbitrary precision & trailing decimals!
    case "string":
      return node.value;
    case "array":
      return JSON.stringify(node.items.map(nodeToPlain));
    case "object": {
      const obj: Record<string, unknown> = {};
      for (const entry of node.entries) {
        obj[entry.key.value] = nodeToPlain(entry.value);
      }
      return JSON.stringify(obj);
    }
  }
}

function nodeToPlain(node: JsonNode): unknown {
  switch (node.type) {
    case "null":
      return null;
    case "boolean":
      return node.value;
    case "number":
      return node.precisionRisk ? node.raw : Number(node.raw);
    case "string":
      return node.value;
    case "array":
      return node.items.map(nodeToPlain);
    case "object": {
      const obj: Record<string, unknown> = {};
      for (const entry of node.entries) {
        obj[entry.key.value] = nodeToPlain(entry.value);
      }
      return obj;
    }
  }
}

self.onmessage = ({ data }: MessageEvent<CsvWorkerRequest>) => {
  const { id, mode, value, delimiter, hasHeader, neutralizeFormulas } = data;
  try {
    if (mode === "csv-to-json") {
      const res = csvToJson(value, { delimiter, hasHeader, indent: 2 });
      const reply: CsvWorkerResponse = res.ok
        ? {
            id,
            mode,
            ok: true,
            output: res.output,
            stats: res.stats,
            warnings: res.warnings,
          }
        : { id, mode, ok: false, error: res.error as CsvError };
      self.postMessage(reply);
      return;
    }

    // Lossless JSON -> CSV using strict @privy-tools/json AST
    const parsed = parseJson(value);
    if (!parsed.ok) {
      self.postMessage({
        id,
        mode,
        ok: false,
        error: {
          code: parsed.error.code,
          message: parsed.error.message,
          line: parsed.error.line,
          column: parsed.error.column,
        },
      } satisfies CsvWorkerResponse);
      return;
    }

    if (parsed.value.type !== "array") {
      self.postMessage({
        id,
        mode,
        ok: false,
        error: {
          code: "EXPECTED_ARRAY",
          message: "JSON input must be a top-level array of objects or arrays.",
          line: 1,
          column: 1,
        },
      } satisfies CsvWorkerResponse);
      return;
    }

    const rows: Array<Record<string, string> | string[]> =
      parsed.value.items.map((item) => {
        if (item.type === "array") {
          return item.items.map(nodeToCell);
        }
        if (item.type === "object") {
          const rec: Record<string, string> = {};
          for (const entry of item.entries) {
            rec[entry.key.value] = nodeToCell(entry.value);
          }
          return rec;
        }
        return [nodeToCell(item)];
      });

    const csvRes = jsonRowsToCsv(rows, {
      delimiter,
      includeHeader: hasHeader,
      neutralizeFormulas,
    });
    const reply: CsvWorkerResponse = csvRes.ok
      ? {
          id,
          mode,
          ok: true,
          output: csvRes.output,
          stats: csvRes.stats,
          warnings: csvRes.warnings,
          neutralizedCount: csvRes.neutralizedCount,
        }
      : { id, mode, ok: false, error: csvRes.error };
    self.postMessage(reply);
  } catch {
    self.postMessage({ id, mode, ok: false } satisfies CsvWorkerResponse);
  }
};

self.postMessage("ready");
