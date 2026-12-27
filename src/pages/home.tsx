import { useEffect, useMemo, useRef, useState } from "react";
import { Layout } from "../components/Layout";
import { appUrl } from "../lib/paths";
import {
  LIBRARIES,
  TOOL_CATEGORIES,
  filterTools,
  type ToolCategory,
} from "../data/tools";
import { en } from "../i18n/en";

export function HomePage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ToolCategory>("All");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = useMemo(
    () => filterTools(query, category),
    [query, category],
  );
  const readyTools = filtered.filter((t) => t.status === "ready");
  const plannedTools = filtered.filter((t) => t.status === "planned");

  return (
    <Layout current="home">
      <section className="hero" aria-labelledby="hero-title">
        <p className="tag">{en.home.eyebrow}</p>
        <h1 id="hero-title">{en.home.title}</h1>
        <p className="subtitle">{en.home.subtitle}</p>
        <div className="hero-actions">
          <a className="btn btn-primary" href={appUrl("/word-counter/")}>
            {en.home.ctaPrimary}
          </a>
          <a className="btn" href={appUrl("/json-formatter/")}>
            {en.home.ctaSecondary}
          </a>
        </div>
        <ul className="trust-list">
          {en.home.trustPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>

      <section
        className="directory-section"
        aria-labelledby="directory-title"
      >
        <div className="section-heading">
          <h2 id="directory-title">{en.home.directoryTitle}</h2>
          <span className="muted-text" role="status">
            {filtered.length}{" "}
            {filtered.length === 1 ? "tool shown" : "tools shown"}
          </span>
        </div>

        <div className="directory-controls">
          <div className="search-box">
            <label className="skip-link" htmlFor="tool-search">
              {en.home.searchLabel}
            </label>
            <input
              id="tool-search"
              ref={searchRef}
              type="search"
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={en.home.searchPlaceholder}
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
              >
                {en.home.clearSearch}
              </button>
            )}
          </div>

          <div
            className="chip-row"
            role="group"
            aria-label="Filter tools by category"
          >
            {TOOL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className="chip"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <h3>{en.home.emptyTitle}</h3>
            <p className="muted-text">{en.home.emptyHint}</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("All");
                searchRef.current?.focus();
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {readyTools.length > 0 && (
              <>
                <div className="section-heading">
                  <h3>{en.home.availableHeading}</h3>
                </div>
                <div className="tool-grid">
                  {readyTools.map((tool) => (
                    <article key={tool.id} className="tool-card">
                      <div className="tool-card-top">
                        <span className="category-label">{tool.category}</span>
                        <span className="badge badge-ready">
                          {en.home.liveBadge}
                        </span>
                      </div>
                      <h3>{tool.name}</h3>
                      <p>{tool.shortDescription}</p>
                      <div className="tool-card-footer">
                        <span className="lib-tag">{tool.library}</span>
                        <a
                          className="btn btn-primary"
                          href={appUrl(tool.href ?? "/")}
                        >
                          {en.home.openTool}
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            {plannedTools.length > 0 && (
              <>
                <div className="section-heading">
                  <h3>{en.home.plannedHeading}</h3>
                  <span className="muted-text">{en.home.plannedHint}</span>
                </div>
                <div className="tool-grid">
                  {plannedTools.map((tool) => (
                    <article key={tool.id} className="tool-card planned">
                      <div className="tool-card-top">
                        <span className="category-label">{tool.category}</span>
                        <span className="badge badge-planned">
                          {en.home.plannedBadge}
                        </span>
                      </div>
                      <h3>{tool.name}</h3>
                      <p>{tool.shortDescription}</p>
                    </article>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </section>

      <section
        className="libraries-section"
        aria-labelledby="libraries-title"
      >
        <div className="section-heading">
          <h2 id="libraries-title">{en.home.librariesTitle}</h2>
        </div>
        <p className="subtitle">{en.home.librariesSubtitle}</p>
        <div className="tool-grid mt-4">
          {LIBRARIES.map((lib) => (
            <article key={lib.name} className="tool-card">
              <span className="lib-tag">{lib.name}</span>
              <p>{lib.summary}</p>
              <div className="tool-card-footer">
                <span className="muted-text">{lib.meta}</span>
                <a className="btn" href={appUrl(lib.toolHref)}>
                  {lib.toolLabel}
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </Layout>
  );
}
