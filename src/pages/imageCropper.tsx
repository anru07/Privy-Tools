import {
  type ChangeEvent,
  type DragEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  clampCropRect,
  computePresetCrop,
  formatBytes,
  makeOutputFilename,
  type CropRect,
  type SupportedImageMime,
} from "../../packages/image/src";
import { Layout } from "../components/Layout";
import {
  decodeImageFile,
  renderCroppedImageBlob,
  type LoadedImage,
} from "../lib/imageCanvas";

interface AspectPreset {
  id: string;
  label: string;
  ratio: number | null;
}

const ASPECT_PRESETS: AspectPreset[] = [
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "9:16", label: "9:16", ratio: 9 / 16 },
];

export function ImageCropperPage() {
  const [source, setSource] = useState<LoadedImage>();
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 100, height: 100 });
  const [presetId, setPresetId] = useState<string>("free");
  const [targetMime, setTargetMime] = useState<SupportedImageMime>("image/png");
  const [quality, setQuality] = useState(0.9);
  const [resultUrl, setResultUrl] = useState<string>();
  const [resultSize, setResultSize] = useState<number>();
  const [status, setStatus] = useState("Ready — images stay on your device");
  const [error, setError] = useState("");
  const [draggingFile, setDraggingFile] = useState(false);
  const [busy, setBusy] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sourceRef = useRef<LoadedImage | undefined>(undefined);
  const resultUrlRef = useRef<string | undefined>(undefined);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  function revokeSource(img?: LoadedImage) {
    if (!img) return;
    URL.revokeObjectURL(img.previewUrl);
    img.bitmap.close();
  }

  function clearResult() {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    resultUrlRef.current = undefined;
    setResultUrl(undefined);
    setResultSize(undefined);
  }

  function clearAll() {
    revokeSource(sourceRef.current);
    sourceRef.current = undefined;
    clearResult();
    setSource(undefined);
    setError("");
    setStatus("Ready — images stay on your device");
  }

  useEffect(() => {
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      revokeSource(sourceRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, []);

  // Redraw interactive preview canvas with darkened exterior + crisp crop border (zero inline CSS!).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    const maxW = 680;
    const maxH = 420;
    const scale = Math.min(1, maxW / source.width, maxH / source.height);
    const displayW = Math.max(1, Math.round(source.width * scale));
    const displayH = Math.max(1, Math.round(source.height * scale));
    if (canvas.width !== displayW) canvas.width = displayW;
    if (canvas.height !== displayH) canvas.height = displayH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, displayW, displayH);
    ctx.drawImage(source.bitmap, 0, 0, displayW, displayH);

    const sx = crop.x * scale;
    const sy = crop.y * scale;
    const sw = crop.width * scale;
    const sh = crop.height * scale;

    ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
    ctx.fillRect(0, 0, displayW, sy);
    ctx.fillRect(0, sy + sh, displayW, displayH - (sy + sh));
    ctx.fillRect(0, sy, sx, sh);
    ctx.fillRect(sx + sw, sy, displayW - (sx + sw), sh);

    ctx.strokeStyle = "#d3ff99";
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 1, sy + 1, Math.max(1, sw - 2), Math.max(1, sh - 2));
  }, [source, crop]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setStatus("Loading image…");
    try {
      const loaded = await decodeImageFile(file);
      revokeSource(sourceRef.current);
      clearResult();
      sourceRef.current = loaded;
      setSource(loaded);
      setPresetId("free");
      setTargetMime(loaded.mime);
      setCrop({ x: 0, y: 0, width: loaded.width, height: loaded.height });
      setStatus("Image loaded locally — drag or enter coordinates");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load image.");
      setStatus("Could not load image");
    }
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    void handleFile(e.currentTarget.files?.[0]);
    e.currentTarget.value = "";
  }

  function onDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDraggingFile(false);
    void handleFile(e.dataTransfer.files?.[0]);
  }

  function applyPreset(preset: AspectPreset) {
    setPresetId(preset.id);
    if (!source) return;
    clearResult();
    if (preset.ratio === null) {
      setCrop({ x: 0, y: 0, width: source.width, height: source.height });
      return;
    }
    setCrop(computePresetCrop(source, preset.ratio));
  }

  function updateCropField(field: keyof CropRect, raw: string) {
    if (!source) return;
    const val = Number(raw);
    if (!Number.isFinite(val)) return;
    clearResult();
    setCrop((prev) => clampCropRect(source, { ...prev, [field]: val }));
  }

  function canvasPointToImage(e: PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null {
    const canvas = canvasRef.current;
    if (!canvas || !source) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.round(((e.clientX - rect.left) / rect.width) * source.width);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * source.height);
    return {
      x: Math.max(0, Math.min(source.width, x)),
      y: Math.max(0, Math.min(source.height, y)),
    };
  }

  function onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    const pt = canvasPointToImage(e);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = pt;
    clearResult();
  }

  function onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
    const start = dragStartRef.current;
    if (!start || !source) return;
    const pt = canvasPointToImage(e);
    if (!pt) return;
    const x = Math.min(start.x, pt.x);
    const y = Math.min(start.y, pt.y);
    const w = Math.max(1, Math.abs(pt.x - start.x));
    const h = Math.max(1, Math.abs(pt.y - start.y));
    setPresetId("free");
    setCrop(clampCropRect(source, { x, y, width: w, height: h }));
  }

  function onPointerUp(e: PointerEvent<HTMLCanvasElement>) {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
    }
  }

  async function applyCrop() {
    if (!source) return;
    setBusy(true);
    setError("");
    setStatus("Cropping…");
    try {
      const safeCrop = clampCropRect(source, crop);
      const blob = await renderCroppedImageBlob(
        source.bitmap,
        safeCrop,
        targetMime,
        quality,
      );
      clearResult();
      const nextUrl = URL.createObjectURL(blob);
      resultUrlRef.current = nextUrl;
      setResultUrl(nextUrl);
      setResultSize(blob.size);
      setCrop(safeCrop);
      setStatus("Cropped image ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not crop image.");
      setStatus("Crop failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout current="image-cropper" toolId="image-cropper">
      <p className="tag">LOCAL IMAGE CROP</p>
      <h1>Image cropper</h1>
      <p className="subtitle">
        Crop PNG, JPEG, and WebP images directly in your browser. Drag over the
        preview, pick an aspect-ratio preset, or dial in exact pixel
        coordinates — zero uploads.
      </p>

      <div className="grid">
        <section
          className={draggingFile ? "editor-panel drag-active" : "editor-panel"}
          aria-label="Image cropper workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDraggingFile(true);
          }}
          onDragLeave={() => setDraggingFile(false)}
          onDrop={onDrop}
        >
          <div className="row">
            <span className="section-label">Crop area</span>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          <div className="toolbar">
            <label className="btn btn-primary file-btn">
              <span>Choose image</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                className="file-input-hidden"
                onChange={onFileChange}
              />
            </label>
            <label className="inline-field">
              <span>Format</span>
              <select
                value={targetMime}
                onChange={(e) => {
                  setTargetMime(e.currentTarget.value as SupportedImageMime);
                  clearResult();
                }}
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
              </select>
            </label>
            {targetMime !== "image/png" && (
              <label className="range-field">
                <span>Quality: {Math.round(quality * 100)}%</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => {
                    setQuality(Number(e.currentTarget.value));
                    clearResult();
                  }}
                />
              </label>
            )}
          </div>

          <div className="chip-row chip-row-spaced" role="group" aria-label="Aspect ratio presets">
            {ASPECT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="chip"
                aria-pressed={presetId === preset.id}
                onClick={() => applyPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {!source ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop a PNG, JPEG, or WebP image here</strong> or click
                &ldquo;Choose image&rdquo;.
              </p>
              <p className="muted-text">
                Use mouse/touch drag or the exact X, Y, Width, and Height fields
                below for keyboard-accessible cropping.
              </p>
            </div>
          ) : (
            <>
              <div className="crop-stage-wrap">
                <canvas
                  ref={canvasRef}
                  className="crop-canvas"
                  aria-label="Interactive crop preview — drag to select crop region"
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                />
                <span className="muted-text">
                  Source: {source.width} × {source.height} px · Selection:{" "}
                  {crop.width} × {crop.height} px at ({crop.x}, {crop.y})
                </span>
              </div>

              <div className="options-grid mt-4">
                <label className="inline-field">
                  <span>X (px)</span>
                  <input
                    type="number"
                    className="num-input"
                    min={0}
                    max={Math.max(0, source.width - 1)}
                    value={crop.x}
                    onChange={(e) => updateCropField("x", e.currentTarget.value)}
                  />
                </label>
                <label className="inline-field">
                  <span>Y (px)</span>
                  <input
                    type="number"
                    className="num-input"
                    min={0}
                    max={Math.max(0, source.height - 1)}
                    value={crop.y}
                    onChange={(e) => updateCropField("y", e.currentTarget.value)}
                  />
                </label>
                <label className="inline-field">
                  <span>Width (px)</span>
                  <input
                    type="number"
                    className="num-input"
                    min={1}
                    max={source.width}
                    value={crop.width}
                    onChange={(e) =>
                      updateCropField("width", e.currentTarget.value)
                    }
                  />
                </label>
                <label className="inline-field">
                  <span>Height (px)</span>
                  <input
                    type="number"
                    className="num-input"
                    min={1}
                    max={source.height}
                    value={crop.height}
                    onChange={(e) =>
                      updateCropField("height", e.currentTarget.value)
                    }
                  />
                </label>
              </div>
            </>
          )}

          {resultUrl && (
            <div className="preview-grid mt-4">
              <figure className="preview-box">
                <figcaption>
                  Cropped preview ({crop.width} × {crop.height} px)
                </figcaption>
                <img src={resultUrl} alt="Cropped output preview" />
              </figure>
            </div>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={!source || busy}
              onClick={() => void applyCrop()}
            >
              {busy ? "Cropping…" : "Apply crop"}
            </button>
            <button
              type="button"
              disabled={!source && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="Crop summary">
          <h2>Output</h2>
          <dl>
            <div>
              <dt>Original</dt>
              <dd>{source ? `${source.width}×${source.height}` : "—"}</dd>
            </div>
            <div>
              <dt>Crop size</dt>
              <dd>{source ? `${crop.width}×${crop.height}` : "—"}</dd>
            </div>
            <div>
              <dt>File size</dt>
              <dd>{resultSize !== undefined ? formatBytes(resultSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Processed locally using HTML5 Canvas and{" "}
            <code>@privy-tools/image</code>.
          </p>
          {resultUrl && source && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={resultUrl}
                download={makeOutputFilename(source.name, targetMime, "cropped")}
              >
                Download cropped image
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
