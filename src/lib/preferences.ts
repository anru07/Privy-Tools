/**
 * Opt-in local storage for non-sensitive tool IDs only (favorites & recent tools).
 * Never writes anything to localStorage unless the user explicitly interacts with
 * the favorite button or enables history recording. Zero user content is ever stored.
 */

const FAVORITES_KEY = "privy-tools:favorites";
const RECENT_KEY = "privy-tools:recent";
const HISTORY_ENABLED_KEY = "privy-tools:history-enabled";
const MAX_RECENT = 6;

function readIds(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function writeIds(key: string, ids: string[]): void {
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(ids));
    }
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

export function getFavorites(): string[] {
  if (typeof window === "undefined") return [];
  return readIds(FAVORITES_KEY);
}

export function toggleFavorite(toolId: string): string[] {
  const current = getFavorites();
  const next = current.includes(toolId)
    ? current.filter((id) => id !== toolId)
    : [toolId, ...current].slice(0, 30);
  writeIds(FAVORITES_KEY, next);
  return next;
}

export function isHistoryEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(HISTORY_ENABLED_KEY) === "1";
  } catch {
    return false;
  }
}

export function setHistoryEnabled(enabled: boolean): void {
  try {
    if (enabled) {
      window.localStorage.setItem(HISTORY_ENABLED_KEY, "1");
    } else {
      window.localStorage.removeItem(HISTORY_ENABLED_KEY);
      window.localStorage.removeItem(RECENT_KEY);
    }
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function getRecentTools(): string[] {
  if (typeof window === "undefined") return [];
  return readIds(RECENT_KEY);
}

export function recordRecentTool(toolId: string): void {
  if (!isHistoryEnabled()) return;
  const current = getRecentTools().filter((id) => id !== toolId);
  writeIds(RECENT_KEY, [toolId, ...current].slice(0, MAX_RECENT));
}

export function clearLocalHistory(): void {
  try {
    window.localStorage.removeItem(FAVORITES_KEY);
    window.localStorage.removeItem(RECENT_KEY);
    window.localStorage.removeItem(HISTORY_ENABLED_KEY);
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function hasSavedPreferences(): boolean {
  return (
    getFavorites().length > 0 ||
    getRecentTools().length > 0 ||
    isHistoryEnabled()
  );
}
