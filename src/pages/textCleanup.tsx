import { type ChangeEvent, useEffect, useRef, useState } from "react";
import type {
  TextCleanupOptions,
  TextCleanupResult,
} from "../../packages/text/src";
import type { CleanupWorkerResponse } from "../cleanup.worker";
import { Layout } from "../components/Layout";
import { en } from "../i18n/en";

const MAX_LENGTH = 500_000;
const sampleText =
  "  Alpha   item  \r\n\r\n\r\nAlpha   item\n  Beta\t\tline  \n\n  നമസ്കാരം 🌍  \n  Beta\t\tline  \r\n";

const DEFAULT_OPTIONS: Required<TextCleanupOptions> = {
  normalizeLineEndings: true,
  trimLines: true,
  collapseSpaces: true,
  collapseBlankLines: true,
  removeEmptyLines: false,
  deduplicateLines: true,
  caseSensitive: true,
  sortLines: "none",
  trimOuter: true,
};

export function TextCleanupPage() {
  const [ready, setReady] = useState(false);
  const [options, setOptions] =
    useState<Required<TextCleanupOptions>>(DEFAULT_OPTIONS);
  const [status, setStatus] = useState<string>(en.cleanup.starting);
  const [feedback, setFeedback] = useState("");
  const [fileError, setFileError] = useState("");
  const [result, setResult] = useState<TextCleanupResult>();

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<number>(0);
  const revisionRef = useRef(0);

  function schedule(
    raw: string,
    nextOptions: Required<TextCleanupOptions>,
    immediate = false,
  ) {
    const id = ++revisionRef.current;
    window.clearTimeout(timerRef.current);
    setFeedback("");
    setFileError("");

    if (!raw) {
      setResult(undefined);
      setStatus(en.cleanup.ready);
      return;
    }
    if (raw.length > MAX_LENGTH) {
      setResult(undefined);
      setStatus(en.cleanup.tooLong);
      return;
    }

    setStatus(en.cleanup.processing);
    const send = () =>
      workerRef.current?.postMessage({
        id,
        value: raw,
        options: nextOptions,
      });

    if (immediate) send();
    else timerRef.current = window.setTimeout(send, 150);
  }

  function replaceInput(value: string) {
    if (!inputRef.current) return;
    inputRef.current.value = value;
    schedule(value, options, true);
    inputRef.current.focus();
  }

  function updateOption<K extends keyof Required<TextCleanupOptions>>(
    key: K,
    value: Required<TextCleanupOptions>[K],
  ) {
    const next = { ...options, [key]: value };
    setOptions(next);
    schedule(inputRef.current?.value ?? "", next, true);
  }

  useEffect(() => {
    function fail() {
      setStatus(en.cleanup.unavailable);
      setReady(false);
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("../cleanup.worker.ts", import.meta.url), {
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
    }: MessageEvent<"ready" | CleanupWorkerResponse>) => {
      if (data === "ready") {
        setReady(true);
        setStatus(en.cleanup.ready);
        return;
      }
      if (data.id !== revisionRef.current) return;
      if (!data.result) {
        fail();
        return;
      }
      setResult(data.result);
      setStatus(en.cleanup.updated);
    };
    const reset = () => {
      if (inputRef.current) inputRef.current.value = "";
      schedule("", DEFAULT_OPTIONS, true);
    };
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("pagehide", reset);
      worker.terminate();
      window.clearTimeout(timerRef.current);
    };
  }, []);

  async function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (!file) return;
    setFileError("");
    if (file.size > MAX_LENGTH) {
      setFileError(en.cleanup.tooLong);
      return;
    }
    const text = await file.text();
    replaceInput(text);
  }

  async function copyOutput() {
    if (!result) return;
    const id = revisionRef.current;
    let msg: string = en.cleanup.copied;
    try {
      await navigator.clipboard.writeText(result.output);
    } catch {
      msg = en.cleanup.copyUnavailable;
    }
    if (id === revisionRef.current) setFeedback(msg);
  }

  function downloadOutput() {
    if (!result) return;
    const blob = new Blob([result.output], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cleaned.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback(en.cleanup.downloaded);
  }

  return (
    <Layout current="text-cleanup" toolId="text-cleanup">
      <p className="tag">{en.cleanup.eyebrow}</p>
      <h1>{en.cleanup.title}</h1>
      <p className="subtitle">{en.cleanup.subtitle}</p>

      <div className="grid">
        <section className="editor-panel">
          <div className="row">
            <label htmlFor="cleanup-input">{en.cleanup.inputLabel}</label>
            <div className="button-group">
              <button
                type="button"
                className="file-btn"
                disabled={!ready}
                onClick={() => fileInputRef.current?.click()}
              >
                {en.cleanup.uploadLabel}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv,text/plain,text/markdown"
                className="file-input-hidden"
                aria-label={en.cleanup.uploadLabel}
                onChange={(e) => void onFileChange(e)}
              />
              <button
                type="button"
                disabled={!ready}
                onClick={() => replaceInput(sampleText)}
              >
                {en.cleanup.loadSample}
              </button>
              <button
                type="button"
                disabled={!ready}
                onClick={() => replaceInput("")}
              >
                {en.cleanup.clear}
              </button>
            </div>
          </div>

          <textarea
            id="cleanup-input"
            ref={inputRef}
            className="code-area"
            dir="auto"
            disabled={!ready}
            spellCheck={false}
            autoComplete="off"
            placeholder={en.cleanup.placeholder}
            onInput={(e) => schedule(e.currentTarget.value, options)}
          />

          <div
            className="options-grid"
            role="group"
            aria-label="Cleanup options"
          >
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={options.normalizeLineEndings}
                disabled={!ready}
                onChange={(e) =>
                  updateOption("normalizeLineEndings", e.currentTarget.checked)
                }
              />
              <span>Normalize line endings</span>
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={options.trimLines}
                disabled={!ready}
                onChange={(e) =>
                  updateOption("trimLines", e.currentTarget.checked)
                }
              />
              <span>Trim lines</span>
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={options.collapseSpaces}
                disabled={!ready}
                onChange={(e) =>
                  updateOption("collapseSpaces", e.currentTarget.checked)
                }
              />
              <span>Collapse spaces</span>
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={options.collapseBlankLines}
                disabled={!ready || options.removeEmptyLines}
                onChange={(e) =>
                  updateOption("collapseBlankLines", e.currentTarget.checked)
                }
              />
              <span>Collapse blank lines</span>
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={options.removeEmptyLines}
                disabled={!ready}
                onChange={(e) =>
                  updateOption("removeEmptyLines", e.currentTarget.checked)
                }
              />
              <span>Remove empty lines</span>
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={options.deduplicateLines}
                disabled={!ready}
                onChange={(e) =>
                  updateOption("deduplicateLines", e.currentTarget.checked)
                }
              />
              <span>Deduplicate lines</span>
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={options.caseSensitive}
                disabled={!ready || !options.deduplicateLines}
                onChange={(e) =>
                  updateOption("caseSensitive", e.currentTarget.checked)
                }
              />
              <span>Case-sensitive duplicates</span>
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={options.trimOuter}
                disabled={!ready}
                onChange={(e) =>
                  updateOption("trimOuter", e.currentTarget.checked)
                }
              />
              <span>Trim outer whitespace</span>
            </label>
            <label className="inline-field">
              <span>Sort lines</span>
              <select
                value={options.sortLines}
                disabled={!ready}
                onChange={(e) =>
                  updateOption(
                    "sortLines",
                    e.currentTarget.value as "none" | "asc" | "desc",
                  )
                }
              >
                <option value="none">Keep order</option>
                <option value="asc">A → Z</option>
                <option value="desc">Z → A</option>
              </select>
            </label>
          </div>

          <div className="row mt-4">
            <label htmlFor="cleanup-output">{en.cleanup.outputLabel}</label>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          {fileError && (
            <div className="callout callout-error" role="alert">
              {fileError}
            </div>
          )}

          <textarea
            id="cleanup-output"
            className="code-area"
            dir="auto"
            readOnly
            value={result?.output ?? ""}
            spellCheck={false}
            placeholder={en.cleanup.outputPlaceholder}
          />
        </section>

        <aside className="stats-aside">
          <h2>{en.cleanup.statsTitle}</h2>
          <dl>
            <div>
              <dt>Input lines</dt>
              <dd>{result ? result.stats.inputLines.toLocaleString("en-US") : status === en.cleanup.ready ? "0" : "—"}</dd>
            </div>
            <div>
              <dt>Output lines</dt>
              <dd>{result ? result.stats.outputLines.toLocaleString("en-US") : status === en.cleanup.ready ? "0" : "—"}</dd>
            </div>
            <div>
              <dt>Removed lines</dt>
              <dd>{result ? result.stats.removedLines.toLocaleString("en-US") : status === en.cleanup.ready ? "0" : "—"}</dd>
            </div>
            <div>
              <dt>Duplicates removed</dt>
              <dd>{result ? result.stats.removedDuplicates.toLocaleString("en-US") : status === en.cleanup.ready ? "0" : "—"}</dd>
            </div>
          </dl>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!result}
              onClick={copyOutput}
            >
              {en.cleanup.copyOutput}
            </button>
            <button
              type="button"
              className="btn-panel-secondary"
              disabled={!result}
              onClick={downloadOutput}
            >
              {en.cleanup.downloadOutput}
            </button>
            <span className="status-text" role="status">
              {feedback}
            </span>
          </div>
        </aside>
      </div>

      <details>
        <summary>What stays private?</summary>
        <p>
          Text cleanup runs locally in a Web Worker powered by{" "}
          <code>@privy-tools/text</code> with strict{" "}
          <code>connect-src &apos;none&apos;</code> headers. Your drafts and
          files are never uploaded or saved.
        </p>
      </details>
    </Layout>
  );
}
