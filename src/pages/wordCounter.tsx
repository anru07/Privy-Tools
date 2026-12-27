import { useEffect, useRef, useState } from "react";
import type { TextStats } from "../../packages/text/src";
import { Layout } from "../components/Layout";
import { en } from "../i18n/en";

const keys = Object.keys(en.counter.metrics) as (keyof TextStats)[];
const sample = "Hello, world!\nനമസ്കാരം 🌍\nCafé and café";

export function WordCounterPage() {
  const [stats, show] = useState<TextStats>();
  const [status, report] = useState<string>(en.counter.starting);
  const [feedback, notify] = useState("");
  const [hasText, setHasText] = useState(false);
  const [ready, setReady] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const counter = useRef<Worker | null>(null);
  const timer = useRef<number>(0);
  const revision = useRef(0);

  function update(value: string) {
    const id = ++revision.current;
    window.clearTimeout(timer.current);
    notify("");
    show(undefined);
    setHasText(value.length > 0);
    if (!value) {
      report(en.counter.ready);
      return;
    }
    if (value.length > 500000) {
      report(en.counter.tooLong);
      return;
    }
    report(en.counter.counting);
    timer.current = window.setTimeout(
      () => counter.current?.postMessage({ id, value }),
      150,
    );
  }

  function replace(value: string) {
    if (!field.current) return;
    field.current.value = value;
    update(value);
    field.current.focus();
  }

  useEffect(() => {
    function fail() {
      report(en.counter.unavailable);
      setReady(false);
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("../counter.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      fail();
      return;
    }
    counter.current = worker;
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (data === "ready") {
        setReady(true);
        report(en.counter.ready);
        return;
      }
      if (data.id !== revision.current) return;
      if (!data.stats) {
        fail();
        return;
      }
      show(data.stats);
      report(en.counter.updated);
    };
    const reset = () => {
      if (field.current) field.current.value = "";
      update("");
    };
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("pagehide", reset);
      worker.terminate();
      window.clearTimeout(timer.current);
    };
  }, []);

  async function copy() {
    if (!stats) return;
    const id = revision.current;
    let message: string = en.counter.copied;
    try {
      await navigator.clipboard.writeText(
        keys.map((k) => en.counter.metrics[k] + ": " + stats[k]).join("\n"),
      );
    } catch {
      message = en.counter.copyUnavailable;
    }
    if (id === revision.current) notify(message);
  }

  return (
    <Layout current="word-counter" toolId="word-counter">
      <p className="tag">{en.counter.eyebrow}</p>
      <h1>{en.counter.title}</h1>
      <p className="subtitle">{en.counter.subtitle}</p>
      <div className="grid">
        <section className="editor-panel">
          <div className="row">
            <label htmlFor="draft">{en.counter.inputLabel}</label>
            <button type="button" disabled={!ready} onClick={() => replace("")}>
              {en.counter.clear}
            </button>
          </div>
          <textarea
            id="draft"
            className="text-input"
            ref={field}
            dir="auto"
            disabled={!ready}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            placeholder={en.counter.placeholder}
            onInput={(e) => update(e.currentTarget.value)}
          />
          <div className="row">
            {!hasText && (
              <button
                type="button"
                disabled={!ready}
                onClick={() => replace(sample)}
              >
                {en.counter.tryExample}
              </button>
            )}
            <span className="status-text" role="status">
              {status}
            </span>
          </div>
        </section>
        <aside className="stats-aside">
          <h2>{en.counter.liveTitle}</h2>
          <dl>
            {keys.map((k) => (
              <div key={k}>
                <dt>{en.counter.metrics[k]}</dt>
                <dd>
                  {stats
                    ? stats[k].toLocaleString("en-US")
                    : status === en.counter.ready
                      ? "0"
                      : "—"}
                </dd>
              </div>
            ))}
          </dl>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!stats}
              onClick={copy}
            >
              {en.counter.copy}
            </button>
            <span className="status-text" role="status">
              {feedback}
            </span>
          </div>
        </aside>
      </div>
      <details>
        <summary>How are characters counted?</summary>
        <p>
          A visible character can contain several Unicode code points. For
          example, 👍🏽 counts as one character, two code points and eight UTF-8
          bytes. Word boundaries use your browser’s English Unicode segmenter.
          Counts can vary by browser.
        </p>
        <p>
          Without spaces excludes whitespace, including line breaks. A final
          newline starts an empty line. Pasting converts Windows line endings to
          a single newline.
        </p>
      </details>
      <details>
        <summary>What stays private?</summary>
        <p>
          After the counter loads, it works without a connection until you
          reload. We don’t save your draft or upload it. Copy counts sends only
          numbers and labels to your clipboard. Clear empties the editor.
          Browser extensions, keyboards and clipboard history are outside our
          control.
        </p>
      </details>
    </Layout>
  );
}
