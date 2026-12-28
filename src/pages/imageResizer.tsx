import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  COMMON_DIMENSION_PRESETS,
  computeResizeDimensions,
  computeScaledDimensions,
  formatBytes,
  makeOutputFilename,
  type ResizeFitMode,
  type SupportedImageMime,
} from "../../packages/image/src";
import { Layout } from "../components/Layout";
import { en } from "../i18n/en";
import {
  decodeImageFile,
  renderPlacedImageBlob,
  type LoadedImage,
} from "../lib/imageCanvas";

interface BatchResult {
  uid: number;
  name: string;
  origW: number;
  origH: number;
  outW: number;
  outH: number;
  outBytes: number;
  url: string;
  filename: string;
}

const FIT_EXPLANATIONS: Record<ResizeFitMode, string> = {
  fit: "Fit keeps the full image intact and scales proportionally inside the target box.",
  fill: "Fill covers the exact target box and center-crops any overflow.",
  stretch: "Stretch forces the exact target dimensions and may distort the aspect ratio.",
};

export function ImageResizerPage() {
  const [source, setSource] = useState<LoadedImage>();
  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [batchResults, setBatchResults] = useState<BatchResult[]>([]);

  const [targetW, setTargetW] = useState("");
  const [targetH, setTargetH] = useState("");
  const [percent, setPercent] = useState(100);
  const [fitMode, setFitMode] = useState<ResizeFitMode>("fit");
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
  const batchUrlsRef = useRef<string[]>([]);
  const uidRef = useRef(0);

  function revokeSource(img?: LoadedImage) {
    if (!img) return;
    URL.revokeObjectURL(img.previewUrl);
    img.bitmap.close();
  }

  function revokeResult(url?: string) {
    if (url) URL.revokeObjectURL(url);
  }

  function revokeBatch() {
    for (const u of batchUrlsRef.current) URL.revokeObjectURL(u);
    batchUrlsRef.current = [];
  }

  function clearAll() {
    revokeSource(sourceRef.current);
    revokeResult(resultUrlRef.current);
    revokeBatch();
    sourceRef.current = undefined;
    resultUrlRef.current = undefined;
    setSource(undefined);
    setBatchFiles([]);
    setBatchResults([]);
    setResultUrl(undefined);
    setResultSize(undefined);
    setResultDims(undefined);
    setTargetW("");
    setTargetH("");
    setPercent(100);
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
      revokeBatch();
    };
  }, []);

  async function handleFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError("");
    setWarning("");
    revokeBatch();
    setBatchResults([]);
    const files = Array.from(list);
    setBatchFiles(files.length > 1 ? files : []);
    const first = files[0];
    setStatus(en.imageResizer.loading);
    try {
      const loaded = await decodeImageFile(first);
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
      setPercent(100);
      setStatus(
        files.length > 1
          ? `${files.length} images loaded for batch resize`
          : "Image loaded locally",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load image.");
      setStatus(en.imageResizer.error);
    }
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    void handleFiles(e.currentTarget.files);
    e.currentTarget.value = "";
  }

  function onDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    void handleFiles(e.dataTransfer.files);
  }

  function onWidthChange(val: string) {
    setTargetW(val);
    if (lockAspect && fitMode === "fit" && source) {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) {
        const calc = computeResizeDimensions(source, {
          width: n,
          lockAspectRatio: true,
          allowUpscale,
        });
        setTargetH(String(calc.height));
        setPercent(Math.round((calc.width / source.width) * 100));
      }
    }
  }

  function onHeightChange(val: string) {
    setTargetH(val);
    if (lockAspect && fitMode === "fit" && source) {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) {
        const calc = computeResizeDimensions(source, {
          height: n,
          lockAspectRatio: true,
          allowUpscale,
        });
        setTargetW(String(calc.width));
        setPercent(Math.round((calc.height / source.height) * 100));
      }
    }
  }

  function applyScale(factor: number, enableUpscale = false) {
    if (!source) return;
    if (enableUpscale) setAllowUpscale(true);
    const calc = computeScaledDimensions(source, factor);
    setTargetW(String(calc.width));
    setTargetH(String(calc.height));
    setPercent(Math.round(factor * 100));
    setWarning(
      factor > 1
        ? `Conventional ${factor}× interpolation selected (smooth bicubic-style scaling, not AI detail enhancement).`
        : "",
    );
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

      if (batchFiles.length > 1) {
        revokeBatch();
        const out: BatchResult[] = [];
        for (const f of batchFiles) {
          const loaded = await decodeImageFile(f);
          try {
            const dims = computeResizeDimensions(loaded, {
              width: wNum > 0 ? wNum : undefined,
              height: hNum > 0 ? hNum : undefined,
              lockAspectRatio: fitMode === "fit" ? lockAspect : false,
              allowUpscale,
            });
            const rendered = await renderPlacedImageBlob(
              loaded.bitmap,
              dims.width,
              dims.height,
              fitMode,
              outputMime,
              quality,
            );
            const url = URL.createObjectURL(rendered.blob);
            batchUrlsRef.current.push(url);
            out.push({
              uid: ++uidRef.current,
              name: f.name,
              origW: loaded.width,
              origH: loaded.height,
              outW: rendered.width,
              outH: rendered.height,
              outBytes: rendered.blob.size,
              url,
              filename: makeOutputFilename(f.name, outputMime, "resized"),
            });
          } finally {
            revokeSource(loaded);
          }
        }
        setBatchResults(out);
        setStatus(`Resized ${out.length} images locally`);
        return;
      }

      const dims = computeResizeDimensions(source, {
        width: wNum > 0 ? wNum : undefined,
        height: hNum > 0 ? hNum : undefined,
        lockAspectRatio: fitMode === "fit" ? lockAspect : false,
        allowUpscale,
      });

      const notes: string[] = [];
      if (dims.upscaled) {
        notes.push(
          "Upscaled using conventional browser interpolation (not AI super-resolution).",
        );
      }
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

      const rendered = await renderPlacedImageBlob(
        source.bitmap,
        dims.width,
        dims.height,
        fitMode,
        outputMime,
        quality,
      );
      revokeResult(resultUrlRef.current);
      const nextUrl = URL.createObjectURL(rendered.blob);
      resultUrlRef.current = nextUrl;
      setResultUrl(nextUrl);
      setResultSize(rendered.blob.size);
      setResultDims({ w: rendered.width, h: rendered.height });
      setTargetW(String(rendered.width));
      setTargetH(String(rendered.height));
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
      <p className="subtitle">
        Downscale or conventionally upscale PNG, JPEG, and WebP images by exact
        pixels, percentage, or batch presets — with fit, fill, and stretch modes
        and zero uploads.
      </p>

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
            <span className="section-label">Image file(s) (PNG, JPEG, WebP)</span>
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
                multiple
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
                Drop one or more PNG, JPEG, or WebP images here (up to 25 MB
                each, max 8192 px per side / 33.5 MP).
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
                    min={1}
                    max={8192}
                    className="num-input"
                    value={targetW}
                    onChange={(e) => onWidthChange(e.currentTarget.value)}
                  />
                </label>
                <label className="inline-field">
                  <span>Height (px)</span>
                  <input
                    type="number"
                    min={1}
                    max={8192}
                    className="num-input"
                    value={targetH}
                    onChange={(e) => onHeightChange(e.currentTarget.value)}
                  />
                </label>
                <label className="inline-field">
                  <span>Scale (%)</span>
                  <input
                    type="number"
                    min={1}
                    max={800}
                    className="num-input"
                    value={percent}
                    onChange={(e) => {
                      const p = Number(e.currentTarget.value);
                      if (Number.isFinite(p) && p > 0) applyScale(p / 100, p > 100);
                    }}
                  />
                </label>
                <label className="inline-field">
                  <span>Fit mode</span>
                  <select
                    value={fitMode}
                    onChange={(e) =>
                      setFitMode(e.currentTarget.value as ResizeFitMode)
                    }
                  >
                    <option value="fit">Fit (proportional)</option>
                    <option value="fill">Fill (center crop)</option>
                    <option value="stretch">Stretch (exact box)</option>
                  </select>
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
                    <span>Quality</span>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      step={1}
                      className="num-input"
                      value={Math.round(quality * 100)}
                      onChange={(e) =>
                        setQuality(
                          Math.min(1, Math.max(0.1, Number(e.currentTarget.value) / 100)),
                        )
                      }
                    />
                  </label>
                )}
              </div>

              <p className="muted-text">{FIT_EXPLANATIONS[fitMode]}</p>

              <div className="chip-row chip-row-spaced" role="group" aria-label="Scale and upscale presets">
                {[0.25, 0.5, 0.75, 1].map((f) => (
                  <button
                    key={f}
                    type="button"
                    className="chip"
                    onClick={() => applyScale(f, false)}
                  >
                    {Math.round(f * 100)}%
                  </button>
                ))}
                {[2, 3, 4].map((x) => (
                  <button
                    key={x}
                    type="button"
                    className="chip"
                    onClick={() => applyScale(x, true)}
                  >
                    {x}× upscale
                  </button>
                ))}
              </div>

              <div className="chip-row chip-row-spaced" role="group" aria-label="Common dimension presets">
                {COMMON_DIMENSION_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setAllowUpscale(true);
                      setLockAspect(false);
                      setTargetW(String(p.width));
                      setTargetH(String(p.height));
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="toolbar mt-4">
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busy}
                  onClick={() => void processResize()}
                >
                  {busy
                    ? "Resizing…"
                    : batchFiles.length > 1
                      ? `Resize ${batchFiles.length} images`
                      : "Resize image"}
                </button>
                <span className="status-text" role="status">
                  {status}
                </span>
              </div>

              {batchResults.length > 0 ? (
                <ul className="file-queue" aria-label="Batch resized images">
                  {batchResults.map((item) => (
                    <li key={item.uid} className="file-queue-item">
                      <div className="queue-lead">
                        <img src={item.url} alt={item.name} className="thumb-preview" />
                        <div className="file-queue-info">
                          <strong>{item.name}</strong>
                          <span className="muted-text">
                            {item.origW}×{item.origH} → {item.outW}×{item.outH} px ·{" "}
                            {formatBytes(item.outBytes)}
                          </span>
                        </div>
                      </div>
                      <a className="btn btn-primary" href={item.url} download={item.filename}>
                        Download
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="preview-grid mt-4">
                  <figure className="preview-box">
                    <figcaption>
                      Original ({source.width}×{source.height} px ·{" "}
                      {formatBytes(source.size)})
                    </figcaption>
                    <img src={source.previewUrl} alt="Original upload preview" />
                  </figure>
                  {resultUrl && resultDims && (
                    <figure className="preview-box">
                      <figcaption>
                        Output ({resultDims.w}×{resultDims.h} px ·{" "}
                        {formatBytes(resultSize ?? 0)})
                      </figcaption>
                      <img src={resultUrl} alt="Resized output preview" />
                    </figure>
                  )}
                </div>
              )}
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
        </section>

        <aside className="stats-aside" aria-label="Resize summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Original dimensions</dt>
              <dd>{source ? `${source.width}×${source.height}` : "—"}</dd>
            </div>
            <div>
              <dt>Original size</dt>
              <dd>{source ? formatBytes(source.size) : "—"}</dd>
            </div>
            <div>
              <dt>Transparency</dt>
              <dd>{source ? (source.hasTransparency ? "Yes" : "No") : "—"}</dd>
            </div>
            <div>
              <dt>Output dimensions</dt>
              <dd>{resultDims ? `${resultDims.w}×${resultDims.h}` : "—"}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{resultSize !== undefined ? formatBytes(resultSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Uses conventional high-quality Canvas interpolation — not AI detail
            enhancement. Zero files leave your device.
          </p>
          {resultUrl && (
            <div className="aside-actions">
              <button
                type="button"
                className="btn-panel-primary"
                onClick={downloadResult}
              >
                Download resized image
              </button>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
