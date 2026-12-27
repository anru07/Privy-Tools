import { Layout } from "../components/Layout";
import { appUrl } from "../lib/paths";

export function NotFoundPage() {
  return (
    <Layout current="home">
      <section className="hero" aria-labelledby="not-found-title">
        <p className="tag">404</p>
        <h1 id="not-found-title">Page not found</h1>
        <p className="subtitle">
          That URL does not match any Privy Tools page. Browse all 10 local
          browser tools from the directory.
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary" href={appUrl("/")}>
            Browse all tools
          </a>
          <a className="btn" href={appUrl("/word-counter/")}>
            Open Word Counter
          </a>
          <a className="btn" href={appUrl("/json-formatter/")}>
            Open JSON Formatter
          </a>
        </div>
      </section>
    </Layout>
  );
}
