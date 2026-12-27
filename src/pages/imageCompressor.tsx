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
  type CompressionStats,
  type SupportedImageMime,
} from "../../packages/image/src";
import { Layout } from "../components/Layout";
import { decodeImageFile, renderImageBlob } from "../lib/imageCanvas";

interface BatchEntry {
  uid: number;
  name: string;
  originalSize: number;
  originalMime: SupportedImageMime;
  width: number;
  height: number;
  previewUrl: string;
  compressedUrl?: string;
  compressedName?: string;
  stats?: CompressionStats;
  warning?: string;
  error?: string;
}

type FormatChoice = "auto" | SupportedImageMime;

export function ImageCompressorPage() {
  const [format, setFormat] = useState<FormatChoice>("image/webp");
  const [quality, setQuality] = useState(0.75);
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
          const blob = await renderImageBlob(
            loaded.bitmap,
            loaded.width,
            loaded.height,
            targetMime,
            quality,
          );
          const compressedUrl = URL.createObjectURL(blob);
          const stats = computeCompressionStats(loaded.size, blob.size);
          batch.push({
            uid,
            name: loaded.name,
            originalSize: loaded.size,
            originalMime: loaded.mime,
            width: loaded.width,
            height: loaded.height,
            previewUrl: loaded.previewUrl,
            compressedUrl,
            compressedName: makeOutputFilename(
              loaded.name,
              targetMime,
              "compressed",
            ),
            stats,
            warning,
          });
        } finally {
          loaded.bitmap.close();
        }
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
      if (entry.compressedUrl) URL.revokeObjectURL(entry.compressedUrl);
      try {
        const loaded = await decodeImageFile(file);
        try {
          URL.revokeObjectURL(loaded.previewUrl);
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
          const blob = await renderImageBlob(
            loaded.bitmap,
            loaded.width,
            loaded.height,
            targetMime,
            quality,
          );
          updated.push({
            ...entry,
            compressedUrl: URL.createObjectURL(blob),
            compressedName: makeOutputFilename(
              entry.name,
              targetMime,
              "compressed",
            ),
            stats: computeCompressionStats(entry.originalSize, blob.size),
            warning,
            error: undefined,
          });
        } finally {
          loaded.bitmap.close();
        }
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
        Shrink PNG, JPEG, and WebP file sizes directly in your browser with
        adjustable quality and exact before/after comparisons. Batch-process
        multiple photos without uploading a single byte.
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
            {format !== "image/png" && (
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
            )}
          </div>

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
                Tip: WebP and JPEG respond strongly to the quality slider. PNG
                is lossless so quality does not shrink PNG output.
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
