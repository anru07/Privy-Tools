# Privacy Policy & Local-Processing Guarantee

Privy Tools is designed so your text, images, PDFs, spreadsheets, and documents
are processed directly inside your browser tab — never uploaded to a server.

## 1. Two CSP Tiers (Honest Disclosure)

- **25 Core Tool & Directory Routes (`connect-src 'none'`)**: After the page
  loads its static HTML, CSS, JavaScript, and local Web Worker assets, the
  browser enforces `connect-src 'none'`, blocking outbound `fetch`, XHR, and
  WebSocket connections.
- **Self-Hosted OCR Route (`/image-to-text/`, `connect-src 'self'`)**: Only
  when you click **Run OCR**, the browser downloads the self-hosted Tesseract
  WebAssembly engine and your selected language model (`eng` ~6.54 MB,
  `mal` ~6.39 MB, or `hin` ~5.05 MB total) **strictly from this same origin**
  (`connect-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`). No third-party
  CDNs are contacted and your images are never uploaded. OCR assets are cached
  locally by your browser (`Cache-Control: public, max-age=31536000, immutable`).

## 2. Hosting & Request Metadata

Opening the site requests static assets from the hosting provider (Firebase
Hosting on the free Spark plan), which may log standard HTTP metadata such as
IP address, user-agent, and timestamp. Privy Tools does not include the
Firebase JavaScript SDK, Google Analytics, advertising scripts, tracking pixels,
or third-party cookies.

## 3. Local Storage & User Inputs

- Privy Tools **never** persists drafts, pasted text, uploaded files, images,
  PDFs, or OCR output to `localStorage`, `sessionStorage`, IndexedDB, or
  cookies.
- **Optional favorites & recent tool IDs**: `localStorage` remains completely
  empty by default. Only if you explicitly click a **Favorite** button (storing
  the tool identifier string only, e.g. `"pdf-merger"`) does the browser save
  that preference. Use **Clear local history** on the homepage to erase it.
- Temporary preview/download `blob:` URLs and Canvas buffers are revoked and
  released on Clear, replacement, and `pagehide`. Note that browser memory
  erasure is not guaranteed against extensions, keyboards, or OS clipboards.

## 4. How to Verify Locally

1. Open any core tool in your browser, open DevTools → **Network**, wait for
   **Ready**, and clear the panel.
2. Process synthetic files or text and confirm zero outbound upload requests.
3. On `/image-to-text/`, verify requests stay strictly on the same origin
   (`/ocr/*`) and only occur after clicking **Run OCR**.
4. Disconnect from the network and verify core tools continue working in the
   already-loaded tab (note: reloading without a service worker requires network
   access).
