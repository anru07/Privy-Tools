import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { countText } from "../../packages/text/src";
import { Layout } from "../components/Layout";
import {
  disposePdfRenderWorker,
  extractPdfText,
  preloadPdfRenderWorker,
  type ExtractedPageText,
} from "../lib/pdfRender";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function PdfTextExtractorPage() {
  const [fileName, setFileName] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [pages, setPages] = useState<ExtractedPageText[]>([]);
  const [includeHeaders, setIncludeHeaders] = useState(true);
  const [likelyScanned, setLikelyScanned] = useState(false);
  const [status, setStatus] = useState("Ready — PDFs stay on your device");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>();

  const downloadUrlRef = useRef<string | undefined>(undefined);

  function revokeDownload() {
    if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    downloadUrlRef.current = undefined;
  }

  function clearAll() {
    revokeDownload();
    setFileName("");
    setPageCount(0);
    setPages([]);
    setLikelyScanned(false);
    setDownloadUrl(undefined);
    setError("");
    setBusy(false);
    setStatus("Ready — PDFs stay on your device");
  }

  useEffect(() => {
    preloadPdfRenderWorker();
    const onPageHide = () => clearAll();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      revokeDownload();
      disposePdfRenderWorker();
    };
  }, []);

  const combinedText = pages
    .map((p) =>
      includeHeaders ? `--- Page ${p.pageNumber} ---\n${p.text}` : p.text,
    )
    .join("\n\n")
    .trim();

  useEffect(() => {
    revokeDownload();
    if (!combinedText) {
      setDownloadUrl(undefined);
      return;
    }
    const blob = new Blob([combinedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    downloadUrlRef.current = url;
    setDownloadUrl(url);
  }, [combinedText]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setLikelyScanned(false);
    setPages([]);
    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("PDF exceeds the 50 MB browser safety limit.");
      return;
    }
    setBusy(true);
    setStatus("Extracting text locally…");
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const res = await extractPdfText(bytes);
      setFileName(file.name);
      setPageCount(res.pageCount);
      setPages(res.pages);
      setLikelyScanned(res.likelyScanned);
      setStatus(
        res.likelyScanned
          ? `Extracted ${res.pageCount} page(s) — likely scanned PDF`
          : `Extracted text from ${res.pageCount} page(s)`,
      );
    } catch {
      setFileName("");
      setPageCount(0);
      setError("Could not extract text from this PDF. It may be encrypted or corrupted.");
      setStatus("Extraction failed");
    } finally {
      setBusy(false);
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

  async function copyText() {
    if (!combinedText) return;
    if (!navigator.clipboard?.writeText) {
      setStatus("Clipboard unavailable — select and copy manually");
      return;
    }
    try {
      await navigator.clipboard.writeText(combinedText);
      setStatus("Text copied");
    } catch {
      setStatus("Clipboard blocked — select and copy manually");
    }
  }

  const stats = combinedText ? countText(combinedText) : null;

  return (
    <Layout current="pdf-text-extractor" toolId="pdf-text-extractor">
      <p className="tag">LOCAL DOCUMENT EXTRACTION</p>
      <h1>PDF text extractor</h1>
      <p className="subtitle">
        Extract selectable text from PDF documents directly in your browser.
        Copy or download as plain text, with honest detection when a PDF looks
        scanned and needs OCR.
      </p>

      <div className="grid">
        <section
          className={dragging ? "editor-panel drag-active" : "editor-panel"}
          aria-label="PDF text extractor workspace"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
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
                onChange={onFileChange}
              />
            </label>
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={includeHeaders}
                onChange={(e) => setIncludeHeaders(e.currentTarget.checked)}
              />
              <span>Include page headers</span>
            </label>
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          {likelyScanned && (
            <div className="callout callout-warn" role="status">
              <strong>This PDF appears to be scanned or image-only.</strong>{" "}
              Almost no selectable text was found. Standard text extraction
              cannot read text embedded inside images — optical character
              recognition (OCR) is required.
            </div>
          )}

          {pages.length === 0 && !busy ? (
            <div className="drop-placeholder">
              <p>
                <strong>Drop an unencrypted PDF here</strong> or click
                &ldquo;Choose PDF&rdquo;.
              </p>
              <p className="muted-text">
                Up to 50 MB / 500 pages. Processing runs locally using Mozilla
                PDF.js with zero uploads.
              </p>
            </div>
          ) : (
            <>
              <label className="field-label mt-4" htmlFor="extracted-output">
                Extracted text
              </label>
              <textarea
                id="extracted-output"
                className="code-area"
                readOnly
                value={combinedText}
                placeholder="No selectable text found in this PDF."
              />
            </>
          )}

          <div className="toolbar">
            <button
              type="button"
              className="btn-primary"
              disabled={!combinedText}
              onClick={() => void copyText()}
            >
              Copy text
            </button>
            <button
              type="button"
              disabled={pages.length === 0 && !error}
              onClick={clearAll}
            >
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="Extraction summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Pages</dt>
              <dd>{pageCount || "—"}</dd>
            </div>
            <div>
              <dt>Words</dt>
              <dd>{stats ? stats.words.toLocaleString("en-US") : "—"}</dd>
            </div>
            <div>
              <dt>Characters</dt>
              <dd>{stats ? stats.characters.toLocaleString("en-US") : "—"}</dd>
            </div>
            <div>
              <dt>Scanned check</dt>
              <dd>
                {pageCount ? (likelyScanned ? "OCR needed" : "Text layer") : "—"}
              </dd>
            </div>
          </dl>
          <p className="aside-note">
            Extracted locally via PDF.js and counted using{" "}
            <code>@privy-tools/text</code>. Zero uploads or storage.
          </p>
          {downloadUrl && (
            <div className="aside-actions">
              <a
                className="btn btn-panel-primary"
                href={downloadUrl}
                download={(fileName.replace(/\.pdf$/i, "") || "extracted") + ".txt"}
              >
                Download .txt
              </a>
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
