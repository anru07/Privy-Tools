import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import { Layout } from "../components/Layout";
import { en } from "../i18n/en";
import type { PdfWorkerResponse } from "../pdf.worker";

export function PdfSplitterPage() {
  const [ready, setReady] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [pageCount, setPageCount] = useState<number>();
  const [range, setRange] = useState("1");
  const [status, setStatus] = useState<string>(en.pdfSplitter.starting);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [outPages, setOutPages] = useState<number>();
  const [outSize, setOutSize] = useState<number>();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bytesRef = useRef<Uint8Array | undefined>(undefined);
  const workerRef = useRef<Worker | null>(null);
  const downloadUrlRef = useRef<string | undefined>(undefined);
  const revisionRef = useRef(0);

  function revokeDownload(url?: string) {
    if (url) URL.revokeObjectURL(url);
  }

  function clearAll() {
    revisionRef.current++;
    bytesRef.current = undefined;
    revokeDownload(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setFileName("");
    setFileSize(0);
    setPageCount(undefined);
    setRange("1");
    setDownloadUrl(undefined);
    setOutPages(undefined);
    setOutSize(undefined);
    setError("");
    setBusy(false);
    setStatus(ready ? en.pdfSplitter.ready : en.pdfSplitter.starting);
  }

  useEffect(() => {
    function fail() {
      setStatus(en.pdfSplitter.unavailable);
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
        setStatus(en.pdfSplitter.ready);
        return;
      }
      if (data.id !== revisionRef.current) return;
      setBusy(false);
      if (data.action === "inspect") {
        if (!data.result.ok) {
          setError(data.result.message);
          setPageCount(undefined);
          setStatus(en.pdfSplitter.error);
          return;
        }
        setError("");
        setPageCount(data.result.pageCount);
        setRange(
          data.result.pageCount > 1 ? `1-${data.result.pageCount}` : "1",
        );
        setStatus("PDF loaded locally");
        return;
      }
      if (data.action === "split") {
        if (!data.result.ok) {
          setError(data.result.message);
          setStatus(en.pdfSplitter.error);
          return;
        }
        const copy = new Uint8Array(data.result.bytes.byteLength);
        copy.set(data.result.bytes);
        const blob = new Blob([copy], { type: "application/pdf" });
        revokeDownload(downloadUrlRef.current);
        const nextUrl = URL.createObjectURL(blob);
        downloadUrlRef.current = nextUrl;
        setDownloadUrl(nextUrl);
        setOutPages(data.result.pageCount);
        setOutSize(blob.size);
        setError("");
        setStatus("Split PDF ready");
      }
    };
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      worker.terminate();
      revokeDownload(downloadUrlRef.current);
    };
  }, []);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    revokeDownload(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setDownloadUrl(undefined);
    setOutPages(undefined);
    setOutSize(undefined);
    const MAX_FILE_BYTES = 50 * 1024 * 1024;
    if (file.size === 0) {
      setError(`"${file.name}" is empty.`);
      setStatus(en.pdfSplitter.error);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(`"${file.name}" exceeds the 50 MB per-file limit.`);
      setStatus(en.pdfSplitter.error);
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    bytesRef.current = bytes;
    setFileName(file.name);
    setFileSize(file.size);
    setBusy(true);
    setStatus("Inspecting…");
    const id = ++revisionRef.current;
    workerRef.current?.postMessage({
      id,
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

  function splitNow() {
    if (!bytesRef.current || !pageCount) return;
    setError("");
    setBusy(true);
    setStatus("Extracting pages…");
    const id = ++revisionRef.current;
    workerRef.current?.postMessage({
      id,
      action: "split",
      name: fileName,
      bytes: bytesRef.current,
      range,
    });
  }

  function downloadSplit() {
    if (!downloadUrl || !fileName) return;
    const base = fileName.replace(/\.pdf$/i, "") || "document";
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `${base}-split.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <Layout current="pdf-splitter" toolId="pdf-splitter">
      <p className="tag">{en.pdfSplitter.eyebrow}</p>
      <h1>{en.pdfSplitter.title}</h1>
      <p className="subtitle">{en.pdfSplitter.subtitle}</p>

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
            <span className="section-label">PDF file (up to 50 MB)</span>
            <div className="button-group">
              <button
                type="button"
                className="btn-primary"
                disabled={!ready}
                onClick={() => fileInputRef.current?.click()}
              >
                Choose PDF
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="file-input-hidden"
                aria-label="Choose PDF"
                onChange={onFileChange}
              />
              {fileName && (
                <button type="button" onClick={clearAll}>
                  Clear
                </button>
              )}
            </div>
          </div>

          {!fileName && (
            <div className="drop-placeholder">
              <p>
                Drop a PDF file here to extract specific pages locally (e.g.{" "}
                <code>1-3, 5</code>).
              </p>
              <p className="muted-text">
                Password-protected or corrupted PDFs are reported clearly.
              </p>
            </div>
          )}

          {pageCount !== undefined && (
            <div className="options-grid mt-4">
              <label className="inline-field">
                <span>Pages</span>
                <input
                  type="text"
                  className="search-input"
                  value={range}
                  placeholder="e.g. 1-3, 5"
                  onChange={(e) => setRange(e.currentTarget.value)}
                />
              </label>
            </div>
          )}

          {pageCount !== undefined && (
            <div className="toolbar">
              <button
                type="button"
                className="btn-primary"
                disabled={!ready || busy}
                onClick={splitNow}
              >
                Extract pages
              </button>
              <span className="status-text" role="status">
                {status}
              </span>
            </div>
          )}

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {outPages !== undefined && outSize !== undefined && (
            <div className="callout callout-ok" role="status">
              Extracted <strong>{outPages}</strong>{" "}
              {outPages === 1 ? "page" : "pages"} ({formatBytes(outSize)}).
            </div>
          )}
        </section>

        <aside className="stats-aside">
          <h2>Split summary</h2>
          <dl>
            <div>
              <dt>Source size</dt>
              <dd>{fileSize ? formatBytes(fileSize) : "—"}</dd>
            </div>
            <div>
              <dt>Source pages</dt>
              <dd>{pageCount ?? "—"}</dd>
            </div>
            <div>
              <dt>Output pages</dt>
              <dd>{outPages ?? "—"}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{outSize !== undefined ? formatBytes(outSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Digital signatures cannot be preserved when pages are extracted into
            a new PDF.
          </p>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!downloadUrl}
              onClick={downloadSplit}
            >
              Download split PDF
            </button>
          </div>
        </aside>
      </div>

      <details>
        <summary>What stays private?</summary>
        <p>
          PDF splitting runs entirely inside a local Web Worker powered by{" "}
          <code>@privy-tools/pdf</code> and <code>pdf-lib</code> (MIT) with
          strict <code>connect-src &apos;none&apos;</code> headers. No files are
          uploaded or stored.
        </p>
      </details>
    </Layout>
  );
}
