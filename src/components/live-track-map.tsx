"use client";

import { useMemo } from "react";

import type { LivePosition } from "@/domain";
import { pointAtProgress, type CircuitMap } from "@/lib/circuit-map";

interface LiveTrackMapProps {
  track: CircuitMap | null;
  positions: LivePosition[];
  connected: boolean;
}

export function LiveTrackMap({ track, positions, connected }: LiveTrackMapProps) {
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
        <p className="font-medium">Tracciato non disponibile per questo circuito</p>
        <p className="text-sm mt-1">I dati di posizione sono comunque visibili nella classifica sotto.</p>
      </div>
    );
  }

  return (
    <figure className="relative" aria-labelledby="track-map-title">
      <figcaption id="track-map-title" className="sr-only">
        Mappa del tracciato con posizioni stimate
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
          aria-label={connected ? "Mappa live del tracciato con posizioni stimate" : "Mappa del tracciato (dati non live)"}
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
                {car.inPit && " · Pit"}
                {car.retired && " · Ritirato"}
                {car.stopped && " · Stop"}
              </title>
            </g>
          ))}
        </svg>

        <div className="absolute bottom-2 right-2 flex gap-1">
          <span
            className="bg-surface/90 backdrop-blur text-muted px-2 py-1 rounded text-[10px] font-mono tabular-nums"
            aria-live="polite"
          >
            {positions.length} piloti
          </span>
        </div>
      </div>

      <p className="mt-2 text-muted text-xs text-center">
        Posizioni stimate dal timing ufficiale, non coordinate GPS.{" "}
        <span className="font-semibold">La classifica è la fonte autorevole.</span>
      </p>
    </figure>
  );
}