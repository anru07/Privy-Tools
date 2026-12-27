import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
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

export function ImageConverterPage() {
  const [source, setSource] = useState<LoadedImage>();
  const [targetMime, setTargetMime] =
    useState<SupportedImageMime>("image/webp");
  const [quality, setQuality] = useState(0.86);
  const [resultUrl, setResultUrl] = useState<string>();
  const [resultSize, setResultSize] = useState<number>();
  const [status, setStatus] = useState<string>(en.imageConverter.ready);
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

  function clearAll() {
    revokeSource(sourceRef.current);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    sourceRef.current = undefined;
    resultUrlRef.current = undefined;
    setSource(undefined);
    setResultUrl(undefined);
    setResultSize(undefined);
    setError("");
    setWarning("");
    setStatus(en.imageConverter.ready);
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

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setWarning("");
    setStatus(en.imageConverter.loading);
    try {
      const loaded = await decodeImageFile(file);
      revokeSource(sourceRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      sourceRef.current = loaded;
      resultUrlRef.current = undefined;
      setSource(loaded);
      setResultUrl(undefined);
      setResultSize(undefined);
      // Pick a sensible different default format.
      setTargetMime(
        loaded.mime === "image/png" ? "image/webp" : "image/png",
      );
      setStatus("Image loaded locally");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load image.");
      setStatus(en.imageConverter.error);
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

  async function convert() {
    if (!source) return;
    setBusy(true);
    setError("");
    setWarning("");
    setStatus("Converting…");
    try {
      if (source.hasTransparency && targetMime === "image/jpeg") {
        setWarning(
          "JPEG does not support transparency. Transparent pixels were filled with white.",
        );
      }
      const blob = await renderImageBlob(
        source.bitmap,
        source.width,
        source.height,
        targetMime,
        quality,
      );
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      const nextUrl = URL.createObjectURL(blob);
      resultUrlRef.current = nextUrl;
      setResultUrl(nextUrl);
      setResultSize(blob.size);
      setStatus("Converted image ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed.");
      setStatus(en.imageConverter.error);
    } finally {
      setBusy(false);
    }
  }

  function downloadResult() {
    if (!resultUrl || !source) return;
    const link = document.createElement("a");
    link.href = resultUrl;
    link.download = makeOutputFilename(source.name, targetMime, "converted");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const savingsPct =
    source && resultSize !== undefined
      ? Math.round(((source.size - resultSize) / source.size) * 100)
      : undefined;

  return (
    <Layout current="image-converter" toolId="image-converter">
      <p className="tag">{en.imageConverter.eyebrow}</p>
      <h1>{en.imageConverter.title}</h1>
      <p className="subtitle">{en.imageConverter.subtitle}</p>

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
                Drop a PNG, JPEG, or WebP file here to convert it inside your
                browser (up to 25 MB).
              </p>
              <p className="muted-text">
                Transparency warnings appear automatically before converting to
                JPEG.
              </p>
            </div>
          )}

          {source && (
            <>
              <div className="options-grid mt-4">
                <label className="inline-field">
                  <span>Target format</span>
                  <select
                    value={targetMime}
                    onChange={(e) =>
                      setTargetMime(e.currentTarget.value as SupportedImageMime)
                    }
                  >
                    <option value="image/webp">WebP</option>
                    <option value="image/png">PNG</option>
                    <option value="image/jpeg">JPEG</option>
                  </select>
                </label>
                {targetMime !== "image/png" && (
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
                  onClick={() => void convert()}
                >
                  Convert image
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
                  Source ({source.mime.replace("image/", "").toUpperCase()} ·{" "}
                  {formatBytes(source.size)})
                </figcaption>
                <img src={source.previewUrl} alt="Source image preview" />
              </figure>
              {resultUrl && resultSize !== undefined && (
                <figure className="preview-box">
                  <figcaption>
                    Output ({targetMime.replace("image/", "").toUpperCase()} ·{" "}
                    {formatBytes(resultSize)})
                  </figcaption>
                  <img src={resultUrl} alt="Converted image preview" />
                </figure>
              )}
            </div>
          )}
        </section>

        <aside className="stats-aside">
          <h2>Conversion summary</h2>
          <dl>
            <div>
              <dt>Source format</dt>
              <dd>{source ? source.mime.replace("image/", "").toUpperCase() : "—"}</dd>
            </div>
            <div>
              <dt>Source size</dt>
              <dd>{source ? formatBytes(source.size) : "—"}</dd>
            </div>
            <div>
              <dt>Output size</dt>
              <dd>{resultSize !== undefined ? formatBytes(resultSize) : "—"}</dd>
            </div>
            <div>
              <dt>Size delta</dt>
              <dd>
                {savingsPct !== undefined
                  ? savingsPct > 0
                    ? `−${savingsPct}%`
                    : `+${Math.abs(savingsPct)}%`
                  : "—"}
              </dd>
            </div>
          </dl>
          <p className="aside-note">
            Transparency detected:{" "}
            {source ? (source.hasTransparency ? "Yes" : "No") : "—"}.
          </p>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!resultUrl}
              onClick={downloadResult}
            >
              Download converted
            </button>
          </div>
        </aside>
      </div>

      <details>
        <summary>What stays private?</summary>
        <p>
          Conversion uses browser-native decoding and Canvas encoding with zero
          uploads. Output previews use temporary local <code>blob:</code> URLs
          revoked automatically on Clear or page exit.
        </p>
      </details>
    </Layout>
  );
}
