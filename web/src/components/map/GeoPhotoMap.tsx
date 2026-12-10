import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Building } from '../../api/types';
import { createGeoBounds, distanceMeters, projectPoint, smoothPathD } from './geo';
import type { SabiGeoPlace } from './sabiPlaces';

interface GeoPhotoMapProps {
  places: SabiGeoPlace[];
  allPlaces: SabiGeoPlace[];
  selectedId: string;
  nearbyIds: Set<string>;
  routeNodeIds?: string[];
  routeSummary?: string | null;
  showWalkways?: boolean;
  userLocation?: { lat: number; lng: number } | null;
  locating?: boolean;
  liveWalkActive?: boolean;
  extraBuildings: Building[];
  onSelectPlace: (place: SabiGeoPlace) => void;
  onSelectExtraBuilding: (building: Building) => void;
  onLocateMe?: () => void;
  onToggleLiveWalk?: () => void;
}

const WORLD_W = 1000;
const WORLD_H = 860;
const MIN_ZOOM = 0.85;
const MAX_ZOOM = 4.2;

const MAIN_ROAD_CHAINS: string[][] = [
  ['main-gate', 'senate', 'simme', 'etf', 'lt-1'],
  ['main-gate', 'saat-student-affairs-way', 'saat', 'etf'],
  ['saat-student-affairs-way', 'old-set-2in1', 'sems', 'nearby-sems', 'slit-south'],
];

const WALKWAY_CHAINS: string[][] = [
  [
    'lt-1',
    'walkway-north-1k',
    'sls-3in1',
    'central-brick-walkway',
    'walkway-to-1k-fbn',
    'saat-annex',
    'gns-building',
    'junction-1k-3in1',
    'fbn-old-1k',
    'three-in-one',
    'new-1k-cap',
    'sps',
    'sbms',
  ],
  ['walkway-to-1k-fbn', 'nearby-saat-gns', 'slit-main', 'sems'],
  ['new-1k-cap', 'sps-sbms-way', 'sbms'],
  ['slit-main', 'slit-south'],
];

const CAMPUS_LAWNS = [
  { id: 'lawn-north', lat: 7.3022, lng: 5.1355, rx: 165, ry: 120 },
  { id: 'lawn-obakekere', lat: 7.2988, lng: 5.1332, rx: 210, ry: 135 },
  { id: 'lawn-west', lat: 7.2980, lng: 5.1315, rx: 120, ry: 130 },
  { id: 'lawn-east', lat: 7.2982, lng: 5.1356, rx: 140, ry: 130 },
];

const ROAD_LABELS = [
  { name: 'MAIN GATE ROAD', lat: 7.3021, lng: 5.1367, angle: -24 },
  { name: 'CENTRAL WALKWAY', lat: 7.3001, lng: 5.1342, angle: -82 },
  { name: 'SPS / SBMS WAY', lat: 7.2979, lng: 5.1314, angle: -78 },
  { name: 'SEMS – SLIT ROAD', lat: 7.2983, lng: 5.1354, angle: -18 },
];

