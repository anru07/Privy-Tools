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

export function PdfRotatorPage() {
  const [ready, setReady] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileBytes, setFileBytes] = useState<Uint8Array>();
  const [pageCount, setPageCount] = useState(0);
  const [thumbnails, setThumbnails] = useState<RenderedPdfPage[]>([]);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [status, setStatus] = useState("Starting PDF engine…");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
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
    setPageCount(0);
    setThumbnails([]);
    setRotations({});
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
      if (data.action === "rotatePages") {
        setBusy(false);
        if (!data.result.ok) {
          setError(data.result.message);
          setStatus("Could not rotate pages");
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
        setStatus("Rotated PDF ready");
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
    setRotations({});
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

  function rotateOne(idx: number, delta: number) {
    clearOutput();
    setRotations((prev) => ({
      ...prev,
      [idx]: (((prev[idx] ?? 0) + delta) % 360 + 360) % 360,
    }));
  }

  function rotateAll(delta: number) {
    clearOutput();
    setRotations((prev) => {
      const next: Record<number, number> = {};
      for (let i = 0; i < pageCount; i++) {
        next[i] = (((prev[i] ?? 0) + delta) % 360 + 360) % 360;
      }
      return next;
    });
  }

  function applyRotate() {
    if (!ready || !workerRef.current || !fileBytes) return;
    const list = Object.entries(rotations)
      .map(([k, v]) => ({ pageIndex: Number(k), deltaDegrees: v }))
      .filter((r) => r.deltaDegrees !== 0);
    if (list.length === 0) {
      setError("Rotate at least one page before saving.");
      return;
    }
    setBusy(true);
    setError("");
    setStatus("Applying rotations…");
    revisionRef.current++;
    workerRef.current.postMessage({
      id: revisionRef.current,
      action: "rotatePages",
      name: fileName,
      bytes: fileBytes,
      rotations: list,
    });
  }

  const changedCount = Object.values(rotations).filter((v) => v !== 0).length;
  const pagesArray = Array.from({ length: pageCount }, (_, i) => i);
  const thumbMap = new Map(thumbnails.map((t) => [t.pageNumber - 1, t]));

  return (
    <Layout current="pdf-rotator" toolId="pdf-rotator">
      <p className="tag">LOCAL PDF ROTATION</p>
      <h1>PDF rotator</h1>
      <p className="subtitle">
        Rotate individual or all PDF pages by 90°, 180°, or 270° with live
        thumbnail previews right inside your browser — zero uploads.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="PDF rotator workspace"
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
            {pageCount > 0 && (
              <>
                <button type="button" onClick={() => rotateAll(-90)}>
                  Rotate all left
                </button>
                <button type="button" onClick={() => rotateAll(90)}>
                  Rotate all right
                </button>
              </>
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
                Up to 50 MB / 500 pages. Rotation updates PDF metadata cleanly
                without re-compressing page content.
              </p>
            </div>
          ) : (
            <div className="pdf-thumb-grid" role="group" aria-label="PDF pages">
              {pagesArray.map((idx) => {
                const thumb = thumbMap.get(idx);
                const angle = rotations[idx] ?? 0;
                const rotClass =
                  angle === 90
                    ? "pdf-thumb-img rot-90"
                    : angle === 180
                      ? "pdf-thumb-img rot-180"
                      : angle === 270
                        ? "pdf-thumb-img rot-270"
                        : "pdf-thumb-img";
                return (
                  <div key={idx} className="pdf-thumb-card">
                    <div className="pdf-thumb-img-wrap">
                      {thumb ? (
                        <img
                          src={thumb.blobUrl}
                          alt={`Page ${idx + 1} preview`}
                          className={rotClass}
                        />
                      ) : (
                        <span className="muted-text">Page {idx + 1}</span>
                      )}
                    </div>
                    <strong>
                      Page {idx + 1}
                      {angle ? ` · +${angle}°` : ""}
                    </strong>
                    <div className="pdf-thumb-actions">
                      <button
                        type="button"
                        aria-label={`-90° rotate page ${idx + 1} left`}
                        onClick={() => rotateOne(idx, -90)}
                      >
                        -90°
                      </button>
                      <button
                        type="button"
                        aria-label={`+90° rotate page ${idx + 1} right`}
                        onClick={() => rotateOne(idx, 90)}
                      >
                        +90°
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
              disabled={!ready || busy || !fileBytes || changedCount === 0}
              onClick={applyRotate}
            >
              {busy ? "Saving PDF…" : "Save rotated PDF"}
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

        <aside className="stats-aside" aria-label="Rotation summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Total pages</dt>
              <dd>{pageCount || "—"}</dd>
            </div>
            <div>
              <dt>Pages rotated</dt>
              <dd>{changedCount}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{outputSize !== undefined ? formatBytes(outputSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Lossless page rotation runs inside an isolated Web Worker using{" "}
            <code>@privy-tools/pdf</code>.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={fileName.replace(/\.pdf$/i, "") + "-rotated.pdf"}
              >
                Download rotated PDF
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
