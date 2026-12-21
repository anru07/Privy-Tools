import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { TextStats } from "../packages/text/src";
import "./style.css";

const metrics = {
  words: "Words",
  characters: "Characters",
  nonSpace: "Without spaces",
  lines: "Lines",
  bytes: "UTF-8 bytes",
  codePoints: "Code points",
};
const keys = Object.keys(metrics) as (keyof TextStats)[];
const sample = "Hello, world!\nനമസ്കാരം 🌍\nCafé and café";
function App() {
  const [dark, toggle] = useState(
    matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [stats, show] = useState<TextStats>();
  const [status, report] = useState("Starting…");
  const [feedback, notify] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const counter = useRef<Worker | null>(null);
  const timer = useRef<number>(0);
  const [ready, setReady] = useState(false);
  function update(value: string) {
    const id = ++revision.current;
    window.clearTimeout(timer.current);
    notify("");
    show(undefined);
    if (!value) {
      report("Ready");
      return;
    }
    if (value.length > 500000) {
      report(
        "Text too long. Try a smaller section (up to 500,000 UTF-16 units).",
      );
      return;
    }
    report("Counting…");
    timer.current = window.setTimeout(
      () => counter.current?.postMessage({ id, value }),
      150,
    );
  }
  function replace(value: string) {
    field.current!.value = value;
    update(value);
    field.current!.focus();
  }
  useEffect(() => {
    function fail() {
      report(
        "Counting unavailable. Use a browser with Web Workers and Intl.Segmenter.",
      );
      setReady(false);
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("./counter.worker.ts", import.meta.url), {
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
        report("Ready");
        return;
      }
      if (data.id !== revision.current) return;
      if (!data.stats) {
        fail();
        return;
      }
      show(data.stats);
      report("Updated");
    };
    const reset = () => {
      field.current!.value = "";
      update("");
    };
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("pagehide", reset);
      worker.terminate();
      window.clearTimeout(timer.current);
    };
  }, []);
  const revision = useRef(0);
  async function copy() {
    const id = revision.current;
    let message = "Counts copied";
    try {
      await navigator.clipboard.writeText(
        keys.map((k) => metrics[k] + ": " + stats![k]).join("\n"),
      );
    } catch {
      message = "Clipboard unavailable. Select the counts manually.";
    }
    if (id === revision.current) notify(message);
  }
  return (
    <div className={dark ? "dark" : "light"}>
      <header>
        <strong>
          <img src="/mark.svg" width="34" height="34" alt="" />
          Privy Tools
        </strong>
        <button onClick={() => toggle(!dark)}>
          {dark ? "☀ Light mode" : "☾ Dark mode"}
        </button>
      </header>
      <main>
        <p className="tag">TEXT TOOLS</p>
        <h1>Word &amp; character counter</h1>
        <p>
          Check a draft, a caption or a byte limit. Your text stays in this tab.
        </p>
        <div className="grid">
          <section>
            <div className="row">
              <label htmlFor="draft">Your text</label>
              <button disabled={!ready} onClick={() => replace("")}>
                Clear
              </button>
            </div>
            <textarea
              id="draft"
              ref={field}
              dir="auto"
              disabled={!ready}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              placeholder="Type or paste text here…"
              onInput={(e) => update(e.currentTarget.value)}
            />
            <div className="row">
              {!field.current?.value && (
                <button disabled={!ready} onClick={() => replace(sample)}>
                  Try an example
                </button>
              )}
              <span role="status">{status}</span>
            </div>
          </section>
          <aside>
            <h2>Live counts</h2>
            <dl>
              {keys.map((k) => (
                <div key={k}>
                  <dt>{metrics[k]}</dt>
                  <dd>
                    {stats
                      ? stats[k].toLocaleString("en-US")
                      : status === "Ready"
                        ? "0"
                        : "—"}
                  </dd>
                </div>
              ))}
            </dl>
            <button className="primary" disabled={!stats} onClick={copy}>
              Copy counts
            </button>
            <span role="status">{feedback}</span>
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
            newline starts an empty line. Pasting converts Windows line endings
            to a single newline.
          </p>
        </details>
        <details>
          <summary>What stays private?</summary>
          <p>
            After the counter loads, it works without a connection until you
            reload. We don’t save your draft or upload it. Copy counts sends
            only numbers and labels to your clipboard. Clear empties the editor.
            Browser extensions, keyboards and clipboard history are outside our
            control.
          </p>
        </details>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
