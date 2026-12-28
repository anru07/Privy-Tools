import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import { parsePageRanges } from "../../packages/pdf/src/pageRanges";
import { Layout } from "../components/Layout";
import {
  disposePdfRenderWorker,
  openPdfForRender,
  preloadPdfRenderWorker,
  renderPdfPageToBlob,
} from "../lib/pdfRender";

interface RenderedExport {
  pageNumber: number;
  width: number;
  height: number;
  bytes: number;
  url: string;
  filename: string;
}

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_RENDER_PAGES = 100;

export function PdfToImagePage() {
  const [fileName, setFileName] = useState("");
  const [fileBytes, setFileBytes] = useState<Uint8Array>();
  const [pageCount, setPageCount] = useState(0);
  const [pageRange, setPageRange] = useState("");
  const [format, setFormat] = useState<"image/png" | "image/jpeg">("image/png");
  const [quality, setQuality] = useState(0.9);
  const [scale, setScale] = useState(2);
  const [outputs, setOutputs] = useState<RenderedExport[]>([]);
  const [status, setStatus] = useState("Ready — PDFs stay on your device");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const outputsRef = useRef<RenderedExport[]>([]);
  const cancelRef = useRef(false);
  outputsRef.current = outputs;

  function revokeOutputs() {
    for (const o of outputsRef.current) URL.revokeObjectURL(o.url);
  }

  function clearOutputs() {
    revokeOutputs();
    setOutputs([]);
  }

  function clearAll() {
    cancelRef.current = true;
    clearOutputs();
    setFileName("");
    setFileBytes(undefined);
    setPageCount(0);
    setPageRange("");
    setError("");
    setBusy(false);
    setStatus("Ready — PDFs stay on your device");
  }

  useEffect(() => {
    preloadPdfRenderWorker();
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      cancelRef.current = true;
      revokeOutputs();
      disposePdfRenderWorker();
    };
  }, []);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    cancelRef.current = true;
    clearOutputs();
    setError("");
    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("PDF exceeds the 50 MB browser safety limit.");
      return;
    }
    setStatus("Inspecting PDF locally…");
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      const opened = await openPdfForRender(bytes);
      try {
        const count = opened.doc.numPages;
        setFileName(file.name);
        setFileBytes(bytes);
        setPageCount(count);
        setPageRange(count > 1 ? `1-${Math.min(count, MAX_RENDER_PAGES)}` : "1");
        setStatus(`${count} page(s) loaded locally`);
      } finally {
        await opened.destroy();
      }
    } catch {
      setFileName("");
      setFileBytes(undefined);
      setPageCount(0);
      setError("Could not read this PDF. It may be corrupted or encrypted.");
      setStatus("Could not read PDF");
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

  async function renderPages() {
    if (!fileBytes || pageCount < 1) return;
    const spec = pageRange.trim() || `1-${Math.min(pageCount, MAX_RENDER_PAGES)}`;
    const parsed = parsePageRanges(spec, pageCount, MAX_RENDER_PAGES);
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }
    // Deduplicate while preserving selection order
    const uniquePages = Array.from(new Set(parsed.indices.map((i) => i + 1)));
    cancelRef.current = false;
    clearOutputs();
    setBusy(true);
    setError("");
    const ext = format === "image/png" ? "png" : "jpg";
    const baseName = fileName.replace(/\.pdf$/i, "").replace(/[^a-zA-Z0-9._-]+/g, "-") || "page";

    try {
      const opened = await openPdfForRender(fileBytes);
      try {
        const results: RenderedExport[] = [];
        for (let i = 0; i < uniquePages.length; i++) {
          if (cancelRef.current) {
            setStatus(`Cancelled after ${results.length} page(s)`);
            break;
          }
          const p = uniquePages[i];
          setStatus(`Rendering page ${p} (${i + 1}/${uniquePages.length})…`);
          const rendered = await renderPdfPageToBlob(opened.doc, p, {
            scale,
            mime: format,
            quality,
          });
          results.push({
            pageNumber: p,
            width: rendered.width,
            height: rendered.height,
            bytes: rendered.blob.size,
            url: URL.createObjectURL(rendered.blob),
            filename: `${baseName}-p${p}.${ext}`,
          });
          setOutputs([...results]);
        }
        if (!cancelRef.current) {
          setStatus(`Rendered ${results.length} image(s) locally`);
        }
      } finally {
        await opened.destroy();
      }
    } catch {
      setError("Failed while rendering PDF pages. Try a lower resolution.");
      setStatus("Render failed");
    } finally {
      setBusy(false);
    }
  }

  function downloadAll() {
    outputs.forEach((item, index) => {
      window.setTimeout(() => {
        const a = document.createElement("a");
        a.href = item.url;
        a.download = item.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, index * 180);
    });
  }

  const totalOutBytes = outputs.reduce((sum, o) => sum + o.bytes, 0);

  return (
    <Layout current="pdf-to-image" toolId="pdf-to-image">
      <p className="tag">LOCAL PDF RENDERING</p>
      <h1>PDF to image</h1>
      <p className="subtitle">
        Convert selected or all PDF pages into PNG or JPEG images directly in
        your browser. Pick resolution, preview every rendered page, and download
        individually or in batch — zero uploads.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="PDF to image workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="row">
            <span className="section-label">PDF input &amp; settings</span>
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
            <label className="inline-field">
              <span>Format</span>
              <select
                value={format}
                onChange={(e) =>
                  setFormat(e.currentTarget.value as "image/png" | "image/jpeg")
                }
              >
                <option value="image/png">PNG (lossless)</option>
                <option value="image/jpeg">JPEG</option>
              </select>
            </label>
            <label className="inline-field">
              <span>Resolution</span>
              <select
                value={scale}
                onChange={(e) => setScale(Number(e.currentTarget.value))}
              >
                <option value={1}>1× (72 DPI)</option>
                <option value={1.5}>1.5× (108 DPI)</option>
                <option value={2}>2× (144 DPI)</option>
                <option value={3}>3× (216 DPI)</option>
              </select>
            </label>
            {format === "image/jpeg" && (
              <label className="range-field">
                <span>Quality: {Math.round(quality * 100)}%</span>
                <input
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.currentTarget.value))}
                />
              </label>
            )}
          </div>

          {pageCount > 0 && (
            <div className="toolbar">
              <label className="inline-field">
                <span>Pages</span>
                <input
                  type="text"
                  className="search-input"
                  value={pageRange}
                  onChange={(e) => setPageRange(e.currentTarget.value)}
                  placeholder={`1-${pageCount} or 1-3, 5`}
                />
              </label>
            </div>
          )}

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
                Up to 50 MB. Renders up to {MAX_RENDER_PAGES} pages per batch
                using local PDF.js Web Worker processing.
              </p>
            </div>
          ) : outputs.length > 0 ? (
            <div className="pdf-thumb-grid" role="list" aria-label="Rendered images">
              {outputs.map((item) => (
                <div key={item.pageNumber} role="listitem" className="pdf-thumb-card">
                  <div className="pdf-thumb-img-wrap">
                    <img
                      src={item.url}
                      alt={`Rendered page ${item.pageNumber}`}
                      className="pdf-thumb-img"
                    />
                  </div>
                  <strong>Page {item.pageNumber}</strong>
                  <span className="muted-text">
                    {item.width}×{item.height} · {formatBytes(item.bytes)}
                  </span>
                  <div className="pdf-thumb-actions">
                    <a
                      className="btn btn-primary"
                      href={item.url}
                      download={item.filename}
                    >
                      Download
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={!fileBytes || busy}
              onClick={() => void renderPages()}
            >
              {busy ? "Rendering…" : "Convert to images"}
            </button>
            {busy && (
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

        <aside className="stats-aside" aria-label="Render summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>PDF pages</dt>
              <dd>{pageCount || "—"}</dd>
            </div>
            <div>
              <dt>Rendered images</dt>
              <dd>{outputs.length}</dd>
            </div>
            <div>
              <dt>Total output</dt>
              <dd>{outputs.length ? formatBytes(totalOutBytes) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Rendered locally using Mozilla PDF.js and HTML5 Canvas. No files
            leave your device.
          </p>
          {outputs.length > 1 && (
            <div className="aside-actions">
              <button
                type="button"
                className="btn-panel-primary"
                onClick={downloadAll}
              >
                Download all ({outputs.length})
              </button>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
