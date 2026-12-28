import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import {
  computePdfCompressionStats,
  type PdfCompressionStats,
} from "../../packages/pdf/src/stats";
import { Layout } from "../components/Layout";
import {
  disposePdfRenderWorker,
  openPdfForRender,
  preloadPdfRenderWorker,
  renderPdfPageToBlob,
} from "../lib/pdfRender";
import type { PdfWorkerResponse } from "../pdf.worker";

type CompressionMode = "lossless" | "scanned";

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_SCANNED_PAGES = 100;

export function PdfCompressorPage() {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<CompressionMode>("lossless");
  const [stripInfo, setStripInfo] = useState(false);
  const [acknowledgeRaster, setAcknowledgeRaster] = useState(false);
  const [jpegQuality, setJpegQuality] = useState(0.65);
  const [scale, setScale] = useState(1.25);

  const [fileName, setFileName] = useState("");
  const [fileBytes, setFileBytes] = useState<Uint8Array>();
  const [pageCount, setPageCount] = useState(0);
  const [origPreviewUrl, setOrigPreviewUrl] = useState<string>();
  const [outPreviewUrl, setOutPreviewUrl] = useState<string>();
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [stats, setStats] = useState<PdfCompressionStats>();

  const [status, setStatus] = useState("Starting PDF engine…");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const origPreviewRef = useRef<string | undefined>(undefined);
  const outPreviewRef = useRef<string | undefined>(undefined);
  const downloadUrlRef = useRef<string | undefined>(undefined);
  const cancelRef = useRef(false);
  const revisionRef = useRef(0);
  const origSizeRef = useRef(0);

  function revokeRef(ref: { current: string | undefined }) {
    if (ref.current) {
      URL.revokeObjectURL(ref.current);
      ref.current = undefined;
    }
  }

  function clearOutput() {
    revokeRef(downloadUrlRef);
    revokeRef(outPreviewRef);
    setDownloadUrl(undefined);
    setOutPreviewUrl(undefined);
    setStats(undefined);
  }

  function clearAll() {
    cancelRef.current = true;
    revisionRef.current++;
    clearOutput();
    revokeRef(origPreviewRef);
    setOrigPreviewUrl(undefined);
    setFileName("");
    setFileBytes(undefined);
    origSizeRef.current = 0;
    setPageCount(0);
    setError("");
    setBusy(false);
    setStatus(ready ? "Ready — PDFs stay on your device" : "Starting PDF engine…");
  }

  async function renderFirstPagePreview(bytes: Uint8Array): Promise<string | undefined> {
    try {
      const opened = await openPdfForRender(bytes);
      try {
        if (opened.doc.numPages < 1) return undefined;
        const rendered = await renderPdfPageToBlob(opened.doc, 1, {
          scale: 0.45,
          mime: "image/jpeg",
          quality: 0.8,
        });
        return URL.createObjectURL(rendered.blob);
      } finally {
        await opened.destroy();
      }
    } catch {
      return undefined;
    }
  }

  useEffect(() => {
    preloadPdfRenderWorker();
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
    worker.onmessage = async ({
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
      if (data.action === "compressLossless" || data.action === "imagesToPdf") {
        setBusy(false);
        if (!data.result.ok) {
          setError(data.result.message);
          setStatus("Compression failed");
          return;
        }
        const copy = new Uint8Array(data.result.bytes.byteLength);
        copy.set(data.result.bytes);
        const blob = new Blob([copy], { type: "application/pdf" });
        const resultStats = computePdfCompressionStats(
          origSizeRef.current,
          blob.size,
        );
        clearOutput();
        const nextUrl = URL.createObjectURL(blob);
        downloadUrlRef.current = nextUrl;
        setDownloadUrl(nextUrl);
        setStats(resultStats);
        setError("");
        setStatus(
          resultStats.smaller
            ? `Compressed: saved ${resultStats.savedPercent.toFixed(1)}%`
            : "Output is not smaller than original",
        );
        const preview = await renderFirstPagePreview(copy);
        if (preview) {
          revokeRef(outPreviewRef);
          outPreviewRef.current = preview;
          setOutPreviewUrl(preview);
        }
      }
    };
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      cancelRef.current = true;
      worker.terminate();
      revokeRef(origPreviewRef);
      revokeRef(outPreviewRef);
      revokeRef(downloadUrlRef);
      disposePdfRenderWorker();
    };
  }, []);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    cancelRef.current = true;
    clearOutput();
    revokeRef(origPreviewRef);
    setOrigPreviewUrl(undefined);
    setError("");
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
    origSizeRef.current = file.size;
    setStatus("Inspecting PDF locally…");
    revisionRef.current++;
    workerRef.current?.postMessage({
      id: revisionRef.current,
      action: "inspect",
      name: file.name,
      bytes,
    });
    const preview = await renderFirstPagePreview(bytes);
    if (preview) {
      revokeRef(origPreviewRef);
      origPreviewRef.current = preview;
      setOrigPreviewUrl(preview);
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

  async function compress() {
    if (!ready || !workerRef.current || !fileBytes || pageCount < 1) return;
    setError("");
    clearOutput();
    if (mode === "lossless") {
      setBusy(true);
      setStatus("Optimizing PDF structure…");
      revisionRef.current++;
      workerRef.current.postMessage({
        id: revisionRef.current,
        action: "compressLossless",
        name: fileName,
        bytes: fileBytes,
        options: { useObjectStreams: true, stripInfoMetadata: stripInfo },
      });
      return;
    }

    if (!acknowledgeRaster) {
      setError(
        "Confirm that you understand scanned-PDF mode removes selectable text, links, and vector sharpness.",
      );
      return;
    }
    if (pageCount > MAX_SCANNED_PAGES) {
      setError(`Scanned-PDF mode is capped at ${MAX_SCANNED_PAGES} pages to keep browser memory safe.`);
      return;
    }

    cancelRef.current = false;
    setBusy(true);
    try {
      const opened = await openPdfForRender(fileBytes);
      const images: { name: string; mime: "image/jpeg"; bytes: Uint8Array }[] = [];
      try {
        for (let p = 1; p <= opened.doc.numPages; p++) {
          if (cancelRef.current) {
            setBusy(false);
            setStatus("Compression cancelled");
            return;
          }
          setStatus(`Compressing page ${p}/${opened.doc.numPages}…`);
          const rendered = await renderPdfPageToBlob(opened.doc, p, {
            scale,
            mime: "image/jpeg",
            quality: jpegQuality,
          });
          images.push({
            name: `page-${p}.jpg`,
            mime: "image/jpeg",
            bytes: new Uint8Array(await rendered.blob.arrayBuffer()),
          });
        }
      } finally {
        await opened.destroy();
      }
      setStatus("Rebuilding compressed PDF…");
      revisionRef.current++;
      workerRef.current.postMessage({
        id: revisionRef.current,
        action: "imagesToPdf",
        images,
        options: { pageSize: "fit", margin: 0 },
      });
    } catch {
      setBusy(false);
      setError("Failed during scanned-PDF compression. Try a lower resolution.");
      setStatus("Compression failed");
    }
  }

  return (
    <Layout current="pdf-compressor" toolId="pdf-compressor">
      <p className="tag">LOCAL PDF OPTIMIZATION</p>
      <h1>PDF compressor</h1>
      <p className="subtitle">
        Reduce PDF file sizes privately inside your browser. Choose lossless
        object-stream optimization to keep selectable text and links, or opt in
        to scanned-PDF image compression — with honest size reporting.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="PDF compressor workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="row">
            <span className="section-label">Compression settings</span>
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

          <div
            className="chip-row chip-row-spaced"
            role="group"
            aria-label="Compression mode"
          >
            <button
              type="button"
              className="chip"
              aria-pressed={mode === "lossless"}
              onClick={() => {
                setMode("lossless");
                setError("");
                clearOutput();
              }}
            >
              Lossless (keep text &amp; links)
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={mode === "scanned"}
              onClick={() => {
                setMode("scanned");
                setError("");
                clearOutput();
              }}
            >
              Scanned PDF (image-only)
            </button>
          </div>

          {mode === "lossless" ? (
            <div className="options-grid mt-4">
              <label className="inline-checkbox">
                <input
                  type="checkbox"
                  checked={stripInfo}
                  onChange={(e) => {
                    setStripInfo(e.currentTarget.checked);
                    clearOutput();
                  }}
                />
                <span>Also strip PDF info metadata</span>
              </label>
              <span className="muted-text">
                Preserves selectable text, links, annotations, and vector
                sharpness. Savings depend on how heavily the input PDF is
                already compressed.
              </span>
            </div>
          ) : (
            <div className="mt-4">
              <div className="callout callout-warn" role="note">
                <strong>Important:</strong> Scanned-PDF mode converts every page
                into a compressed JPEG image. This{" "}
                <strong>removes selectable text, hyperlinks, and vector sharpness</strong>.
                Use lossless mode for digital text PDFs.
              </div>
              <div className="options-grid mt-3">
                <label className="range-field">
                  <span>JPEG quality: {Math.round(jpegQuality * 100)}%</span>
                  <input
                    type="range"
                    min={0.3}
                    max={0.9}
                    step={0.05}
                    value={jpegQuality}
                    onChange={(e) => {
                      setJpegQuality(Number(e.currentTarget.value));
                      clearOutput();
                    }}
                  />
                </label>
                <label className="inline-field">
                  <span>Scale</span>
                  <select
                    value={scale}
                    onChange={(e) => {
                      setScale(Number(e.currentTarget.value));
                      clearOutput();
                    }}
                  >
                    <option value={1}>1× (72 DPI — smallest)</option>
                    <option value={1.25}>1.25× (90 DPI)</option>
                    <option value={1.5}>1.5× (108 DPI)</option>
                    <option value={2}>2× (144 DPI — sharper)</option>
                  </select>
                </label>
                <label className="inline-checkbox">
                  <input
                    type="checkbox"
                    checked={acknowledgeRaster}
                    onChange={(e) => setAcknowledgeRaster(e.currentTarget.checked)}
                  />
                  <span>I understand text &amp; links will become images</span>
                </label>
              </div>
            </div>
          )}

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {stats && !stats.smaller && (
            <div className="callout callout-warn" role="status">
              <strong>No size reduction achieved.</strong> The output (
              {formatBytes(stats.compressedBytes)}) is larger than or equal to
              the original ({formatBytes(stats.originalBytes)}). Keep your
              original file or try lower quality in scanned-PDF mode.
            </div>
          )}

          {stats && stats.smaller && (
            <div className="callout callout-ok" role="status">
              Saved <strong>{formatBytes(stats.savedBytes)}</strong> (
              <strong>{stats.savedPercent.toFixed(1)}%</strong> smaller) — from{" "}
              {formatBytes(stats.originalBytes)} down to{" "}
              {formatBytes(stats.compressedBytes)}.
            </div>
          )}

          {(origPreviewUrl || outPreviewUrl) && (
            <div className="preview-grid mt-4">
              {origPreviewUrl && (
                <figure className="preview-box">
                  <figcaption>
                    Original page 1 ({formatBytes(origSizeRef.current)})
                  </figcaption>
                  <img src={origPreviewUrl} alt="Original PDF page 1 preview" />
                </figure>
              )}
              {outPreviewUrl && stats && (
                <figure className="preview-box">
                  <figcaption>
                    Output page 1 ({formatBytes(stats.compressedBytes)})
                  </figcaption>
                  <img src={outPreviewUrl} alt="Compressed PDF page 1 preview" />
                </figure>
              )}
            </div>
          )}

          {pageCount === 0 && (
            <div className="drop-placeholder">
              <p>
                <strong>Drop an unencrypted PDF here</strong> or click
                &ldquo;Choose PDF&rdquo;.
              </p>
              <p className="muted-text">
                Up to 50 MB / 500 pages (lossless) or 100 pages (scanned mode).
              </p>
            </div>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={!ready || busy || !fileBytes || pageCount === 0}
              onClick={() => void compress()}
            >
              {busy ? "Compressing…" : "Compress PDF"}
            </button>
            {busy && mode === "scanned" && (
              <button
                type="button"
                onClick={() => {
                  cancelRef.current = true;
                }}
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={!fileBytes && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="Compression summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Original size</dt>
              <dd>{origSizeRef.current ? formatBytes(origSizeRef.current) : "—"}</dd>
            </div>
            <div>
              <dt>Compressed size</dt>
              <dd>{stats ? formatBytes(stats.compressedBytes) : "—"}</dd>
            </div>
            <div>
              <dt>Change</dt>
              <dd>
                {stats
                  ? stats.smaller
                    ? `-${stats.savedPercent.toFixed(1)}%`
                    : `+${Math.abs(stats.savedPercent).toFixed(1)}%`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Pages</dt>
              <dd>{pageCount || "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Processed locally via <code>@privy-tools/pdf</code> and PDF.js. Files
            never leave your device.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={(fileName.replace(/\.pdf$/i, "") || "document") + "-compressed.pdf"}
              >
                {stats?.smaller ? "Download compressed PDF" : "Download output anyway"}
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
