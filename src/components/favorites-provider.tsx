"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  getFavoritesSnapshot,
  getServerFavoritesSnapshot,
  isFavoriteInList,
  subscribeFavorites,
  toggleStoredFavorite,
  type Favorite,
  type FavoriteKind,
} from "@/lib/favorites";

interface FavoritesContextValue {
  favorites: readonly Favorite[];
  ready: boolean;
  isFavorite: (kind: FavoriteKind, id: string) => boolean;
  toggle: (favorite: Favorite) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

const EMPTY_CONTEXT: FavoritesContextValue = {
  favorites: [],
  ready: false,
  isFavorite: () => false,
  toggle: () => {},
};

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeFavorites,
    getFavoritesSnapshot,
    getServerFavoritesSnapshot,
  );

  const toggle = useCallback((favorite: Favorite) => {
    toggleStoredFavorite(favorite);
  }, []);

  const value = useMemo<FavoritesContextValue>(
    () => ({
      favorites: snapshot.favorites,
      ready: snapshot.ready,
      isFavorite: (kind, id) =>
        isFavoriteInList(snapshot.favorites, kind, id),
      toggle,
    }),
    [snapshot, toggle],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  return useContext(FavoritesContext) ?? EMPTY_CONTEXT;
}
