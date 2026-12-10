"use client";

import { FavoriteButton } from "./favorite-button";

import type { Constructor } from "@/domain";

interface ConstructorFavoriteButtonProps {
  constructor: Constructor;
  season: number;
}

export function ConstructorFavoriteButton({
  constructor,
  season,
}: ConstructorFavoriteButtonProps) {
  return (
    <FavoriteButton
      favorite={{
        kind: "constructor",
        id: constructor.id,
        label: constructor.name,
        season,
      }}
    />
  );
}