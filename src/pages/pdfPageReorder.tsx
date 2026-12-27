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

export function PdfPageReorderPage() {
  const [ready, setReady] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileBytes, setFileBytes] = useState<Uint8Array>();
  const [order, setOrder] = useState<number[]>([]);
  const [thumbnails, setThumbnails] = useState<RenderedPdfPage[]>([]);
  const [status, setStatus] = useState("Starting PDF engine…");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string>();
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
    setOutputSize(undefined);
  }

  function clearAll() {
    revisionRef.current++;
    revokeThumbs();
    clearOutput();
    setFileName("");
    setFileBytes(undefined);
    setOrder([]);
    setThumbnails([]);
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
        const count = data.result.pageCount;
        setOrder(Array.from({ length: count }, (_, i) => i));
        setStatus(`${count} page(s) loaded locally`);
        return;
      }
      if (data.action === "reorderPages") {
        setBusy(false);
        if (!data.result.ok) {
          setError(data.result.message);
          setStatus("Could not reorder pages");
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
        setStatus("Reordered PDF ready");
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
    setOrder([]);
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
      setOrder(Array.from({ length: rendered.pageCount }, (_, i) => i));
      setStatus(`${rendered.pageCount} page(s) loaded locally`);
    } catch {
      setStatus("PDF loaded (thumbnails unavailable for this file)");
    }
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    void handleFile(e.currentTarget.files?.[0]);
    e.currentTarget.value = "";
  }

  function onDropFile(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDraggingFile(false);
    if (dragIndex !== null) return;
    void handleFile(e.dataTransfer.files?.[0]);
  }

  function movePage(from: number, to: number) {
    if (to < 0 || to >= order.length || from === to) return;
    clearOutput();
    setOrder((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function applyReorder() {
    if (!ready || !workerRef.current || !fileBytes || order.length === 0) return;
    setBusy(true);
    setError("");
    setStatus("Rebuilding PDF in new order…");
    revisionRef.current++;
    workerRef.current.postMessage({
      id: revisionRef.current,
      action: "reorderPages",
      name: fileName,
      bytes: fileBytes,
      order,
    });
  }

  const thumbMap = new Map(thumbnails.map((t) => [t.pageNumber - 1, t]));
  const isReordered = order.some((orig, pos) => orig !== pos);

  return (
    <Layout current="pdf-page-reorder" toolId="pdf-page-reorder">
      <p className="tag">LOCAL PDF ORGANIZATION</p>
      <h1>PDF page reorder</h1>
      <p className="subtitle">
        Rearrange PDF pages using drag-and-drop or keyboard-accessible move
        buttons with live thumbnail previews before downloading — zero uploads.
      </p>

      <div className="grid">
        <section
          className={draggingFile ? "editor-panel drag-active" : "editor-panel"}
          aria-label="PDF page reorder workspace"
          onDragOver={(e) => {
            e.preventDefault();
            if (dragIndex === null) setDraggingFile(true);
          }}
          onDragLeave={() => setDraggingFile(false)}
          onDrop={onDropFile}
        >
          <div className="row">
            <span className="section-label">Page order</span>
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
            {order.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    clearOutput();
                    setOrder((prev) => [...prev].reverse());
                  }}
                >
                  Reverse order
                </button>
                {isReordered && (
                  <button
                    type="button"
                    onClick={() => {
                      clearOutput();
                      setOrder(Array.from({ length: order.length }, (_, i) => i));
                    }}
                  >
                    Reset order
                  </button>
                )}
              </>
            )}
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {order.length === 0 ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop an unencrypted PDF here</strong> or click
                &ldquo;Choose PDF&rdquo;.
              </p>
              <p className="muted-text">
                Drag any thumbnail onto another slot, or use the Left / Right
                buttons for full keyboard control.
              </p>
            </div>
          ) : (
            <div className="pdf-thumb-grid" role="list" aria-label="Reorderable PDF pages">
              {order.map((origIdx, pos) => {
                const thumb = thumbMap.get(origIdx);
                return (
                  <div
                    key={origIdx}
                    role="listitem"
                    className="pdf-thumb-card"
                    draggable
                    onDragStart={() => setDragIndex(pos)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (dragIndex !== null) movePage(dragIndex, pos);
                      setDragIndex(null);
                    }}
                    onDragEnd={() => setDragIndex(null)}
                  >
                    <div className="pdf-thumb-img-wrap">
                      {thumb ? (
                        <img
                          src={thumb.blobUrl}
                          alt={`Original page ${origIdx + 1}`}
                          className="pdf-thumb-img"
                        />
                      ) : (
                        <span className="muted-text">Page {origIdx + 1}</span>
                      )}
                    </div>
                    <strong>
                      #{pos + 1} (was p{origIdx + 1})
                    </strong>
                    <div className="pdf-thumb-actions">
                      <button
                        type="button"
                        disabled={pos === 0}
                        aria-label={`Prev: move page ${origIdx + 1} earlier`}
                        onClick={() => movePage(pos, pos - 1)}
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={pos === order.length - 1}
                        aria-label={`Next: move page ${origIdx + 1} later`}
                        onClick={() => movePage(pos, pos + 1)}
                      >
                        Next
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
              disabled={!ready || busy || !fileBytes || order.length === 0}
              onClick={applyReorder}
            >
              {busy ? "Saving PDF…" : "Save reordered PDF"}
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

        <aside className="stats-aside" aria-label="Reorder summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Total pages</dt>
              <dd>{order.length || "—"}</dd>
            </div>
            <div>
              <dt>Order changed</dt>
              <dd>{order.length ? (isReordered ? "Yes" : "No") : "—"}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{outputSize !== undefined ? formatBytes(outputSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            New page sequence is previewed locally and written inside an
            isolated Web Worker using <code>@privy-tools/pdf</code>.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={fileName.replace(/\.pdf$/i, "") + "-reordered.pdf"}
              >
                Download reordered PDF
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
