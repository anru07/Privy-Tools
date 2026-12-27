# Pre-Release Audit & Release Plan · 2026-12-27

Comprehensive release-readiness verification for **Privy Tools** Phase 2
(10/10 core tools live, 6 reusable MIT-licensed libraries) on branch
`feature/local-text-tools`. **No production deployment, merge to `main`, npm
publication, or public release has been triggered.**

---

## 1. Automated Checks & Security Fixes Applied

| Check | Result | Notes |
| --- | --- | --- |
| GitHub Actions CI (`2275903`, run `52113492103`) | **success** | 10/10 consecutive green runs (`d6400e3` → `2275903`) |
| `npm audit` | **0 vulnerabilities** | 148 packages (`react`, `react-dom`, `pdf-lib` runtime deps) |
| ESLint (`npm run lint`) | **PASS** | `src`, all 6 `packages/*/src`, `tests` |
| TypeScript (`npm run check`) | **PASS** | Strict mode, zero errors |
| Vitest (`npm test`) | **47/47 PASS** | `text` 16, `json` 8, `csv` 7, `image` 5, `metadata` 5, `pdf` 6 |
| Vite MPA build (`npm run build`) | **PASS (523 ms)** | 6 standalone libraries + 11 static routes |
| Playwright e2e + axe (`npm run e2e`) | **20/20 PASS** | Desktop light (`1366×900`) + mobile dark (`360×800`) |
| Standalone `npm pack` consumer test | **6/6 PASS** | Isolated ESM install + every public export verified |
| Subpath build (`PRIVY_TOOLS_BASE=/Privy-Tools/`) | **PASS (436 ms)** | HTML assets + React `appUrl()` links rewritten cleanly |

### Real Bugs Caught & Fixed During This Audit

1. **PDF page-range memory-allocation guard (`packages/pdf/src/index.ts`)**:
   `parsePageRanges()` now accepts `maxPages` (default `500`), caps `spec.length`
   (`2,000` chars) and `parts.length`, and checks `indices.length + span > maxPages`
   **before** allocating indices — preventing inputs like `"1-1000000"` or
   repeated `"1-100,1-100,..."` from expanding memory before limit checks run.
2. **Uncaught `pdf-lib` `TypeError` on truncated PDFs (`packages/pdf/src/index.ts`)**:
   Header-only `%PDF-1.7` passed `PDFDocument.load()` and later threw
   `TypeError: Cannot read properties of undefined (reading 'Pages')` during
   `getPageCount()`. Wrapped `getPageCount()` and `getPageIndices()` in
   `try/catch` across `inspectPdf`, `mergePdfs`, and `splitPdf`.
3. **PDF pre-read file size guards (`pdfMerger.tsx`, `pdfSplitter.tsx`)**:
   Enforced 50 MB per-file / 100 MB total / 50-file limits **before** calling
   `file.arrayBuffer()`.
4. **Truncated PNG false-positive (`packages/metadata/src/index.ts`)**:
   `parsePng()` now requires an `IEND` chunk before reporting `ok: true`, and
   both `inspectMetadata` and `stripMetadata` enforce a 50 MB safety cap.
5. **Canvas memory cleanup & decode error handling (`src/lib/imageCanvas.ts`)**:
   Explicitly releases Canvas backing stores (`canvas.width = 0; canvas.height = 0;`)
   in `finally` blocks and catches `createImageBitmap` failures cleanly.
6. **Subpath-safe links & assets (`src/lib/paths.ts`)**:
   Added `appUrl()` backed by `import.meta.env.BASE_URL` across `Layout.tsx` and
   `home.tsx` so `/Privy-Tools/` project subpaths never break navigation or icons.

---

## 2. Cross-Browser Verification (All 11 Routes)

Tested against `vite preview` with real `public/_headers` CSP
(`connect-src 'none'`, `img-src 'self' blob:`), zero external requests,
1366×900 light + 360×800 dark overflow checks, `/` keyboard shortcut, worker
checks, and empty `localStorage` / `sessionStorage`:

