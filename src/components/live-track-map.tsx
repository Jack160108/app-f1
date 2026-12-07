"use client";

import { useMemo } from "react";

import type { LivePosition } from "@/domain";
import { pointAtProgress, type CircuitMap } from "@/lib/circuit-map";

import { useI18n } from "./i18n-provider";

interface LiveTrackMapProps {
  track: CircuitMap | null;
  positions: LivePosition[];
  connected: boolean;
}

export function LiveTrackMap({ track, positions, connected }: LiveTrackMapProps) {
  const { t } = useI18n();
  const carPoints = useMemo(() => {
    if (!track) return [];
    return positions
      .map((pos) => {
        if (pos.trackProgress === null || pos.trackProgress === undefined) {
          return null;
        }
        const point = pointAtProgress(track, pos.trackProgress);
        if (!point) return null;
        return {
          x: point.x,
          y: point.y,
          code: pos.code ?? pos.driverNumber,
          teamColour: pos.teamColour,
          position: pos.position,
          inPit: pos.inPit,
          retired: pos.retired,
          stopped: pos.stopped,
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
  }, [track, positions]);

  if (!track) {
    return (
      <div
        className="border-line bg-surface-muted text-muted rounded-2xl border p-8 text-center"
        role="status"
        aria-live="polite"
      >
        <p className="font-medium">{t("map.unavailableTitle")}</p>
        <p className="text-sm mt-1">{t("map.unavailableDescription")}</p>
      </div>
    );
  }

  return (
    <figure className="relative" aria-labelledby="track-map-title">
      <figcaption id="track-map-title" className="sr-only">
        {t("map.caption")}
      </figcaption>
      <div
        className="bg-surface rounded-2xl border border-line overflow-hidden"
        style={{ width: "100%", aspectRatio: "1 / 1", maxHeight: "420px" }}
      >
        <svg
          viewBox={track.viewBox}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full"
          role="img"
          aria-label={connected ? t("map.ariaLive") : t("map.ariaStatic")}
        >
          <defs>
            <marker
              id="start-marker"
              markerWidth="10"
              markerHeight="10"
              refX="5"
              refY="5"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <circle cx="5" cy="5" r="5" fill="var(--accent)" />
            </marker>
          </defs>

          <path
            d={track.path}
            fill="none"
            stroke="var(--line-strong)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-opacity"
          />
          <path
            d={track.path}
            fill="none"
            stroke="var(--surface)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-opacity"
          />
          <circle
            cx={track.startPoint.x}
            cy={track.startPoint.y}
            r="6"
            fill="var(--accent)"
            stroke="var(--surface)"
            strokeWidth="2"
            aria-hidden="true"
          />

          {carPoints.map((car) => (
            <g
              key={car.code}
              transform={`translate(${car.x}, ${car.y})`}
              className="transition-transform duration-200"
              style={{
                filter: car.retired || car.stopped ? "grayscale(1)" : undefined,
                opacity: car.inPit ? 0.6 : 1,
              }}
            >
              <circle
                r="10"
                fill={`#${car.teamColour ?? "71717a"}`}
                stroke="var(--surface)"
                strokeWidth="2"
              />
              <text
                x="0"
                y="-14"
                textAnchor="middle"
                fontSize="9"
                fontWeight="bold"
                fill="var(--ink)"
                className="hidden sm:block"
                dominantBaseline="alphabetic"
              >
                {car.code}
              </text>
              <title>
                P{car.position} {car.code}
                {car.inPit && ` · ${t("map.pitTitle")}`}
                {car.retired && ` · ${t("map.retiredTitle")}`}
                {car.stopped && ` · ${t("map.stopTitle")}`}
              </title>
            </g>
          ))}
        </svg>

        <div className="absolute bottom-2 right-2 flex gap-1">
          <span
            className="bg-surface/90 backdrop-blur text-muted px-2 py-1 rounded text-[10px] font-mono tabular-nums"
            aria-live="polite"
          >
            {t("map.positionsCount", { count: positions.length })}
          </span>
        </div>
      </div>

      <p className="mt-2 text-muted text-xs text-center">
        {t("map.footnote")}{" "}
        <span className="font-semibold">{t("map.footnoteStrong")}</span>
      </p>
    </figure>
  );
}