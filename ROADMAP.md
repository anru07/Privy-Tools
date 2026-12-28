# Development roadmap

## Audit and priorities · 21 December 2026

The initial main commit 67dfce1 contained a heading and the MIT license.
There was no existing app, design system, build, library, test suite or
published adoption evidence in the checkout. Preserve the license and keep
the work reviewable on a feature branch.

| Area | First iteration | Exit criteria for the next stage |
| --- | --- | --- |
| Local processing | Unicode counter plus typed ESM library | Test Firefox, WebKit, assistive technology and mobile devices. Profile long input and memory. |
| Interface | Responsive editor, two themes, focus styles, clear and copy | Extract shared layout and translatable strings with the second tool. Add search when several tools ship. |
| Privacy | Worker, no persistence, restrictive headers, offline edit tests | Check actual host headers and traffic before launch. Verify offline reload separately before promising it. |
| Engineering | Local tests, Actions configuration, Dependabot, lockfile | Verify hosted checks, package installation in CI and dependency maintenance before release. |
| Discovery | Title, description, example, partial Open Graph | Add static routes, rendered descriptions, related links, canonical URLs, social images, sitemap and robots after choosing the origin. Validate structured data and webmaster tools. |
| Community | Setup, screenshot, reporting and contribution guides | Verify private reporting. Triage actual feedback and document decisions, reviews and releases. |

## Build order

1. Finish the counter quality checks above. Measure three cold mobile Lighthouse runs with browser version, throttling and median results. Target 95+ scores, LCP below 2.5 s and CLS below 0.1. Evaluate INP below 200 ms with representative interactions. Record missing field data explicitly.
2. Build a JSON formatter and validator with useful error locations and lossless handling of large numbers. Never evaluate input. Add a shared tool directory and deep links.
3. Add text cleanup with preview, text comparison and CSV conversion. Test multilingual drafts, quoted fields, malformed input and spreadsheet formula risks.
4. Add image resize, image format conversion and metadata inspection/removal. Test orientation, transparency, byte limits, malformed files and residual metadata.
5. Add PDF merge and split after dependency review. Test corrupt, password-protected and large files. Explain signature and metadata limitations.

The ten tools above are candidates. Reorder based on user reports. Each
needs examples, independent logic tests, accessible interaction, resource
bounds and a production network trace. Check output fidelity and cleanup.
Keep expensive parsers lazy and isolated. Consider offline caching only with
an update and cache-clearing strategy. Require owner approval for production,
package publishing and releases. Reassess 25 and 50+ tools after support
capacity and actual demand are clear.

## Phase 2 completion update · 27 December 2026

All 10 planned Phase 2 tools are now implemented as static routes on
`feature/local-text-tools`, backed by reusable MIT libraries. See the full
[pre-release audit & release plan](docs/release-readiness.md).

## Phase 2 scalable expansion · 28 December 2026

- **Architecture & Navigation Redesign**: Compact homepage (`/`), desktop mega
  menu, mobile drawer, global `/` search, filterable `/tools/` directory, 6
  dedicated category pages (`/tools/{pdf,image,document,text,developer,privacy}/`),
  `/libraries/`, breadcrumbs, related tools, and opt-in tool-ID-only local
  favorites/history (`src/lib/preferences.ts`).
- **Stage 1 Essential Tools (8/8 complete)**: Image to PDF, PDF to Image,
  Image Compressor, Image Cropper, PDF Page Remover, PDF Rotator, PDF Page
  Reorder, and PDF Text Extractor.
- **Stage 2 Advanced Tools Completed (7/7 + Photo & Signature Resizer — 26 verified tools total)**:
  - **Add PDF Page Numbers (`/pdf-page-numbers/`)** — `@privy-tools/pdf` `0.4.0` (lossless vector overlay).
  - **QR Code Generator (`/qr-code-generator/`)** — `@privy-tools/qr` `0.1.0` (`qrcode` MIT, PNG & SVG).
  - **PDF Compressor (`/pdf-compressor/`)** — `@privy-tools/pdf` `0.5.0` (lossless object-stream optimization + opt-in scanned mode with explicit warning and honest no-reduction checks).
  - **Image Suite Upgrades + Photo & Signature Resizer (`/photo-signature-resizer/`)** — `@privy-tools/image` `0.3.0` (percentage & 2×/3×/4× conventional upscaling, fit/fill/stretch, target-size compressor solver, editable photo/signature limits with zero hard-coded rules).
  - **Image to Text OCR (`/image-to-text/`)** — self-hosted `tesseract.js` `7.0.0` + MIT `eng`/`mal`/`hin` models with explicit download consent, route-scoped CSP, progress/cancellation, and zero third-party CDN calls.
  - **PDF to Word (`/pdf-to-word/`)**, **Word to PDF (`/word-to-pdf/`)**, and **Excel to PDF (`/excel-to-pdf/`)** — genuine editable `.docx` export (never image-in-DOCX), safe DOM-parsed `.docx` preview & PDF export, and `.xlsx` sheet-to-PDF table export with prominent scope/formatting caveats documented in [`docs/stage2-feasibility.md`](docs/stage2-feasibility.md).
- **Future Research (not yet implemented)**:
  - Local WebAssembly/WebGPU AI super-resolution (clearly distinct from conventional interpolation upscaling).
  - Complex layout-preserving Office conversion (multi-column PDFs, charts, pivot tables, non-Latin PDF font embedding) — requires evaluating larger WASM engines or optional opt-in self-hosted backends.

## Maintainer evidence

Keep dated links to genuine issue resolutions, reviews, external projects,
package usage and release notes. Separate automated changes from contributor
activity. Avoid visitor tracking. No adoption claim is supported yet.
[Codex for Open Source](https://developers.openai.com/community/codex-for-oss)
invites core maintainers and widely used projects and considers ecosystem
importance. Recheck each program's official terms before preparing any
application. Never assume selection or submit without approval.
