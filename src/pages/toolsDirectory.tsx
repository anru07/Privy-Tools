import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icons";
import { Layout } from "../components/Layout";
import { ToolCard } from "../components/ToolCard";
import {
  CATEGORIES,
  filterTools,
  getCategory,
  type CategoryId,
} from "../data/tools";
import { appUrl } from "../lib/paths";
import {
  clearLocalHistory,
  getFavorites,
  hasSavedPreferences,
  toggleFavorite,
} from "../lib/preferences";

interface ToolsDirectoryPageProps {
  initialCategory?: CategoryId | "all";
}

export function ToolsDirectoryPage({
  initialCategory = "all",
}: ToolsDirectoryPageProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">(initialCategory);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [savedExists, setSavedExists] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFavorites(getFavorites());
    setSavedExists(hasSavedPreferences());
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

  const activeCategoryDef =
    category === "all" ? undefined : getCategory(category);

  function onToggleFav(toolId: string) {
    const next = toggleFavorite(toolId);
    setFavorites(next);
    setSavedExists(hasSavedPreferences());
  }

  function onClearLocal() {
    clearLocalHistory();
    setFavorites([]);
    setSavedExists(false);
  }

  return (
    <Layout current="tools">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <a href={appUrl("/")}>Home</a>
        <span aria-hidden="true">/</span>
        {activeCategoryDef ? (
          <>
            <a href={appUrl("/tools/")}>All tools</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{activeCategoryDef.name}</span>
          </>
        ) : (
          <span aria-current="page">All tools</span>
        )}
      </nav>

      <p className="tag">
        {activeCategoryDef ? activeCategoryDef.name.toUpperCase() : "TOOL DIRECTORY"}
      </p>
      <h1>{activeCategoryDef ? activeCategoryDef.name : "All Privy Tools"}</h1>
      <p className="subtitle">
        {activeCategoryDef
          ? activeCategoryDef.description
          : "Search and filter every verified local browser tool. Zero uploads, zero sign-in, strict CSP."}
      </p>

      <div className="directory-controls mt-4">
        <div className="search-box">
          <Icon name="search" size={18} className="search-icon" />
          <label className="skip-link" htmlFor="directory-search">
            Search tools
          </label>
          <input
            id="directory-search"
            ref={searchRef}
            type="search"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            placeholder="Filter by name, format, or keyword (press /)"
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

        <div
          className="chip-row"
          role="group"
          aria-label="Filter tools by category"
        >
          <button
            type="button"
            className="chip"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="chip"
              aria-pressed={category === cat.id}
              onClick={() => setCategory(cat.id)}
            >
              {cat.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="section-heading">
        <span className="muted-text" role="status">
          {filtered.length}{" "}
          {filtered.length === 1 ? "tool available" : "tools available"}
        </span>
        {savedExists && (
          <button type="button" onClick={onClearLocal}>
            Clear local history
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h2>
            {category === "document" && !query
              ? "Document tools are on the way"
              : "No matching tools found"}
          </h2>
          <p className="muted-text">
            {category === "document" && !query
              ? "PDF text extraction and carefully verified local document tools are scheduled in the next expansion milestones. We never list unfinished tools as active."
              : "Try another keyword or reset the category filter to browse all ready tools."}
          </p>
          <div className="hero-actions center-actions">
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
                searchRef.current?.focus();
              }}
            >
              Show all tools
            </button>
            <a className="btn" href={appUrl("/tools/pdf/")}>
              Browse PDF Tools
            </a>
          </div>
        </div>
      ) : (
        <div className="tool-grid">
          {filtered.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              showFavorite
              favorited={favorites.includes(tool.id)}
              onToggleFavorite={onToggleFav}
              headingLevel="h2"
            />
          ))}
        </div>
      )}
    </Layout>
  );
}
