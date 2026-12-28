# Privy Tools

Free, privacy-first browser utilities built on small, reusable MIT-licensed
TypeScript libraries. Every core tool processes input locally inside your tab
with a strict `connect-src 'none'` Content-Security-Policy — no accounts,
uploads, or tracking.

![Privy Tools compact homepage with search, categories, and featured tools](docs/home.png)

## Browse by Category & Libraries

- **`/tools/`** — searchable and filterable directory of all 20 verified tools
- **`/tools/pdf/`** — PDF Tools (9 tools)
- **`/tools/image/`** — Image Tools (7 tools)
- **`/tools/document/`** — Document Tools (1 tool)
- **`/tools/text/`** — Text Tools (4 tools)
- **`/tools/developer/`** — Developer Tools (3 tools)
- **`/tools/privacy/`** — Privacy Tools (2 tools)
- **`/libraries/`** — showcase of all 7 standalone MIT TypeScript libraries

![All Privy Tools searchable directory](docs/tools.png)

![Reusable TypeScript Libraries page](docs/libraries.png)

## Available Tools (20 Verified)

### PDF Tools
- **[PDF merger](/pdf-merger/)** — combine unencrypted PDFs in order with reordering and limits (`@privy-tools/pdf`, `pdf-lib` MIT).
- **[PDF splitter](/pdf-splitter/)** — extract page ranges (`1-3, 5`) with encrypted/corrupt errors (`@privy-tools/pdf`).
- **[Image to PDF](/image-to-pdf/)** — combine PNG, JPEG, and WebP images with reordering, A4 / Letter / Fit, orientation, and margins (`@privy-tools/pdf`, `@privy-tools/image`).
- **[PDF page remover](/pdf-page-remover/)** — preview thumbnails, mark pages to delete with Undo (`@privy-tools/pdf`, `pdfjs-dist` Apache-2.0).
- **[PDF rotator](/pdf-rotator/)** — rotate individual or all pages by ±90°/180° with live previews (`@privy-tools/pdf`, `pdfjs-dist`).
- **[PDF page reorder](/pdf-page-reorder/)** — drag-and-drop and keyboard `Prev`/`Next` page reordering (`@privy-tools/pdf`, `pdfjs-dist`).
- **[PDF to image](/pdf-to-image/)** — render selected/all PDF pages to PNG or JPEG (1×–3×) with cancellation and batch download (`pdfjs-dist`, `pageRanges.ts`).
- **[Add PDF page numbers](/pdf-page-numbers/)** — stamp vector Helvetica page numbers with 6 positions, 4 formats, and cover-page skipping (`@privy-tools/pdf`).

### Image Tools
- **[Image resizer](/image-resizer/)** — resize PNG, JPEG, and WebP with aspect-ratio lock and pixel bounds (`@privy-tools/image`).
- **[Image format converter](/image-converter/)** — convert PNG, JPEG, and WebP with quality controls and transparency warnings (`@privy-tools/image`).
- **[Image compressor](/image-compressor/)** — batch compress images with quality slider and before/after size comparison (`@privy-tools/image`).
- **[Image cropper](/image-cropper/)** — drag-selection canvas crop, aspect-ratio presets, and exact X/Y/W/H inputs (`@privy-tools/image`).

### Document Tools
- **[PDF text extractor](/pdf-text-extractor/)** — extract selectable text, copy or download `.txt`, and flag scanned PDFs needing OCR (`pdfjs-dist`, `@privy-tools/text`).

### Text Tools
- **[Word & character counter](/word-counter/)** — Unicode word, grapheme, line, code point, and UTF-8 byte counts (`@privy-tools/text`).
- **[Text cleanup](/text-cleanup/)** — normalize line endings, trim, collapse spaces/blanks, deduplicate, and sort (`@privy-tools/text`).
- **[Text comparison](/text-compare/)** — line-by-line diff with accessible `+/−` markers (`@privy-tools/text`).

### Developer & Privacy Tools
- **[JSON formatter & validator](/json-formatter/)** — strict RFC 8259 JSON with exact error positions and lossless big numbers (`@privy-tools/json`).
- **[CSV converter](/csv-converter/)** — RFC 4180 CSV ↔ JSON with formula-injection warnings and neutralization (`@privy-tools/csv`, `@privy-tools/json`).
- **[Metadata inspector & remover](/metadata-remover/)** — inspect and losslessly strip EXIF, GPS, XMP, IPTC, comment, and PNG text metadata (`@privy-tools/metadata`).
- **[QR code generator](/qr-code-generator/)** — URL/Text and Wi-Fi QR codes with PNG and vector SVG downloads (`@privy-tools/qr`, `qrcode` MIT).

![QR code generator with PNG and vector SVG downloads](docs/qr-code-generator.png)

![PDF text extractor with scanned-PDF detection](docs/pdf-text-extractor.png)

![PDF to image converter rendering crisp PNG pages locally](docs/pdf-to-image.png)

## Reusable TypeScript Libraries (7 MIT Packages)

All packages currently live in-repo (`private: true`) with typed ESM builds,
declarations, unit tests, `LICENSE`, `README.md`, `CHANGELOG.md`, and
`sideEffects: false`, verified via isolated `npm pack` consumer installs:

- [`@privy-tools/text`](packages/text/README.md) `0.2.0` (0 runtime deps)
- [`@privy-tools/json`](packages/json/README.md) `0.1.0` (0 runtime deps)
- [`@privy-tools/csv`](packages/csv/README.md) `0.1.0` (0 runtime deps)
- [`@privy-tools/image`](packages/image/README.md) `0.2.0` (0 runtime deps)
- [`@privy-tools/metadata`](packages/metadata/README.md) `0.1.0` (0 runtime deps)
- [`@privy-tools/pdf`](packages/pdf/README.md) `0.4.0` (peer: `pdf-lib` MIT)
- [`@privy-tools/qr`](packages/qr/README.md) `0.1.0` (peer: `qrcode` MIT)

## Try it locally

Use Node.js 24 (also verified locally on Node 26) and npm:

```sh
npm ci
npm run dev
```

Verify all checks locally:

```sh
npm run lint
npm run check
npm test
npm run build
npm run e2e
```

## Self-host & Firebase Hosting

Run `npm run build` and serve `dist/` at the origin root over HTTPS. Every
tool and category ships as a static route (`dist/*/index.html`) plus custom
`dist/404.html`, so no server rewrites are needed.

- **Selected public host**: **Firebase Hosting (Spark Free plan)** — configured
  via `firebase.json` and `.firebaserc` (`privy-tools`, `https://privy-tools.web.app`)
  with strict HTTP CSP, security headers, caching rules, trailing-slash 301
  redirects, and custom `404.html`. Zero Firebase JS SDK, Analytics, Auth,
  Firestore, Cloud Functions, or paid services are used.
- **Other static hosts**: Apply matching headers from `public/_headers`.

See [architecture](docs/architecture.md),
[Stage 2 feasibility & blockers](docs/stage2-feasibility.md),
[release-readiness audit](docs/release-readiness.md),
[privacy notes](PRIVACY.md), [security reporting](SECURITY.md),
[contributing guide](CONTRIBUTING.md), [roadmap](ROADMAP.md),
[verified status](PROJECT_STATUS.md), and [handover guide](HANDOVER.md). MIT
licensed.
