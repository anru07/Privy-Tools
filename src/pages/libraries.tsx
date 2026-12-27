import { Icon } from "../components/Icons";
import { Layout } from "../components/Layout";
import { LIBRARIES } from "../data/tools";
import { appUrl } from "../lib/paths";

export function LibrariesPage() {
  return (
    <Layout current="libraries">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <a href={appUrl("/")}>Home</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Libraries</span>
      </nav>

      <p className="tag">OPEN-SOURCE ECOSYSTEM</p>
      <h1>Reusable TypeScript Libraries</h1>
      <p className="subtitle">
        Every Privy Tools utility separates core processing logic from React UI
        components. Each module ships typed ESM builds, unit tests, MIT
        licensing, and documentation inside the repository.
      </p>

      <div className="callout callout-ok mt-4" role="status">
        Packages are currently maintained in-repo (<code>private: true</code>) and
        tested via standalone <code>npm pack</code> consumer checks. They have
        not yet been published to the public npm registry.
      </div>

      <div className="library-list mt-4">
        {LIBRARIES.map((lib) => (
          <article key={lib.id} id={lib.id} className="library-card">
            <div className="tool-card-top">
              <h2>
                <span className="lib-tag">{lib.name}</span>
              </h2>
              <span className="badge badge-neutral">
                v{lib.version} · {lib.license} · {lib.deps}
              </span>
            </div>
            <p>{lib.summary}</p>
            <pre
              className="code-snippet"
              tabIndex={0}
              aria-label={`${lib.name} usage example`}
            >
              <code>{lib.exampleCode}</code>
            </pre>
            <div className="button-group">
              <a className="btn btn-primary" href={appUrl(lib.toolHref)}>
                {lib.toolLabel} <Icon name="arrowRight" size={16} />
              </a>
              <a
                className="btn"
                href={lib.sourceUrl}
                rel="noopener noreferrer"
              >
                Source code
              </a>
              <a
                className="btn"
                href={lib.readmeUrl}
                rel="noopener noreferrer"
              >
                Documentation
              </a>
            </div>
          </article>
        ))}
      </div>
    </Layout>
  );
}
