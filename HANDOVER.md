# Handover Guide

- **Last Updated (UTC)**: 2026-12-27T19:56:00Z
- **Environment Used**: Windows 11 desktop (`Antigravity Desktop`, primary environment; Android access via Antigravity Remote Control when needed)
- **Active Development Branch**: `feature/local-text-tools`
- **Last Verified Code Checkpoint**: `578e181` (CI `52160848483` **success** — **13/13** green runs) + **7-day Firebase Hosting `preview` deploy verified live!** (`live` production URL untouched).
- **Active Parallel Tasks / Branches**: None (`main` remains at `67dfce1`).

## Active Preview Channel (7-Day Expiry)

- **Preview URL**: `https://privy-tools--preview-pr59yc1d.web.app`
- **Version**: `a598922dbb8bd0b6`
- **Expires**: `2027-01-03T19:47:49Z` (`2027-01-04 01:17 IST`)
- **`live` URL (`https://privy-tools.web.app`)**: **Untouched** (last default release `2026-12-28 00:48 IST`).

## Live Preview Verification Summary (2026-12-27)

- **HTTP Security Headers & Caching**: `200` on all 11 routes with exact `Content-Security-Policy` (`default-src 'none'`, `connect-src 'none'`, `frame-ancestors 'none'`, `img-src 'self' blob:`), `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, HSTS, **`X-Robots-Tag: noindex`** (excluded from search indexing), `must-revalidate` on HTML, and `immutable` (`max-age=31536000`) on `/assets/**`.
- **Routing & 404**: `/word-counter` → `301` → `/word-counter/`; `/this-route-does-not-exist/` → `404` serving custom `404.html` with CSP & `noindex`; `/robots.txt` & `/sitemap.xml` (`11` URLs) → `200`.
- **Live Playwright (all 10 tools + 11 routes)**: Desktop light (`1366×900`) & mobile dark (`360×800`) — direct URLs, page refresh, navigation, 404, empty storage, zero overflow, **0 axe violations**, `POST_LOAD_NETWORK_REQUESTS []`, `EXTERNAL_REQUESTS []`, `NON_GET_REQUESTS []`, `PAGE_ERRORS []`. (Only expected console message was the single `404` from the deliberate `/missing-path/` check.)
- **Live Lighthouse 12.8.2 mobile (5 key HTTPS routes)**:
  - `/`, `/word-counter/`, `/json-formatter/`, `/image-resizer/`, `/pdf-merger/` — **100 Perf / 100 A11y / 100 BP**, LCP **`1,246–1,344 ms`**, CLS **`0`**, TBT **`0–55 ms`**.
  - Preview `SEO: 61` is expected because Firebase adds `X-Robots-Tag: noindex` to preview channels (plus `connect-src 'none'` blocks Lighthouse's in-page `robots.txt` probe).
- **Spark Quota Note**: Firebase CLI does not expose live byte-quota counters; verify live usage under Firebase Console → **Usage and billing**. Total built `dist/` is lightweight (~0.7 MB; `pdf.worker.js` lazy-loaded strictly on PDF routes).

## Pending Owner Actions

1. Test **`https://privy-tools--preview-pr59yc1d.web.app`** on your Android phone (real-device responsive, touch targets, light/dark mode, and sample files).
2. Review any feedback; only after explicit owner approval:
   - Approve PR merge `feature/local-text-tools` → `main`
   - Approve `live` Firebase Hosting deployment (`https://privy-tools.web.app`) and optional `FIREBASE_SERVICE_ACCOUNT_PRIVY_TOOLS` secret for manual GitHub Actions deploys
   - Approve first public GitHub Release tag (`v1.0.0` or `v0.2.0`).

## Exact Next Recommended Action

1. Owner tests the preview URL on Android phone and reports any UX/bug findings.
2. Address any real-device feedback on `feature/local-text-tools`, or proceed with approved `live` deployment & release.
