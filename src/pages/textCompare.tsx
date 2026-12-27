import { useEffect, useRef, useState } from "react";
import type { LineDiffResult } from "../../packages/text/src";
import { Layout } from "../components/Layout";
import type { DiffWorkerResponse } from "../diff.worker";
import { en } from "../i18n/en";

const sampleOriginal = [
  "Privy Tools",
  "Runs in your browser",
  "Word & character counter",
  "No sign-in required",
  "MIT licensed",
].join("\n");

const sampleModified = [
  "Privy Tools",
  "Runs locally in your browser",
  "Word & character counter",
  "JSON formatter & validator",
  "Text cleanup & comparison",
  "No sign-in required",
  "MIT licensed",
].join("\n");

export function TextComparePage() {
  const [ready, setReady] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [status, setStatus] = useState<string>(en.compare.starting);
  const [feedback, setFeedback] = useState("");
  const [result, setResult] = useState<LineDiffResult>();

  const originalRef = useRef<HTMLTextAreaElement>(null);
  const modifiedRef = useRef<HTMLTextAreaElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<number>(0);
  const revisionRef = useRef(0);

  function schedule(
    orig: string,
    mod: string,
    nextIgnoreCase: boolean,
    nextIgnoreWhitespace: boolean,
    immediate = false,
  ) {
    const id = ++revisionRef.current;
    window.clearTimeout(timerRef.current);
    setFeedback("");

    if (!orig && !mod) {
      setResult(undefined);
      setStatus(en.compare.ready);
      return;
    }

    setStatus(en.compare.processing);
    const send = () =>
      workerRef.current?.postMessage({
        id,
        original: orig,
        modified: mod,
        options: {
          ignoreCase: nextIgnoreCase,
          ignoreWhitespace: nextIgnoreWhitespace,
        },
      });

    if (immediate) send();
    else timerRef.current = window.setTimeout(send, 150);
  }

  function loadSample() {
    if (!originalRef.current || !modifiedRef.current) return;
    originalRef.current.value = sampleOriginal;
    modifiedRef.current.value = sampleModified;
    schedule(sampleOriginal, sampleModified, ignoreCase, ignoreWhitespace, true);
  }

  function swap() {
    if (!originalRef.current || !modifiedRef.current) return;
    const orig = originalRef.current.value;
    const mod = modifiedRef.current.value;
    originalRef.current.value = mod;
    modifiedRef.current.value = orig;
    schedule(mod, orig, ignoreCase, ignoreWhitespace, true);
  }

  function clearAll() {
    if (!originalRef.current || !modifiedRef.current) return;
    originalRef.current.value = "";
    modifiedRef.current.value = "";
    schedule("", "", ignoreCase, ignoreWhitespace, true);
    originalRef.current.focus();
  }

  useEffect(() => {
    function fail() {
      setStatus(en.compare.unavailable);
      setReady(false);
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("../diff.worker.ts", import.meta.url), {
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
    }: MessageEvent<"ready" | DiffWorkerResponse>) => {
      if (data === "ready") {
        setReady(true);
        setStatus(en.compare.ready);
        return;
      }
      if (data.id !== revisionRef.current) return;
      if (!data.result) {
        fail();
        return;
      }
      setResult(data.result);
      setStatus(data.result.ok ? en.compare.updated : en.compare.error);
    };
    const reset = () => {
      if (originalRef.current) originalRef.current.value = "";
      if (modifiedRef.current) modifiedRef.current.value = "";
      schedule("", "", false, false, true);
    };
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("pagehide", reset);
      worker.terminate();
      window.clearTimeout(timerRef.current);
    };
  }, []);

  async function copyDiff() {
    if (!result || !result.ok) return;
    const id = revisionRef.current;
    let msg: string = en.compare.copied;
    try {
      await navigator.clipboard.writeText(result.unified);
    } catch {
      msg = en.compare.copyUnavailable;
    }
    if (id === revisionRef.current) setFeedback(msg);
  }

  return (
    <Layout current="text-compare" toolId="text-compare">
      <p className="tag">{en.compare.eyebrow}</p>
      <h1>{en.compare.title}</h1>
      <p className="subtitle">{en.compare.subtitle}</p>

      <div className="grid">
        <section className="editor-panel">
          <div className="row">
            <span className="section-label">Texts to compare</span>
            <div className="button-group">
              <button type="button" disabled={!ready} onClick={loadSample}>
                {en.compare.loadSample}
              </button>
              <button type="button" disabled={!ready} onClick={swap}>
                {en.compare.swap}
              </button>
              <button type="button" disabled={!ready} onClick={clearAll}>
                {en.compare.clear}
              </button>
            </div>
          </div>

          <div className="compare-inputs">
            <div>
              <label htmlFor="compare-original" className="field-label">
                {en.compare.originalLabel}
              </label>
              <textarea
                id="compare-original"
                ref={originalRef}
                className="code-area"
                dir="auto"
                disabled={!ready}
                spellCheck={false}
                placeholder={en.compare.originalPlaceholder}
                onInput={() =>
                  schedule(
                    originalRef.current?.value ?? "",
                    modifiedRef.current?.value ?? "",
                    ignoreCase,
                    ignoreWhitespace,
                  )
                }
              />
            </div>
            <div>
              <label htmlFor="compare-modified" className="field-label">
                {en.compare.modifiedLabel}
              </label>
              <textarea
                id="compare-modified"
                ref={modifiedRef}
                className="code-area"
                dir="auto"
                disabled={!ready}
                spellCheck={false}
                placeholder={en.compare.modifiedPlaceholder}
                onInput={() =>
                  schedule(
                    originalRef.current?.value ?? "",
                    modifiedRef.current?.value ?? "",
                    ignoreCase,
                    ignoreWhitespace,
                  )
                }
              />
            </div>
          </div>

          <div className="toolbar">
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={ignoreCase}
                disabled={!ready}
                onChange={(e) => {
                  const next = e.currentTarget.checked;
                  setIgnoreCase(next);
                  schedule(
                    originalRef.current?.value ?? "",
                    modifiedRef.current?.value ?? "",
                    next,
                    ignoreWhitespace,
                    true,
                  );
                }}
              />
              <span>Ignore case</span>
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={ignoreWhitespace}
                disabled={!ready}
                onChange={(e) => {
                  const next = e.currentTarget.checked;
                  setIgnoreWhitespace(next);
                  schedule(
                    originalRef.current?.value ?? "",
                    modifiedRef.current?.value ?? "",
                    ignoreCase,
                    next,
                    true,
                  );
                }}
              />
              <span>Ignore outer whitespace</span>
            </label>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          {result && !result.ok && (
            <div className="callout callout-error" role="alert">
              {result.error}
            </div>
          )}

          {result && result.ok && (
            <div
              className="diff-view"
              role="region"
              aria-label="Line-by-line comparison result"
            >
              {result.lines.length === 0 ? (
                <p className="muted-text">Both inputs are empty.</p>
              ) : (
                <table className="diff-table">
                  <thead className="skip-link">
                    <tr>
                      <th scope="col">Old line</th>
                      <th scope="col">New line</th>
                      <th scope="col">Change</th>
                      <th scope="col">Content</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.lines.map((line, index) => {
                      const marker =
                        line.type === "added"
                          ? "+"
                          : line.type === "removed"
                            ? "−"
                            : " ";
                      return (
                        <tr key={index} className={`diff-row diff-${line.type}`}>
                          <td className="diff-num">{line.oldLine ?? ""}</td>
                          <td className="diff-num">{line.newLine ?? ""}</td>
                          <td className="diff-marker" aria-label={line.type}>
                            {marker}
                          </td>
                          <td className="diff-text">{line.text || " "}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>

        <aside className="stats-aside">
          <h2>{en.compare.statsTitle}</h2>
          <dl>
            <div>
              <dt>Added lines</dt>
              <dd>
                {result && result.ok
                  ? result.stats.added.toLocaleString("en-US")
                  : status === en.compare.ready
                    ? "0"
                    : "—"}
              </dd>
            </div>
            <div>
              <dt>Removed lines</dt>
              <dd>
                {result && result.ok
                  ? result.stats.removed.toLocaleString("en-US")
                  : status === en.compare.ready
                    ? "0"
                    : "—"}
              </dd>
            </div>
            <div>
              <dt>Unchanged lines</dt>
              <dd>
                {result && result.ok
                  ? result.stats.unchanged.toLocaleString("en-US")
                  : status === en.compare.ready
                    ? "0"
                    : "—"}
              </dd>
            </div>
          </dl>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!result || !result.ok || result.lines.length === 0}
              onClick={copyDiff}
            >
              {en.compare.copyDiff}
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
          Comparison runs locally inside a Web Worker powered by{" "}
          <code>@privy-tools/text</code> with strict{" "}
          <code>connect-src &apos;none&apos;</code> headers. Drafts are never
          uploaded or persisted.
        </p>
      </details>
    </Layout>
  );
}
