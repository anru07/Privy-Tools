import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes, validateImageCandidate } from "../../packages/image/src";
import { countText } from "../../packages/text/src";
import { Layout } from "../components/Layout";
import {
  createOcrSession,
  OCR_LANGUAGES,
  type OcrLanguage,
  type OcrSession,
} from "../lib/ocrEngine";

export function ImageToTextPage() {
  const [language, setLanguage] = useState<OcrLanguage>("eng");
  const [file, setFile] = useState<File>();
  const [previewUrl, setPreviewUrl] = useState<string>();
  const [outputText, setOutputText] = useState("");
  const [confidence, setConfidence] = useState<number>();
  const [progress, setProgress] = useState<number>(0);
  const [status, setStatus] = useState("Ready — no OCR assets loaded yet");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>();

  const sessionRef = useRef<OcrSession | null>(null);
  const previewUrlRef = useRef<string | undefined>(undefined);
  const downloadUrlRef = useRef<string | undefined>(undefined);

  function revokePreview() {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = undefined;
  }

  function revokeDownload() {
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
  }

  function clearAll() {
    void sessionRef.current?.cancel();
    sessionRef.current = null;
    revokePreview();
    revokeDownload();
    setFile(undefined);
    setPreviewUrl(undefined);
    setOutputText("");
    setConfidence(undefined);
    setDownloadUrl(undefined);
    setProgress(0);
    setError("");
    setBusy(false);
    setStatus("Ready — no OCR assets loaded yet");
  }

  useEffect(() => {
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      void sessionRef.current?.cancel();
      revokePreview();
      revokeDownload();
    };
  }, []);

  useEffect(() => {
    revokeDownload();
    if (!outputText) {
      setDownloadUrl(undefined);
      return;
    }
    const blob = new Blob([outputText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    downloadUrlRef.current = url;
    setDownloadUrl(url);
  }, [outputText]);

  function handleFile(next: File | undefined) {
    if (!next) return;
    setError("");
    const check = validateImageCandidate({
      name: next.name,
      type: next.type,
      size: next.size,
    });
    if (!check.ok) {
      setError(check.message);
      return;
    }
    revokePreview();
    const url = URL.createObjectURL(next);
    previewUrlRef.current = url;
    setFile(next);
    setPreviewUrl(url);
    setOutputText("");
    setConfidence(undefined);
    setProgress(0);
    setStatus("Image ready — click Run OCR to load local engine");
  }

  async function runOcr() {
    if (!file) return;
    setBusy(true);
    setError("");
    setProgress(0);
    setStatus("Loading local OCR engine…");
    const session = createOcrSession(language, (p) => {
      setProgress(Math.round(p.progress * 100));
      setStatus(`${p.status} (${Math.round(p.progress * 100)}%)`);
    });
    sessionRef.current = session;
    try {
      const res = await session.run(file);
      setOutputText(res.text);
      setConfidence(res.confidence);
      setProgress(100);
      setStatus(
        res.text
          ? `OCR complete (${res.confidence}% confidence)`
          : "No readable text detected in this image",
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "OCR failed.";
      if (msg.toLowerCase().includes("cancel")) {
        setStatus("OCR cancelled");
      } else {
        setError(msg);
        setStatus("OCR failed");
      }
    } finally {
      sessionRef.current = null;
      setBusy(false);
    }
  }

  async function copyText() {
    if (!outputText) return;
    if (!navigator.clipboard?.writeText) {
      setStatus("Clipboard unavailable — select and copy manually");
      return;
    }
    try {
      await navigator.clipboard.writeText(outputText);
      setStatus("Text copied");
    } catch {
      setStatus("Clipboard blocked — select and copy manually");
    }
  }

  const langInfo =
    OCR_LANGUAGES.find((l) => l.code === language) ?? OCR_LANGUAGES[0];
  const totalDownload = langInfo.engineBytes + langInfo.modelBytes;
  const stats = outputText ? countText(outputText) : null;

  return (
    <Layout current="image-to-text" toolId="image-to-text">
      <p className="tag">SELF-HOSTED LOCAL OCR</p>
      <h1>Image to text (OCR)</h1>
      <p className="subtitle">
        Extract text from photos and scanned pages privately in your browser
        using self-hosted Tesseract WebAssembly. Zero third-party CDNs, zero
        uploads — language models download only when you click Run OCR.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="OCR workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e: DragEvent<HTMLElement>) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <div className="row">
            <span className="section-label">Image &amp; language</span>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          <div className="toolbar">
            <label className="btn btn-primary file-btn">
              <span>Choose image</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                className="file-input-hidden"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  handleFile(e.currentTarget.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
            </label>
            <label className="inline-field">
              <span>Language</span>
              <select
                value={language}
                disabled={busy}
                onChange={(e) => setLanguage(e.currentTarget.value as OcrLanguage)}
              >
                {OCR_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({formatBytes(l.modelBytes)} model)
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="callout callout-ok mt-3" role="note">
            <strong>Lazy same-origin download:</strong> First run for{" "}
            <strong>{langInfo.label}</strong> fetches ~
            <strong>{formatBytes(totalDownload)}</strong> (
            {formatBytes(langInfo.engineBytes)} WASM engine +{" "}
            {formatBytes(langInfo.modelBytes)} model) from this site only and
            caches it in your browser. Zero external servers or uploads.
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {!file ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop a PNG, JPEG, or WebP image here</strong> or click
                &ldquo;Choose image&rdquo;.
              </p>
              <p className="muted-text">
                Clear, high-contrast scans give the highest accuracy. Supports
                English, Malayalam, and Hindi locally.
              </p>
            </div>
          ) : (
            <div className="preview-grid mt-4">
              {previewUrl && (
                <figure className="preview-box">
                  <figcaption>
                    {file.name} ({formatBytes(file.size)})
                  </figcaption>
                  <img src={previewUrl} alt="OCR source image preview" />
                </figure>
              )}
            </div>
          )}

          {busy && (
            <div className="mt-3">
              <progress max={100} value={progress} aria-label="OCR progress" />
            </div>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={!file || busy}
              onClick={() => void runOcr()}
            >
              {busy ? "Running OCR…" : "Run OCR"}
            </button>
            {busy && (
              <button
                type="button"
                onClick={() => void sessionRef.current?.cancel()}
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={!file && !outputText && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>

          {(outputText || confidence !== undefined) && (
            <>
              <label className="field-label mt-4" htmlFor="ocr-output">
                Recognized text (editable)
              </label>
              <textarea
                id="ocr-output"
                className="code-area"
                value={outputText}
                onChange={(e) => setOutputText(e.currentTarget.value)}
                placeholder="Extracted text will appear here."
              />
              <div className="toolbar">
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!outputText}
                  onClick={() => void copyText()}
                >
                  Copy text
                </button>
              </div>
            </>
          )}
        </section>

        <aside className="stats-aside" aria-label="OCR summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Language</dt>
              <dd>{langInfo.code.toUpperCase()}</dd>
            </div>
            <div>
              <dt>Confidence</dt>
              <dd>{confidence !== undefined ? `${confidence}%` : "—"}</dd>
            </div>
            <div>
              <dt>Words</dt>
              <dd>{stats ? stats.words.toLocaleString("en-US") : "—"}</dd>
            </div>
            <div>
              <dt>Characters</dt>
              <dd>{stats ? stats.characters.toLocaleString("en-US") : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Self-hosted Tesseract.js WASM (`connect-src &apos;self&apos;`,
            route-scoped CSP). Images never leave your device.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={(file?.name.replace(/\.[^.]+$/, "") || "ocr") + ".txt"}
              >
                Download .txt
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
