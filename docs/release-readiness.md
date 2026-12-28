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

## 6. Phase 2 Scalable Expansion Final Verification · 2026-12-28

Updated milestone on `feature/local-text-tools`: **20 verified local tools**,
**7 standalone MIT libraries**, **29 static routes + custom `404.html`**.

- **Hosted CI (GitHub Actions API)**: **18/18 consecutive green runs**, latest `daa60a1` (run `52227701218`) = **success**.
- **Standalone `npm pack` consumer test (7/7 PASS)**:
  Caught and fixed a genuine Node.js native ESM bug in `@privy-tools/pdf` (`./pageRanges` → `./pageRanges.js`). All 7 tarballs (`text@0.2.0`, `json@0.1.0`, `csv@0.1.0`, `image@0.2.0`, `metadata@0.1.0`, `pdf@0.4.0`, `qr@0.1.0`) passed clean install, required docs/licenses, `sideEffects: false`, and live API assertions.
- **Static security scan (`src/`)**: **0 matches** for `style={{`, `dangerouslySetInnerHTML`, `eval(`, `new Function`, or `innerHTML`.
- **`npm audit`**: **0 vulnerabilities** (180 packages).
- **Local Lighthouse 12 mobile (10 redesigned/new routes, `vite preview` + CSP, lab data only)**:
  `/` **100/100/100** (LCP 1,663 ms, CLS 0) · `/tools/` **100/100/100** (1,661 ms, 0) · `/libraries/` **100/100/100** (1,664 ms, 0) · `/tools/pdf/` **99/100/100** (1,551 ms, 0) · `/tools/document/` **100/100/100** (1,662 ms, 0) · `/image-to-pdf/` **99/100/100** (1,812 ms, 0.0017) · `/pdf-to-image/` **95/100/100** (2,410 ms, 0) · `/pdf-text-extractor/` **97/100/100** (2,260 ms, 0) · `/pdf-page-numbers/` **99/100/100** (1,662 ms, 0.0014) · `/qr-code-generator/` **98/100/100** (1,659 ms, 0.0027, TBT 151 ms).
  *(SEO `92` on every route is the documented `connect-src 'none'` CSP blocking Lighthouse's in-page `robots.txt` probe.)*
- **Fresh 7-day Firebase preview deploy (`live` untouched)**:
  `https://privy-tools--preview-pr59yc1d.web.app` (version `cd432494b24c9004`, expires `2027-01-04T05:10:50Z`).
  Verified `200` + strict CSP + HSTS + `X-Robots-Tag: noindex` across all 29 routes, `301` redirect (`/tools` → `/tools/`), custom `404`, `sitemap.xml` (29 URLs), and live Playwright desktop/mobile (**0 axe violations, 0 external/non-GET requests, 0 overflow, 0 storage**).
- **Remaining 5 Stage 2 tools**: kept on the roadmap and honestly evaluated in [`docs/stage2-feasibility.md`](stage2-feasibility.md).

---

## 5. Hosting Selected — Firebase Hosting (Spark Free Plan)

**Decision updated**: **Firebase Hosting (Spark Free)** has been selected over
Netlify and GitHub Pages (`projectId: privy-tools`, primary URL:
`https://privy-tools.web.app`, secondary URL: `https://privy-tools.firebaseapp.com`).

- **Configuration**: `firebase.json` and `.firebaserc` serve static `dist/`
  with strict HTTP security headers (`Content-Security-Policy`,
  `Referrer-Policy`, `X-Content-Type-Options`, `X-Frame-Options`,
  `Permissions-Policy`, `Cross-Origin-Opener-Policy`), immutable caching on
  `/assets/**`, `must-revalidate` on HTML routes, `trailingSlash: true` (301
  redirects), and custom `dist/404.html`.
- **Zero Firebase SDK / paid services**: No Firebase JS SDK, Analytics, Auth,
  Firestore, Cloud Functions, App Hosting, or billing account attached.
- **Controlled deployment**: `.github/workflows/firebase-hosting.yml` uses
  `workflow_dispatch` **only** (never auto-deploys on push/PR), requires typing
  `DEPLOY` to confirm, runs full CI gates first, and expects secret
  `FIREBASE_SERVICE_ACCOUNT_PRIVY_TOOLS`.
- **Local emulator verification (2026-12-27)**: `firebase-tools` `16.0.1`
  emulator confirmed `200` + CSP + `must-revalidate` + canonical tags on all 11
  routes, `301` on `/word-counter` → `/word-counter/`, `404` + CSP on custom
  `404.html`, immutable cache on `/assets/**`, and `200` on `/robots.txt` &
  `/sitemap.xml`.
- **Pending manual step**: Run `firebase login` in a browser to authenticate
  CLI access and verify default Hosting site provisioning for `privy-tools`.

| Option | Free tier | Subpath? | Custom HTTP CSP / Headers? | Status |
| --- | --- | --- | --- | --- |
| **Firebase Hosting (Spark)** | Yes | Root origin | **Yes** (`firebase.json`) | **Selected** |
| **GitHub Pages** | Yes | Yes (`PRIVY_TOOLS_BASE`) | **No** (ignores `_headers`) | Not selected |
| **Netlify (static)** | Yes | No | **Yes** (`public/_headers`) | Alternative |
| **Self-hosted (Caddy / nginx)** | Cost of server | Configurable | **Yes** | Supported for self-hosters |

---

## 6. SEO Readiness Configuration

- `public/robots.txt` and `public/sitemap.xml` are configured for
  `https://privy-tools.web.app`.
- All 11 tool/home HTML files include `<link rel="canonical">` and
  `<meta property="og:url">` targeting `https://privy-tools.web.app`.
- `404.html` includes `<meta name="robots" content="noindex" />` and no
  canonical URL.
- `scripts/generate-seo.mjs` remains available for self-hosters overriding
  `PRIVY_TOOLS_ORIGIN="https://..."` at build time.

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
