import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import type {
  MetadataEntry,
  MetadataInspectionResult,
  StripMetadataResult,
} from "../../packages/metadata/src";
import { Layout } from "../components/Layout";
import { en } from "../i18n/en";
import type { MetadataWorkerResponse } from "../metadata.worker";

const MAX_BYTES = 25 * 1024 * 1024;

export function MetadataRemoverPage() {
  const [ready, setReady] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [keepColorProfile, setKeepColorProfile] = useState(true);
  const [inspection, setInspection] = useState<
    Extract<MetadataInspectionResult, { ok: true }>
  >();
  const [stripped, setStripped] = useState<
    Extract<StripMetadataResult, { ok: true }>
  >();
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [error, setError] = useState("");
  const [status, setStatus] = useState<string>(en.metadata.starting);
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const rawBytesRef = useRef<Uint8Array | undefined>(undefined);
  const workerRef = useRef<Worker | null>(null);
  const downloadUrlRef = useRef<string | undefined>(undefined);
  const revisionRef = useRef(0);

  function revokeDownload(url?: string) {
    if (url) URL.revokeObjectURL(url);
  }

  function clearAll() {
    revisionRef.current++;
    rawBytesRef.current = undefined;
    revokeDownload(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setFileName("");
    setFileSize(0);
    setInspection(undefined);
    setStripped(undefined);
    setDownloadUrl(undefined);
    setError("");
    setStatus(ready ? en.metadata.ready : en.metadata.starting);
  }

  useEffect(() => {
    function fail() {
      setStatus(en.metadata.unavailable);
      setReady(false);
    }
    let worker: Worker;
    try {
      worker = new Worker(new URL("../metadata.worker.ts", import.meta.url), {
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
    }: MessageEvent<"ready" | MetadataWorkerResponse>) => {
      if (data === "ready") {
        setReady(true);
        setStatus(en.metadata.ready);
        return;
      }
      if (data.id !== revisionRef.current) return;
      if (data.action === "inspect") {
        if (!data.result.ok) {
          setError(data.result.error);
          setInspection(undefined);
          setStatus(en.metadata.error);
          return;
        }
        setError("");
        setInspection(data.result);
        setStatus("Metadata inspected");
        return;
      }
      if (!data.result.ok) {
        setError(data.result.error);
        setStatus(en.metadata.error);
        return;
      }
      const mime =
        data.result.format === "jpeg"
          ? "image/jpeg"
          : data.result.format === "png"
            ? "image/png"
            : "image/webp";
      const copy = new Uint8Array(data.result.bytes.byteLength);
      copy.set(data.result.bytes);
      const blob = new Blob([copy], { type: mime });
      revokeDownload(downloadUrlRef.current);
      const nextUrl = URL.createObjectURL(blob);
      downloadUrlRef.current = nextUrl;
      setDownloadUrl(nextUrl);
      setStripped(data.result);
      setStatus(
        data.result.removedCount > 0
          ? "Metadata removed losslessly"
          : "No removable metadata chunks found",
      );
    };
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      worker.terminate();
      revokeDownload(downloadUrlRef.current);
    };
  }, []);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    revokeDownload(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
    setDownloadUrl(undefined);
    setStripped(undefined);
    if (file.size === 0) {
      setError("The selected file is empty.");
      setStatus(en.metadata.error);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`File exceeds the ${formatBytes(MAX_BYTES)} limit.`);
      setStatus(en.metadata.error);
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    rawBytesRef.current = bytes;
    setFileName(file.name);
    setFileSize(file.size);
    const id = ++revisionRef.current;
    setStatus("Inspecting…");
    workerRef.current?.postMessage({ id, action: "inspect", bytes });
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

  function stripNow() {
    if (!rawBytesRef.current) return;
    const id = ++revisionRef.current;
    setStatus("Removing metadata…");
    workerRef.current?.postMessage({
      id,
      action: "strip",
      bytes: rawBytesRef.current,
      keepColorProfile,
    });
  }

  function downloadCleaned() {
    if (!downloadUrl || !fileName) return;
    const dot = fileName.lastIndexOf(".");
    const base = dot > 0 ? fileName.slice(0, dot) : fileName;
    const ext = dot > 0 ? fileName.slice(dot) : "";
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `${base}-cleaned${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const shownEntries: MetadataEntry[] = inspection?.entries ?? [];

  return (
    <Layout current="metadata-remover" toolId="metadata-remover">
      <p className="tag">{en.metadata.eyebrow}</p>
      <h1>{en.metadata.title}</h1>
      <p className="subtitle">{en.metadata.subtitle}</p>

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
            <span className="section-label">Image file (JPEG, PNG, WebP)</span>
            <div className="button-group">
              <button
                type="button"
                className="btn-primary"
                disabled={!ready}
                onClick={() => fileInputRef.current?.click()}
              >
                Choose image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="file-input-hidden"
                aria-label="Choose image"
                onChange={onFileChange}
              />
              {fileName && (
                <button type="button" onClick={clearAll}>
                  Clear
                </button>
              )}
            </div>
          </div>

          {!fileName && (
            <div className="drop-placeholder">
              <p>
                Drop a JPEG, PNG, or WebP image here to inspect and strip
                metadata segments losslessly (up to 25 MB).
              </p>
              <p className="muted-text">
                Pixels are not re-encoded — EXIF, GPS, XMP, IPTC, comments, and
                PNG text chunks are removed directly from the binary container.
              </p>
            </div>
          )}

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {inspection && (
            <>
              <div className="toolbar mt-4">
                <label className="inline-checkbox">
                  <input
                    type="checkbox"
                    checked={keepColorProfile}
                    onChange={(e) =>
                      setKeepColorProfile(e.currentTarget.checked)
                    }
                  />
                  <span>Keep ICC color profile</span>
                </label>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!ready}
                  onClick={stripNow}
                >
                  Remove metadata
                </button>
                <span className="status-text" role="status">
                  {status}
                </span>
              </div>

              {inspection.hasGps && (
                <div className="callout callout-warn" role="status">
                  <strong>GPS location tag detected:</strong> An Exif GPS
                  pointer (0x8825) was found in this image.
                </div>
              )}

              {stripped && (
                <div className="callout callout-ok" role="status">
                  Removed <strong>{stripped.removedCount}</strong> metadata{" "}
                  {stripped.removedCount === 1 ? "chunk" : "chunks"} (
                  {formatBytes(stripped.removedBytes)}). Remaining chunks after
                  re-check: <strong>{stripped.remainingEntries.length}</strong>.
                </div>
              )}

              <div className="mt-4">
                <h2>
                  Detected metadata chunks ({shownEntries.length}) — {fileName}
                </h2>
                {shownEntries.length === 0 ? (
                  <p className="muted-text">
                    No EXIF, XMP, IPTC, comment, text, timestamp, or color
                    profile metadata chunks were detected.
                  </p>
                ) : (
                  <div className="diff-view">
                    <table className="diff-table">
                      <thead>
                        <tr className="meta-head">
                          <th scope="col">Chunk</th>
                          <th scope="col">Description</th>
                          <th scope="col">Size</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shownEntries.map((entry, idx) => (
                          <tr key={`${entry.offset}-${idx}`} className="diff-row">
                            <td className="meta-kind">{entry.kind}</td>
                            <td className="diff-text">
                              {entry.label}
                              {entry.detail ? ` — ${entry.detail}` : ""}
                            </td>
                            <td className="meta-size">
                              {formatBytes(entry.bytes)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        <aside className="stats-aside">
          <h2>Metadata summary</h2>
          <dl>
            <div>
              <dt>Format</dt>
              <dd>{inspection ? inspection.format.toUpperCase() : "—"}</dd>
            </div>
            <div>
              <dt>File size</dt>
              <dd>{fileSize ? formatBytes(fileSize) : "—"}</dd>
            </div>
            <div>
              <dt>Chunks found</dt>
              <dd>{inspection ? inspection.entries.length : "—"}</dd>
            </div>
            <div>
              <dt>Metadata bytes</dt>
              <dd>
                {inspection
                  ? formatBytes(inspection.totalMetadataBytes)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>GPS pointer</dt>
              <dd>{inspection ? (inspection.hasGps ? "Yes" : "No") : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Re-inspect your downloaded file to confirm zero unwanted chunks
            remain.
          </p>
          <div className="aside-actions">
            <button
              type="button"
              className="btn-panel-primary"
              disabled={!downloadUrl}
              onClick={downloadCleaned}
            >
              Download cleaned file
            </button>
          </div>
        </aside>
      </div>

      <details>
        <summary>What are the limitations of binary metadata removal?</summary>
        <p>
          <code>@privy-tools/metadata</code> removes standard JPEG, PNG, and
          WebP metadata containers without re-encoding pixels. It does not alter
          visible watermarks, filenames, or proprietary data hidden inside
          compressed pixel streams. Always re-inspect important files before
          sharing publicly.
        </p>
      </details>
      <details>
        <summary>What stays private?</summary>
        <p>
          Files are inspected and stripped inside a local Web Worker under
          strict <code>connect-src &apos;none&apos;</code> headers. No data is
          uploaded or persisted.
        </p>
      </details>
    </Layout>
  );
}
