import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  JsonError,
  JsonStats,
  JsonWarning,
} from "../../packages/json/src";
import { Layout } from "../components/Layout";
import { en } from "../i18n/en";
import type {
  JsonWorkerMode,
  JsonWorkerResponse,
} from "../json.worker";

const MAX_FILE_BYTES = 2_000_000;
const sampleJson = `{"project":"Privy Tools","greeting":"നമസ്കാരം 🌍","bigId":90071992547409931234567890,"ratio":1.500,"nested":{"active":true,"items":[1,2,3],"note":null}}`;
const statKeys = Object.keys(en.json.metrics) as (keyof typeof en.json.metrics)[];

export function JsonFormatterPage() {
  const [ready, setReady] = useState(false);
  const [indent, setIndent] = useState<string>("2");
  const [sortKeys, setSortKeys] = useState(false);
  const [mode, setMode] = useState<JsonWorkerMode>("format");
  const [status, setStatus] = useState<string>(en.json.starting);
  const [feedback, setFeedback] = useState("");
  const [output, setOutput] = useState("");
  const [stats, setStats] = useState<JsonStats>();
  const [warnings, setWarnings] = useState<JsonWarning[]>([]);
  const [error, setError] = useState<JsonError>();
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<number>(0);
  const revisionRef = useRef(0);

  function parseIndent(value: string): number | "\t" {
    return value === "tab" ? "\t" : Number(value);
  }

  function schedule(
    raw: string,
    nextMode: JsonWorkerMode,
    nextIndent: string,
    nextSort: boolean,
    immediate = false,
  ) {
    const id = ++revisionRef.current;
    window.clearTimeout(timerRef.current);
    setFeedback("");
    setFileError("");
    setError(undefined);
    setWarnings([]);
    setStats(undefined);

    if (!raw.trim()) {
      setOutput("");
      setStatus(en.json.ready);
      return;
    }

    if (raw.length > MAX_FILE_BYTES) {
      setOutput("");
      setStatus(en.json.tooLargeFile);
      return;
    }

    setStatus(en.json.processing);
    const send = () =>
      workerRef.current?.postMessage({
        id,
        mode: nextMode,
        value: raw,
        indent: parseIndent(nextIndent),
        sortKeys: nextSort,
      });

    if (immediate) {
      send();
    } else {
      timerRef.current = window.setTimeout(send, 150);
    }
  }

  function replaceInput(value: string, nextMode: JsonWorkerMode = mode) {
    if (!inputRef.current) return;
    inputRef.current.value = value;
    schedule(value, nextMode, indent, sortKeys, true);
    inputRef.current.focus();
  }

  useEffect(() => {
    function fail() {
      setStatus(en.json.unavailable);
      setReady(false);
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("../json.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      fail();
      return;
    }
    workerRef.current = worker;
    worker.onerror = fail;
    worker.onmessage = ({ data }: MessageEvent<"ready" | JsonWorkerResponse>) => {
      if (data === "ready") {
        setReady(true);
        setStatus(en.json.ready);
        return;
      }
      if (data.id !== revisionRef.current) return;
      if (!data.ok) {
        if (data.error) {
          setError(data.error);
          setOutput("");
          setStats(undefined);
          setWarnings([]);
          setStatus(en.json.invalid);
        } else {
          fail();
        }
        return;
      }
      setError(undefined);
      setStats(data.stats);
      setWarnings(data.warnings ?? []);
      if (data.mode !== "validate" && data.output !== undefined) {
        setOutput(data.output);
      }
      setStatus(en.json.valid);
    };

    const reset = () => {
      if (inputRef.current) inputRef.current.value = "";
      schedule("", "format", "2", false, true);
    };
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("pagehide", reset);
      worker.terminate();
      window.clearTimeout(timerRef.current);
    };
  }, []);

  async function loadFile(file: File | undefined) {
    if (!file) return;
    setFileError("");
    const lower = file.name.toLowerCase();
    if (
      file.type &&
      !file.type.includes("json") &&
      !file.type.startsWith("text/") &&
      !lower.endsWith(".json") &&
      !lower.endsWith(".txt")
    ) {
      setFileError(en.json.unsupportedFile);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError(en.json.tooLargeFile);
      return;
    }
    const text = await file.text();
    replaceInput(text, mode);
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    void loadFile(e.currentTarget.files?.[0]);
    e.currentTarget.value = "";
  }

  function onDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    void loadFile(e.dataTransfer.files?.[0]);
  }

  function triggerMode(nextMode: JsonWorkerMode) {
    setMode(nextMode);
    schedule(inputRef.current?.value ?? "", nextMode, indent, sortKeys, true);
  }

  async function copyOutput() {
    if (!output) return;
    const id = revisionRef.current;
    let msg: string = en.json.copied;
    try {
      await navigator.clipboard.writeText(output);
    } catch {
      msg = en.json.copyUnavailable;
    }
    if (id === revisionRef.current) setFeedback(msg);
  }

  function downloadOutput() {
    if (!output) return;
    const blob = new Blob([output], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = mode === "minify" ? "formatted.min.json" : "formatted.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback(en.json.downloaded);
  }

  return (
    <Layout current="json-formatter" toolId="json-formatter">
      <p className="tag">{en.json.eyebrow}</p>
      <h1>{en.json.title}</h1>
      <p className="subtitle">{en.json.subtitle}</p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="row">
            <label htmlFor="json-input">{en.json.inputLabel}</label>
            <div className="button-group">
              <button
                type="button"
                className="file-btn"
                disabled={!ready}
                onClick={() => fileInputRef.current?.click()}
              >
                {en.json.uploadLabel}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.txt,application/json,text/plain"
                className="file-input-hidden"
                aria-label={en.json.uploadLabel}
                onChange={onFileChange}
              />
              <button
                type="button"
                disabled={!ready}
                onClick={() => replaceInput(sampleJson, "format")}
              >
                {en.json.loadSample}
              </button>
              <button
                type="button"
                disabled={!ready}
                onClick={() => replaceInput("")}
              >
                {en.json.clear}
              </button>
            </div>
          </div>

          <textarea
            id="json-input"
            ref={inputRef}
            className="code-area"
            disabled={!ready}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            placeholder={en.json.placeholder}
            onInput={(e) =>
              schedule(e.currentTarget.value, mode, indent, sortKeys)
            }
          />

          <div className="toolbar">
            <button
              type="button"
              className={mode === "format" ? "btn-primary" : undefined}
              disabled={!ready}
              onClick={() => triggerMode("format")}
            >
              {en.json.format}
            </button>
            <button
              type="button"
              className={mode === "minify" ? "btn-primary" : undefined}
              disabled={!ready}
              onClick={() => triggerMode("minify")}
            >
              {en.json.minify}
            </button>
            <button
              type="button"
              className={mode === "validate" ? "btn-primary" : undefined}
              disabled={!ready}
              onClick={() => triggerMode("validate")}
            >
              {en.json.validate}
            </button>

            <label className="inline-field">
              <span>{en.json.indentLabel}</span>
              <select
                value={indent}
                disabled={!ready}
                onChange={(e) => {
                  const next = e.currentTarget.value;
                  setIndent(next);
                  setMode("format");
                  schedule(
                    inputRef.current?.value ?? "",
                    "format",
                    next,
                    sortKeys,
                    true,
                  );
                }}
              >
                <option value="2">2 spaces</option>
                <option value="4">4 spaces</option>
                <option value="tab">Tab</option>
              </select>
            </label>

            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={sortKeys}
                disabled={!ready}
                onChange={(e) => {
                  const next = e.currentTarget.checked;
                  setSortKeys(next);
                  schedule(
                    inputRef.current?.value ?? "",
                    mode === "validate" ? "format" : mode,
                    indent,
                    next,
                    true,
                  );
                }}
              />
              <span>{en.json.sortKeysLabel}</span>
            </label>

            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          {fileError && (
            <div className="callout callout-error" role="alert">
              <strong>File error:</strong> {fileError}
            </div>
          )}

          {error && (
            <div className="callout callout-error" role="alert">
              <strong>
                {en.json.errorTitle} ({error.code}) — Line {error.line}, Column{" "}
                {error.column}
              </strong>
              <div>{error.message}</div>
              {error.excerpt && <pre>{error.excerpt}</pre>}
            </div>
          )}

          {warnings.length > 0 && (
            <div className="callout callout-warn" role="status">
              <strong>
                {en.json.warningsTitle} ({warnings.length})
              </strong>
              <ul>
                {warnings.map((w, idx) => (
                  <li key={`${w.offset}-${idx}`}>
                    Line {w.line}, Column {w.column}: {w.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {stats && !error && (
            <div className="callout callout-ok" role="status">
              Valid RFC 8259 JSON
              {stats.largeNumbers > 0
                ? ` · ${stats.largeNumbers} precision-risk ${stats.largeNumbers === 1 ? "number" : "numbers"} preserved losslessly.`
                : "."}
            </div>
          )}

          <div className="row mt-4">
            <label htmlFor="json-output">{en.json.outputLabel}</label>
          </div>
          <textarea
            id="json-output"
            className="code-area"
            readOnly
            value={output}
            spellCheck={false}
            placeholder={en.json.outputPlaceholder}
          />
        </section>

        <aside className="stats-aside">
          <h2>{en.json.statsTitle}</h2>
          <dl>
            {statKeys.map((k) => (
              <div key={k}>
                <dt>{en.json.metrics[k]}</dt>
                <dd>
                  {stats
                    ? stats[k].toLocaleString("en-US")
                    : status === en.json.ready
                      ? "0"
                      : "—"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="aside-note">{en.json.losslessNote}</p>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!output}
              onClick={copyOutput}
            >
              {en.json.copyOutput}
            </button>
            <button
              type="button"
              className="btn-panel-secondary"
              disabled={!output}
              onClick={downloadOutput}
            >
              {en.json.downloadOutput}
            </button>
            <span className="status-text" role="status">
              {feedback}
            </span>
          </div>
        </aside>
      </div>

      <details>
        <summary>How are large numbers preserved?</summary>
        <p>
          Standard JavaScript <code>JSON.parse</code> converts every number to a
          64-bit IEEE-754 float, silently rounding integers larger than{" "}
          <code>9,007,199,254,740,991</code> (2^53 − 1) and stripping trailing
          decimal zeros. Privy Tools uses the standalone{" "}
          <code>@privy-tools/json</code> strict RFC 8259 parser to keep every
          number and string escape as its exact original source text.
        </p>
      </details>
      <details>
        <summary>What stays private?</summary>
        <p>
          JSON validation, formatting, and minification run entirely inside a
          local Web Worker with strict <code>connect-src &apos;none&apos;</code>{" "}
          enforcement. Files you drop or open are read in memory only and never
          uploaded or stored in browser storage.
        </p>
      </details>
    </Layout>
  );
}
