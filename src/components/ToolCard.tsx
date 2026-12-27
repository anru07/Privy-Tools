import { useEffect, useState } from "react";
import { getCategory, type ToolDefinition } from "../data/tools";
import { appUrl } from "../lib/paths";
import {
  clearLocalHistory,
  getFavorites,
  isHistoryEnabled,
  recordRecentTool,
  setHistoryEnabled,
  toggleFavorite,
} from "../lib/preferences";
import { Icon } from "./Icons";

export function ToolCard({
  tool,
  showFavorite = false,
  favorited = false,
  onToggleFavorite,
  headingLevel = "h3",
}: {
  tool: ToolDefinition;
  showFavorite?: boolean;
  favorited?: boolean;
  onToggleFavorite?: (toolId: string) => void;
  headingLevel?: "h2" | "h3";
}) {
  const category = getCategory(tool.category);
  const Heading = headingLevel;
  return (
    <article className="tool-card">
      <div className="tool-card-top">
        <span className="category-label">
          <Icon name={tool.icon} size={15} /> {category.shortName}
        </span>
        {showFavorite && onToggleFavorite ? (
          <button
            type="button"
            className={favorited ? "fav-btn active" : "fav-btn"}
            aria-pressed={favorited}
            aria-label={
              favorited
                ? `Saved ${tool.name} — remove from favorites`
                : `Save ${tool.name} to favorites`
            }
            onClick={() => onToggleFavorite(tool.id)}
          >
            <Icon name="star" size={15} />
            <span>{favorited ? "Saved" : "Save"}</span>
          </button>
        ) : (
          <span className="badge badge-ready">Ready</span>
        )}
      </div>
      <Heading>{tool.name}</Heading>
      <p>{tool.shortDescription}</p>
      <div className="tool-card-footer">
        <span className="lib-tag">{tool.library}</span>
        <a className="btn btn-primary" href={appUrl(tool.href)}>
          Open tool
        </a>
      </div>
    </article>
  );
}

export function ToolMetaBar({ toolId }: { toolId: string }) {
  const [favorited, setFavorited] = useState(false);
  const [remember, setRemember] = useState(false);

  useEffect(() => {
    setFavorited(getFavorites().includes(toolId));
    const enabled = isHistoryEnabled();
    setRemember(enabled);
    if (enabled) recordRecentTool(toolId);
  }, [toolId]);

  function onFav() {
    const next = toggleFavorite(toolId);
    setFavorited(next.includes(toolId));
  }

  function onToggleHistory(next: boolean) {
    setHistoryEnabled(next);
    setRemember(next);
    if (next) recordRecentTool(toolId);
  }

  function onClear() {
    clearLocalHistory();
    setFavorited(false);
    setRemember(false);
  }

  return (
    <div className="tool-meta-bar">
      <button
        type="button"
        className={favorited ? "fav-btn active" : "fav-btn"}
        aria-pressed={favorited}
        onClick={onFav}
      >
        <Icon name="star" size={15} />
        <span>{favorited ? "Saved to favorites" : "Save to favorites"}</span>
      </button>
      <label className="inline-checkbox">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => onToggleHistory(e.currentTarget.checked)}
        />
        <span>Remember recent tools locally</span>
      </label>
      {(favorited || remember) && (
        <button type="button" onClick={onClear}>
          Clear local history
        </button>
      )}
    </div>
  );
}
