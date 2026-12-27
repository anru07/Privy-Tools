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

interface QueuedPdf {
  uid: number;
  name: string;
  size: number;
  bytes: Uint8Array;
}

export function PdfMergerPage() {
  const [ready, setReady] = useState(false);
  const [files, setFiles] = useState<QueuedPdf[]>([]);
  const [status, setStatus] = useState<string>(en.pdfMerger.starting);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [mergedPages, setMergedPages] = useState<number>();
  const [mergedSize, setMergedSize] = useState<number>();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const downloadUrlRef = useRef<string | undefined>(undefined);
  const uidRef = useRef(0);
  const revisionRef = useRef(0);

  function revokeDownload(url?: string) {
    if (url) URL.revokeObjectURL(url);
  }

  function clearAll() {
    revisionRef.current++;
    revokeDownload(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setFiles([]);
    setDownloadUrl(undefined);
    setMergedPages(undefined);
    setMergedSize(undefined);
    setError("");
    setBusy(false);
    setStatus(ready ? en.pdfMerger.ready : en.pdfMerger.starting);
  }

  useEffect(() => {
    function fail() {
      setStatus(en.pdfMerger.unavailable);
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
        setStatus(en.pdfMerger.ready);
        return;
      }
      if (data.id !== revisionRef.current || data.action !== "merge") return;
      setBusy(false);
      if (!data.result.ok) {
        setError(data.result.message);
        setStatus(en.pdfMerger.error);
        return;
      }
      const copy = new Uint8Array(data.result.bytes.byteLength);
      copy.set(data.result.bytes);
      const blob = new Blob([copy], { type: "application/pdf" });
      revokeDownload(downloadUrlRef.current);
      const nextUrl = URL.createObjectURL(blob);
      downloadUrlRef.current = nextUrl;
      setDownloadUrl(nextUrl);
      setMergedPages(data.result.pageCount);
      setMergedSize(blob.size);
      setError("");
      setStatus("Merged PDF ready");
    };
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      worker.terminate();
      revokeDownload(downloadUrlRef.current);
    };
  }, []);

  async function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError("");
    revokeDownload(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setDownloadUrl(undefined);
    setMergedPages(undefined);
    setMergedSize(undefined);
    const MAX_FILES = 50;
    const MAX_FILE_BYTES = 50 * 1024 * 1024;
    const MAX_TOTAL_BYTES = 100 * 1024 * 1024;
    if (files.length + list.length > MAX_FILES) {
      setError(`Cannot queue more than ${MAX_FILES} PDF files at once.`);
      return;
    }
    let runningBytes = files.reduce((sum, f) => sum + f.size, 0);
    const added: QueuedPdf[] = [];
    for (const file of Array.from(list)) {
      if (file.size === 0) {
        setError(`"${file.name}" is empty.`);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(`"${file.name}" exceeds the 50 MB per-file limit.`);
        return;
      }
      runningBytes += file.size;
      if (runningBytes > MAX_TOTAL_BYTES) {
        setError("Combined PDF size exceeds the 100 MB safe browser limit.");
        return;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      added.push({
        uid: ++uidRef.current,
        name: file.name,
        size: file.size,
        bytes,
      });
    }
    setFiles((prev) => [...prev, ...added]);
    setStatus(`${files.length + added.length} PDF files queued`);
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    void addFiles(e.currentTarget.files);
    e.currentTarget.value = "";
  }

  function onDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    void addFiles(e.dataTransfer.files);
  }

  function moveFile(index: number, delta: -1 | 1) {
    setFiles((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeFile(uid: number) {
    setFiles((prev) => prev.filter((f) => f.uid !== uid));
  }

  function mergeNow() {
    if (files.length < 2) {
      setError("Add at least two PDF files to merge.");
      return;
    }
    setError("");
    setBusy(true);
    setStatus("Merging…");
    const id = ++revisionRef.current;
    workerRef.current?.postMessage({
      id,
      action: "merge",
      files: files.map((f) => ({ name: f.name, bytes: f.bytes })),
    });
  }

  function downloadMerged() {
    if (!downloadUrl) return;
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = "merged.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const totalInputBytes = files.reduce((sum, f) => sum + f.size, 0);

  return (
    <Layout current="pdf-merger" toolId="pdf-merger">
      <p className="tag">{en.pdfMerger.eyebrow}</p>
      <h1>{en.pdfMerger.title}</h1>
      <p className="subtitle">{en.pdfMerger.subtitle}</p>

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
            <span className="section-label">PDF files (up to 50 files)</span>
            <div className="button-group">
              <button
                type="button"
                className="btn-primary"
                disabled={!ready}
                onClick={() => fileInputRef.current?.click()}
              >
                Add PDF files
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                className="file-input-hidden"
                aria-label="Add PDF files"
                onChange={onFileChange}
              />
              {files.length > 0 && (
                <button type="button" onClick={clearAll}>
                  Clear
                </button>
              )}
            </div>
          </div>

          {files.length === 0 && (
            <div className="drop-placeholder">
              <p>
                Drop two or more PDF files here to combine them locally in your
                browser (max 500 pages / 100 MB total).
              </p>
              <p className="muted-text">
                Encrypted or corrupted PDFs are detected and reported clearly.
              </p>
            </div>
          )}

          {files.length > 0 && (
            <>
              <ul className="file-queue mt-4" aria-label="Queued PDF files">
                {files.map((file, idx) => (
                  <li key={file.uid} className="file-queue-item">
                    <div className="file-queue-info">
                      <strong>
                        {idx + 1}. {file.name}
                      </strong>
                      <span className="muted-text">
                        {formatBytes(file.size)}
                      </span>
                    </div>
                    <div className="button-group">
                      <button
                        type="button"
                        aria-label={`Move ${file.name} up`}
                        disabled={idx === 0}
                        onClick={() => moveFile(idx, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${file.name} down`}
                        disabled={idx === files.length - 1}
                        onClick={() => moveFile(idx, 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${file.name}`}
                        onClick={() => removeFile(file.uid)}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="toolbar mt-4">
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!ready || busy || files.length < 2}
                  onClick={mergeNow}
                >
                  Merge PDFs
                </button>
                <span className="status-text" role="status">
                  {status}
                </span>
              </div>
            </>
          )}

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {mergedPages !== undefined && mergedSize !== undefined && (
            <div className="callout callout-ok" role="status">
              Combined <strong>{files.length}</strong> files into{" "}
              <strong>{mergedPages}</strong>{" "}
              {mergedPages === 1 ? "page" : "pages"} ({formatBytes(mergedSize)}).
            </div>
          )}
        </section>

        <aside className="stats-aside">
          <h2>Merge summary</h2>
          <dl>
            <div>
              <dt>Queued files</dt>
              <dd>{files.length}</dd>
            </div>
            <div>
              <dt>Input size</dt>
              <dd>{formatBytes(totalInputBytes)}</dd>
            </div>
            <div>
              <dt>Output pages</dt>
              <dd>{mergedPages ?? "—"}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{mergedSize !== undefined ? formatBytes(mergedSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Digital signatures cannot be preserved when pages are copied into a
            new merged document.
          </p>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!downloadUrl}
              onClick={downloadMerged}
            >
              Download merged PDF
            </button>
          </div>
        </aside>
      </div>

      <details>
        <summary>What stays private?</summary>
        <p>
          PDF merging runs entirely inside a local Web Worker powered by{" "}
          <code>@privy-tools/pdf</code> and <code>pdf-lib</code> (MIT) with
          strict <code>connect-src &apos;none&apos;</code> headers. No files are
          uploaded or stored.
        </p>
      </details>
    </Layout>
  );
}
