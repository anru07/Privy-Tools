import { Layout } from "../components/Layout";
import { LIBRARIES, TOOLS } from "../data/tools";
import { appUrl } from "../lib/paths";

export function AboutPage() {
  const readyCount = TOOLS.filter((t) => t.status === "ready").length;
  return (
    <Layout current="about">
      <p className="tag">OPEN SOURCE PROJECT</p>
      <h1>About Privy Tools</h1>
      <p className="subtitle">
        Privy Tools is a free, MIT-licensed collection of {readyCount}{" "}
        privacy-first browser utilities built on {LIBRARIES.length} standalone,
        framework-independent TypeScript libraries.
      </p>

      <div className="library-list mt-4">
        <article className="library-card">
          <h2>Why Privy Tools exists</h2>
          <p>
            Everyday tasks — merging a PDF, stripping GPS data from a photo,
            validating JSON, resizing an application image, or extracting text
            from a scan — should not require uploading personal files to a
            remote server, creating an account, or navigating intrusive ads.
          </p>
          <p>
            Every tool runs directly inside your browser tab using strict
            Content-Security-Policy rules, Web Workers, and WebAssembly where
            needed.
          </p>
        </article>

        <article className="library-card">
          <h2>Engineering principles</h2>
          <ul>
            <li>
              <strong>Honest scope:</strong> We never wrap PDF page images
              inside a <code>.docx</code> and call it editable conversion, never
              claim compression succeeded when output is larger, and never
              silently replace non-Latin characters with <code>?</code>.
            </li>
            <li>
              <strong>Reusable libraries:</strong> Core algorithms live in{" "}
              <a href={appUrl("/libraries/")}>
                {LIBRARIES.length} MIT-licensed packages
              </a>{" "}
              with typed APIs, unit tests, changelogs, and zero UI coupling.
            </li>
            <li>
              <strong>Accessible &amp; fast:</strong> Responsive light/dark
              layouts targeting WCAG 2.2 AA, lazy-loaded heavy dependencies, and
              system fonts for minimal page weight.
            </li>
          </ul>
        </article>

        <article className="library-card">
          <h2>Source code &amp; contributing</h2>
          <p>
            Privy Tools is developed transparently under the MIT License. Bug
            reports, documentation improvements, accessibility feedback, and
            pull requests are welcome.
          </p>
          <div className="toolbar">
            <a
              className="btn btn-primary"
              href="https://github.com/anru07/Privy-Tools"
              rel="noopener noreferrer"
            >
              View on GitHub
            </a>
            <a className="btn" href={appUrl("/privacy/")}>
              Privacy policy
            </a>
            <a className="btn" href={appUrl("/libraries/")}>
              Browse libraries
            </a>
          </div>
        </article>
      </div>
    </Layout>
  );
}
