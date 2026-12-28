import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  computeCompressionStats,
  formatBytes,
  makeOutputFilename,
  parseTargetBytes,
  TARGET_SIZE_PRESETS_KB,
  type CompressionStats,
  type SupportedImageMime,
} from "../../packages/image/src";
import { Layout } from "../components/Layout";
import {
  compressImageToTargetBytes,
  decodeImageFile,
  renderImageBlob,
} from "../lib/imageCanvas";

interface BatchEntry {
  uid: number;
  name: string;
  originalSize: number;
  originalMime: SupportedImageMime;
  width: number;
  height: number;
  outWidth?: number;
  outHeight?: number;
  previewUrl: string;
  compressedUrl?: string;
  compressedName?: string;
  stats?: CompressionStats;
  targetNote?: string;
  warning?: string;
  error?: string;
}

type FormatChoice = "auto" | SupportedImageMime;
type CompressMode = "quality" | "target";

export function ImageCompressorPage() {
  const [compressMode, setCompressMode] = useState<CompressMode>("quality");
  const [format, setFormat] = useState<FormatChoice>("image/webp");
  const [quality, setQuality] = useState(0.75);
  const [targetValue, setTargetValue] = useState("100");
  const [targetUnit, setTargetUnit] = useState<"KB" | "MB">("KB");
  const [allowDownscale, setAllowDownscale] = useState(true);

  const [entries, setEntries] = useState<BatchEntry[]>([]);
  const [status, setStatus] = useState("Ready — images stay on your device");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const entriesRef = useRef<BatchEntry[]>([]);
  const filesByUid = useRef<Map<number, File>>(new Map());
  const uidRef = useRef(0);

  entriesRef.current = entries;

  function revokeEntry(entry: BatchEntry) {
    URL.revokeObjectURL(entry.previewUrl);
    if (entry.compressedUrl) URL.revokeObjectURL(entry.compressedUrl);
  }

  function clearAll() {
    for (const entry of entriesRef.current) revokeEntry(entry);
    filesByUid.current.clear();
    setEntries([]);
    setError("");
    setBusy(false);
    setStatus("Ready — images stay on your device");
  }

  useEffect(() => {
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      for (const entry of entriesRef.current) revokeEntry(entry);
      filesByUid.current.clear();
    };
  }, []);

  async function encodeOne(file: File, uid: number): Promise<BatchEntry> {
    const loaded = await decodeImageFile(file);
    try {
      const targetMime: SupportedImageMime =
        format === "auto"
          ? loaded.mime === "image/png" && !loaded.hasTransparency
            ? "image/webp"
            : loaded.mime
          : format;
      const warning =
        loaded.hasTransparency && targetMime === "image/jpeg"
          ? "Transparency filled with white for JPEG."
          : undefined;

      if (compressMode === "target") {
        const maxBytes = parseTargetBytes(Number(targetValue), targetUnit);
        if (!maxBytes) {
          throw new Error("Enter a valid positive target file size.");
        }
        const res = await compressImageToTargetBytes(
          loaded.bitmap,
          targetMime,
          maxBytes,
          { allowDownscale },
        );
        const note = res.reachedTarget
          ? `Hit ≤${formatBytes(maxBytes)} (q${Math.round(res.quality * 100)}%${res.scaledDown ? `, ${res.width}×${res.height}` : ""})`
          : `Could not reach ${formatBytes(maxBytes)} under current constraints`;
        return {
          uid,
          name: loaded.name,
          originalSize: loaded.size,
          originalMime: loaded.mime,
          width: loaded.width,
          height: loaded.height,
          outWidth: res.width,
          outHeight: res.height,
          previewUrl: loaded.previewUrl,
          compressedUrl: URL.createObjectURL(res.blob),
          compressedName: makeOutputFilename(loaded.name, targetMime, "compressed"),
          stats: computeCompressionStats(loaded.size, res.blob.size),
          targetNote: note,
          warning,
        };
      }

      const blob = await renderImageBlob(
        loaded.bitmap,
        loaded.width,
        loaded.height,
        targetMime,
        quality,
      );
      return {
        uid,
        name: loaded.name,
        originalSize: loaded.size,
        originalMime: loaded.mime,
        width: loaded.width,
        height: loaded.height,
        outWidth: loaded.width,
        outHeight: loaded.height,
        previewUrl: loaded.previewUrl,
        compressedUrl: URL.createObjectURL(blob),
        compressedName: makeOutputFilename(loaded.name, targetMime, "compressed"),
        stats: computeCompressionStats(loaded.size, blob.size),
        warning,
      };
    } finally {
      loaded.bitmap.close();
    }
  }

  async function processFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError("");
    setBusy(true);
    setStatus(`Compressing ${list.length} image(s)…`);

    const batch: BatchEntry[] = [];
    for (const file of Array.from(list)) {
      const uid = ++uidRef.current;
      filesByUid.current.set(uid, file);
      try {
        batch.push(await encodeOne(file, uid));
      } catch (err) {
        filesByUid.current.delete(uid);
        setError(
          err instanceof Error ? err.message : `Could not compress "${file.name}".`,
        );
      }
    }

    if (batch.length > 0) {
      setEntries((prev) => [...prev, ...batch]);
      setStatus(`Compressed ${batch.length} image(s) locally`);
    } else {
      setStatus("Ready — images stay on your device");
    }
    setBusy(false);
  }

  async function recompressAll() {
    if (entries.length === 0) return;
    setBusy(true);
    setError("");
    setStatus("Re-compressing batch…");
    const updated: BatchEntry[] = [];
    for (const entry of entries) {
      const file = filesByUid.current.get(entry.uid);
      if (!file) {
        updated.push(entry);
        continue;
      }
      revokeEntry(entry);
      try {
        updated.push(await encodeOne(file, entry.uid));
      } catch (err) {
        updated.push({
          ...entry,
          compressedUrl: undefined,
          stats: undefined,
          error: err instanceof Error ? err.message : "Compression failed.",
        });
      }
    }
    setEntries(updated);
    setBusy(false);
    setStatus(`Updated ${updated.length} image(s)`);
  }

  function removeEntry(uid: number) {
    filesByUid.current.delete(uid);
    setEntries((prev) => {
      const target = prev.find((e) => e.uid === uid);
      if (target) revokeEntry(target);
      return prev.filter((e) => e.uid !== uid);
    });
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    void processFiles(e.currentTarget.files);
    e.currentTarget.value = "";
  }

  function onDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragging(false);
    void processFiles(e.dataTransfer.files);
  }

  const totalOrig = entries.reduce((sum, e) => sum + e.originalSize, 0);
  const totalComp = entries.reduce(
    (sum, e) => sum + (e.stats?.compressedBytes ?? e.originalSize),
    0,
  );
  const totalStats = computeCompressionStats(totalOrig, totalComp);

  return (
    <Layout current="image-compressor" toolId="image-compressor">
      <p className="tag">LOCAL BATCH COMPRESSION</p>
      <h1>Image compressor</h1>
      <p className="subtitle">
        Shrink PNG, JPEG, and WebP sizes locally using adjustable quality or an
        exact target file size (20 KB – 1 MB+). Batch-process photos with zero
        uploads.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="Image compressor workspace"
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
              <span>Format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.currentTarget.value as FormatChoice)}
              >
                <option value="image/webp">WebP (smallest)</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/png">PNG (lossless)</option>
                <option value="auto">Auto</option>
              </select>
            </label>
          </div>

          <div className="chip-row chip-row-spaced" role="group" aria-label="Compression mode">
            <button
              type="button"
              className="chip"
              aria-pressed={compressMode === "quality"}
              onClick={() => setCompressMode("quality")}
            >
              By quality
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={compressMode === "target"}
              onClick={() => setCompressMode("target")}
            >
              By target size (KB / MB)
            </button>
          </div>

          {compressMode === "quality" ? (
            format !== "image/png" && (
              <div className="options-grid mt-3">
                <label className="range-field">
                  <span>Quality: {Math.round(quality * 100)}%</span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.currentTarget.value))}
                  />
                </label>
              </div>
            )
          ) : (
            <div className="mt-3">
              <div className="chip-row" role="group" aria-label="Target file size presets">
                {TARGET_SIZE_PRESETS_KB.map((kb) => (
                  <button
                    key={kb}
                    type="button"
                    className="chip"
                    onClick={() => {
                      if (kb >= 1024) {
                        setTargetValue("1");
                        setTargetUnit("MB");
                      } else {
                        setTargetValue(String(kb));
                        setTargetUnit("KB");
                      }
                    }}
                  >
                    {kb >= 1024 ? "1 MB" : `${kb} KB`}
                  </button>
                ))}
              </div>
              <div className="options-grid mt-3">
                <label className="inline-field">
                  <span>Max size</span>
                  <input
                    type="number"
                    className="num-input"
                    min={1}
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.currentTarget.value)}
                  />
                </label>
                <label className="inline-field">
                  <span>Unit</span>
                  <select
                    value={targetUnit}
                    onChange={(e) => setTargetUnit(e.currentTarget.value as "KB" | "MB")}
                  >
                    <option value="KB">KB</option>
                    <option value="MB">MB</option>
                  </select>
                </label>
                <label className="inline-checkbox">
                  <input
                    type="checkbox"
                    checked={allowDownscale}
                    onChange={(e) => setAllowDownscale(e.currentTarget.checked)}
                  />
                  <span>Allow dimension downscaling to hit target</span>
                </label>
              </div>
            </div>
          )}

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {entries.length === 0 ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop one or more PNG, JPEG, or WebP images here</strong>{" "}
                or click &ldquo;Add images&rdquo;.
              </p>
              <p className="muted-text">
                WebP and JPEG respond strongly to quality &amp; target-size
                optimization. PNG is lossless unless dimension downscaling is
                allowed.
              </p>
            </div>
          ) : (
            <ul className="file-queue" aria-label="Compressed images">
              {entries.map((entry) => (
                <li key={entry.uid} className="file-queue-item">
                  <div className="queue-lead">
                    <img
                      src={entry.previewUrl}
                      alt={entry.name}
                      className="thumb-preview"
                    />
                    <div className="file-queue-info">
                      <strong>{entry.name}</strong>
                      <span className="muted-text">
                        {formatBytes(entry.originalSize)} →{" "}
                        {entry.stats
                          ? formatBytes(entry.stats.compressedBytes)
                          : "—"}
                        {entry.targetNote ? ` · ${entry.targetNote}` : ""}
                        {entry.warning ? ` · ${entry.warning}` : ""}
                      </span>
                      {entry.error && (
                        <span className="muted-text">{entry.error}</span>
                      )}
                    </div>
                  </div>
                  <div className="button-group">
                    {entry.stats && (
                      <span
                        className={
                          entry.stats.smaller
                            ? "savings-badge"
                            : "savings-badge savings-badge-warn"
                        }
                      >
                        {entry.stats.smaller
                          ? `-${entry.stats.savedPercent.toFixed(0)}%`
                          : `+${Math.abs(entry.stats.savedPercent).toFixed(0)}%`}
                      </span>
                    )}
                    {entry.compressedUrl && entry.compressedName && (
                      <a
                        className="btn btn-primary"
                        href={entry.compressedUrl}
                        download={entry.compressedName}
                      >
                        Download
                      </a>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${entry.name}`}
                      onClick={() => removeEntry(entry.uid)}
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
              disabled={busy || entries.length === 0}
              onClick={() => void recompressAll()}
            >
              {busy ? "Working…" : "Re-apply settings"}
            </button>
            <button
              type="button"
              disabled={entries.length === 0 && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="Compression summary">
          <h2>Batch summary</h2>
          <dl>
            <div>
              <dt>Images</dt>
              <dd>{entries.length}</dd>
            </div>
            <div>
              <dt>Original total</dt>
              <dd>{formatBytes(totalOrig)}</dd>
            </div>
            <div>
              <dt>Compressed total</dt>
              <dd>{entries.length ? formatBytes(totalComp) : "—"}</dd>
            </div>
            <div>
              <dt>Total change</dt>
              <dd>
                {entries.length
                  ? totalStats.smaller
                    ? `-${totalStats.savedPercent.toFixed(1)}%`
                    : `+${Math.abs(totalStats.savedPercent).toFixed(1)}%`
                  : "—"}
              </dd>
            </div>
          </dl>
          <p className="aside-note">
            Encoded locally using HTML5 Canvas and{" "}
            <code>@privy-tools/image</code>. No images are uploaded or stored.
          </p>
        </aside>
      </div>
    </Layout>
  );
}
