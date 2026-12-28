# Launch, SEO & Webmaster Setup Guide

This guide documents how to prepare **Privy Tools** (`https://privy-tools.web.app`) for search indexing **after** owner approval of live deployment. Preview channels automatically send `X-Robots-Tag: noindex` so temporary test URLs are never indexed.

## Pre-Launch SEO Checklist

- [x] **37 static HTML routes** (`dist/*/index.html`) — 26 tools, home, directory, 6 categories, libraries, `/about/`, `/privacy/`.
- [x] **Unique `<title>` and `<meta name="description">`** verified across all 37 routes (`0` duplicates).
- [x] **Exact `<link rel="canonical">`** and Open Graph (`og:title`, `og:description`, `og:url`) tags on all 37 routes.
- [x] **`public/sitemap.xml`** listing all 37 HTTPS URLs on `https://privy-tools.web.app`.
- [x] **`public/robots.txt`** allowing crawling and pointing to `https://privy-tools.web.app/sitemap.xml`.
- [x] **Custom `404.html`** marked `noindex`.
- [ ] **Owner approval** for live Firebase Hosting deploy (`firebase deploy --only hosting --project privy-tools`).
- [ ] Confirm live responses on `https://privy-tools.web.app` do **not** include `X-Robots-Tag: noindex`.

## Changing the Public Origin Later

If a custom domain is connected later, rebuild with:

```sh
PRIVY_TOOLS_ORIGIN=https://your-domain.example npm run build
node scripts/generate-seo.mjs
```

`scripts/generate-seo.mjs` regenerates `dist/sitemap.xml`, `dist/robots.txt`, and `<link rel="canonical">` across all 37 routes.

## Google Search Console Setup (Post-Launch)

1. Open [Google Search Console](https://search.google.com/search-console) and add a **URL prefix** property for `https://privy-tools.web.app/`.
2. Verify ownership using **HTML file verification** (placed in `public/` only if approved — note: does not add tracking scripts) or **DNS TXT record** if using a custom domain.
3. Submit sitemap URL: `https://privy-tools.web.app/sitemap.xml`.
4. Use **URL Inspection** on `/`, `/tools/`, `/libraries/`, `/image-to-text/`, and `/pdf-compressor/` to verify rendering and mobile usability.

## Bing Webmaster Tools Setup (Post-Launch)

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters) and sign in.
2. Choose **Import from Google Search Console** (fastest) or add `https://privy-tools.web.app/` directly.
3. Submit sitemap URL: `https://privy-tools.web.app/sitemap.xml`.
4. Review **Site Scan** and **Crawl Errors** after the first crawl cycle.

## Recommended Good-First-Issue Ideas for Launch

1. **Test fixtures**: Add synthetic Malayalam & Hindi OCR test PNGs and document expected recognition notes.
2. **Screen-reader QA**: Audit `/image-to-text/`, `/pdf-page-reorder/`, and `/image-cropper/` with NVDA, VoiceOver, or TalkBack.
3. **i18n scaffolding**: Extract remaining inline UI strings from Phase 2/3 pages into `src/i18n/en.ts`.
4. **Library examples**: Add standalone Node.js and Vite starter examples for `@privy-tools/pdf` and `@privy-tools/image`.
5. **Print stylesheet QA**: Test **Print / Save as PDF** output in Chrome, Firefox, and Safari with Malayalam and Hindi `.docx`/`.xlsx` fixtures.
