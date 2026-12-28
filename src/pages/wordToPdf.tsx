import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import { Layout } from "../components/Layout";
import type { DocBlock, UnicodeDetection } from "../lib/officeConvert";
import { inspectZipSafety } from "../lib/zipGuard";

const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function WordToPdfPage() {
  const [fileName, setFileName] = useState("");
  const [blocks, setBlocks] = useState<DocBlock[]>([]);
  const [unicodeInfo, setUnicodeInfo] = useState<UnicodeDetection>({
    nonWinAnsiCount: 0,
    scripts: [],
  });
  const [paperSize, setPaperSize] = useState<"a4" | "letter">("a4");
  const [margin, setMargin] = useState(44);
  const [exportMode, setExportMode] = useState<"vector" | "shaped-image" | "">("");
  const [pageCount, setPageCount] = useState(0);
  const [outputSize, setOutputSize] = useState<number>();
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [status, setStatus] = useState("Ready — .docx files stay on your device");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const downloadRef = useRef<string | undefined>(undefined);

  function clearOutput() {
    if (downloadRef.current) URL.revokeObjectURL(downloadRef.current);
    downloadRef.current = undefined;
    setDownloadUrl(undefined);
    setOutputSize(undefined);
    setPageCount(0);
    setExportMode("");
  }

  function clearAll() {
    clearOutput();
    setFileName("");
    setBlocks([]);
    setUnicodeInfo({ nonWinAnsiCount: 0, scripts: [] });
    setError("");
    setBusy(false);
    setStatus("Ready — .docx files stay on your device");
  }

  useEffect(() => {
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      if (downloadRef.current) URL.revokeObjectURL(downloadRef.current);
    };
  }, []);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    clearOutput();
    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("DOCX file exceeds the 25 MB browser safety limit.");
      return;
    }
    setBusy(true);
    setStatus("Reading .docx locally…");
    try {
      const arrayBuffer = await file.arrayBuffer();
      const zipCheck = inspectZipSafety(new Uint8Array(arrayBuffer));
      if (!zipCheck.ok) {
        setError(zipCheck.reason ?? "Unsafe or invalid .docx archive.");
        setStatus("Blocked unsafe archive");
        return;
      }
      const [{ default: mammoth }, { detectBlocksUnicode, parseSafeDocxBlocks }] =
        await Promise.all([
          import("mammoth"),
          import("../lib/officeConvert"),
        ]);
      const res = await mammoth.convertToHtml({ arrayBuffer });
      const parsed = parseSafeDocxBlocks(res.value);
      const uni = detectBlocksUnicode(parsed);
      setFileName(file.name);
      setBlocks(parsed);
      setUnicodeInfo(uni);
      setStatus(
        uni.nonWinAnsiCount > 0
          ? `Loaded ${parsed.length} block(s) — Unicode scripts detected (${uni.scripts.join(", ") || "non-Latin"})`
          : `Loaded ${parsed.length} content block(s) — preview ready`,
      );
    } catch {
      setError("Could not read this .docx file. Only valid OOXML Word files are supported.");
      setStatus("Could not load .docx");
    } finally {
      setBusy(false);
    }
  }

  async function exportPdf() {
    if (blocks.length === 0) return;
    setBusy(true);
    setError("");
    const useShapedUnicode = unicodeInfo.nonWinAnsiCount > 0;
    setStatus(
      useShapedUnicode
        ? "Rendering shaped Unicode PDF locally…"
        : "Generating vector PDF…",
    );
    try {
      const { docxBlocksToPdf, docxBlocksToShapedPdf } = await import(
        "../lib/officeConvert"
      );
      const res = useShapedUnicode
        ? await docxBlocksToShapedPdf(blocks, { paperSize, margin })
        : await docxBlocksToPdf(blocks, { paperSize, margin });
      const copy = new Uint8Array(res.bytes.byteLength);
      copy.set(res.bytes);
      const blob = new Blob([copy], { type: "application/pdf" });
      clearOutput();
      const url = URL.createObjectURL(blob);
      downloadRef.current = url;
      setDownloadUrl(url);
      setPageCount(res.pageCount);
      setOutputSize(blob.size);
      setExportMode(useShapedUnicode ? "shaped-image" : "vector");
      setStatus(
        useShapedUnicode
          ? "Shaped Unicode PDF ready (image-based — zero ? replacements)"
          : "Vector PDF ready",
      );
    } catch {
      setError("Failed to generate PDF from this document.");
      setStatus("Export failed");
    } finally {
      setBusy(false);
    }
  }

  const hasUnicode = unicodeInfo.nonWinAnsiCount > 0;
  const scriptLabel =
    unicodeInfo.scripts.length > 0
      ? unicodeInfo.scripts.join(", ")
      : "non-Latin Unicode";

  return (
    <Layout current="word-to-pdf" toolId="word-to-pdf">
      <p className="tag">LOCAL DOCX EXPORT</p>
      <h1>Word to PDF (.docx)</h1>
      <p className="subtitle">
        Preview Word (.docx) documents safely in your browser and export
        headings, paragraphs, lists, and simple tables to a crisp paginated
        vector PDF — zero uploads.
      </p>

      <div className="callout callout-warn" role="note">
        <strong>Scope note:</strong> Preserves readable text, headings, bullet
        lists, and basic tables locally. Complex page layouts, floating shapes,
        tracked changes, custom fonts, and non-Latin glyphs may differ from
        Microsoft Word print output.
      </div>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="Word to PDF workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e: DragEvent<HTMLElement>) => {
            e.preventDefault();
            setDragging(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <div className="row">
            <span className="section-label">DOCX document</span>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          <div className="toolbar">
            <label className="btn btn-primary file-btn">
              <span>Choose .docx</span>
              <input
                type="file"
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="file-input-hidden"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  void handleFile(e.currentTarget.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
            </label>
            <label className="inline-field">
              <span>Paper</span>
              <select
                value={paperSize}
                onChange={(e) => {
                  setPaperSize(e.currentTarget.value as "a4" | "letter");
                  clearOutput();
                }}
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
              </select>
            </label>
            <label className="inline-field">
              <span>Margin (pt)</span>
              <input
                type="number"
                className="num-input"
                min={24}
                max={72}
                value={margin}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setMargin(Number.isFinite(v) ? Math.max(24, Math.min(72, v)) : 44);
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

          {hasUnicode && (
            <div className="callout callout-warn" role="status">
              <strong>Unicode script detected ({scriptLabel}):</strong>{" "}
              {unicodeInfo.nonWinAnsiCount} character(s) require complex-script
              shaping beyond standard Helvetica Latin-1. Nothing is replaced
              with <code>?</code>:
              <ul>
                <li>
                  <strong>Selectable Unicode PDF (recommended):</strong> click{" "}
                  <em>Print / Save as PDF</em> below to use your browser&apos;s
                  native shaping engine.
                </li>
                <li>
                  <strong>Instant .pdf download:</strong> click{" "}
                  <em>Download shaped PDF (image-based)</em> for accurately
                  shaped 2× DPI pages (non-selectable text).
                </li>
              </ul>
            </div>
          )}

          {blocks.length === 0 ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop a .docx file here</strong> or click &ldquo;Choose
                .docx&rdquo;.
              </p>
              <p className="muted-text">
                Parsed safely with <code>mammoth</code> and <code>DOMParser</code>{" "}
                — zero raw HTML injection.
              </p>
            </div>
          ) : (
            <>
              <div className="code-snippet mt-4 no-print" tabIndex={0} aria-label="Document preview">
                {blocks.slice(0, 40).map((b, i) => {
                  if (b.kind === "heading") {
                    return b.level <= 2 ? (
                      <h2 key={i}>{b.text}</h2>
                    ) : (
                      <h3 key={i}>{b.text}</h3>
                    );
                  }
                  if (b.kind === "listItem") return <p key={i}>• {b.text}</p>;
                  if (b.kind === "table") {
                    return (
                      <div key={i} className="diff-view">
                        <table className="diff-table">
                          <tbody>
                            {b.rows.map((r, ri) => (
                              <tr key={ri} className="diff-row">
                                {r.map((c, ci) => (
                                  <td key={ci}>{c}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                  return <p key={i}>{b.text}</p>;
                })}
              </div>
              <div className="print-only" aria-hidden="true">
                {blocks.slice(0, 500).map((b, i) => {
                  if (b.kind === "heading") return <h2 key={i}>{b.text}</h2>;
                  if (b.kind === "listItem") return <p key={i}>• {b.text}</p>;
                  if (b.kind === "table") {
                    return (
                      <table key={i}>
                        <tbody>
                          {b.rows.map((r, ri) => (
                            <tr key={ri}>
                              {r.map((c, ci) =>
                                ri === 0 ? <th key={ci}>{c}</th> : <td key={ci}>{c}</td>,
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  }
                  return <p key={i}>{b.text}</p>;
                })}
              </div>
            </>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={busy || blocks.length === 0}
              onClick={() => void exportPdf()}
            >
              {busy
                ? "Exporting…"
                : hasUnicode
                  ? "Download shaped PDF (image-based)"
                  : "Convert to PDF"}
            </button>
            {blocks.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => window.print()}
              >
                Print / Save as PDF (selectable Unicode)
              </button>
            )}
            <button
              type="button"
              disabled={!fileName && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="Export summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Blocks</dt>
              <dd>{blocks.length || "—"}</dd>
            </div>
            <div>
              <dt>Mode</dt>
              <dd>
                {exportMode === "shaped-image"
                  ? "Shaped Unicode (img)"
                  : exportMode === "vector"
                    ? "Vector"
                    : hasUnicode
                      ? "Unicode"
                      : "—"}
              </dd>
            </div>
            <div>
              <dt>PDF pages</dt>
              <dd>{pageCount || "—"}</dd>
            </div>
            <div>
              <dt>PDF size</dt>
              <dd>{outputSize !== undefined ? formatBytes(outputSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Processed locally using <code>mammoth</code> (BSD-2-Clause) and{" "}
            <code>pdf-lib</code> (MIT). Zero uploads.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={(fileName.replace(/\.docx$/i, "") || "document") + ".pdf"}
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
