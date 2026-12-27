import {
  formatJson,
  minifyJson,
  validateJson,
  type JsonError,
  type JsonStats,
  type JsonWarning,
} from "../packages/json/src";

export type JsonWorkerMode = "format" | "minify" | "validate";

export interface JsonWorkerRequest {
  id: number;
  mode: JsonWorkerMode;
  value: string;
  indent: number | "\t";
  sortKeys: boolean;
}

export interface JsonWorkerResponse {
  id: number;
  mode: JsonWorkerMode;
  ok: boolean;
  output?: string;
  stats?: JsonStats;
  warnings?: JsonWarning[];
  error?: JsonError;
}

self.onmessage = ({ data }: MessageEvent<JsonWorkerRequest>) => {
  const { id, mode, value, indent, sortKeys } = data;
  try {
    if (mode === "validate") {
      const res = validateJson(value);
      const reply: JsonWorkerResponse = res.ok
        ? { id, mode, ok: true, stats: res.stats, warnings: res.warnings }
        : { id, mode, ok: false, error: res.error };
      self.postMessage(reply);
      return;
    }
    const res =
      mode === "minify"
        ? sortKeys
          ? formatJson(value, { indent: 0, sortKeys: true })
          : minifyJson(value)
        : formatJson(value, { indent, sortKeys });
    const reply: JsonWorkerResponse = res.ok
      ? {
          id,
          mode,
          ok: true,
          output: res.output,
          stats: res.stats,
          warnings: res.warnings,
        }
      : { id, mode, ok: false, error: res.error };
    self.postMessage(reply);
  } catch {
    self.postMessage({ id, mode, ok: false } satisfies JsonWorkerResponse);
  }
};

self.postMessage("ready");
