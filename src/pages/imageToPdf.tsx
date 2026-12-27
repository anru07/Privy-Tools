import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import type { PdfOrientation, PdfPageSize } from "../../packages/pdf/src";
import { Layout } from "../components/Layout";
import { decodeImageFile, renderImageBlob } from "../lib/imageCanvas";
import type { PdfWorkerResponse } from "../pdf.worker";

interface QueuedImage {
  uid: number;
  name: string;
  mime: "image/png" | "image/jpeg";
  width: number;
  height: number;
  bytes: Uint8Array;
  previewUrl: string;
  convertedFromWebp: boolean;
}

const MAX_FILES = 50;
const MAX_TOTAL_BYTES = 100 * 1024 * 1024;

export function ImageToPdfPage() {
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<QueuedImage[]>([]);
  const [pageSize, setPageSize] = useState<PdfPageSize>("a4");
  const [orientation, setOrientation] = useState<PdfOrientation>("auto");
  const [margin, setMargin] = useState(24);
  const [status, setStatus] = useState("Starting PDF engine…");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [outputPages, setOutputPages] = useState<number>();
  const [outputSize, setOutputSize] = useState<number>();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const itemsRef = useRef<QueuedImage[]>([]);
  const downloadUrlRef = useRef<string | undefined>(undefined);
  const uidRef = useRef(0);
  const revisionRef = useRef(0);

  itemsRef.current = items;

  function revokeDownload(url?: string) {
    if (url) URL.revokeObjectURL(url);
  }

  function clearOutput() {
    revokeDownload(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setDownloadUrl(undefined);
    setOutputPages(undefined);
    setOutputSize(undefined);
  }

  function clearAll() {
    revisionRef.current++;
    clearOutput();
    for (const item of itemsRef.current) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setItems([]);
    setError("");
    setBusy(false);
    setStatus(ready ? "Ready — images stay on your device" : "Starting PDF engine…");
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
        setStatus("Ready — images stay on your device");
        return;
      }
      if (data.id !== revisionRef.current || data.action !== "imagesToPdf") return;
      setBusy(false);
      if (!data.result.ok) {
        setError(data.result.message);
        setStatus("Could not build PDF");
        return;
      }
      const copy = new Uint8Array(data.result.bytes.byteLength);
      copy.set(data.result.bytes);
      const blob = new Blob([copy], { type: "application/pdf" });
      revokeDownload(downloadUrlRef.current);
      const nextUrl = URL.createObjectURL(blob);
      downloadUrlRef.current = nextUrl;
      setDownloadUrl(nextUrl);
      setOutputPages(data.result.pageCount);
      setOutputSize(blob.size);
      setError("");
      setStatus("PDF ready");
    };
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      worker.terminate();
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
      revokeDownload(downloadUrlRef.current);
    };
  }, []);

  async function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError("");
    clearOutput();
    if (items.length + list.length > MAX_FILES) {
      setError(`Cannot queue more than ${MAX_FILES} images at once.`);
      return;
    }
    let totalBytes = items.reduce((sum, i) => sum + i.bytes.byteLength, 0);
    const added: QueuedImage[] = [];
    for (const file of Array.from(list)) {
      try {
        const loaded = await decodeImageFile(file);
        try {
          let mime: "image/png" | "image/jpeg";
          let bytes: Uint8Array;
          let convertedFromWebp = false;
          if (loaded.mime === "image/webp") {
            const pngBlob = await renderImageBlob(
              loaded.bitmap,
              loaded.width,
              loaded.height,
              "image/png",
              1,
            );
            bytes = new Uint8Array(await pngBlob.arrayBuffer());
            mime = "image/png";
            convertedFromWebp = true;
          } else {
            bytes = new Uint8Array(await file.arrayBuffer());
            mime = loaded.mime;
          }
          totalBytes += bytes.byteLength;
          if (totalBytes > MAX_TOTAL_BYTES) {
            URL.revokeObjectURL(loaded.previewUrl);
            setError("Combined image size exceeds the 100 MB browser safety limit.");
            break;
          }
          added.push({
            uid: ++uidRef.current,
            name: loaded.name,
            mime,
            width: loaded.width,
            height: loaded.height,
            bytes,
            previewUrl: loaded.previewUrl,
            convertedFromWebp,
          });
        } finally {
          loaded.bitmap.close();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : `Could not read "${file.name}".`);
        break;
      }
    }
    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
      setStatus(`${items.length + added.length} image(s) queued locally`);
    }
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

  function moveItem(index: number, delta: -1 | 1) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    clearOutput();
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(nextIdx, 0, moved);
      return next;
    });
  }

  function removeItem(uid: number) {
    clearOutput();
    setItems((prev) => {
      const target = prev.find((i) => i.uid === uid);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.uid !== uid);
    });
  }

  function buildPdf() {
    if (!ready || !workerRef.current || items.length === 0) return;
    setBusy(true);
    setError("");
    setStatus("Building PDF…");
    revisionRef.current++;
    workerRef.current.postMessage({
      id: revisionRef.current,
      action: "imagesToPdf",
      images: items.map((i) => ({ name: i.name, mime: i.mime, bytes: i.bytes })),
      options: { pageSize, orientation, margin },
    });
  }

  const totalInputBytes = items.reduce((sum, i) => sum + i.bytes.byteLength, 0);

  return (
    <Layout current="image-to-pdf" toolId="image-to-pdf">
      <p className="tag">LOCAL IMAGE TO PDF</p>
      <h1>Image to PDF</h1>
      <p className="subtitle">
        Combine PNG, JPEG, and WebP images into a single PDF document right in
        your browser. Reorder pages, pick A4 / Letter / Fit-to-image, choose
        orientation and margins — zero uploads.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="Image queue"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="row">
            <span className="section-label">Images</span>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          <div className="toolbar">
            <label className="btn btn-primary file-btn">
              <span>Add images</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                multiple
                className="file-input-hidden"
                onChange={onFileChange}
              />
            </label>
            <label className="inline-field">
              <span>Page size</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(e.currentTarget.value as PdfPageSize);
                  clearOutput();
                }}
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                <option value="fit">Fit to image</option>
              </select>
            </label>
            {pageSize !== "fit" && (
              <label className="inline-field">
                <span>Orientation</span>
                <select
                  value={orientation}
                  onChange={(e) => {
                    setOrientation(e.currentTarget.value as PdfOrientation);
                    clearOutput();
                  }}
                >
                  <option value="auto">Auto</option>
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </label>
            )}
            <label className="inline-field">
              <span>Margin (pt)</span>
              <input
                type="number"
                className="num-input"
                min={0}
                max={144}
                value={margin}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setMargin(Number.isFinite(v) ? Math.max(0, Math.min(144, v)) : 0);
                  clearOutput();
                }}
              />
            </label>
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {items.length === 0 ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop PNG, JPEG, or WebP images here</strong> or click
                &ldquo;Add images&rdquo;.
              </p>
              <p className="muted-text">
                Up to 50 images, 100 MB combined. WebP images are converted to
                PNG locally before embedding.
              </p>
            </div>
          ) : (
            <ul className="file-queue" aria-label="Image order list">
              {items.map((item, idx) => (
                <li key={item.uid} className="file-queue-item">
                  <div className="queue-lead">
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="thumb-preview"
                    />
                    <div className="file-queue-info">
                      <strong>
                        {idx + 1}. {item.name}
                      </strong>
                      <span className="muted-text">
                        {item.width} × {item.height} px ·{" "}
                        {formatBytes(item.bytes.byteLength)}
                        {item.convertedFromWebp ? " (WebP → PNG)" : ""}
                      </span>
                    </div>
                  </div>
                  <div className="button-group">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Move ${item.name} up`}
                      onClick={() => moveItem(idx, -1)}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      aria-label={`Move ${item.name} down`}
                      onClick={() => moveItem(idx, 1)}
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeItem(item.uid)}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={!ready || busy || items.length === 0}
              onClick={buildPdf}
            >
              {busy ? "Creating PDF…" : "Create PDF"}
            </button>
            <button
              type="button"
              disabled={items.length === 0 && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="PDF summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Images queued</dt>
              <dd>{items.length}</dd>
            </div>
            <div>
              <dt>Input size</dt>
              <dd>{formatBytes(totalInputBytes)}</dd>
            </div>
            <div>
              <dt>PDF pages</dt>
              <dd>{outputPages ?? "—"}</dd>
            </div>
            <div>
              <dt>PDF size</dt>
              <dd>{outputSize !== undefined ? formatBytes(outputSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            PDF generation runs inside an isolated Web Worker using{" "}
            <code>@privy-tools/pdf</code>. Files never leave your device.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download="images-combined.pdf"
              >
                Download PDF
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
