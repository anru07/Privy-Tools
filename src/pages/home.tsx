import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icons";
import { Layout } from "../components/Layout";
import { ToolCard } from "../components/ToolCard";
import {
  CATEGORIES,
  LIBRARIES,
  TOOLS,
  filterTools,
  getFeaturedTools,
  getToolById,
  getToolsByCategory,
} from "../data/tools";
import { appUrl } from "../lib/paths";
import {
  clearLocalHistory,
  getFavorites,
  getRecentTools,
  toggleFavorite,
} from "../lib/preferences";

export function HomePage() {
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFavorites(getFavorites());
    setRecentIds(getRecentTools());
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

  const searchResults = useMemo(
    () => (query.trim() ? filterTools(query, "all") : []),
    [query],
  );
  const featured = useMemo(() => getFeaturedTools(), []);
  const savedTools = useMemo(() => {
    const merged = Array.from(new Set([...favorites, ...recentIds]));
    return merged
      .map((id) => getToolById(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t && t.status === "ready"));
  }, [favorites, recentIds]);

  function onToggleFav(toolId: string) {
    setFavorites(toggleFavorite(toolId));
  }

  function onClearHistory() {
    clearLocalHistory();
    setFavorites([]);
    setRecentIds([]);
  }

  const readyCount = TOOLS.filter((t) => t.status === "ready").length;

  return (
    <Layout current="home">
      <section className="hero" aria-labelledby="hero-title">
        <p className="tag">PRIVACY-FIRST BROWSER TOOLKIT</p>
        <h1 id="hero-title">Fast browser tools. Zero uploads.</h1>
        <p className="subtitle">
          Practical utilities for PDFs, images, text, data, and privacy —
          powered by reusable MIT-licensed TypeScript libraries that run
          directly inside your tab.
        </p>

        <div className="home-search-wrap">
          <div className="search-box search-box-lg">
            <Icon name="search" size={18} className="search-icon" />
            <label className="skip-link" htmlFor="tool-search">
              Search tools
            </label>
            <input
              id="tool-search"
              ref={searchRef}
              type="search"
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              placeholder="Search tools (e.g. pdf, json, resize, metadata — press /)"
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
                Clear
              </button>
            )}
          </div>
          {query.trim() && (
            <div className="search-results-panel" role="status">
              {searchResults.length === 0 ? (
                <p className="muted-text">
                  No matching tools found for &ldquo;{query}&rdquo;. Try{" "}
                  <a href={appUrl("/tools/")}>browsing all {readyCount} tools</a>.
                </p>
              ) : (
                <>
                  <p className="muted-text">
                    {searchResults.length}{" "}
                    {searchResults.length === 1 ? "tool found" : "tools found"}
                  </p>
                  <div className="tool-grid mt-3">
                    {searchResults.map((tool) => (
                      <ToolCard
                        key={tool.id}
                        tool={tool}
                        showFavorite
                        favorited={favorites.includes(tool.id)}
                        onToggleFavorite={onToggleFav}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="hero-actions">
          <a className="btn btn-primary" href={appUrl("/tools/")}>
            View all {readyCount} tools <Icon name="arrowRight" size={16} />
          </a>
          <a className="btn" href={appUrl("/libraries/")}>
            <Icon name="library" size={16} /> Open-source libraries
          </a>
        </div>
        <ul className="trust-list">
          <li>25 core tools enforce connect-src &apos;none&apos;; OCR fetches same-origin assets only</li>
          <li>No sign-in, ads, uploads, or persistent draft storage</li>
          <li>Standalone MIT-licensed TypeScript libraries</li>
        </ul>
      </section>

      {savedTools.length > 0 && (
        <section className="home-section" aria-labelledby="saved-title">
          <div className="section-heading">
            <h2 id="saved-title">Favorites &amp; recent tools</h2>
            <button type="button" onClick={onClearHistory}>
              Clear local history
            </button>
          </div>
          <div className="tool-grid">
            {savedTools.map((tool) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                showFavorite
                favorited={favorites.includes(tool.id)}
                onToggleFavorite={onToggleFav}
              />
            ))}
          </div>
        </section>
      )}

      <section className="home-section" aria-labelledby="categories-title">
        <div className="section-heading">
          <h2 id="categories-title">Browse by category</h2>
          <a className="text-link" href={appUrl("/tools/")}>
            All tools <Icon name="arrowRight" size={16} />
          </a>
        </div>
        <div className="category-grid">
          {CATEGORIES.map((cat) => {
            const count = getToolsByCategory(cat.id).length;
            return (
              <a
                key={cat.id}
                className="category-card"
                href={appUrl(cat.href)}
              >
                <div className="category-card-top">
                  <span className="mega-icon">
                    <Icon name={cat.icon} size={20} />
                  </span>
                  <span className="badge badge-neutral">
                    {count} {count === 1 ? "tool" : "tools"}
                  </span>
                </div>
                <h3>{cat.name}</h3>
                <p>{cat.description}</p>
              </a>
            );
          })}
        </div>
      </section>

      <section className="home-section" aria-labelledby="featured-title">
        <div className="section-heading">
          <h2 id="featured-title">Featured tools</h2>
          <a className="btn" href={appUrl("/tools/")}>
            View all {readyCount} tools <Icon name="arrowRight" size={16} />
          </a>
        </div>
        <div className="tool-grid">
          {featured.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              showFavorite
              favorited={favorites.includes(tool.id)}
              onToggleFavorite={onToggleFav}
            />
          ))}
        </div>
      </section>

      <section className="home-section" aria-labelledby="libraries-title">
        <div className="section-heading">
          <h2 id="libraries-title">Built on open-source libraries</h2>
          <a className="text-link" href={appUrl("/libraries/")}>
            Explore all {LIBRARIES.length} libraries{" "}
            <Icon name="arrowRight" size={16} />
          </a>
        </div>
        <p className="subtitle">
          Core processing lives in standalone, strictly typed TypeScript
          packages — cleanly separated from the UI so developers can inspect,
          test, and reuse them independently.
        </p>
        <div className="lib-pill-row mt-4">
          {LIBRARIES.map((lib) => (
            <a
              key={lib.id}
              className="lib-pill"
              href={appUrl(`/libraries/#${lib.id}`)}
            >
              <strong>{lib.name}</strong>
              <span>v{lib.version} · {lib.deps}</span>
            </a>
          ))}
        </div>
      </section>
    </Layout>
  );
}
