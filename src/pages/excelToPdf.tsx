import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import { Layout } from "../components/Layout";
import type { UnicodeDetection } from "../lib/officeConvert";
import { inspectZipSafety } from "../lib/zipGuard";

const MAX_FILE_BYTES = 25 * 1024 * 1024;

function cellToString(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v);
}

export function ExcelToPdfPage() {
  const [file, setFile] = useState<File>();
  const [workbookData, setWorkbookData] = useState<Record<string, string[][]>>({});
  const [sheets, setSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState("");
  const [rows, setRows] = useState<string[][]>([]);
  const [unicodeInfo, setUnicodeInfo] = useState<UnicodeDetection>({
    nonWinAnsiCount: 0,
    scripts: [],
  });

  const [paperSize, setPaperSize] = useState<"a4" | "letter">("a4");
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");
  const [margin, setMargin] = useState(28);
  const [fontSize, setFontSize] = useState(9);
  const [headerRow, setHeaderRow] = useState(true);

  const [pageCount, setPageCount] = useState(0);
  const [exportMode, setExportMode] = useState<"vector" | "shaped-image" | "">("");
  const [outputSize, setOutputSize] = useState<number>();
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [status, setStatus] = useState("Ready — .xlsx files stay on your device");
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
    setFile(undefined);
    setWorkbookData({});
    setSheets([]);
    setSelectedSheet("");
    setRows([]);
    setUnicodeInfo({ nonWinAnsiCount: 0, scripts: [] });
    setError("");
    setBusy(false);
    setStatus("Ready — .xlsx files stay on your device");
  }

  useEffect(() => {
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      if (downloadRef.current) URL.revokeObjectURL(downloadRef.current);
    };
  }, []);

  async function handleFile(next: File | undefined) {
    if (!next) return;
    setError("");
    clearOutput();
    if (next.size === 0) {
      setError("The selected file is empty.");
      return;
    }
    if (next.size > MAX_FILE_BYTES) {
      setError("Excel file exceeds the 25 MB browser safety limit.");
      return;
    }
    setBusy(true);
    setStatus("Reading workbook locally…");
    try {
      const zipCheck = inspectZipSafety(new Uint8Array(await next.arrayBuffer()));
      if (!zipCheck.ok) {
        setError(zipCheck.reason ?? "Unsafe or invalid .xlsx archive.");
        setStatus("Blocked unsafe archive");
        return;
      }
      const [{ default: readXlsxFile }, { detectRowsUnicode }] = await Promise.all([
        import("read-excel-file/browser"),
        import("../lib/officeConvert"),
      ]);
      const parsed = await readXlsxFile(next);
      if (parsed.length === 0) {
        setError("No sheets found in this workbook.");
        return;
      }
      const map: Record<string, string[][]> = {};
      const names: string[] = [];
      for (const s of parsed) {
        names.push(s.sheet);
        map[s.sheet] = s.data.map((r) => r.map(cellToString));
      }
      const firstRows = map[names[0]];
      const uni = detectRowsUnicode(firstRows, names[0]);
      setFile(next);
      setWorkbookData(map);
      setSheets(names);
      setSelectedSheet(names[0]);
      setRows(firstRows);
      setUnicodeInfo(uni);
      setStatus(
        uni.nonWinAnsiCount > 0
          ? `Loaded ${firstRows.length} row(s) — Unicode scripts detected (${uni.scripts.join(", ") || "non-Latin"})`
          : `Loaded ${firstRows.length} row(s) from "${names[0]}"`,
      );
    } catch {
      setError("Could not read this .xlsx file. Only valid Excel OOXML workbooks are supported.");
      setStatus("Could not load workbook");
    } finally {
      setBusy(false);
    }
  }

  function onSheetChange(name: string) {
    setSelectedSheet(name);
    clearOutput();
    const nextRows = workbookData[name] ?? [];
    setRows(nextRows);
    void import("../lib/officeConvert").then(({ detectRowsUnicode }) => {
      setUnicodeInfo(detectRowsUnicode(nextRows, name));
    });
    setStatus(`Loaded ${nextRows.length} row(s) from "${name}"`);
  }

  async function exportPdf() {
    if (rows.length === 0) return;
    setBusy(true);
    setError("");
    const useShapedUnicode = unicodeInfo.nonWinAnsiCount > 0;
    setStatus(
      useShapedUnicode
        ? "Rendering shaped Unicode table PDF locally…"
        : "Building table PDF…",
    );
    try {
      const { rowsToPdf, rowsToShapedPdf } = await import(
        "../lib/officeConvert"
      );
      const res = useShapedUnicode
        ? await rowsToShapedPdf(rows, {
            paperSize,
            orientation,
            margin,
            fontSize,
            headerRow,
            title: selectedSheet || undefined,
          })
        : await rowsToPdf(rows, {
            paperSize,
            orientation,
            margin,
            fontSize,
            headerRow,
            title: selectedSheet || undefined,
          });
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
      setError("Failed to generate PDF from this spreadsheet.");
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
    <Layout current="excel-to-pdf" toolId="excel-to-pdf">
      <p className="tag">LOCAL XLSX TABLE EXPORT</p>
      <h1>Excel to PDF (.xlsx)</h1>
      <p className="subtitle">
        Convert Excel (.xlsx) sheets into crisp vector PDF tables locally in
        your browser — with sheet selection, paper size, orientation, margins,
        and repeating headers.
      </p>

      <div className="callout callout-warn" role="note">
        <strong>Scope note:</strong> Exports cell values and clean table layout.
        Charts, pivot tables, macros, conditional colors, and custom Excel print
        areas are not reproduced.
      </div>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="Excel to PDF workspace"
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
            <span className="section-label">Workbook &amp; layout</span>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          <div className="toolbar">
            <label className="btn btn-primary file-btn">
              <span>Choose .xlsx</span>
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="file-input-hidden"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  void handleFile(e.currentTarget.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
            </label>
            {sheets.length > 0 && (
              <label className="inline-field">
                <span>Sheet</span>
                <select
                  value={selectedSheet}
                  onChange={(e) => onSheetChange(e.currentTarget.value)}
                >
                  {sheets.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="options-grid mt-3">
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
              <span>Orientation</span>
              <select
                value={orientation}
                onChange={(e) => {
                  setOrientation(e.currentTarget.value as "landscape" | "portrait");
                  clearOutput();
                }}
              >
                <option value="landscape">Landscape</option>
                <option value="portrait">Portrait</option>
              </select>
            </label>
            <label className="inline-field">
              <span>Font size (pt)</span>
              <input
                type="number"
                className="num-input"
                min={7}
                max={12}
                value={fontSize}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setFontSize(Number.isFinite(v) ? Math.max(7, Math.min(12, v)) : 9);
                  clearOutput();
                }}
              />
            </label>
            <label className="inline-field">
              <span>Margin (pt)</span>
              <input
                type="number"
                className="num-input"
                min={18}
                max={72}
                value={margin}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setMargin(Number.isFinite(v) ? Math.max(18, Math.min(72, v)) : 28);
                  clearOutput();
                }}
              />
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={headerRow}
                onChange={(e) => {
                  setHeaderRow(e.currentTarget.checked);
                  clearOutput();
                }}
              />
              <span>Repeat header row</span>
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

          {rows.length === 0 ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop an .xlsx file here</strong> or click &ldquo;Choose
                .xlsx&rdquo;.
              </p>
              <p className="muted-text">
                Parsed locally via MIT-licensed <code>read-excel-file</code> and
                exported with <code>pdf-lib</code>.
              </p>
            </div>
          ) : (
            <>
              <div className="diff-view mt-4 no-print" tabIndex={0} aria-label="Sheet table preview">
                <table className="diff-table">
                  <tbody>
                    {rows.slice(0, 50).map((r, ri) => (
                      <tr key={ri} className="diff-row">
                        {r.map((c, ci) =>
                          headerRow && ri === 0 ? (
                            <th key={ci}>{c}</th>
                          ) : (
                            <td key={ci}>{c}</td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="print-only" aria-hidden="true">
                {selectedSheet && <h2>{selectedSheet}</h2>}
                <table>
                  <tbody>
                    {rows.slice(0, 1000).map((r, ri) => (
                      <tr key={ri}>
                        {r.map((c, ci) =>
                          headerRow && ri === 0 ? (
                            <th key={ci}>{c}</th>
                          ) : (
                            <td key={ci}>{c}</td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="toolbar mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={busy || rows.length === 0}
              onClick={() => void exportPdf()}
            >
              {busy
                ? "Exporting…"
                : hasUnicode
                  ? "Download shaped PDF (image-based)"
                  : "Convert to PDF"}
            </button>
            {rows.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => window.print()}
              >
                Print / Save as PDF (selectable Unicode)
              </button>
            )}
            <button type="button" disabled={!file && !error} onClick={clearAll}>
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="Export summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Sheet</dt>
              <dd>{selectedSheet || "—"}</dd>
            </div>
            <div>
              <dt>Rows</dt>
              <dd>{rows.length || "—"}</dd>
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
            Processed locally using <code>read-excel-file</code> (MIT) and{" "}
            <code>pdf-lib</code> (MIT). Zero uploads.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={(file?.name.replace(/\.xlsx$/i, "") || "sheet") + ".pdf"}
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
