import { z } from "zod";

import f1Circuits from "@/data/f1-circuits.json";

const geoJsonFeatureSchema = z.object({
  type: z.literal("Feature"),
  properties: z.object({
    id: z.string(),
    Location: z.string(),
    Name: z.string(),
    length: z.number().optional(),
    opened: z.number().optional(),
    firstgp: z.number().optional(),
    altitude: z.number().optional(),
  }),
  geometry: z.object({
    type: z.literal("LineString"),
    coordinates: z.array(z.tuple([z.number(), z.number()])).min(2),
  }),
});

const geoJsonSchema = z.object({
  type: z.literal("FeatureCollection"),
  features: z.array(geoJsonFeatureSchema),
});

interface CircuitMap {
  viewBox: string;
  path: string;
  points: Array<{ x: number; y: number }>;
  totalLength: number;
  startPoint: { x: number; y: number };
  name: string;
  location: string;
  lengthMeters: number | null;
  opened: number | null;
  firstGrandPrix: number | null;
  altitude: number | null;
}

interface CircuitMapCache {
  byLocation: Map<string, CircuitMap>;
  byName: Map<string, CircuitMap>;
}

let circuitCache: CircuitMapCache | null = null;

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function projectCoordinates(
  coordinates: Array<[number, number]>,
): Array<{ x: number; y: number }> {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const [lon, lat] of coordinates) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  const width = maxLon - minLon;
  const height = maxLat - minLat;
  const scale = Math.min(500 / width, 500 / height) * 0.9;
  const centerLon = (minLon + maxLon) / 2;
  const centerLat = (minLat + maxLat) / 2;

  return coordinates.map(([lon, lat]) => ({
    x: 250 + (lon - centerLon) * scale,
    y: 250 - (lat - centerLat) * scale,
  }));
}

function buildPath(points: Array<{ x: number; y: number }>): string {
  if (points.length < 2) return "";
  const segments = points.map((p, i) =>
    i === 0 ? `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}` : `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`,
  );
  return `${segments.join(" ")} Z`;
}

function computeCumulativeLengths(
  points: Array<{ x: number; y: number }>,
): number[] {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    lengths.push(lengths[i - 1] + Math.hypot(dx, dy));
  }
  return lengths;
}

function buildCircuitCache(): CircuitMapCache {
  const byLocation = new Map<string, CircuitMap>();
  const byName = new Map<string, CircuitMap>();

  const parsed = geoJsonSchema.safeParse(f1Circuits);
  if (!parsed.success) {
    console.error("Failed to parse f1-circuits.json", parsed.error);
    return { byLocation, byName };
  }

  for (const feature of parsed.data.features) {
    const points = projectCoordinates(feature.geometry.coordinates);
    const path = buildPath(points);
    const cumulative = computeCumulativeLengths(points);
    const totalLength = cumulative[cumulative.length - 1] ?? 0;

    const circuitMap: CircuitMap = {
      viewBox: "0 0 500 500",
      path,
      points,
      totalLength,
      startPoint: points[0],
      name: feature.properties.Name,
      location: feature.properties.Location,
      lengthMeters: feature.properties.length ?? null,
      opened: feature.properties.opened ?? null,
      firstGrandPrix: feature.properties.firstgp ?? null,
      altitude: feature.properties.altitude ?? null,
    };

    const locKey = normalize(feature.properties.Location);
    const nameKey = normalize(feature.properties.Name);

    if (!byLocation.has(locKey)) {
      byLocation.set(locKey, circuitMap);
    }
    if (!byName.has(nameKey)) {
      byName.set(nameKey, circuitMap);
    }
  }

  return { byLocation, byName };
}

function getCircuitCache(): CircuitMapCache {
  if (!circuitCache) {
    circuitCache = buildCircuitCache();
  }
  return circuitCache;
}

export function getCircuitMap(shortName: string | null): CircuitMap | null {
  if (!shortName) return null;
  const cache = getCircuitCache();
  const norm = normalize(shortName);

  return cache.byLocation.get(norm) ?? cache.byName.get(norm) ?? null;
}

export function pointAtProgress(
  map: CircuitMap,
  progress: number,
): { x: number; y: number } | null {
  if (progress < 0 || progress > 1 || map.points.length < 2 || map.totalLength <= 0) {
    return null;
  }

  const targetLength = map.totalLength * progress;
  const cumulative = computeCumulativeLengths(map.points);

  let i = 0;
  while (i < cumulative.length - 1 && cumulative[i + 1] < targetLength) {
    i++;
  }

  if (i >= map.points.length - 1) {
    return map.points[map.points.length - 1];
  }

  const segStart = cumulative[i];
  const segEnd = cumulative[i + 1];
  const segLength = segEnd - segStart;
  if (segLength <= 0) return map.points[i];

  const t = (targetLength - segStart) / segLength;
  const p1 = map.points[i];
  const p2 = map.points[i + 1];

  return {
    x: p1.x + (p2.x - p1.x) * t,
    y: p1.y + (p2.y - p1.y) * t,
  };
}

export type { CircuitMap };