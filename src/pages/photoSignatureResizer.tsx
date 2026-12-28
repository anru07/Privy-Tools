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
  parseTargetBytes,
  type CropRect,
  type SupportedImageMime,
} from "../../packages/image/src";
import { Layout } from "../components/Layout";
import {
  compressImageToTargetBytes,
  decodeImageFile,
  type LoadedImage,
} from "../lib/imageCanvas";

interface TemplatePreset {
  id: string;
  label: string;
  width: number;
  height: number;
  maxKb: number;
  ratio: number;
}

const TEMPLATES: TemplatePreset[] = [
  { id: "passport", label: "Passport-style (3.5×4.5)", width: 413, height: 531, maxKb: 50, ratio: 3.5 / 4.5 },
  { id: "square", label: "Square (1:1)", width: 400, height: 400, maxKb: 50, ratio: 1 },
  { id: "signature", label: "Signature (3:1)", width: 300, height: 100, maxKb: 20, ratio: 3 },
];

export function PhotoSignatureResizerPage() {
  const [source, setSource] = useState<LoadedImage>();
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 100, height: 100 });
  const [outW, setOutW] = useState("413");
  const [outH, setOutH] = useState("531");
  const [maxKb, setMaxKb] = useState("50");
  const [format, setFormat] = useState<SupportedImageMime>("image/jpeg");

  const [resultUrl, setResultUrl] = useState<string>();
  const [resultSize, setResultSize] = useState<number>();
  const [reachedTarget, setReachedTarget] = useState<boolean>();
  const [status, setStatus] = useState("Ready — images stay on your device");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);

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
    setReachedTarget(undefined);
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    const maxW = 640;
    const maxH = 380;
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
    try {
      const loaded = await decodeImageFile(file);
      revokeSource(sourceRef.current);
      clearResult();
      sourceRef.current = loaded;
      setSource(loaded);
      const w = Math.max(1, Number(outW) || 413);
      const h = Math.max(1, Number(outH) || 531);
      setCrop(computePresetCrop(loaded, w / h));
      setStatus("Image loaded locally — adjust crop and export");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load image.");
    }
  }

  function applyTemplate(t: TemplatePreset) {
    setOutW(String(t.width));
    setOutH(String(t.height));
    setMaxKb(String(t.maxKb));
    clearResult();
    if (source) {
      setCrop(computePresetCrop(source, t.ratio));
    }
  }

  function canvasPointToImage(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas || !source) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(source.width, Math.round(((e.clientX - rect.left) / rect.width) * source.width))),
      y: Math.max(0, Math.min(source.height, Math.round(((e.clientY - rect.top) / rect.height) * source.height))),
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
    setCrop(
      clampCropRect(source, {
        x: Math.min(start.x, pt.x),
        y: Math.min(start.y, pt.y),
        width: Math.max(1, Math.abs(pt.x - start.x)),
        height: Math.max(1, Math.abs(pt.y - start.y)),
      }),
    );
  }

  function onPointerUp(e: PointerEvent<HTMLCanvasElement>) {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
    }
  }

  async function generate() {
    if (!source) return;
    const targetW = Math.max(1, Math.min(4096, Math.round(Number(outW) || source.width)));
    const targetH = Math.max(1, Math.min(4096, Math.round(Number(outH) || source.height)));
    const targetBytes = parseTargetBytes(Number(maxKb), "KB");
    if (!targetBytes) {
      setError("Enter a valid maximum file size in KB.");
      return;
    }

    setBusy(true);
    setError("");
    setStatus("Cropping & fitting target size…");
    try {
      // Draw exact crop to targetW x targetH first, then compress to targetBytes without shrinking below requested pixels.
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = targetW;
      tempCanvas.height = targetH;
      const ctx = tempCanvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      if (format === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.drawImage(
        source.bitmap,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        targetW,
        targetH,
      );
      const resizedBitmap = await createImageBitmap(tempCanvas);
      tempCanvas.width = 0;
      tempCanvas.height = 0;
      try {
        const res = await compressImageToTargetBytes(
          resizedBitmap,
          format,
          targetBytes,
          { allowDownscale: false },
        );
        clearResult();
        const url = URL.createObjectURL(res.blob);
        resultUrlRef.current = url;
        setResultUrl(url);
        setResultSize(res.blob.size);
        setReachedTarget(res.reachedTarget);
        setStatus(
          res.reachedTarget
            ? `Ready — fits inside ${maxKb} KB`
            : `Closest possible size is ${formatBytes(res.blob.size)}`,
        );
      } finally {
        resizedBitmap.close();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
      setStatus("Export failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout current="photo-signature-resizer" toolId="photo-signature-resizer">
      <p className="tag">LOCAL APPLICATION PREP</p>
      <h1>Photo &amp; signature resizer</h1>
      <p className="subtitle">
        Crop and resize photos or signatures to your own editable pixel
        dimensions and maximum KB limit privately in your browser — zero
        uploads.
      </p>

      <div className="callout callout-warn" role="note">
        Always verify exact pixel dimensions, file size, background color, and
        format rules against your own application notice — starting presets
        below are editable examples only.
      </div>

      <div className="grid">
        <section
          className={draggingFile ? "editor-panel drag-active" : "editor-panel"}
          aria-label="Photo and signature workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDraggingFile(true);
          }}
          onDragLeave={() => setDraggingFile(false)}
          onDrop={(e: DragEvent<HTMLElement>) => {
            e.preventDefault();
            setDraggingFile(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <div className="row">
            <span className="section-label">Image &amp; editable limits</span>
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
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  void handleFile(e.currentTarget.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
            </label>
          </div>

          <div className="chip-row chip-row-spaced" role="group" aria-label="Editable starting presets">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="chip"
                onClick={() => applyTemplate(t)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="options-grid mt-3">
            <label className="inline-field">
              <span>Width (px)</span>
              <input
                type="number"
                className="num-input"
                min={16}
                max={4096}
                value={outW}
                onChange={(e) => {
                  setOutW(e.currentTarget.value);
                  clearResult();
                }}
              />
            </label>
            <label className="inline-field">
              <span>Height (px)</span>
              <input
                type="number"
                className="num-input"
                min={16}
                max={4096}
                value={outH}
                onChange={(e) => {
                  setOutH(e.currentTarget.value);
                  clearResult();
                }}
              />
            </label>
            <label className="inline-field">
              <span>Max size (KB)</span>
              <input
                type="number"
                className="num-input"
                min={5}
                max={10240}
                value={maxKb}
                onChange={(e) => {
                  setMaxKb(e.currentTarget.value);
                  clearResult();
                }}
              />
            </label>
            <label className="inline-field">
              <span>Format</span>
              <select
                value={format}
                onChange={(e) => {
                  setFormat(e.currentTarget.value as SupportedImageMime);
                  clearResult();
                }}
              >
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
                <option value="image/png">PNG</option>
              </select>
            </label>
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {reachedTarget === false && resultSize !== undefined && (
            <div className="callout callout-warn" role="status">
              Could not fit under {maxKb} KB at {outW}×{outH} px (closest:{" "}
              {formatBytes(resultSize)}). Try JPEG/WebP format, smaller
              dimensions, or a slightly higher KB limit.
            </div>
          )}

          {!source ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop a photo or signature scan here</strong> or click
                &ldquo;Choose image&rdquo;.
              </p>
              <p className="muted-text">
                Processed locally in your tab — never uploaded to any server.
              </p>
            </div>
          ) : (
            <div className="crop-stage-wrap">
              <canvas
                ref={canvasRef}
                className="crop-canvas"
                aria-label="Drag to crop photo or signature"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
              />
              <span className="muted-text">
                Crop: {crop.width}×{crop.height} px at ({crop.x}, {crop.y}) → Output: {outW}×{outH} px
              </span>
            </div>
          )}

          {resultUrl && (
            <div className="preview-grid mt-4">
              <figure className="preview-box">
                <figcaption>
                  Output preview ({outW}×{outH} px · {formatBytes(resultSize ?? 0)})
                </figcaption>
                <img src={resultUrl} alt="Processed photo or signature preview" />
              </figure>
            </div>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={!source || busy}
              onClick={() => void generate()}
            >
              {busy ? "Processing…" : "Resize & compress"}
            </button>
            <button type="button" disabled={!source && !error} onClick={clearAll}>
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="Export summary">
          <h2>Output</h2>
          <dl>
            <div>
              <dt>Dimensions</dt>
              <dd>{outW}×{outH}</dd>
            </div>
            <div>
              <dt>Max limit</dt>
              <dd>{maxKb} KB</dd>
            </div>
            <div>
              <dt>Actual size</dt>
              <dd>{resultSize !== undefined ? formatBytes(resultSize) : "—"}</dd>
            </div>
            <div>
              <dt>Limit check</dt>
              <dd>
                {reachedTarget === undefined
                  ? "—"
                  : reachedTarget
                    ? "Fits limit"
                    : "Over limit"}
              </dd>
            </div>
          </dl>
          <p className="aside-note">
            Built locally using <code>@privy-tools/image</code> and HTML5
            Canvas. Zero uploads or storage.
          </p>
          {resultUrl && source && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={resultUrl}
                download={makeOutputFilename(source.name, format, "ready")}
              >
                Download image
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
