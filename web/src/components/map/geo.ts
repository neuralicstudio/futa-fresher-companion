// Pure geographic helpers for projecting FUTA campus WGS84 coordinates into a
// true-aspect-ratio 2D canvas and computing distances / compass headings.

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
}

export interface GeoBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  centerLat: number;
  centerLng: number;
  metersPerDegLat: number;
  metersPerDegLng: number;
  worldWidth: number;
  worldHeight: number;
  scalePxPerMeter: number;
}

const EARTH_RADIUS_M = 6_371_000;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/** Great-circle Haversine distance in meters between two WGS84 points. */
export function distanceMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = (b.lat - a.lat) * DEG_TO_RAD;
  const dLng = (b.lng - a.lng) * DEG_TO_RAD;
  const lat1 = a.lat * DEG_TO_RAD;
  const lat2 = b.lat * DEG_TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Initial compass bearing (0 = North, 90 = East, 180 = South, 270 = West). */
export function bearingDegrees(from: GeoPoint, to: GeoPoint): number {
  const lat1 = from.lat * DEG_TO_RAD;
  const lat2 = to.lat * DEG_TO_RAD;
  const dLng = (to.lng - from.lng) * DEG_TO_RAD;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * RAD_TO_DEG) + 360) % 360;
}

const COMPASS_8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export function compassLabel(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  return COMPASS_8[Math.round(normalized / 45) % 8];
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(1, Math.round(meters))} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatWalkTime(meters: number): string {
  const mins = Math.round(meters / 75);
  if (mins <= 1) return '1 min walk';
  return `${mins} min walk`;
}

/**
 * Compute a metric equirectangular projection frame covering all points with
 * equal X/Y scale (North = up, East = right, 1:1 meters).
 */
export function createGeoBounds(
  points: GeoPoint[],
  worldWidth = 1000,
  worldHeight = 860,
  padding = 90,
): GeoBounds {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;

  const metersPerDegLat = 110_574;
  const metersPerDegLng = 111_320 * Math.cos(centerLat * DEG_TO_RAD);

  const spanEastM = Math.max(50, (maxLng - minLng) * metersPerDegLng);
  const spanNorthM = Math.max(50, (maxLat - minLat) * metersPerDegLat);

  const availW = worldWidth - padding * 2;
  const availH = worldHeight - padding * 2;
  const scalePxPerMeter = Math.min(availW / spanEastM, availH / spanNorthM);

  return {
    minLat,
    maxLat,
    minLng,
    maxLng,
    centerLat,
    centerLng,
    metersPerDegLat,
    metersPerDegLng,
    worldWidth,
    worldHeight,
    scalePxPerMeter,
  };
}

export function projectPoint(point: GeoPoint, bounds: GeoBounds): ProjectedPoint {
  const eastM = (point.lng - bounds.centerLng) * bounds.metersPerDegLng;
  const northM = (point.lat - bounds.centerLat) * bounds.metersPerDegLat;
  return {
    x: bounds.worldWidth / 2 + eastM * bounds.scalePxPerMeter,
    y: bounds.worldHeight / 2 - northM * bounds.scalePxPerMeter,
  };
}

export interface RoutableNode extends GeoPoint {
  id: string;
  connectedIds: string[];
}

export interface PhotoRouteLeg {
  fromId: string;
  toId: string;
  distanceM: number;
  direction: string;
  bearingDeg: number;
  /** Plain-English turn cue for someone who does not read compass maps. */
  turnCue: string;
  turnArrow: string;
}

/**
 * Convert the change between two headings into a simple human instruction
 * ("Head straight", "Turn left", "Turn right", etc.).
 */