| Engine | Version | All 11 routes | Counter example | JSON lossless | CSV warning |
| --- | --- | --- | --- | --- | --- |
| Chromium | `chromium-1260` | **PASS** | `6 words, 34 chars, 60 B` | **PASS** | **PASS** |
| Firefox | `162.0.1` | **PASS** | `5 words, 34 chars, 60 B` | **PASS** | **PASS** |
| WebKit | `27.2` | **PASS** | `6 words, 34 chars, 60 B` | **PASS** | **PASS** |

- **Real finding documented**: Firefox `Intl.Segmenter` (`"en"`) counts **5 words**
  vs **6** in Chromium/WebKit on the multilingual example (characters `34` and
  UTF-8 bytes `60` match identically across all 3 engines). The Word Counter
  UI already explains that word boundaries vary by browser ICU data.

---

## 3. Lighthouse 12.8.2 Mobile Audits (All 11 Routes)

Single mobile lab run per route against local `vite preview` with CSP headers
(simulated Moto G Power Android 11; **local lab data only — no CrUX/field data**):

| Route | Perf | A11y | BP | SEO | LCP (ms) | CLS | TBT (ms) |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` | **100** | **100** | **100** | 92* | 1,664 | 0 | 0 |
| `/word-counter/` | **99** | **100** | **100** | 92* | 1,560 | 0.0002 | 0 |
| `/json-formatter/` | **100** | **100** | **100** | 92* | 1,665 | 0.0001 | 0 |
| `/text-cleanup/` | **100** | **100** | **100** | 92* | 1,661 | 0 | 0 |
| `/text-compare/` | **100** | **100** | **100** | 92* | 1,660 | 0 | 0 |
| `/csv-converter/` | **99** | **100** | **100** | 92* | 1,550 | 0.0001 | 0 |
| `/image-resizer/` | **99** | **100** | **100** | 92* | 1,661 | 0 | 3 |
| `/image-converter/` | **99** | **100** | **100** | 92* | 1,670 | 0 | 0 |
| `/metadata-remover/` | **99** | **100** | **100** | 92* | 1,669 | 0 | 0 |
| `/pdf-merger/` | **99** | **100** | **100** | 92* | 1,664 | 0 | 0 |
| `/pdf-splitter/` | **99** | **100** | **100** | 92* | 1,668 | 0 | 0 |

\* Every single route scored **99–100 Performance**, **100 Accessibility**,
**100 Best Practices**, **LCP < 1.7 s** (target < 2.5 s), **CLS <= 0.0002**
(target < 0.1), and **TBT <= 3 ms**. The single SEO deduction (`92` vs `100`)
is `robots-txt`: Lighthouse's in-page probe was blocked by our own
`connect-src 'none'` CSP (`"Lighthouse was unable to download a robots.txt file"`),
even though `dist/robots.txt` is present and valid (`User-agent: *\nAllow: /`).
Search engine crawlers fetch `/robots.txt` directly over HTTP, unaffected by CSP.

---

## 4. Reusable Libraries — Publication Readiness Audit

All 6 packages passed isolated `npm pack` + clean ESM consumer import +
declaration/doc checks:

- `@privy-tools/text` (`0.2.0`, MIT, 0 deps) — `LICENSE`, `README.md`, `CHANGELOG.md`, `sideEffects: false`, `dist/index.{js,d.ts}`
- `@privy-tools/json` (`0.1.0`, MIT, 0 deps) — complete
- `@privy-tools/csv` (`0.1.0`, MIT, 0 deps) — complete
- `@privy-tools/image` (`0.1.0`, MIT, 0 deps) — complete
- `@privy-tools/metadata` (`0.1.0`, MIT, 0 deps) — complete
- `@privy-tools/pdf` (`0.1.0`, MIT, peer: `pdf-lib ^1.17.1`) — complete

**Before any approved npm publish**:
1. Check npm scope/package name availability (`@privy-tools/*`).
2. Confirm maintainer email / npm 2FA / provenance publishing via GitHub Actions.
3. Flip `"private": true` → `"publishConfig": { "access": "public" }` only after explicit owner approval.
4. Note `pdf-lib` `1.17.1` was last published on `2022-05-12`; continue monitoring advisories via Dependabot and `npm audit`.

---

## 5. Hosting & Security Header Evaluation

| Option | Free tier | Subpath? | Custom HTTP CSP / Headers (`_headers`)? | Notes |
| --- | --- | --- | --- | --- |
| **GitHub Pages** | Yes (public repo) | Yes (`/Privy-Tools/`, now supported via `PRIVY_TOOLS_BASE` + `appUrl()`) | **No** — ignores `public/_headers` | Cannot enforce `frame-ancestors 'none'`, `X-Frame-Options`, `X-Content-Type-Options`, or `Referrer-Policy` via HTTP headers. `<meta>` CSP covers most directives except `frame-ancestors`. |
| **Netlify (static)** | Yes (isolated account) | No (root origin) | **Yes** — honors `public/_headers` natively | Supports exact CSP, zero functions/DB required. Verify free-tier bandwidth/build limits before choosing. |
| **Cloudflare Pages (separate account)** | Yes | No (root origin) | **Yes** — honors `public/_headers` natively | **CRITICAL**: Must NEVER use the owner's other production Cloudflare account/resources; use only a completely isolated account if selected. |
| **Codeberg Pages** | Yes | Optional | Limited / no custom arbitrary headers | Good FOSS alternative if header policy trade-offs are acceptable. |
| **Self-hosted (Caddy / nginx)** | Cost of server | Configurable | **Yes** — full control | Ideal for contributors self-hosting `dist/`. |

**Recommendation**: Because **HTTP-enforced `Content-Security-Policy` (`connect-src 'none'`, `frame-ancestors 'none'`)** is a core privacy promise of Privy Tools, **Netlify (isolated free static site)** or an **isolated static host honoring `public/_headers`** provides stronger security guarantees than GitHub Pages alone. If GitHub Pages is chosen initially for simplicity, add `<meta http-equiv="Content-Security-Policy">` fallback (omitting `frame-ancestors`) and clearly document that HTTP headers are not enforced by GitHub Pages.

---

## 6. SEO Readiness Configuration

- `public/robots.txt` (`User-agent: *\nAllow: /`) ships cleanly with zero hardcoded origin.
- `scripts/generate-seo.mjs` generates `dist/sitemap.xml`, updates `dist/robots.txt` with `Sitemap:`, and injects `<link rel="canonical">` across all 11 HTML pages **only when `PRIVY_TOOLS_ORIGIN="https://..."` is supplied at build time**.
- After choosing the final public origin, add Search Console / Bing Webmaster verification files only if desired.

---

## 7. Node.js Standardization

- Added `.nvmrc` (`24`) and `.node-version` (`24`) matching `.github/workflows/checks.yml` (`node-version: 24`).
- Root `package.json` declares `"engines": { "node": ">=24.0.0 <27.0.0", "npm": ">=10.0.0" }`.
- Verified both CI baseline (`Node 24`) and local desktop (`Node 26.15.1`).

---

## 8. First Stable Release Plan (Requires Explicit Owner Approval)

1. **Owner decisions**:
   - Choose final public hosting platform & origin URL (keep strictly isolated).
   - Confirm private vulnerability reporting is enabled in GitHub repository settings.
   - Decide whether to keep or revise the public roadmap line referencing external maintainer programs.
2. **Pre-release gate**:
   - Real-device mobile smoke check (Android Chrome + iOS Safari if available) and manual keyboard + screen-reader pass.
   - Review PR merging `feature/local-text-tools` → `main` cleanly.
3. **Release execution (after approval only)**:
   - Tag `v1.0.0` (or `v0.2.0` preview) and publish GitHub Release notes highlighting all 10 tools and 6 libraries.
   - Run production build with `PRIVY_TOOLS_ORIGIN` (and `PRIVY_TOOLS_BASE` if needed) and verify live HTTP security headers via `curl -I` before announcing.
   - Defer Phase 3 expansion (25/50+ tools) until post-launch feedback confirms real priorities.
