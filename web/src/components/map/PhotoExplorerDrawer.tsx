import VerificationNote from '../VerificationNote';
import Icon from './MapIcon';
import {
  bearingDegrees,
  compassLabel,
  distanceMeters,
  formatDistance,
  formatWalkTime,
  type PhotoRouteResult,
} from './geo';
import type { SabiGeoPlace } from './sabiPlaces';

interface NearbySpot {
  place: SabiGeoPlace;
  distanceM: number;
  direction: string;
}

interface PhotoExplorerDrawerProps {
  place: SabiGeoPlace;
  shotIndex: number;
  nearby: NearbySpot[];
  routeStartId: string | null;
  routeStartLabel: string | null;
  routeResult: PhotoRouteResult<SabiGeoPlace> | null;
  onSelectShot: (idx: number) => void;
  onSelectNearby: (place: SabiGeoPlace) => void;
  onOpenWalkPov: () => void;
  onCopyCoords: () => void;
  onRouteFromStart: () => void;
  onSetRouteStart: () => void;
  onClearRoute: () => void;
  onSelectRouteStep: (place: SabiGeoPlace) => void;
  ttsSupported?: boolean;
  speaking?: boolean;
  onSpeakRoute?: () => void;
  onStopSpeaking?: () => void;
}

export default function PhotoExplorerDrawer({
  place,
  shotIndex,
  nearby,
  routeStartId,
  routeStartLabel,
  routeResult,
  onSelectShot,
  onSelectNearby,
  onOpenWalkPov,
  onCopyCoords,
  onRouteFromStart,
  onSetRouteStart,
  onClearRoute,
  onSelectRouteStep,
  ttsSupported = false,
  speaking = false,
  onSpeakRoute,
  onStopSpeaking,
}: PhotoExplorerDrawerProps) {
  const activeShot = place.shots[shotIndex] ?? place.shots[0];
  const hasRoute = routeResult !== null && routeResult.nodes.length > 1;
  const startName = routeStartLabel ?? 'North Gate';

  return (
    <section className="photo-explorer" aria-label={`Road guide and details for ${place.name}`}>
      {/* Visual "Follow these photos on the road" strip when a route is active */}
      {hasRoute && (
        <div className="road-plan-box" aria-label="Follow these photos on the road">
          <div className="road-plan-box__head">
            <div>
              <span className="mapcn-badge-tag">FOLLOW THESE PHOTOS ON THE ROAD</span>
              <h3 className="road-plan-box__title">
                {routeResult.nodes[0].shortLabel} →{' '}
                {routeResult.nodes[routeResult.nodes.length - 1].shortLabel} ·{' '}
                {formatWalkTime(routeResult.totalDistanceM)} ({formatDistance(routeResult.totalDistanceM)})
              </h3>
            </div>
            <button
              type="button"
              className="route-plan-card__clear"
              onClick={onClearRoute}
            >
              Clear
            </button>
          </div>

          <div className="road-strip">
            {routeResult.nodes.map((node, idx) => {
              const isLast = idx === routeResult.nodes.length - 1;
              const leg = !isLast ? routeResult.legs[idx] : null;
              const isCurrent = node.id === place.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  className={`road-step-card${isCurrent ? ' is-current' : ''}`}
                  onClick={() => onSelectRouteStep(node)}
                >
                  <div className="road-step-card__media">
                    <img
                      src={node.shots[0].thumbSrc}
                      alt={node.name}
                      width={168}
                      height={98}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className={`road-step-card__badge${isLast ? ' is-arrive' : ''}`}>
                      {isLast ? 'Arrive' : `Step ${idx + 1}`}
                    </span>
                  </div>
                  <strong className="road-step-card__name">{node.shortLabel}</strong>
                  <span className="road-step-card__cue">
                    {leg
                      ? `${leg.turnArrow} ${leg.turnCue} · ${formatWalkTime(leg.distanceM)}`
                      : '✓ You have arrived'}
                  </span>
                  <span className="road-step-card__tip">{node.landmarkTip}</span>
                </button>
              );
            })}
          </div>

          <div className="road-plan-box__cta-row">
            <button
              type="button"
              className="primary-btn"
              onClick={onOpenWalkPov}
            >
              <Icon name="walk" /> Walk this road full-screen →
            </button>
            {ttsSupported && onSpeakRoute && (
              <button
                type="button"
                className={`control-btn road-plan-box__speak-btn${speaking ? ' is-active' : ''}`}
                onClick={speaking ? onStopSpeaking : onSpeakRoute}
              >
                {speaking ? 'Stop Audio' : 'Read Aloud'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Selected spot photo preview */}
      <div className="photo-explorer__hero">
        <img
          src={activeShot.fullSrc}
          alt={`${place.name} — ${activeShot.label}`}
          width={960}
          height={720}
          loading="lazy"
          decoding="async"
        />
        <span className="photo-explorer__hero-badge">
          {activeShot.label} · {place.zone}
        </span>
        {!hasRoute && (
          <button
            type="button"
            className="photo-explorer__expand"
            onClick={onOpenWalkPov}
          >
            Full-screen photo →
          </button>
        )}
      </div>

      {/* Angle switcher when multiple photos exist at this location */}
      {place.shots.length > 1 && (
        <div
          className="photo-explorer__shots"
          role="tablist"
          aria-label={`Photo angles for ${place.name}`}
        >
          {place.shots.map((s, idx) => {
            const active = idx === shotIndex;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`photo-shot-chip${active ? ' is-active' : ''}`}
                onClick={() => onSelectShot(idx)}
              >
                <img src={s.thumbSrc} alt="" width={34} height={34} loading="lazy" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Place identity & plain description */}
      <div className="mapcn-drawer__header">
        <div>
          <span className="mapcn-badge-tag">{place.zone.toUpperCase()}</span>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--fg)', marginTop: 4 }}>
            {place.name}
          </h3>
        </div>
        <span className="pill-badge pill-badge--gold">
          {place.shots.length} {place.shots.length === 1 ? 'photo' : 'angles'}
        </span>
      </div>

      <p style={{ fontSize: '0.8rem', color: 'var(--muted)', lineHeight: 1.45, margin: '4px 0 8px' }}>
        {place.description}
      </p>

      <div className="photo-explorer__tip">
        <strong>Look out for:</strong> {place.landmarkTip}
      </div>

      {/* Quick route actions for this spot */}
      <div className="mapcn-drawer__actions" style={{ marginTop: 8 }}>
        {place.id !== (routeStartId ?? 'main-gate') && (
          <button
            type="button"
            className="control-btn"
            style={{ flex: 1, justifyContent: 'center', fontSize: '0.76rem' }}
            onClick={onRouteFromStart}
          >
            Walk from {startName}
          </button>
        )}
        <button
          type="button"
          className="control-btn"
          style={{ flex: 1, justifyContent: 'center', fontSize: '0.76rem' }}
          onClick={onSetRouteStart}
        >
          {routeStartId === place.id ? 'Start: This spot ✓' : 'Set as Start'}
        </button>
      </div>

      {/* Nearby places you can see from here */}
      {nearby.length > 0 && (
        <div className="photo-explorer__nearby">
          <div className="photo-explorer__nearby-head">
            <span>Nearby places you can see from here</span>
            <span>Tap to view</span>
          </div>
          <div className="nearby-strip">
            {nearby.map((item) => (
              <button
                key={item.place.id}
                type="button"
                className="nearby-card"
                onClick={() => onSelectNearby(item.place)}
              >
                <img
                  className="nearby-card__img"
                  src={item.place.shots[0].thumbSrc}
                  alt={item.place.name}
                  width={148}
                  height={82}
                  loading="lazy"
                  decoding="async"
                />
                <strong className="nearby-card__title">{item.place.name}</strong>
                <span className="nearby-card__meta">
                  {formatWalkTime(item.distanceM)} · {formatDistance(item.distanceM)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Provenance & GPS in card footer */}
      <div className="photo-explorer__footer">
        <VerificationNote verification={place.verification} updatedAt={place.capturedAt} />
        <button
          type="button"
          className="photo-explorer__gps-btn"
          onClick={onCopyCoords}
          title="Copy exact GPS coordinates"
        >
          <Icon name="clipboard" /> {activeShot.lat.toFixed(5)}, {activeShot.lng.toFixed(5)}
        </button>
      </div>
    </section>
  );
}

export function computeNearbyPlaces(
  target: SabiGeoPlace,
  allPlaces: SabiGeoPlace[],
  limit = 6,
): NearbySpot[] {
  const connected = new Set(target.connectedIds);
  return allPlaces
    .filter((p) => p.id !== target.id)
    .map((p) => ({
      place: p,
      distanceM: distanceMeters(target, p),
      direction: compassLabel(bearingDegrees(target, p)),
      isConnected: connected.has(p.id),
    }))
    .sort((a, b) => {
      const aBoost = a.isConnected && a.distanceM < 260 ? -35 : 0;
      const bBoost = b.isConnected && b.distanceM < 260 ? -35 : 0;
      return a.distanceM + aBoost - (b.distanceM + bBoost);
    })
    .slice(0, limit)
    .map(({ place, distanceM, direction }) => ({ place, distanceM, direction }));
}