export function describeTurn(
  prevBearing: number | null,
  nextBearing: number,
): { cue: string; arrow: string } {
  if (prevBearing === null) {
    return { cue: 'Start walking this way', arrow: '↑' };
  }
  const delta = (((nextBearing - prevBearing) + 540) % 360) - 180;
  if (Math.abs(delta) <= 28) return { cue: 'Keep going straight', arrow: '↑' };
  if (delta > 28 && delta <= 75) return { cue: 'Keep slightly right', arrow: '↗' };
  if (delta > 75 && delta <= 135) return { cue: 'Turn right', arrow: '→' };
  if (delta < -28 && delta >= -75) return { cue: 'Keep slightly left', arrow: '↖' };
  if (delta < -75 && delta >= -135) return { cue: 'Turn left', arrow: '←' };
  return { cue: 'Turn around on the path', arrow: '↺' };
}

export interface PhotoRouteResult<T extends RoutableNode> {
  nodes: T[];
  legs: PhotoRouteLeg[];
  totalDistanceM: number;
}

/**
 * Compute the shortest walkable path between two geo-nodes over undirected
 * connectedIds edges weighted by real Haversine distance (Dijkstra).
 */
export function findPhotoRoute<T extends RoutableNode>(
  fromId: string,
  toId: string,
  places: T[],
): PhotoRouteResult<T> | null {
  const byId = new Map<string, T>();
  const adj = new Map<string, Set<string>>();

  for (const p of places) {
    byId.set(p.id, p);
    if (!adj.has(p.id)) adj.set(p.id, new Set());
    for (const target of p.connectedIds) {
      adj.get(p.id)!.add(target);
      if (!adj.has(target)) adj.set(target, new Set());
      adj.get(target)!.add(p.id);
    }
  }

  const start = byId.get(fromId);
  const goal = byId.get(toId);
  if (!start || !goal) return null;

  if (fromId === toId) {
    return { nodes: [start], legs: [], totalDistanceM: 0 };
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const unvisited = new Set<string>(byId.keys());

  for (const id of unvisited) {
    dist.set(id, id === fromId ? 0 : Infinity);
  }

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        current = id;
      }
    }

    if (current === null || best === Infinity) break;
    if (current === toId) break;

    unvisited.delete(current);
    const curNode = byId.get(current)!;

    for (const neighborId of adj.get(current) ?? []) {
      if (!unvisited.has(neighborId)) continue;
      const neighborNode = byId.get(neighborId);
      if (!neighborNode) continue;
      const alt = best + distanceMeters(curNode, neighborNode);
      if (alt < (dist.get(neighborId) ?? Infinity)) {
        dist.set(neighborId, alt);
        prev.set(neighborId, current);
      }
    }
  }

  if (!prev.has(toId)) return null;

  const nodes: T[] = [];
  let step: string | undefined = toId;
  while (step !== undefined) {
    const node = byId.get(step);
    if (!node) break;
    nodes.unshift(node);
    step = step === fromId ? undefined : prev.get(step);
  }

  const legs: PhotoRouteLeg[] = [];
  let totalDistanceM = 0;
  let prevBearing: number | null = null;
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const d = distanceMeters(a, b);
    const brg = bearingDegrees(a, b);
    const turn = describeTurn(prevBearing, brg);
    totalDistanceM += d;
    legs.push({
      fromId: a.id,
      toId: b.id,
      distanceM: d,
      direction: compassLabel(brg),
      bearingDeg: brg,
      turnCue: turn.cue,
      turnArrow: turn.arrow,
    });
    prevBearing = brg;
  }

  return { nodes, legs, totalDistanceM };
}

/**
 * Convert a sequence of projected points into a smooth SVG path using quadratic
 * Bezier midpoints so roads curve naturally instead of having sharp corners.
 */
export function smoothPathD(points: ProjectedPoint[]): string {
  if (points.length < 2) return '';
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }
  const parts: string[] = [`M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];
  for (let i = 1; i < points.length - 1; i++) {
    const midX = ((points[i].x + points[i + 1].x) / 2).toFixed(1);
    const midY = ((points[i].y + points[i + 1].y) / 2).toFixed(1);
    parts.push(`Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX} ${midY}`);
  }
  const last = points[points.length - 1];
  parts.push(`L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`);
  return parts.join(' ');
}
