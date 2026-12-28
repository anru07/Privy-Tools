import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import type {
  PageNumberFormat,
  PageNumberPosition,
} from "../../packages/pdf/src";
import { Layout } from "../components/Layout";
import type { PdfWorkerResponse } from "../pdf.worker";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function PdfPageNumbersPage() {
  const [ready, setReady] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileBytes, setFileBytes] = useState<Uint8Array>();
  const [pageCount, setPageCount] = useState(0);
  const [position, setPosition] =
    useState<PageNumberPosition>("bottom-center");
  const [format, setFormat] = useState<PageNumberFormat>("page-n-of-total");
  const [startNumber, setStartNumber] = useState(1);
  const [skipFirstPage, setSkipFirstPage] = useState(false);
  const [fontSize, setFontSize] = useState(11);
  const [margin, setMargin] = useState(24);
  const [status, setStatus] = useState("Starting PDF engine…");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [outputSize, setOutputSize] = useState<number>();

  const workerRef = useRef<Worker | null>(null);
  const downloadUrlRef = useRef<string | undefined>(undefined);
  const revisionRef = useRef(0);

  function clearOutput() {
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setDownloadUrl(undefined);
    setOutputSize(undefined);
  }

  function clearAll() {
    revisionRef.current++;
    clearOutput();
    setFileName("");
    setFileBytes(undefined);
    setPageCount(0);
    setError("");
    setBusy(false);
    setStatus(ready ? "Ready — PDFs stay on your device" : "Starting PDF engine…");
  }

  useEffect(() => {
    function fail() {
      setStatus("PDF worker unavailable in this browser");
      setReady(false);
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("../pdf.worker.ts", import.meta.url), {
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
    }: MessageEvent<"ready" | PdfWorkerResponse>) => {
      if (data === "ready") {
        setReady(true);
        setStatus("Ready — PDFs stay on your device");
        return;
      }
      if (data.id !== revisionRef.current) return;
      if (data.action === "inspect") {
        if (!data.result.ok) {
          setError(data.result.message);
          setStatus("Could not read PDF");
          return;
        }
        setPageCount(data.result.pageCount);
        setStatus(`${data.result.pageCount} page(s) loaded locally`);
        return;
      }
      if (data.action === "pageNumbers") {
        setBusy(false);
        if (!data.result.ok) {
          setError(data.result.message);
          setStatus("Could not number PDF");
          return;
        }
        const copy = new Uint8Array(data.result.bytes.byteLength);
        copy.set(data.result.bytes);
        const blob = new Blob([copy], { type: "application/pdf" });
        clearOutput();
        const nextUrl = URL.createObjectURL(blob);
        downloadUrlRef.current = nextUrl;
        setDownloadUrl(nextUrl);
        setOutputSize(blob.size);
        setError("");
        setStatus("Numbered PDF ready");
      }
    };
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      worker.terminate();
      clearOutput();
    };
  }, []);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    clearOutput();
    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("PDF exceeds the 50 MB browser safety limit.");
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    setFileName(file.name);
    setFileBytes(bytes);
    revisionRef.current++;
    workerRef.current?.postMessage({
      id: revisionRef.current,
      action: "inspect",
      name: file.name,
      bytes,
    });
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    void handleFile(e.currentTarget.files?.[0]);
    e.currentTarget.value = "";
  }

  function onDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  }

  function applyNumbers() {
    if (!ready || !workerRef.current || !fileBytes) return;
    setBusy(true);
    setError("");
    setStatus("Adding page numbers…");
    revisionRef.current++;
    workerRef.current.postMessage({
      id: revisionRef.current,
      action: "pageNumbers",
      name: fileName,
      bytes: fileBytes,
      options: {
        position,
        format,
        startNumber,
        skipFirstPage,
        fontSize,
        margin,
      },
    });
  }

  const numberedCount = Math.max(0, pageCount - (skipFirstPage ? 1 : 0));

  return (
    <Layout current="pdf-page-numbers" toolId="pdf-page-numbers">
      <p className="tag">LOCAL PDF PAGINATION</p>
      <h1>Add PDF page numbers</h1>
      <p className="subtitle">
        Stamp crisp vector page numbers onto any PDF right inside your browser.
        Choose position, numbering style, starting number, margins, and optional
        cover-page skipping — zero uploads.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="PDF page numbering workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="row">
            <span className="section-label">PDF &amp; numbering options</span>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          <div className="toolbar">
            <label className="btn btn-primary file-btn">
              <span>Choose PDF</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="file-input-hidden"
                onChange={onFileChange}
              />
            </label>
          </div>

          <div className="options-grid mt-4">
            <label className="inline-field">
              <span>Position</span>
              <select
                value={position}
                onChange={(e) => {
                  setPosition(e.currentTarget.value as PageNumberPosition);
                  clearOutput();
                }}
              >
                <option value="bottom-center">Bottom center</option>
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
                <option value="top-center">Top center</option>
                <option value="top-right">Top right</option>
                <option value="top-left">Top left</option>
              </select>
            </label>
            <label className="inline-field">
              <span>Format</span>
              <select
                value={format}
                onChange={(e) => {
                  setFormat(e.currentTarget.value as PageNumberFormat);
                  clearOutput();
                }}
              >
                <option value="page-n-of-total">Page 1 of 10</option>
                <option value="n-of-total">1 / 10</option>
                <option value="page-n">Page 1</option>
                <option value="n">1</option>
              </select>
            </label>
            <label className="inline-field">
              <span>Start at</span>
              <input
                type="number"
                className="num-input"
                min={0}
                max={9999}
                value={startNumber}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setStartNumber(Number.isInteger(v) && v >= 0 ? v : 1);
                  clearOutput();
                }}
              />
            </label>
            <label className="inline-field">
              <span>Font size (pt)</span>
              <input
                type="number"
                className="num-input"
                min={8}
                max={32}
                value={fontSize}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setFontSize(Number.isFinite(v) ? Math.max(8, Math.min(32, v)) : 11);
                  clearOutput();
                }}
              />
            </label>
            <label className="inline-field">
              <span>Margin (pt)</span>
              <input
                type="number"
                className="num-input"
                min={12}
                max={72}
                value={margin}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setMargin(Number.isFinite(v) ? Math.max(12, Math.min(72, v)) : 24);
                  clearOutput();
                }}
              />
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={skipFirstPage}
                onChange={(e) => {
                  setSkipFirstPage(e.currentTarget.checked);
                  clearOutput();
                }}
              />
              <span>Skip first page</span>
            </label>
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {pageCount === 0 && (
            <div className="drop-placeholder">
              <p>
                <strong>Drop an unencrypted PDF here</strong> or click
                &ldquo;Choose PDF&rdquo;.
              </p>
              <p className="muted-text">
                Up to 50 MB / 500 pages. Vector Helvetica text keeps files sharp
                at any zoom level.
              </p>
            </div>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={!ready || busy || !fileBytes || pageCount === 0}
              onClick={applyNumbers}
            >
              {busy ? "Stamping PDF…" : "Add page numbers"}
            </button>
            <button
              type="button"
              disabled={!fileBytes && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="Numbering summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Total pages</dt>
              <dd>{pageCount || "—"}</dd>
            </div>
            <div>
              <dt>Numbered pages</dt>
              <dd>{pageCount ? numberedCount : "—"}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{outputSize !== undefined ? formatBytes(outputSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Stamped locally inside an isolated Web Worker using{" "}
            <code>@privy-tools/pdf</code>. Files never leave your device.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={(fileName.replace(/\.pdf$/i, "") || "document") + "-numbered.pdf"}
              >
                Download numbered PDF
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
