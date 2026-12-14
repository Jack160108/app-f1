import type { CircuitMap } from "@/lib/circuit-map";

interface CircuitTrackMapProps {
  name: string;
  map: CircuitMap | null;
  ariaLabel: string;
  caption: string;
  unavailableTitle: string;
  unavailableDescription: string;
}

export function CircuitTrackMap({
  name,
  map,
  ariaLabel,
  caption,
  unavailableTitle,
  unavailableDescription,
}: CircuitTrackMapProps) {
  if (!map) {
    return (
      <figure className="bg-surface-muted/40 rounded-2xl p-8 text-center">
        <figcaption className="sr-only">{caption}</figcaption>
        <p className="text-muted text-sm">{unavailableTitle}</p>
        <p className="text-subtle mt-1 text-xs">{unavailableDescription}</p>
      </figure>
    );
  }

  return (
    <figure className="bg-surface-muted/40 overflow-hidden rounded-2xl">
      <figcaption className="sr-only">{caption}</figcaption>
      <svg
        viewBox={map.viewBox}
        role="img"
        aria-label={ariaLabel}
        className="text-accent h-64 w-full p-6"
      >
        <title>{name}</title>
        <path
          d={map.path}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle
          cx={map.startPoint.x}
          cy={map.startPoint.y}
          r="5"
          fill="currentColor"
        />
      </svg>
    </figure>
  );
}
