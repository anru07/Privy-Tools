# Stage 2 Advanced Tools — Technical Feasibility & Privacy Assessment

This document honestly records the browser-only feasibility, quality
trade-offs, CSP/privacy implications, and recommended engineering path for the
remaining five Stage 2 tools. **Privy Tools never ships misleading
conversions or advertises accuracy that has not been verified.**

---

## Summary Table

| Tool | Pure Browser Feasibility | Status | Key Blocker / Trade-off |
| --- | --- | --- | --- |
| **Add PDF Page Numbers** | High (`pdf-lib` vector text) | **Implemented** | None — lossless vector overlay via `StandardFonts.Helvetica`. |
| **QR Code Generator** | High (`qrcode` MIT) | **Implemented** | None — crisp SVG/PNG export locally with zero uploads. |
| **PDF Compressor** | Medium | **Deferred (needs honest UX)** | Lossless `pdf-lib` object-stream save often yields small savings; rasterizing pages destroys selectable text and vector sharpness. |
| **Image to Text (OCR)** | Medium–High (`tesseract.js` WASM) | **Deferred (CSP & model weight)** | Requires self-hosting ~10–30 MB WASM + traineddata files to keep `connect-src 'none'` strict without external CDN requests. |
| **PDF to Word (`.docx`)** | Low (for complex layouts) | **Blocked for faithful editable output** | Pure JS cannot faithfully reconstruct multi-column layouts, complex tables, embedded fonts, or footnotes. Wrapping page images in `.docx` is explicitly rejected. |
| **Word to PDF (`.docx`)** | Low–Medium | **Blocked for layout fidelity** | `mammoth` extracts semantic HTML (losing margins, headers/footers, complex tables, floating images, and exact pagination). |
| **Excel to PDF (`.xlsx`)** | Low–Medium | **Blocked for print fidelity** | Client-side parsers read cell data, but do not reliably reproduce Excel print areas, charts, conditional formatting, or formula recalculation across all functions. |

---

## Detailed Evaluations

### 1. PDF Compressor
- **Option A — Lossless structural optimization (`pdf-lib` `useObjectStreams: true`)**: Preserves selectable text, links, and vectors, but typically shrinks already-compressed PDFs by only 0–15% (and can occasionally enlarge them).
- **Option B — Re-compress embedded raster images only**: Achieves strong savings on scanned PDFs without breaking selectable text, **but** requires low-level PDF XObject decoding/re-encoding (handling CMYK, SMask alpha channels, ICC profiles, JPEG2000/JBIG2 filters) where subtle bugs risk corrupting pages.
- **Option C — Full page rasterization (PDF.js → JPEG → `pdf-lib`)**: Shrinks scanned PDFs reliably, **but** destroys selectable text, hyperlinks, and crisp vector fonts. Must be clearly labeled "Scanned-mode / image-only compression" if shipped later.
- **Recommendation**: Prototype Option B carefully on real corpus PDFs with byte-level visual diff testing, or offer Option C only behind an explicit opt-in warning.

### 2. Image to Text (OCR)
- **Candidate**: `tesseract.js` (Apache-2.0, WebAssembly build of Tesseract 5).
- **Privacy / CSP Impact**:
  - Default `tesseract.js` fetches WASM cores and `*.traineddata.gz` language packs from third-party CDNs — **blocked by our strict `connect-src 'none'` CSP** (and undesirable for zero-network privacy).
  - Self-hosting `tesseract-core.wasm` and English `eng.traineddata.gz` adds ~10–15 MB of static assets (Firebase Hosting Spark free tier has 10 GB storage / 360 MB/day transfer — acceptable only if strictly lazy-loaded on explicit user button click).
  - Requires `script-src 'self' 'wasm-unsafe-eval'` strictly scoped to the `/image-to-text/` route header if we ship it (so the rest of the site keeps `script-src 'self'` without WASM eval).
- **Recommendation**: Ship only as a dedicated route with explicit "Download local OCR engine (~12 MB)" consent, self-hosted assets, route-scoped CSP header, and worker cancellation.

### 3. PDF to Word (`.docx`)
- **Non-negotiable rule**: **Never** convert PDF pages into PNG/JPEG images, drop them inside a `.docx` container, and label the output "editable Word conversion".
- **Reality**: PDF is a fixed-position drawing format (glyphs placed at `(x, y)` coordinates with no guaranteed paragraph, heading, table, or list semantics). Reconstructing editable paragraphs, multi-column flows, merged table cells, headers/footers, and font metrics purely in the browser produces brittle, broken documents on real-world PDFs.
- **Recommendation**:
  - For plain text needs, use the verified **PDF Text Extractor (`/pdf-text-extractor/`)** today.
  - True layout-preserving PDF → DOCX requires a dedicated headless engine (e.g., LibreOffice/PyMuPDF/layout ML running either in a very heavy WASM bundle or an optional opt-in self-hosted backend). Document this transparently before proposing any server-side infrastructure.

### 4. Word to PDF (`.docx`) & Excel to PDF (`.xlsx`)
- **Reality**: JavaScript readers (`mammoth`, `docx-preview`, `exceljs`) cover simple text/tables reasonably, **but** drop or distort exact Word pagination, styles, tracked changes, headers/footers, Excel print areas, charts, pivot tables, and localized fonts.
- **Alternatives**:
  1. **Browser Print-to-PDF** for simple previewed HTML exports (zero server cost, honest "best-effort" warning).
  2. **Self-hosted LibreOffice WASM** (very large multi-tens-of-MB download, slow startup on mobile devices).
  3. **Optional opt-in server-side conversion service** (requires explicit owner approval and separate privacy policy disclosure — outside the current zero-upload static architecture).
- **Recommendation**: Keep both tools **unlisted** on the live directory until output fidelity passes side-by-side corpus testing against real Word/Excel files.
