import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  computeResizeDimensions,
  formatBytes,
  makeOutputFilename,
  type SupportedImageMime,
} from "../../packages/image/src";
import { Layout } from "../components/Layout";
import { en } from "../i18n/en";
import {
  decodeImageFile,
  renderImageBlob,
  type LoadedImage,
} from "../lib/imageCanvas";

export function ImageResizerPage() {
  const [source, setSource] = useState<LoadedImage>();
  const [targetW, setTargetW] = useState("");
  const [targetH, setTargetH] = useState("");
  const [lockAspect, setLockAspect] = useState(true);
  const [allowUpscale, setAllowUpscale] = useState(false);
  const [outputMime, setOutputMime] = useState<SupportedImageMime>("image/png");
  const [quality, setQuality] = useState(0.88);
  const [resultUrl, setResultUrl] = useState<string>();
  const [resultSize, setResultSize] = useState<number>();
  const [resultDims, setResultDims] = useState<{ w: number; h: number }>();
  const [status, setStatus] = useState<string>(en.imageResizer.ready);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sourceRef = useRef<LoadedImage | undefined>(undefined);
  const resultUrlRef = useRef<string | undefined>(undefined);

  function revokeSource(img?: LoadedImage) {
    if (!img) return;
    URL.revokeObjectURL(img.previewUrl);
    img.bitmap.close();
  }

  function revokeResult(url?: string) {
    if (url) URL.revokeObjectURL(url);
  }

  function clearAll() {
    revokeSource(sourceRef.current);
    revokeResult(resultUrlRef.current);
    sourceRef.current = undefined;
    resultUrlRef.current = undefined;
    setSource(undefined);
    setResultUrl(undefined);
    setResultSize(undefined);
    setResultDims(undefined);
    setTargetW("");
    setTargetH("");
    setError("");
    setWarning("");
    setStatus(en.imageResizer.ready);
  }

  useEffect(() => {
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      revokeSource(sourceRef.current);
      revokeResult(resultUrlRef.current);
    };
  }, []);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setWarning("");
    setStatus(en.imageResizer.loading);
    try {
      const loaded = await decodeImageFile(file);
      revokeSource(sourceRef.current);
      revokeResult(resultUrlRef.current);
      sourceRef.current = loaded;
      resultUrlRef.current = undefined;
      setSource(loaded);
      setResultUrl(undefined);
      setResultSize(undefined);
      setResultDims(undefined);
      setOutputMime(loaded.mime);
      setTargetW(String(loaded.width));
      setTargetH(String(loaded.height));
      setStatus("Image loaded locally");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load image.");
      setStatus(en.imageResizer.error);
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

  function onWidthChange(val: string) {
    setTargetW(val);
    if (lockAspect && source) {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) {
        const calc = computeResizeDimensions(source, {
          width: n,
          lockAspectRatio: true,
          allowUpscale,
        });
        setTargetH(String(calc.height));
      }
    }
  }

  function onHeightChange(val: string) {
    setTargetH(val);
    if (lockAspect && source) {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) {
        const calc = computeResizeDimensions(source, {
          height: n,
          lockAspectRatio: true,
          allowUpscale,
        });
        setTargetW(String(calc.width));
      }
    }
  }

  async function processResize() {
    if (!source) return;
    setBusy(true);
    setError("");
    setWarning("");
    setStatus("Resizing…");
    try {
      const wNum = Number(targetW);
      const hNum = Number(targetH);
      const dims = computeResizeDimensions(source, {
        width: wNum > 0 ? wNum : undefined,
        height: hNum > 0 ? hNum : undefined,
        lockAspectRatio: lockAspect,
        allowUpscale,
      });

      const notes: string[] = [];
      if (dims.clamped) {
        notes.push(
          `Clamped to ${dims.width}×${dims.height} px (upscaling or dimension limit applied).`,
        );
      }
      if (source.hasTransparency && outputMime === "image/jpeg") {
        notes.push(
          "JPEG does not support transparency. Transparent pixels were filled with white.",
        );
      }
      setWarning(notes.join(" "));

      const blob = await renderImageBlob(
        source.bitmap,
        dims.width,
        dims.height,
        outputMime,
        quality,
      );
      revokeResult(resultUrlRef.current);
      const nextUrl = URL.createObjectURL(blob);
      resultUrlRef.current = nextUrl;
      setResultUrl(nextUrl);
      setResultSize(blob.size);
      setResultDims({ w: dims.width, h: dims.height });
      setTargetW(String(dims.width));
      setTargetH(String(dims.height));
      setStatus("Resized image ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resize failed.");
      setStatus(en.imageResizer.error);
    } finally {
      setBusy(false);
    }
  }

  function downloadResult() {
    if (!resultUrl || !source) return;
    const link = document.createElement("a");
    link.href = resultUrl;
    link.download = makeOutputFilename(source.name, outputMime, "resized");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <Layout current="image-resizer" toolId="image-resizer">
      <p className="tag">{en.imageResizer.eyebrow}</p>
      <h1>{en.imageResizer.title}</h1>
      <p className="subtitle">{en.imageResizer.subtitle}</p>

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
            <span className="section-label">Image file (PNG, JPEG, WebP)</span>
            <div className="button-group">
              <button
                type="button"
                className="btn-primary"
                onClick={() => fileInputRef.current?.click()}
              >
                Choose image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="file-input-hidden"
                aria-label="Choose image"
                onChange={onFileChange}
              />
              {source && (
                <button type="button" onClick={clearAll}>
                  Clear
                </button>
              )}
            </div>
          </div>

          {!source && (
            <div className="drop-placeholder">
              <p>
                Drop a PNG, JPEG, or WebP image here (up to 25 MB, max 8192 px
                per side).
              </p>
              <p className="muted-text">
                Files are decoded in your tab and never uploaded.
              </p>
            </div>
          )}

          {source && (
            <>
              <div className="options-grid mt-4">
                <label className="inline-field">
                  <span>Width (px)</span>
                  <input
                    type="number"
                    min="1"
                    max="8192"
                    className="num-input"
                    value={targetW}
                    onChange={(e) => onWidthChange(e.currentTarget.value)}
                  />
                </label>
                <label className="inline-field">
                  <span>Height (px)</span>
                  <input
                    type="number"
                    min="1"
                    max="8192"
                    className="num-input"
                    value={targetH}
                    onChange={(e) => onHeightChange(e.currentTarget.value)}
                  />
                </label>
                <label className="inline-checkbox">
                  <input
                    type="checkbox"
                    checked={lockAspect}
                    onChange={(e) => setLockAspect(e.currentTarget.checked)}
                  />
                  <span>Lock aspect ratio</span>
                </label>
                <label className="inline-checkbox">
                  <input
                    type="checkbox"
                    checked={allowUpscale}
                    onChange={(e) => setAllowUpscale(e.currentTarget.checked)}
                  />
                  <span>Allow upscale</span>
                </label>
                <label className="inline-field">
                  <span>Format</span>
                  <select
                    value={outputMime}
                    onChange={(e) =>
                      setOutputMime(e.currentTarget.value as SupportedImageMime)
                    }
                  >
                    <option value="image/png">PNG</option>
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </label>
                {outputMime !== "image/png" && (
                  <label className="inline-field">
                    <span>Quality ({Math.round(quality * 100)}%)</span>
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.02"
                      value={quality}
                      onChange={(e) => setQuality(Number(e.currentTarget.value))}
                    />
                  </label>
                )}
              </div>

              <div className="toolbar">
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busy}
                  onClick={() => void processResize()}
                >
                  Resize image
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

          {warning && (
            <div className="callout callout-warn" role="status">
              {warning}
            </div>
          )}

          {source && (
            <div className="preview-grid mt-4">
              <figure className="preview-box">
                <figcaption>
                  Original ({source.width}×{source.height} px ·{" "}
                  {formatBytes(source.size)})
                </figcaption>
                <img src={source.previewUrl} alt="Original uploaded preview" />
              </figure>
              {resultUrl && resultDims && resultSize !== undefined && (
                <figure className="preview-box">
                  <figcaption>
                    Resized ({resultDims.w}×{resultDims.h} px ·{" "}
                    {formatBytes(resultSize)})
                  </figcaption>
                  <img src={resultUrl} alt="Resized output preview" />
                </figure>
              )}
            </div>
          )}
        </section>

        <aside className="stats-aside">
          <h2>Image summary</h2>
          <dl>
            <div>
              <dt>Source size</dt>
              <dd>{source ? formatBytes(source.size) : "—"}</dd>
            </div>
            <div>
              <dt>Source dims</dt>
              <dd>{source ? `${source.width}×${source.height}` : "—"}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{resultSize !== undefined ? formatBytes(resultSize) : "—"}</dd>
            </div>
            <div>
              <dt>Output dims</dt>
              <dd>{resultDims ? `${resultDims.w}×${resultDims.h}` : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Re-encoding through Canvas also drops embedded EXIF/GPS metadata.
          </p>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!resultUrl}
              onClick={downloadResult}
            >
              Download image
            </button>
          </div>
        </aside>
      </div>

      <details>
        <summary>What stays private?</summary>
        <p>
          Images are validated with magic-byte checks, resized in memory with{" "}
          <code>createImageBitmap</code> and <code>&lt;canvas&gt;</code>, and
          previewed via temporary local <code>blob:</code> URLs that are revoked
          when cleared or leaving the page.
        </p>
      </details>
    </Layout>
  );
}
