import { Capacitor } from "@capacitor/core";

const SEARCH_HISTORY_KEY = "ayokah_recent_searches_v1";
const MAX_SEARCH_HISTORY = 5;

function normalizeSearchHistory(entries: unknown[]): string[] {
  const history: string[] = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    if (typeof entry !== "string") continue;
    const query = entry.trim();
    const normalized = query.toLowerCase();
    if (!query || seen.has(normalized)) continue;
    seen.add(normalized);
    history.push(query);
    if (history.length === MAX_SEARCH_HISTORY) break;
  }

  return history;
}

function parseSearchHistory(value: string | null): string[] {
  if (value === null) return [];

  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error("Stored search history has an invalid format.");
  }

  return normalizeSearchHistory(parsed);
}

export function addSearchHistoryEntry(
  history: string[],
  query: string,
): string[] {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return normalizeSearchHistory(history);
  return normalizeSearchHistory([trimmedQuery, ...history]);
}

export async function loadSearchHistory(): Promise<string[]> {
  if (Capacitor.isNativePlatform()) {
    const { Preferences } = await import("@capacitor/preferences");
    const { value } = await Preferences.get({ key: SEARCH_HISTORY_KEY });
    return parseSearchHistory(value);
  }

  if (typeof window === "undefined") {
    throw new Error("Search history can only be loaded on a device.");
  }

  return parseSearchHistory(window.localStorage.getItem(SEARCH_HISTORY_KEY));
}

export async function saveSearchHistory(history: string[]): Promise<void> {
  const value = JSON.stringify(normalizeSearchHistory(history));

  if (Capacitor.isNativePlatform()) {
    const { Preferences } = await import("@capacitor/preferences");
    await Preferences.set({ key: SEARCH_HISTORY_KEY, value });
    return;
  }

  if (typeof window === "undefined") {
    throw new Error("Search history can only be saved on a device.");
  }

  window.localStorage.setItem(SEARCH_HISTORY_KEY, value);
}
