"use client";

import { FavoriteButton } from "./favorite-button";

import type { Driver } from "@/domain";

interface DriverFavoriteButtonProps {
  driver: Driver;
  season: number;
  constructorName: string;
}

export function DriverFavoriteButton({
  driver,
  season,
  constructorName,
}: DriverFavoriteButtonProps) {
  return (
    <FavoriteButton
      favorite={{
        kind: "driver",
        id: driver.id,
        label: `${driver.firstName} ${driver.lastName}`,
        season,
        detail: constructorName,
      }}
    />
  );
}