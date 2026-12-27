# Architecture

Privy Tools is built as a static **Vite multi-page application (MPA)** with
strict TypeScript, React, CSS custom-property design tokens, dedicated module
Web Workers, and zero-dependency utility libraries under `packages/`.

## Static routes & lazy isolation

- `/` (`index.html` → `src/entries/home.tsx`) — homepage and searchable tool
  directory. Does not load tool workers or parsers.
- `/word-counter/` (`word-counter/index.html` → `src/entries/wordCounter.tsx`)
  — Unicode counter using `src/counter.worker.ts` and `@privy-tools/text`.
- `/json-formatter/` (`json-formatter/index.html` →
  `src/entries/jsonFormatter.tsx`) — strict RFC 8259 JSON formatter/validator
  using `src/json.worker.ts` and `@privy-tools/json`.
- `/text-cleanup/` (`text-cleanup/index.html` → `src/entries/textCleanup.tsx`)
  — configurable text normalization/deduplication/sorting using
  `src/cleanup.worker.ts` and `@privy-tools/text`.
- `/text-compare/` (`text-compare/index.html` → `src/entries/textCompare.tsx`)
  — bounded LCS line-by-line comparator using `src/diff.worker.ts` and
  `@privy-tools/text`.
- `/csv-converter/` (`csv-converter/index.html` → `src/entries/csvConverter.tsx`)
  — RFC 4180 CSV ↔ JSON converter using `src/csv.worker.ts`,
  `@privy-tools/csv`, and `@privy-tools/json` (for lossless JSON → CSV).
- `/image-resizer/` (`image-resizer/index.html` → `src/entries/imageResizer.tsx`)
  — browser-native Canvas resizer using `src/lib/imageCanvas.ts` and
  `@privy-tools/image` (magic-byte sniffing, bounds, aspect-ratio math).
- `/image-converter/` (`image-converter/index.html` →
  `src/entries/imageConverter.tsx`) — PNG/JPEG/WebP converter with alpha
  sampling and JPEG transparency warnings using `src/lib/imageCanvas.ts` and
  `@privy-tools/image`.
- `/metadata-remover/` (`metadata-remover/index.html` →
  `src/entries/metadataRemover.tsx`) — binary metadata inspector and lossless
  stripper using `src/metadata.worker.ts` and `@privy-tools/metadata`.
- `/pdf-merger/` (`pdf-merger/index.html` → `src/entries/pdfMerger.tsx`) —
  multi-file PDF merger using `src/pdf.worker.ts`, `@privy-tools/pdf`, and
  `pdf-lib` (strictly lazy-loaded only on PDF routes).
- `/pdf-splitter/` (`pdf-splitter/index.html` → `src/entries/pdfSplitter.tsx`)
  — page-range extractor using `src/pdf.worker.ts`, `@privy-tools/pdf`, and
  `pdf-lib`.

Each route compiles to a static HTML file in `dist/` with its own title,
description, and Open Graph metadata, requiring zero server-side rewrite rules
on static hosts such as GitHub Pages.

## Shared UI & styling

- `src/components/Layout.tsx` — shared header, accessible primary navigation,
  skip-to-content link, light/dark theme toggle syncing `document.documentElement`,
  and footer.
- `src/styles/tokens.css` & `src/styles/app.css` — design tokens, high-contrast
  light/dark themes, responsive layout, and zero inline style attributes to
  comply with `style-src 'self'`.
- `src/i18n/en.ts` — structured English UI strings prepared for future
  internationalization.
- `src/data/tools.ts` — tool registry and client-side search/category filter
  logic (`Ready` tools link to live routes; `Planned` items render without
  dead links).

## Workers & reusable libraries

Both workers assign monotonically increasing revision IDs and clear pending
work on `Clear` and `pagehide`, ignoring stale replies. Inputs are strictly
bounded (`500,000` UTF-16 units for the counter; `2,000,000` UTF-16 units /
`256` nesting depth for JSON). File downloads create temporary `Blob` object
URLs and revoke them cleanly.

- `@privy-tools/text` (`packages/text/`) — zero-dependency Unicode
  grapheme/word/line/code-point/byte counter (`Intl.Segmenter` + `TextEncoder`),
  composable `cleanupText` utilities, and bounded LCS `diffLines` engine.
- `@privy-tools/json` (`packages/json/`) — zero-dependency strict RFC 8259
  parser, validator, formatter, and minifier that preserves raw number lexemes
  and string escapes without `eval` or IEEE-754 rounding.
- `@privy-tools/csv` (`packages/csv/`) — zero-dependency RFC 4180 CSV parser,
  lossless CSV ↔ JSON converter, and spreadsheet formula-injection detector.
- `@privy-tools/image` (`packages/image/`) — zero-dependency image magic-byte
  sniffing, file/dimension guards, aspect-ratio resize calculation, and safe
  filename helpers.
- `@privy-tools/metadata` (`packages/metadata/`) — zero-dependency binary
  metadata inspector and lossless stripper for JPEG, PNG, and WebP containers.
- `@privy-tools/pdf` (`packages/pdf/`) — typed PDF inspection, page-range
  parsing, merge, and split wrapper built on `pdf-lib` (MIT) with strict
  file/page bounds and clear encrypted/corrupt errors.

## CSP note for local previews

`public/_headers` uses `img-src 'self' blob:` so raster image tools can render
local in-memory `blob:` previews with zero external origins. Every created
object URL is revoked on Clear, replacement, unmount, and `pagehide`.

Both libraries build standalone ESM modules and TypeScript declarations with
SemVer and remain private until publication is approved.
