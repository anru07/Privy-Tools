import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import { Layout } from "../components/Layout";
import {
  disposePdfRenderWorker,
  preloadPdfRenderWorker,
  renderPdfThumbnails,
  type RenderedPdfPage,
} from "../lib/pdfRender";
import type { PdfWorkerResponse } from "../pdf.worker";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function PdfPageRemoverPage() {
  const [ready, setReady] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileBytes, setFileBytes] = useState<Uint8Array>();
  const [pageCount, setPageCount] = useState(0);
  const [thumbnails, setThumbnails] = useState<RenderedPdfPage[]>([]);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [status, setStatus] = useState("Starting PDF engine…");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [outputPages, setOutputPages] = useState<number>();
  const [outputSize, setOutputSize] = useState<number>();

  const workerRef = useRef<Worker | null>(null);
  const thumbsRef = useRef<RenderedPdfPage[]>([]);
  const downloadUrlRef = useRef<string | undefined>(undefined);
  const revisionRef = useRef(0);

  thumbsRef.current = thumbnails;

  function revokeThumbs() {
    for (const t of thumbsRef.current) URL.revokeObjectURL(t.blobUrl);
  }

  function clearOutput() {
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setDownloadUrl(undefined);
    setOutputPages(undefined);
    setOutputSize(undefined);
  }

  function clearAll() {
    revisionRef.current++;
    revokeThumbs();
    clearOutput();
    setFileName("");
    setFileBytes(undefined);
    setPageCount(0);
    setThumbnails([]);
    setRemoved(new Set());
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
    preloadPdfRenderWorker();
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
      if (data.action === "removePages") {
        setBusy(false);
        if (!data.result.ok) {
          setError(data.result.message);
          setStatus("Could not remove pages");
          return;
        }
        const copy = new Uint8Array(data.result.bytes.byteLength);
        copy.set(data.result.bytes);
        const blob = new Blob([copy], { type: "application/pdf" });
        clearOutput();
        const nextUrl = URL.createObjectURL(blob);
        downloadUrlRef.current = nextUrl;
        setDownloadUrl(nextUrl);
        setOutputPages(data.result.pageCount);
        setOutputSize(blob.size);
        setError("");
        setStatus("Updated PDF ready");
      }
    };
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      worker.terminate();
      disposePdfRenderWorker();
      revokeThumbs();
      clearOutput();
    };
  }, []);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    revokeThumbs();
    clearOutput();
    setThumbnails([]);
    setRemoved(new Set());
    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("PDF exceeds the 50 MB browser safety limit.");
      return;
    }
    setStatus("Loading PDF & rendering previews…");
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
    try {
      const rendered = await renderPdfThumbnails(bytes, 60);
      setThumbnails(rendered.thumbnails);
      setPageCount(rendered.pageCount);
      setStatus(`${rendered.pageCount} page(s) loaded locally`);
    } catch {
      // Fallback: user can still toggle pages by number once inspect succeeds
      setStatus("PDF loaded (thumbnails unavailable for this file)");
    }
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

  function togglePage(idx: number) {
    clearOutput();
    setError("");
    setRemoved((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  function applyRemove() {
    if (!ready || !workerRef.current || !fileBytes || removed.size === 0) return;
    if (removed.size >= pageCount) {
      setError("At least one page must remain in the PDF.");
      return;
    }
    setBusy(true);
    setError("");
    setStatus("Removing selected pages…");
    revisionRef.current++;
    workerRef.current.postMessage({
      id: revisionRef.current,
      action: "removePages",
      name: fileName,
      bytes: fileBytes,
      indices: Array.from(removed).sort((a, b) => a - b),
    });
  }

  const pagesArray = Array.from({ length: pageCount }, (_, i) => i);
  const thumbMap = new Map(thumbnails.map((t) => [t.pageNumber - 1, t]));

  return (
    <Layout current="pdf-page-remover" toolId="pdf-page-remover">
      <p className="tag">LOCAL PDF CLEANUP</p>
      <h1>PDF page remover</h1>
      <p className="subtitle">
        Preview page thumbnails, mark one or more pages to remove, and download
        the cleaned PDF directly in your browser — zero uploads.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="PDF page remover workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="row">
            <span className="section-label">Pages</span>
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
            {removed.size > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRemoved(new Set());
                  clearOutput();
                }}
              >
                Clear selection ({removed.size})
              </button>
            )}
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {pageCount === 0 ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop an unencrypted PDF here</strong> or click
                &ldquo;Choose PDF&rdquo;.
              </p>
              <p className="muted-text">
                Up to 50 MB / 500 pages. Thumbnails render locally for the first
                60 pages.
              </p>
            </div>
          ) : (
            <div className="pdf-thumb-grid" role="group" aria-label="PDF pages">
              {pagesArray.map((idx) => {
                const thumb = thumbMap.get(idx);
                const isRemoved = removed.has(idx);
                return (
                  <div
                    key={idx}
                    className={
                      isRemoved
                        ? "pdf-thumb-card selected-remove"
                        : "pdf-thumb-card"
                    }
                  >
                    <div className="pdf-thumb-img-wrap">
                      {thumb ? (
                        <img
                          src={thumb.blobUrl}
                          alt={`Page ${idx + 1} preview`}
                          className="pdf-thumb-img"
                        />
                      ) : (
                        <span className="muted-text">Page {idx + 1}</span>
                      )}
                    </div>
                    <strong>Page {idx + 1}</strong>
                    <div className="pdf-thumb-actions">
                      <button
                        type="button"
                        aria-pressed={isRemoved}
                        aria-label={
                          isRemoved
                            ? `Undo remove page ${idx + 1}`
                            : `Remove page ${idx + 1}`
                        }
                        onClick={() => togglePage(idx)}
                      >
                        {isRemoved ? "Undo remove" : "Remove"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={!ready || busy || !fileBytes || removed.size === 0}
              onClick={applyRemove}
            >
              {busy ? "Updating PDF…" : "Remove selected pages"}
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

        <aside className="stats-aside" aria-label="Removal summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Original pages</dt>
              <dd>{pageCount || "—"}</dd>
            </div>
            <div>
              <dt>Marked to remove</dt>
              <dd>{removed.size}</dd>
            </div>
            <div>
              <dt>Remaining</dt>
              <dd>{pageCount ? Math.max(0, pageCount - removed.size) : "—"}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{outputSize !== undefined ? formatBytes(outputSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Thumbnails use PDF.js locally and output is built inside an isolated
            Web Worker using <code>@privy-tools/pdf</code>.
          </p>
          {downloadUrl && outputPages !== undefined && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={fileName.replace(/\.pdf$/i, "") + "-cleaned.pdf"}
              >
                Download PDF ({outputPages}p)
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
