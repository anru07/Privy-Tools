import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { formatBytes } from "../../packages/image/src";
import { Layout } from "../components/Layout";
import { appUrl } from "../lib/paths";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function PdfToWordPage() {
  const [fileName, setFileName] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [paragraphCount, setParagraphCount] = useState(0);
  const [headingCount, setHeadingCount] = useState(0);
  const [likelyScanned, setLikelyScanned] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [outputSize, setOutputSize] = useState<number>();
  const [previewLines, setPreviewLines] = useState<string[]>([]);
  const [status, setStatus] = useState("Ready — PDFs stay on your device");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const downloadRef = useRef<string | undefined>(undefined);

  function clearOutput() {
    if (downloadRef.current) URL.revokeObjectURL(downloadRef.current);
    downloadRef.current = undefined;
    setDownloadUrl(undefined);
    setOutputSize(undefined);
    setParagraphCount(0);
    setHeadingCount(0);
    setPreviewLines([]);
    setLikelyScanned(false);
  }

  function clearAll() {
    clearOutput();
    setFileName("");
    setPageCount(0);
    setError("");
    setBusy(false);
    setStatus("Ready — PDFs stay on your device");
  }

  useEffect(() => {
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      if (downloadRef.current) URL.revokeObjectURL(downloadRef.current);
      void import("../lib/pdfRender").then((m) => m.disposePdfRenderWorker());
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
      setError("PDF exceeds the 50 MB browser safety limit.");
      return;
    }
    setBusy(true);
    setStatus("Loading local PDF & DOCX engine…");
    try {
      const [{ extractPdfStructuredLines }, { pdfLinesToDocx }] =
        await Promise.all([
          import("../lib/pdfRender"),
          import("../lib/officeConvert"),
        ]);
      setStatus("Reconstructing editable DOCX locally…");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const extracted = await extractPdfStructuredLines(bytes);
      const docxRes = await pdfLinesToDocx(extracted.lines, {
        title: file.name.replace(/\.pdf$/i, ""),
      });
      const copy = new Uint8Array(docxRes.bytes.byteLength);
      copy.set(docxRes.bytes);
      const blob = new Blob([copy], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const url = URL.createObjectURL(blob);
      downloadRef.current = url;
      setFileName(file.name);
      setPageCount(extracted.pageCount);
      setParagraphCount(docxRes.paragraphCount);
      setHeadingCount(docxRes.headingCount);
      setLikelyScanned(extracted.likelyScanned);
      setPreviewLines(extracted.lines.slice(0, 12).map((l) => l.text));
      setDownloadUrl(url);
      setOutputSize(blob.size);
      setStatus(
        extracted.likelyScanned
          ? "Likely scanned PDF — OCR recommended"
          : "Editable .docx ready",
      );
    } catch {
      setError("Could not convert this PDF. It may be corrupted or encrypted.");
      setStatus("Conversion failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout current="pdf-to-word" toolId="pdf-to-word">
      <p className="tag">LOCAL EDITABLE DOCX</p>
      <h1>PDF to Word (.docx)</h1>
      <p className="subtitle">
        Reconstruct selectable PDF text into a genuinely editable Word (.docx)
        file with detected headings, bullet lists, and page breaks — zero page
        images faking editable text, zero uploads.
      </p>

      <div className="callout callout-warn" role="note">
        <strong>Formatting disclosure:</strong> Pure browser conversion
        reconstructs readable text, headings, and lists from the PDF text layer.
        Complex multi-column layouts, merged tables, embedded graphics, custom
        fonts, and exact pagination may differ from the original PDF.
      </div>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="PDF to Word workspace"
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
            <span className="section-label">PDF document</span>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          <div className="toolbar">
            <label className="btn btn-primary file-btn">
              <span>Choose PDF</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="file-input-hidden"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  void handleFile(e.currentTarget.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
            </label>
            <button
              type="button"
              disabled={!fileName && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {likelyScanned && (
            <div className="callout callout-warn" role="status">
              <strong>This PDF appears to be scanned or image-only.</strong>{" "}
              Almost no selectable text was found. We never embed page images
              inside DOCX and call it editable — export pages with PDF to Image
              and run{" "}
              <a href={appUrl("/image-to-text/")}>Image to Text (OCR)</a> first.
            </div>
          )}

          {previewLines.length === 0 && !busy ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop a text-based PDF here</strong> or click
                &ldquo;Choose PDF&rdquo;.
              </p>
              <p className="muted-text">
                Up to 50 MB / 200 pages processed locally via PDF.js and the
                MIT-licensed <code>docx</code> library.
              </p>
            </div>
          ) : previewLines.length > 0 ? (
            <div className="mt-4">
              <span className="field-label">Extracted editable preview</span>
              <pre className="code-snippet mt-3" tabIndex={0} aria-label="DOCX text preview">
                {previewLines.join("\n")}
              </pre>
            </div>
          ) : null}
        </section>

        <aside className="stats-aside" aria-label="Conversion summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>PDF pages</dt>
              <dd>{pageCount || "—"}</dd>
            </div>
            <div>
              <dt>Paragraphs</dt>
              <dd>{paragraphCount || "—"}</dd>
            </div>
            <div>
              <dt>Headings</dt>
              <dd>{downloadUrl ? headingCount : "—"}</dd>
            </div>
            <div>
              <dt>DOCX size</dt>
              <dd>{outputSize !== undefined ? formatBytes(outputSize) : "—"}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Generates real editable XML inside <code>.docx</code> locally in
            your browser. Zero uploads or storage.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={(fileName.replace(/\.pdf$/i, "") || "document") + ".docx"}
              >
                Download .docx
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
