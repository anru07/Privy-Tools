# Privy Tools

Free, privacy-first browser utilities built on small, reusable MIT-licensed
TypeScript libraries. Every core tool processes input locally inside your tab
with a strict `connect-src 'none'` Content-Security-Policy — no accounts,
uploads, or tracking.

![Privy Tools homepage and searchable tool directory](docs/home.png)

## Available tools

- **[Word & character counter](/word-counter/)** — counts words, Unicode
  grapheme clusters, non-whitespace characters, lines, UTF-8 bytes, and code
  points using [`@privy-tools/text`](packages/text/README.md).
- **[JSON formatter & validator](/json-formatter/)** — validates, formats, and
  minifies strict RFC 8259 JSON with exact line/column error locations,
  duplicate-key warnings, file upload/download, and lossless arbitrary-precision
  numbers using [`@privy-tools/json`](packages/json/README.md).
- **[Text cleanup](/text-cleanup/)** — normalizes line endings, trims lines,
  collapses spaces/blank lines, removes duplicates, and sorts lines using
  [`@privy-tools/text`](packages/text/README.md).
- **[Text comparison](/text-compare/)** — compares two drafts line by line with
  accessible `+/−` markers, case/whitespace toggles, and diff summary counts
  using [`@privy-tools/text`](packages/text/README.md).
- **[CSV converter](/csv-converter/)** — converts RFC 4180 CSV ↔ JSON locally
  with quoted fields, delimiter selection, lossless IDs, spreadsheet
  formula-injection warnings, and optional export neutralization using
  [`@privy-tools/csv`](packages/csv/README.md) and
  [`@privy-tools/json`](packages/json/README.md).
- **[Image resizer](/image-resizer/)** — resizes PNG, JPEG, and WebP images
  locally with magic-byte checks, aspect-ratio lock, orientation handling, and
  pixel bounds using [`@privy-tools/image`](packages/image/README.md).
- **[Image format converter](/image-converter/)** — converts PNG, JPEG, and
  WebP images locally with quality controls and automatic transparency warnings
  when exporting to JPEG using
  [`@privy-tools/image`](packages/image/README.md).
- **[Metadata inspector & remover](/metadata-remover/)** — inspects and
  losslessly removes EXIF, GPS, XMP, IPTC, comment, and PNG text metadata
  without re-encoding pixels using
  [`@privy-tools/metadata`](packages/metadata/README.md).
- **[PDF merger](/pdf-merger/)** — combines multiple unencrypted PDF files in
  order with reordering and page/size bounds using
  [`@privy-tools/pdf`](packages/pdf/README.md) (`pdf-lib`, MIT).
- **[PDF splitter](/pdf-splitter/)** — extracts selected page ranges (such as
  `1-3, 5`) from a PDF locally with encrypted/corrupt file errors using
  [`@privy-tools/pdf`](packages/pdf/README.md) (`pdf-lib`, MIT).

![PDF merger combining multiple documents locally](docs/pdf-merger.png)

![PDF splitter extracting selected page ranges locally](docs/pdf-splitter.png)

![Metadata inspector detecting GPS pointer and JPEG comment](docs/metadata.png)

![Image resizer with aspect-ratio lock and local preview](docs/resizer.png)

![Image format converter warning about transparency when converting to JPEG](docs/converter.png)

![CSV converter showing RFC 4180 parsing and formula-injection warning](docs/csv.png)

![JSON formatter and validator preserving large integer precision](docs/json.png)

![Text cleanup removing duplicates and normalizing line endings](docs/cleanup.png)

![Text comparison showing accessible line-by-line diff](docs/compare.png)

![Word and character counter with English and Malayalam example text](docs/counter.png)

## Try it locally

Use Node.js 24 (also verified locally on Node 26) and npm. From the
repository root run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite to browse the homepage (`/`) or jump
directly to `/word-counter/` and `/json-formatter/`.

Verify checks locally:

```sh
npm run lint
npm run check
npm test
npm run build
npm run e2e
```

## Self-host & Firebase Hosting

Run `npm run build` and serve the contents of `dist/` at the origin root over
HTTPS. Each tool ships as a dedicated static route (`dist/index.html`,
`dist/word-counter/index.html`, `dist/json-formatter/index.html`, etc.) plus a
custom `dist/404.html`, so no server rewrites are required.

- **Selected public host**: **Firebase Hosting (Spark Free plan)** — configured
  via `firebase.json` and `.firebaserc` (`privy-tools`, `https://privy-tools.web.app`)
  with strict HTTP CSP, security headers, caching rules, trailing-slash 301
  redirects, and custom `404.html`. Zero Firebase JS SDK, Analytics, Auth,
  Firestore, Cloud Functions, or paid services are used.
- **Other static hosts**: Apply the matching policies in `public/_headers` (or
  configure equivalent HTTP response headers manually). Use `npx vite preview`
  for local production testing.

A fresh page load requires access to the host; loaded tools keep working
offline until reload.

See [architecture](docs/architecture.md),
[release-readiness audit](docs/release-readiness.md),
[privacy notes](PRIVACY.md), [security reporting](SECURITY.md),
[contributing guide](CONTRIBUTING.md), [roadmap](ROADMAP.md),
[verified status](PROJECT_STATUS.md), and [handover guide](HANDOVER.md). MIT
licensed.
