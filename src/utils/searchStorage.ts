import { FilterState } from "@/types";

const RECENT_KEY = "cead:search:recent";
const SAVED_FILTERS_KEY = "cead:search:saved-filters";
const MAX_RECENT = 8;

export interface SavedFilterPreset {
  id: string;
  name: string;
  filters: FilterState;
  createdAt: string;
}

const isBrowser =
  typeof window !== "undefined" &&
  typeof window.localStorage !== "undefined";

const safeParse = <T>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `preset-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const readRecentSearches = (): string[] => {
  if (!isBrowser) return [];
  const stored = safeParse<string[]>(localStorage.getItem(RECENT_KEY), []);
  return stored.filter((item) => typeof item === "string" && item.trim().length > 0);
};

export const addRecentSearch = (term: string, max = MAX_RECENT): string[] => {
  if (!isBrowser) return [];
  const cleaned = term.trim();
  if (!cleaned) return readRecentSearches();
  const current = readRecentSearches().filter((item) => item !== cleaned);
  const next = [cleaned, ...current].slice(0, max);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  return next;
};

export const clearRecentSearches = () => {
  if (!isBrowser) return;
  localStorage.removeItem(RECENT_KEY);
};

export const readSavedFilters = (): SavedFilterPreset[] => {
  if (!isBrowser) return [];
  const stored = safeParse<SavedFilterPreset[]>(localStorage.getItem(SAVED_FILTERS_KEY), []);
  return stored.filter(
    (item) =>
      item &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      item.filters,
  );
};

export const saveFilters = (name: string, filters: FilterState): SavedFilterPreset[] => {
  if (!isBrowser) return [];
  const next: SavedFilterPreset = {
    id: createId(),
    name,
    filters,
    createdAt: new Date().toISOString(),
  };
  const updated = [next, ...readSavedFilters()].slice(0, 12);
  localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(updated));
  return updated;
};

export const removeSavedFilter = (id: string): SavedFilterPreset[] => {
  if (!isBrowser) return [];
  const updated = readSavedFilters().filter((preset) => preset.id !== id);
  localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(updated));
  return updated;
};

export const updateSavedFilters = (presets: SavedFilterPreset[]) => {
  if (!isBrowser) return;
  localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(presets));
};
