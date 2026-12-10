import { FIRST_SEASON, parseEntityId } from "@/lib/route-params";

export type FavoriteKind = "driver" | "constructor";

export interface Favorite {
  kind: FavoriteKind;
  id: string;
  label: string;
  season: number;
  detail?: string;
}

export interface FavoritesSnapshot {
  favorites: readonly Favorite[];
  ready: boolean;
}

export const FAVORITES_STORAGE_KEY = "pitwall-favorites-v1";
export const LEGACY_FAVORITES_STORAGE_KEY = "pitwall-favorites";
export const MAX_FAVORITES = 50;

const EMPTY_FAVORITES: readonly Favorite[] = Object.freeze([]);
const SERVER_SNAPSHOT: FavoritesSnapshot = Object.freeze({
  favorites: EMPTY_FAVORITES,
  ready: false,
});
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedSnapshot: FavoritesSnapshot | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseFavorite(value: unknown): Favorite | null {
  if (!isRecord(value)) {
    return null;
  }

  const kind = value.kind;
  if (kind !== "driver" && kind !== "constructor") {
    return null;
  }

  const id = typeof value.id === "string" ? parseEntityId(value.id) : null;
  const label = typeof value.label === "string" ? value.label.trim() : "";
  const season = value.season;
  if (
    id === null ||
    label === "" ||
    typeof season !== "number" ||
    !Number.isInteger(season) ||
    season < FIRST_SEASON
  ) {
    return null;
  }

  const detail =
    typeof value.detail === "string" && value.detail.trim() !== ""
      ? value.detail.trim()
      : undefined;

  return {
    kind,
    id,
    label,
    season,
    ...(detail === undefined ? {} : { detail }),
  };
}

export function parseFavorites(value: unknown): Favorite[] {
  const items = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.items)
      ? value.items
      : [];

  const seen = new Set<string>();
  const favorites: Favorite[] = [];

  for (const item of items) {
    const favorite = parseFavorite(item);
    if (favorite === null) {
      continue;
    }

    const key = favoriteKey(favorite.kind, favorite.id);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    favorites.push(favorite);
    if (favorites.length >= MAX_FAVORITES) {
      break;
    }
  }

  return favorites;
}

export function favoriteKey(kind: FavoriteKind, id: string): string {
  return `${kind}:${id}`;
}

export function isFavoriteInList(
  favorites: readonly Favorite[],
  kind: FavoriteKind,
  id: string,
): boolean {
  const key = favoriteKey(kind, id);
  return favorites.some(
    (favorite) => favoriteKey(favorite.kind, favorite.id) === key,
  );
}

export function toggleFavoriteInList(
  favorites: readonly Favorite[],
  favorite: Favorite,
): Favorite[] {
  const key = favoriteKey(favorite.kind, favorite.id);
  const withoutCurrent = favorites.filter(
    (entry) => favoriteKey(entry.kind, entry.id) !== key,
  );

  if (withoutCurrent.length !== favorites.length) {
    return withoutCurrent;
  }

  return [favorite, ...withoutCurrent].slice(0, MAX_FAVORITES);
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(storage: Storage): string | null {
  return (
    storage.getItem(FAVORITES_STORAGE_KEY) ??
    storage.getItem(LEGACY_FAVORITES_STORAGE_KEY)
  );
}

export function readFavorites(
  storage: Pick<Storage, "getItem"> | null,
): Favorite[] {
  if (storage === null) {
    return [];
  }

  try {
    const raw = readRaw(storage as Storage);
    return raw === null ? [] : parseFavorites(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeFavorites(
  storage: Pick<Storage, "setItem" | "removeItem"> | null,
  favorites: readonly Favorite[],
): void {
  if (storage === null) {
    return;
  }

  try {
    storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    storage.removeItem(LEGACY_FAVORITES_STORAGE_KEY);
  } catch {
    // Ignore quota and privacy-mode errors: favorites stay in memory.
  }
}

export function getFavoritesSnapshot(): FavoritesSnapshot {
  const storage = getStorage();
  if (storage === null) {
    return SERVER_SNAPSHOT;
  }

  const raw = readRaw(storage);
  if (cachedSnapshot !== null && cachedRaw === raw) {
    return cachedSnapshot;
  }

  cachedRaw = raw;
  cachedSnapshot = {
    favorites: readFavorites(storage),
    ready: true,
  };
  return cachedSnapshot;
}

export function getServerFavoritesSnapshot(): FavoritesSnapshot {
  return SERVER_SNAPSHOT;
}

export function subscribeFavorites(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  function handleStorage(event: StorageEvent) {
    if (
      event.key === null ||
      event.key === FAVORITES_STORAGE_KEY ||
      event.key === LEGACY_FAVORITES_STORAGE_KEY
    ) {
      listener();
    }
  }

  listeners.add(listener);
  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function toggleStoredFavorite(favorite: Favorite): readonly Favorite[] {
  const next = toggleFavoriteInList(
    getFavoritesSnapshot().favorites,
    favorite,
  );
  const storage = getStorage();

  writeFavorites(storage, next);
  if (storage !== null) {
    cachedRaw = readRaw(storage);
  }
  cachedSnapshot = { favorites: next, ready: true };

  for (const listener of listeners) {
    listener();
  }

  return next;
}
