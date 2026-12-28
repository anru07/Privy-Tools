import { Layout } from "../components/Layout";
import { appUrl } from "../lib/paths";

export function PrivacyPage() {
  return (
    <Layout current="privacy">
      <p className="tag">TRANSPARENT PRIVACY</p>
      <h1>Privacy policy &amp; local processing</h1>
      <p className="subtitle">
        Your text, images, PDFs, spreadsheets, and documents stay inside your
        browser tab — never uploaded to a server, never tracked, and never
        stored without your choice.
      </p>

      <div className="library-list mt-4">
        <article className="library-card">
          <h2>1. Two Content-Security-Policy tiers</h2>
          <ul>
            <li>
              <strong>25 core tool &amp; directory routes (<code>connect-src &apos;none&apos;</code>):</strong>{" "}
              After static HTML, CSS, JavaScript, and local Web Workers load,
              your browser blocks outbound <code>fetch</code>, XHR, and
              WebSocket requests.
            </li>
            <li>
              <strong>Self-hosted OCR (<code>/image-to-text/</code>, <code>connect-src &apos;self&apos;</code>):</strong>{" "}
              Only when you click <strong>Run OCR</strong> does the page fetch
              its self-hosted Tesseract WebAssembly engine and chosen language
              model (<code>eng</code> ~6.54 MB, <code>mal</code> ~6.39 MB, or{" "}
              <code>hin</code> ~5.05 MB total) strictly from this same origin.
              Zero third-party CDNs are contacted, and assets are cached locally
              with <code>max-age=31536000, immutable</code>.
            </li>
          </ul>
        </article>

        <article className="library-card">
          <h2>2. Static hosting &amp; metadata</h2>
          <p>
            Static files are served via Firebase Hosting (Spark Free plan). Like
            any web host, serving static files may log standard HTTP request
            metadata (such as IP address and timestamp). Privy Tools includes{" "}
            <strong>no</strong> Firebase JS SDK, Google Analytics, ads,
            tracking pixels, or third-party cookies.
          </p>
        </article>

        <article className="library-card">
          <h2>3. Local storage &amp; memory cleanup</h2>
          <p>
            Drafts, uploaded files, images, PDFs, spreadsheets, and OCR results
            are <strong>never</strong> written to <code>localStorage</code>,{" "}
            <code>sessionStorage</code>, IndexedDB, or cookies.
          </p>
          <p>
            <code>localStorage</code> stays completely empty by default. Only if
            you opt in by clicking a <strong>Favorite</strong> button does your
            browser store tool identifier strings (such as{" "}
            <code>pdf-merger</code>). Click <strong>Clear local history</strong>{" "}
            on the homepage at any time to erase them. Temporary{" "}
            <code>blob:</code> URLs and Canvas buffers are released on Clear,
            replacement, and <code>pagehide</code>.
          </p>
        </article>

        <article className="library-card">
          <h2>4. Verify it yourself</h2>
          <p>
            Open DevTools → <strong>Network</strong>, wait for a tool to show{" "}
            <strong>Ready</strong>, clear the panel, and process a synthetic
            file. Core tools generate zero outbound requests;{" "}
            <a href={appUrl("/image-to-text/")}>Image to text (OCR)</a> only
            fetches local <code>/ocr/*</code> files on click.
          </p>
          <div className="toolbar">
            <a
              className="btn"
              href="https://github.com/anru07/Privy-Tools/blob/feature/local-text-tools/SECURITY.md"
              rel="noopener noreferrer"
            >
              Security policy
            </a>
            <a className="btn" href={appUrl("/about/")}>
              About Privy Tools
            </a>
          </div>
        </article>
      </div>
    </Layout>
  );
}
