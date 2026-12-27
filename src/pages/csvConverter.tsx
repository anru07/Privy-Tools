import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  CsvDelimiter,
  CsvStats,
  CsvWarning,
} from "../../packages/csv/src";
import { Layout } from "../components/Layout";
import type { CsvWorkerMode, CsvWorkerResponse } from "../csv.worker";
import { en } from "../i18n/en";

const MAX_SIZE = 2_000_000;
const sampleCsv = [
  "name,city,id,balance,note",
  '"Alice","കൊച്ചി",00701,-42.50,"hello, world"',
  '"Bob","Delhi",90071992547409931234567890,100,"=SUM(A1:A2)"',
].join("\n");

const sampleJson = JSON.stringify(
  [
    { name: "Alice", city: "കൊച്ചി", zip: "00701", note: "hello, world" },
    { name: "Bob", city: "Delhi", zip: "110001", note: "=SUM(A1:A2)" },
  ],
  null,
  2,
);

export function CsvConverterPage() {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<CsvWorkerMode>("csv-to-json");
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(",");
  const [hasHeader, setHasHeader] = useState(true);
  const [neutralizeFormulas, setNeutralizeFormulas] = useState(true);
  const [status, setStatus] = useState<string>(en.csv.starting);
  const [feedback, setFeedback] = useState("");
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [output, setOutput] = useState("");
  const [stats, setStats] = useState<CsvStats>();
  const [warnings, setWarnings] = useState<CsvWarning[]>([]);
  const [neutralizedCount, setNeutralizedCount] = useState<number>();
  const [error, setError] = useState<{
    code: string;
    message: string;
    line: number;
    column: number;
  }>();

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<number>(0);
  const revisionRef = useRef(0);

  function schedule(
    raw: string,
    nextMode: CsvWorkerMode,
    nextDelim: CsvDelimiter,
    nextHeader: boolean,
    nextNeutralize: boolean,
    immediate = false,
  ) {
    const id = ++revisionRef.current;
    window.clearTimeout(timerRef.current);
    setFeedback("");
    setFileError("");
    setError(undefined);
    setWarnings([]);
    setStats(undefined);
    setNeutralizedCount(undefined);

    if (!raw.trim()) {
      setOutput("");
      setStatus(en.csv.ready);
      return;
    }
    if (raw.length > MAX_SIZE) {
      setOutput("");
      setStatus(en.csv.tooLarge);
      return;
    }

    setStatus(en.csv.processing);
    const send = () =>
      workerRef.current?.postMessage({
        id,
        mode: nextMode,
        value: raw,
        delimiter: nextDelim,
        hasHeader: nextHeader,
        neutralizeFormulas: nextNeutralize,
      });

    if (immediate) send();
    else timerRef.current = window.setTimeout(send, 150);
  }

  function replaceInput(
    value: string,
    nextMode: CsvWorkerMode = mode,
  ) {
    if (!inputRef.current) return;
    inputRef.current.value = value;
    schedule(value, nextMode, delimiter, hasHeader, neutralizeFormulas, true);
    inputRef.current.focus();
  }

  useEffect(() => {
    function fail() {
      setStatus(en.csv.unavailable);
      setReady(false);
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("../csv.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      fail();
      return;
    }
    workerRef.current = worker;
    worker.onerror = fail;
    worker.onmessage = ({
      data,
    }: MessageEvent<"ready" | CsvWorkerResponse>) => {
      if (data === "ready") {
        setReady(true);
        setStatus(en.csv.ready);
        return;
      }
      if (data.id !== revisionRef.current) return;
      if (!data.ok) {
        if (data.error) {
          setError(data.error);
          setOutput("");
          setStats(undefined);
          setWarnings([]);
          setStatus(en.csv.error);
        } else {
          fail();
        }
        return;
      }
      setError(undefined);
      setOutput(data.output ?? "");
      setStats(data.stats);
      setWarnings(data.warnings ?? []);
      setNeutralizedCount(data.neutralizedCount);
      setStatus(en.csv.updated);
    };
    const reset = () => {
      if (inputRef.current) inputRef.current.value = "";
      schedule("", "csv-to-json", ",", true, true, true);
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
    if (file.size > MAX_SIZE) {
      setFileError(en.csv.tooLarge);
      return;
    }
    const text = await file.text();
    const nextMode: CsvWorkerMode = file.name.toLowerCase().endsWith(".json")
      ? "json-to-csv"
      : "csv-to-json";
    setMode(nextMode);
    replaceInput(text, nextMode);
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

  function switchMode(nextMode: CsvWorkerMode) {
    setMode(nextMode);
    schedule(
      inputRef.current?.value ?? "",
      nextMode,
      delimiter,
      hasHeader,
      neutralizeFormulas,
      true,
    );
  }

  async function copyOutput() {
    if (!output) return;
    const id = revisionRef.current;
    let msg: string = en.csv.copied;
    try {
      await navigator.clipboard.writeText(output);
    } catch {
      msg = en.csv.copyUnavailable;
    }
    if (id === revisionRef.current) setFeedback(msg);
  }

  function downloadOutput() {
    if (!output) return;
    const isJson = mode === "csv-to-json";
    const blob = new Blob([output], {
      type: isJson
        ? "application/json;charset=utf-8"
        : "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = isJson ? "converted.json" : "converted.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback(en.csv.downloaded);
  }

  return (
    <Layout current="csv-converter" toolId="csv-converter">
      <p className="tag">{en.csv.eyebrow}</p>
      <h1>{en.csv.title}</h1>
      <p className="subtitle">{en.csv.subtitle}</p>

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
            <label htmlFor="csv-input">
              {mode === "csv-to-json" ? "Input CSV" : "Input JSON array"}
            </label>
            <div className="button-group">
              <button
                type="button"
                className="file-btn"
                disabled={!ready}
                onClick={() => fileInputRef.current?.click()}
              >
                {en.csv.uploadLabel}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.json,.txt,text/csv,application/json,text/plain"
                className="file-input-hidden"
                aria-label={en.csv.uploadLabel}
                onChange={onFileChange}
              />
              <button
                type="button"
                disabled={!ready}
                onClick={() =>
                  replaceInput(
                    mode === "csv-to-json" ? sampleCsv : sampleJson,
                    mode,
                  )
                }
              >
                {en.csv.loadSample}
              </button>
              <button
                type="button"
                disabled={!ready}
                onClick={() => replaceInput("")}
              >
                {en.csv.clear}
              </button>
            </div>
          </div>

          <textarea
            id="csv-input"
            ref={inputRef}
            className="code-area"
            dir="auto"
            disabled={!ready}
            spellCheck={false}
            placeholder={
              mode === "csv-to-json"
                ? en.csv.csvPlaceholder
                : en.csv.jsonPlaceholder
            }
            onInput={(e) =>
              schedule(
                e.currentTarget.value,
                mode,
                delimiter,
                hasHeader,
                neutralizeFormulas,
              )
            }
          />

          <div className="toolbar">
            <button
              type="button"
              className={mode === "csv-to-json" ? "btn-primary" : undefined}
              disabled={!ready}
              onClick={() => switchMode("csv-to-json")}
            >
              CSV → JSON
            </button>
            <button
              type="button"
              className={mode === "json-to-csv" ? "btn-primary" : undefined}
              disabled={!ready}
              onClick={() => switchMode("json-to-csv")}
            >
              JSON → CSV
            </button>

            <label className="inline-field">
              <span>Delimiter</span>
              <select
                value={delimiter === "\t" ? "tab" : delimiter}
                disabled={!ready}
                onChange={(e) => {
                  const next = (
                    e.currentTarget.value === "tab"
                      ? "\t"
                      : e.currentTarget.value
                  ) as CsvDelimiter;
                  setDelimiter(next);
                  schedule(
                    inputRef.current?.value ?? "",
                    mode,
                    next,
                    hasHeader,
                    neutralizeFormulas,
                    true,
                  );
                }}
              >
                <option value=",">Comma (,)</option>
                <option value=";">Semicolon (;)</option>
                <option value="tab">Tab</option>
                <option value="|">Pipe (|)</option>
              </select>
            </label>

            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={hasHeader}
                disabled={!ready}
                onChange={(e) => {
                  const next = e.currentTarget.checked;
                  setHasHeader(next);
                  schedule(
                    inputRef.current?.value ?? "",
                    mode,
                    delimiter,
                    next,
                    neutralizeFormulas,
                    true,
                  );
                }}
              />
              <span>Header row</span>
            </label>

            {mode === "json-to-csv" && (
              <label className="inline-checkbox">
                <input
                  type="checkbox"
                  checked={neutralizeFormulas}
                  disabled={!ready}
                  onChange={(e) => {
                    const next = e.currentTarget.checked;
                    setNeutralizeFormulas(next);
                    schedule(
                      inputRef.current?.value ?? "",
                      mode,
                      delimiter,
                      hasHeader,
                      next,
                      true,
                    );
                  }}
                />
                <span>Neutralize formulas</span>
              </label>
            )}

            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          {fileError && (
            <div className="callout callout-error" role="alert">
              {fileError}
            </div>
          )}

          {error && (
            <div className="callout callout-error" role="alert">
              <strong>
                {error.code} — Line {error.line}, Column {error.column}
              </strong>
              <div>{error.message}</div>
            </div>
          )}

          {warnings.length > 0 && (
            <div className="callout callout-warn" role="status">
              <strong>
                Warnings ({warnings.length}
                {neutralizedCount ? `, ${neutralizedCount} neutralized` : ""})
              </strong>
              <ul>
                {warnings.map((w, idx) => (
                  <li key={`${w.code}-${idx}`}>{w.message}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="row mt-4">
            <label htmlFor="csv-output">
              {mode === "csv-to-json" ? "Output JSON" : "Output CSV"}
            </label>
          </div>
          <textarea
            id="csv-output"
            className="code-area"
            dir="auto"
            readOnly
            value={output}
            spellCheck={false}
            placeholder={en.csv.outputPlaceholder}
          />
        </section>

        <aside className="stats-aside">
          <h2>{en.csv.statsTitle}</h2>
          <dl>
            <div>
              <dt>UTF-8 bytes</dt>
              <dd>
                {stats
                  ? stats.bytes.toLocaleString("en-US")
                  : status === en.csv.ready
                    ? "0"
                    : "—"}
              </dd>
            </div>
            <div>
              <dt>Data rows</dt>
              <dd>
                {stats
                  ? stats.rows.toLocaleString("en-US")
                  : status === en.csv.ready
                    ? "0"
                    : "—"}
              </dd>
            </div>
            <div>
              <dt>Columns</dt>
              <dd>
                {stats
                  ? stats.columns.toLocaleString("en-US")
                  : status === en.csv.ready
                    ? "0"
                    : "—"}
              </dd>
            </div>
            <div>
              <dt>Formula risks</dt>
              <dd>
                {stats
                  ? stats.formulaRisks.toLocaleString("en-US")
                  : status === en.csv.ready
                    ? "0"
                    : "—"}
              </dd>
            </div>
          </dl>
          <p className="aside-note">{en.csv.safetyNote}</p>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!output}
              onClick={copyOutput}
            >
              {en.csv.copyOutput}
            </button>
            <button
              type="button"
              className="btn-panel-secondary"
              disabled={!output}
              onClick={downloadOutput}
            >
              {mode === "csv-to-json" ? "Download .json" : "Download .csv"}
            </button>
            <span className="status-text" role="status">
              {feedback}
            </span>
          </div>
        </aside>
      </div>

      <details>
        <summary>Why warn about spreadsheet formula prefixes?</summary>
        <p>
          Values starting with <code>=</code>, <code>+</code>, <code>-</code>,{" "}
          <code>@</code>, tab, or carriage return can execute as formulas when
          opened in spreadsheet apps. Privy Tools flags risky cells (excluding
          plain numeric values like <code>-42.5</code>) and can prefix them with
          a leading single quote when exporting JSON → CSV.
        </p>
      </details>
      <details>
        <summary>What stays private?</summary>
        <p>
          CSV and JSON conversion runs locally in a Web Worker using{" "}
          <code>@privy-tools/csv</code> and <code>@privy-tools/json</code> under
          strict <code>connect-src &apos;none&apos;</code> headers. Files are
          never uploaded or stored.
        </p>
      </details>
    </Layout>
  );
}