const SHUTTLE_STOPS = [
  { id: 'main-gate', label: 'Shuttle ₦100', dx: 42, dy: 20 },
  { id: 'senate', label: 'Senate Stop ₦100', dx: 0, dy: -34 },
  { id: 'saat-student-affairs-way', label: 'SAAT Stop ₦100', dx: 44, dy: 6 },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export default function GeoPhotoMap({
  places,
  allPlaces,
  selectedId,
  nearbyIds,
  routeNodeIds = [],
  routeSummary = null,
  showWalkways = false,
  userLocation = null,
  locating = false,
  liveWalkActive = false,
  extraBuildings,
  onSelectPlace,
  onSelectExtraBuilding,
  onLocateMe,
  onToggleLiveWalk,
}: GeoPhotoMapProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRef = useRef(false);
  const userInteractedRef = useRef(false);
  const lastFramedRouteRef = useRef<string>('');
  const wasFilteredOffCanvasRef = useRef(false);
  const prevRouteKeyForFilterRef = useRef<string | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number; midX: number; midY: number } | null>(
    null,
  );
  const dragStartRef = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(
    null,
  );
  const suppressClickRef = useRef(false);

  const [stageSize, setStageSize] = useState({ width: 360, height: 360 });
  const [zoom, setZoom] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Project using ALL places so coordinates never jump when filtering categories
  const bounds = useMemo(
    () => createGeoBounds(allPlaces, WORLD_W, WORLD_H, 95),
    [allPlaces],
  );

  const projectedById = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const p of allPlaces) {
      map.set(p.id, projectPoint(p, bounds));
    }
    return map;
  }, [allPlaces, bounds]);

  const projectedExtra = useMemo(
    () => extraBuildings.map((building) => ({ building, pt: projectPoint(building, bounds) })),
    [bounds, extraBuildings],
  );

  // Measure viewport to fit the initial map cleanly
  const fitAll = useCallback(
    (size = stageSize) => {
      const fitZoom = clamp(Math.min(size.width / WORLD_W, size.height / WORLD_H), 0.3, 1.4);
      setZoom(fitZoom);
      setTranslate({
        x: (size.width - WORLD_W * fitZoom) / 2,
        y: (size.height - WORLD_H * fitZoom) / 2,
      });
    },
    [stageSize],
  );

  const framePoints = useCallback(
    (
      pts: { x: number; y: number }[],
      size: { width: number; height: number },
      maxZoom = 1.75,
    ) => {
      if (pts.length === 0 || size.width <= 0 || size.height <= 0) return;

      const minX = Math.min(...pts.map((p) => p.x));
      const maxX = Math.max(...pts.map((p) => p.x));
      const minY = Math.min(...pts.map((p) => p.y));
      const maxY = Math.max(...pts.map((p) => p.y));

      const spanX = Math.max(120, maxX - minX);
      const spanY = Math.max(120, maxY - minY);
      const topPad = 76;
      const bottomPad = 48;
      const sidePad = 56;
      const availW = Math.max(140, size.width - sidePad * 2);
      const availH = Math.max(120, size.height - topPad - bottomPad);
      const targetZoom = clamp(Math.min(availW / spanX, availH / spanY), 0.14, maxZoom);

      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const centerScreenY = topPad + availH / 2;
      setZoom(targetZoom);
      setTranslate({
        x: size.width / 2 - centerX * targetZoom,
        y: centerScreenY - centerY * targetZoom,
      });
    },
    [],
  );

  const frameRoute = useCallback(
    (ids: string[], size: { width: number; height: number }) => {
      const pts = ids
        .map((id) => projectedById.get(id))
        .filter((p): p is { x: number; y: number } => Boolean(p));
      if (pts.length < 2) return;
      framePoints(pts, size, 1.75);
    },
    [framePoints, projectedById],
  );

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const next = { width: rect.width, height: rect.height };
        setStageSize(next);
        if (!userInteractedRef.current) {
          if (routeNodeIds.length > 1) {
            frameRoute(routeNodeIds, next);
          } else {
            fitAll(next);
          }
        }
        return next;
      }
      return null;
    };
    measure();

    const observer = new ResizeObserver(() => {
      measure();
    });
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-frame when the planned route changes
  const routeKey = routeNodeIds.join(',');
  useEffect(() => {
    if (!routeKey || routeNodeIds.length < 2) {
      lastFramedRouteRef.current = '';
      return;
    }
    if (lastFramedRouteRef.current === routeKey) return;
    lastFramedRouteRef.current = routeKey;
    frameRoute(routeNodeIds, stageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey, stageSize.width, stageSize.height]);

  const placesKey = useMemo(() => places.map((p) => p.id).join(','), [places]);
  const extraKey = useMemo(
    () => extraBuildings.map((b) => b.id).join(','),
    [extraBuildings],
  );
  const hasOffCanvasExtra = useMemo(
    () =>
      projectedExtra.some(
        ({ pt }) => pt.x < 0 || pt.x > WORLD_W || pt.y < 0 || pt.y > WORLD_H,
      ),
    [projectedExtra],
  );
  const isFiltered = places.length < allPlaces.length;
  const shouldFrameFiltered =
    (places.length === 0 && extraBuildings.length > 0) ||
    (isFiltered && hasOffCanvasExtra);

  const visiblePts = useMemo(() => {
    const placePts = places
      .map((p) => projectedById.get(p.id))
      .filter((p): p is { x: number; y: number } => Boolean(p));
    return [...placePts, ...projectedExtra.map((item) => item.pt)];
  }, [places, projectedById, projectedExtra]);

  // Auto-frame off-canvas extraBuildings when actively filtering, and restore when cleared
  useEffect(() => {
    const routeChanged =
      prevRouteKeyForFilterRef.current !== null &&
      prevRouteKeyForFilterRef.current !== routeKey;
    prevRouteKeyForFilterRef.current = routeKey;

    if (shouldFrameFiltered) {
      if (routeChanged && routeNodeIds.length > 1 && places.length > 0) {
        return;
      }
      wasFilteredOffCanvasRef.current = true;
      framePoints(visiblePts, stageSize, 1.35);
      return;
    }

    if (wasFilteredOffCanvasRef.current) {
      wasFilteredOffCanvasRef.current = false;
      if (routeNodeIds.length > 1) {
        frameRoute(routeNodeIds, stageSize);
      } else {
        fitAll(stageSize);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesKey, extraKey, stageSize.width, stageSize.height]);

  const focusPlace = useCallback(
    (placeId: string, minTargetZoom?: number) => {
      const pt = projectedById.get(placeId);
      if (!pt) return;
      const targetZoom = minTargetZoom ? Math.max(zoom, minTargetZoom) : zoom;
      setZoom(targetZoom);
      setTranslate({
        x: stageSize.width / 2 - pt.x * targetZoom,
        y: stageSize.height / 2 - pt.y * targetZoom,
      });
    },
    [projectedById, stageSize.height, stageSize.width, zoom],
  );

  // Smoothly pan to center when selectedId changes without a new route framing
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (routeNodeIds.length > 1 && routeNodeIds.includes(selectedId)) {
      return;
    }
    const pt = projectedById.get(selectedId);
    if (!pt) return;
    setTranslate({
      x: stageSize.width / 2 - pt.x * zoom,
      y: stageSize.height / 2 - pt.y * zoom,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const routeStepById = useMemo(() => {
    const map = new Map<string, number>();
    routeNodeIds.forEach((id, idx) => map.set(id, idx + 1));
    return map;
  }, [routeNodeIds]);

  const mainRoadPaths = useMemo(
    () =>
      MAIN_ROAD_CHAINS.map((chain) =>
        smoothPathD(
          chain
            .map((id) => projectedById.get(id))
            .filter((p): p is { x: number; y: number } => Boolean(p)),
        ),
      ).filter(Boolean),
    [projectedById],
  );

  const walkwayPaths = useMemo(
    () =>
      WALKWAY_CHAINS.map((chain) =>
        smoothPathD(
          chain
            .map((id) => projectedById.get(id))
            .filter((p): p is { x: number; y: number } => Boolean(p)),
        ),
      ).filter(Boolean),
    [projectedById],
  );

  const routePathD = useMemo(() => {
    if (routeNodeIds.length < 2) return '';
    return smoothPathD(
      routeNodeIds
        .map((id) => projectedById.get(id))
        .filter((p): p is { x: number; y: number } => Boolean(p)),
    );
  }, [projectedById, routeNodeIds]);

  const shuttleStopBadges = useMemo(
    () =>
      SHUTTLE_STOPS.map((stop) => {
        const pt = projectedById.get(stop.id);
        return pt ? { ...stop, pt } : null;
      }).filter((s): s is { id: string; label: string; dx: number; dy: number; pt: { x: number; y: number } } =>
        Boolean(s),
      ),
    [projectedById],
  );

  const routeLegs = useMemo(() => {
    if (routeNodeIds.length < 2) return [];
    const byId = new Map(allPlaces.map((p) => [p.id, p]));
    const legs: { key: string; midX: number; midY: number; label: string }[] = [];
    for (let i = 0; i < routeNodeIds.length - 1; i++) {
      const a = byId.get(routeNodeIds[i]);
      const b = byId.get(routeNodeIds[i + 1]);
      const ptA = projectedById.get(routeNodeIds[i]);
      const ptB = projectedById.get(routeNodeIds[i + 1]);
      if (!a || !b || !ptA || !ptB) continue;
      legs.push({
        key: `${a.id}--${b.id}`,
        midX: (ptA.x + ptB.x) / 2,
        midY: (ptA.y + ptB.y) / 2,
        label: `${Math.round(distanceMeters(a, b))}m`,
      });
    }
    return legs;
  }, [allPlaces, projectedById, routeNodeIds]);

  const lawnPatches = useMemo(
    () =>
      CAMPUS_LAWNS.map((lawn) => ({
        ...lawn,
        pt: projectPoint(lawn, bounds),
      })),
    [bounds],
  );

  const roadLabels = useMemo(
    () =>
      ROAD_LABELS.map((r) => ({
        ...r,
        pt: projectPoint(r, bounds),
      })),
    [bounds],
  );

  const selectedPlace = useMemo(
    () => allPlaces.find((p) => p.id === selectedId) ?? places[0],
    [allPlaces, places, selectedId],
  );
  const selectedPt = selectedPlace ? projectedById.get(selectedPlace.id) : undefined;

  const zoomAround = useCallback(
    (nextZoomRaw: number, anchorX: number, anchorY: number) => {
      userInteractedRef.current = true;
      const fitMin =
        extraBuildings.length > 0
          ? 0.14
          : clamp(
              Math.min(stageSize.width / WORLD_W, stageSize.height / WORLD_H) * 0.9,
              0.14,
              MIN_ZOOM,
            );
      const nextZoom = clamp(nextZoomRaw, fitMin, MAX_ZOOM);
      const worldX = (anchorX - translate.x) / zoom;
      const worldY = (anchorY - translate.y) / zoom;
      setZoom(nextZoom);
      setTranslate({
        x: anchorX - worldX * nextZoom,
        y: anchorY - worldY * nextZoom,
      });
    },
    [extraBuildings.length, stageSize.height, stageSize.width, translate.x, translate.y, zoom],
  );

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const anchorX = e.clientX - rect.left;
      const anchorY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.16 : 0.86;
      zoomAround(zoom * factor, anchorX, anchorY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoom, zoomAround]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('.geomap-controls')) return;

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        tx: translate.x,
        ty: translate.y,
        moved: false,
      };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const rect = stageRef.current?.getBoundingClientRect();
      pinchStartRef.current = {
        dist: Math.hypot(dx, dy),
        zoom,
        midX: (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0),
        midY: (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0),
      };
      dragStartRef.current = null;
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (pinchStartRef.current.dist > 0) {
        const factor = dist / pinchStartRef.current.dist;
        zoomAround(
          pinchStartRef.current.zoom * factor,
          pinchStartRef.current.midX,
          pinchStartRef.current.midY,
        );
      }
      setIsDragging(true);
      suppressClickRef.current = true;
      return;
    }

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > 6) {
        userInteractedRef.current = true;
        dragStartRef.current.moved = true;
        suppressClickRef.current = true;
        setIsDragging(true);
        setTranslate({
          x: dragStartRef.current.tx + dx,
          y: dragStartRef.current.ty + dy,
        });
      }
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
      setIsDragging(false);
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 40);
    }
  }

  const pinScale = 1 / zoom;
  const hasRoute = routeNodeIds.length > 1;

  return (
    <div
      ref={stageRef}
      className={`geomap-stage${isDragging ? ' is-dragging' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="region"
      aria-label="Interactive FUTA campus road and photo map. Drag to pan, scroll or pinch to zoom, tap any photo."
    >
      {/* Plain-English Top HUD */}
      <div className="geomap-hud-top">
        <span className="geomap-hud-pill">
          {hasRoute
            ? routeSummary ?? 'Follow the glowing road'
            : 'Tap any photo to see the road'}
        </span>
        {selectedPlace && (
          <button
            type="button"
            className="geomap-hud-pill"
            onClick={() => {
              userInteractedRef.current = true;
              focusPlace(selectedPlace.id, 1.35);
            }}
            title="Zoom to selected spot"
          >
            Zoom: {selectedPlace.shortLabel}
          </button>
        )}
      </div>

      {/* Illustrated campus map world */}
      <div
        className={`geomap-world${isDragging ? '' : ' is-animating'}`}
        style={{
          width: WORLD_W,
          height: WORLD_H,
          transform: `translate(${translate.x}px, ${translate.y}px) scale(${zoom})`,
        }}
      >
        <svg
          className="geomap-svg"
          viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
          aria-hidden="true"
        >
          {/* Green campus grounds & lawns */}
          {lawnPatches.map((lawn) => (
            <ellipse
              key={lawn.id}
              cx={lawn.pt.x}
              cy={lawn.pt.y}
              rx={lawn.rx}
              ry={lawn.ry}
              fill="var(--map-lawn)"
            />
          ))}

          {/* Paved pedestrian walkways (outer casing + warm brick path) */}
          {walkwayPaths.map((d, idx) => (
            <g key={`walkway-${idx}`}>
              <path
                d={d}
                fill="none"
                stroke="var(--map-path-casing)"
                strokeWidth={16}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={d}
                fill="none"
                stroke="var(--map-path-fill)"
                strokeWidth={11}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {/* Wide tarred main campus roads (casing + asphalt + dashed center line) */}
          {mainRoadPaths.map((d, idx) => (
            <g key={`road-${idx}`}>
              <path
                d={d}
                fill="none"
                stroke="var(--map-road-casing)"
                strokeWidth={28}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={d}
                fill="none"
                stroke="var(--map-road-fill)"
                strokeWidth={20}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={d}
                fill="none"
                stroke="var(--map-road-dash)"
                strokeWidth={2}
                strokeDasharray="10,12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {/* Readable road names */}
          {roadLabels.map((r) => (
            <text
              key={r.name}
              x={r.pt.x}
              y={r.pt.y}
              textAnchor="middle"
              transform={`rotate(${r.angle} ${r.pt.x} ${r.pt.y})`}
              className="geomap-road-label"
              fontSize={10 / Math.max(0.55, zoom)}
            >
              {r.name}
            </text>
          ))}

          {/* Campus shuttle drop-off badges */}
          {shuttleStopBadges.map((stop) => (
            <g
              key={`shuttle-${stop.id}`}
              transform={`translate(${stop.pt.x + stop.dx / zoom}, ${stop.pt.y + stop.dy / zoom}) scale(${1 / zoom})`}
            >
              <rect
                x={-36}
                y={-9}
                width={72}
                height={18}
                rx={9}
                fill="var(--surface)"
                stroke="var(--line-strong)"
                strokeWidth={1}
              />
              <text
                x={0}
                y={3}
                textAnchor="middle"
                fill="var(--fg)"
                fontSize={8.2}
                fontWeight={800}
              >
                {stop.label}
              </text>
            </g>
          ))}

          {/* Highlighted area around the selected spot */}
          {selectedPt && !hasRoute && (
            <circle
              cx={selectedPt.x}
              cy={selectedPt.y}
              r={85 * bounds.scalePxPerMeter}
              fill="var(--accent-soft)"
              fillOpacity={0.35}
              stroke="var(--accent)"
              strokeOpacity={0.5}
              strokeWidth={1.5 / zoom}
              strokeDasharray={`${6 / zoom},${5 / zoom}`}
            />
          )}

          {/* Glowing animated route ribbon */}
          {routePathD && (
            <g>
              <path
                d={routePathD}
                fill="none"
                stroke="var(--accent)"
                strokeOpacity={0.28}
                strokeWidth={24 / zoom}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={routePathD}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={10 / zoom}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={routePathD}
                fill="none"
                className="geomap-route-flow"
                stroke="#ffffff"
                strokeOpacity={0.9}
                strokeWidth={3 / zoom}
                strokeDasharray={`${10 / zoom},${12 / zoom}`}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {routeLegs.map((leg) => (
                <g key={leg.key} transform={`translate(${leg.midX}, ${leg.midY}) scale(${1 / zoom})`}>
                  <rect
                    x={-16}
                    y={-8}
                    width={32}
                    height={16}
                    rx={8}
                    fill="var(--surface)"
                    stroke="var(--accent)"
                    strokeWidth={1.2}
                  />
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fill="var(--accent)"
                    fontSize={8.5}
                    fontWeight={800}
                  >
                    {leg.label}
                  </text>
                </g>
              ))}
            </g>
          )}
        </svg>

        {/* Secondary synced DB buildings outside the Sabi photo set */}
        {projectedExtra.map(({ building: b, pt }) => (
            <button
              key={b.id}
              type="button"
              className="geomap-extra-pin"
              style={{
                left: pt.x,
                top: pt.y,
                transform: `translate(-50%, -50%) scale(${pinScale})`,
              }}
              onClick={() => {
                if (suppressClickRef.current) return;
                onSelectExtraBuilding(b);
              }}
              title={b.name}
            >
              <span className="geomap-extra-pin__dot" aria-hidden="true" />
              <span>{b.name}</span>
            </button>
          ))}

        {/* Live user GPS dot when near campus */}
        {userLocation && (() => {
          const userPt = projectPoint(userLocation, bounds);
          return (
            <div
              className="geomap-user-dot"
              style={{
                left: userPt.x,
                top: userPt.y,
                transform: `translate(-50%, -50%) scale(${pinScale})`,
              }}
              aria-label="Your current GPS position"
            />
          );
        })()}

        {/* Primary interactive photo pins */}
        {places.map((place) => {
          const pt = projectedById.get(place.id);
          if (!pt) return null;
          const isActive = place.id === selectedId;
          const isNearby = nearbyIds.has(place.id);
          const routeStep = routeStepById.get(place.id);
          const isOnRoute = routeStep !== undefined;
          const isRouteStart = routeStep === 1;
          const isRouteEnd = hasRoute && routeStep === routeNodeIds.length;

          // Declutter intermediate walkways at overview zoom unless on route or walkways filter
          if (hasRoute) {
            if (!isOnRoute && place.category === 'walkway' && zoom < 1.15 && !isActive) {
              return null;
            }
          } else if (place.category === 'walkway' && !showWalkways && zoom < 0.95 && !isActive) {
            return null;
          }

          const isDimmed = hasRoute && !isOnRoute && !isActive;
          const showLabel = hasRoute
            ? isOnRoute || isActive || zoom >= 1.05
            : place.category !== 'walkway' || zoom >= 0.85 || isActive || isNearby;
          const primaryShot = place.shots[0];
          const localScale =
            zoom < 0.72 && !isActive && !isOnRoute ? pinScale * 0.84 : pinScale;

          return (
            <button
              key={place.id}
              type="button"
              className={`geomap-pin${place.category === 'walkway' ? ' geomap-pin--walkway' : ''}${isActive ? ' is-active' : ''}${isNearby ? ' is-nearby' : ''}${isDimmed ? ' is-dimmed' : ''}`}
              style={{
                left: pt.x,
                top: pt.y,
                transform: `translate(-50%, -50%) scale(${localScale})`,
              }}
              onClick={() => {
                if (suppressClickRef.current) return;
                onSelectPlace(place);
                if (!hasRoute) {
                  focusPlace(place.id);
                }
              }}
              aria-pressed={isActive}
              aria-label={`${place.name} (${place.shots.length} photo${place.shots.length === 1 ? '' : 's'})`}
            >
              {(isRouteStart || isRouteEnd) && (
                <span className={`geomap-pin__tag${isRouteEnd ? ' is-end' : ''}`}>
                  {isRouteStart ? 'START' : 'END'}
                </span>
              )}

              <span className="geomap-pin__frame">
                <img
                  className="geomap-pin__img"
                  src={primaryShot.thumbSrc}
                  alt=""
                  width={44}
                  height={44}
                  decoding="async"
                />
                {isOnRoute && (
                  <span className="geomap-pin__step" aria-label={`Route step ${routeStep}`}>
                    {routeStep}
                  </span>
                )}
                {place.shots.length > 1 && (
                  <span className="geomap-pin__count">{place.shots.length}</span>
                )}
              </span>

              {showLabel && <span className="geomap-pin__label">{place.shortLabel}</span>}
            </button>
          );
        })}
      </div>

      {/* Zoom, GPS, Live Walk & Fit Controls */}
      <div className="geomap-controls">
        {onToggleLiveWalk && (
          <button
            type="button"
            className={`geomap-ctrl-btn${liveWalkActive ? ' is-live' : ''}`}
            style={{ fontSize: '0.64rem' }}
            onClick={onToggleLiveWalk}
            aria-pressed={liveWalkActive}
            aria-label={liveWalkActive ? 'Stop Live Walk GPS tracking' : 'Start Live Walk GPS tracking'}
            title="Live Walk: move your dot & advance photos as you walk"
          >
            {liveWalkActive ? 'Live' : 'Walk'}
          </button>
        )}
        {onLocateMe && (
          <button
            type="button"
            className="geomap-ctrl-btn"
            style={{ fontSize: '0.64rem' }}
            onClick={onLocateMe}
            disabled={locating}
            aria-label="Find my GPS location on campus"
            title="Show nearest campus photo to my GPS"
          >
            {locating ? '…' : 'GPS'}
          </button>
        )}
        <button
          type="button"
          className="geomap-ctrl-btn"
          onClick={() => zoomAround(zoom * 1.35, stageSize.width / 2, stageSize.height / 2)}
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          className="geomap-ctrl-btn"
          onClick={() => zoomAround(zoom / 1.35, stageSize.width / 2, stageSize.height / 2)}
          aria-label="Zoom out"
        >
          −
        </button>
        <button
          type="button"
          className="geomap-ctrl-btn"
          style={{ fontSize: '0.68rem' }}
          onClick={() => {
            userInteractedRef.current = false;
            if (shouldFrameFiltered) framePoints(visiblePts, stageSize, 1.35);
            else if (hasRoute) frameRoute(routeNodeIds, stageSize);
            else fitAll();
          }}
          aria-label="Fit campus road map"
        >
          Fit
        </button>
      </div>
    </div>
  );
}
