import { useRef } from 'react';
import Icon from './MapIcon';
import {
  bearingDegrees,
  formatDistance,
  formatWalkTime,
  type PhotoRouteResult,
} from './geo';
import type { SabiGeoPlace } from './sabiPlaces';

interface NearbyHop {
  place: SabiGeoPlace;
  distanceM: number;
  direction: string;
}

interface WalkPovStageProps {
  place: SabiGeoPlace;
  shotIndex: number;
  nearby: NearbyHop[];
  routeResult: PhotoRouteResult<SabiGeoPlace> | null;
  routeEstimate: { distance_m: number; duration_s: number } | null;
  liveWalkActive?: boolean;
  onToggleLiveWalk?: () => void;
  onSelectShot: (idx: number) => void;
  onJumpToPlace: (place: SabiGeoPlace) => void;
  onOpenSearchDrawer: () => void;
  onExitPov: () => void;
  voiceSupported?: boolean;
  ttsSupported?: boolean;
  listening?: boolean;
  speaking?: boolean;
  voiceEnabled?: boolean;
  interimTranscript?: string;
  onToggleVoiceListen?: () => void;
  onSpeakCurrentStep?: () => void;
  onStopSpeaking?: () => void;
  onToggleVoiceEnabled?: () => void;
}

export default function WalkPovStage({
  place,
  shotIndex,
  nearby,
  routeResult,
  routeEstimate,
  liveWalkActive = false,
  onToggleLiveWalk,
  onSelectShot,
  onJumpToPlace,
  onOpenSearchDrawer,
  onExitPov,
  voiceSupported = false,
  ttsSupported = false,
  listening = false,
  speaking = false,
  voiceEnabled = false,
  interimTranscript = '',
  onToggleVoiceListen,
  onSpeakCurrentStep,
  onStopSpeaking,
  onToggleVoiceEnabled,
}: WalkPovStageProps) {
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const activeShot = place.shots[shotIndex] ?? place.shots[0];
  const nextHop = nearby[0];
  const routeIdx = routeResult
    ? routeResult.nodes.findIndex((n) => n.id === place.id)
    : -1;
  const hasActiveRoute = routeResult !== null && routeIdx >= 0 && routeResult.nodes.length > 1;
  const prevRouteNode = hasActiveRoute && routeIdx > 0 ? routeResult.nodes[routeIdx - 1] : null;
  const nextRouteNode =
    hasActiveRoute && routeIdx < routeResult.nodes.length - 1
      ? routeResult.nodes[routeIdx + 1]
      : null;
  const nextRouteLeg = hasActiveRoute && nextRouteNode ? routeResult.legs[routeIdx] : null;
  const isArrived = hasActiveRoute && !nextRouteNode;

  // Mini radar dots for nearby places around the current photo spot (max radius 30px)
  const radarDots = nearby.slice(0, 5).map((hop) => {
    const deg = bearingDegrees(place, hop.place);
    const rad = ((deg - 90) * Math.PI) / 180;
    const r = Math.min(30, Math.max(11, (hop.distanceM / 220) * 30));
    return {
      id: hop.place.id,
      x: Math.cos(rad) * r,
      y: Math.sin(rad) * r,
    };
  });

  const dirSymbol = hasActiveRoute
    ? nextRouteLeg
      ? nextRouteLeg.turnArrow
      : '✓'
    : '↑';

  const sheetTitle = hasActiveRoute
    ? nextRouteNode && nextRouteLeg
      ? `${nextRouteLeg.turnCue} to ${nextRouteNode.shortLabel}`
      : `You arrived at ${place.name}`
    : place.name;

  const sheetEyebrow = hasActiveRoute
    ? nextRouteNode && nextRouteLeg
      ? `STEP ${routeIdx + 1} OF ${routeResult.nodes.length} · ${formatWalkTime(nextRouteLeg.distanceM).toUpperCase()} (${formatDistance(nextRouteLeg.distanceM)}) · AT ${place.shortLabel.toUpperCase()}`
      : `ARRIVED · ${place.zone.toUpperCase()}`
    : `${activeShot.label.toUpperCase()} · ${place.zone.toUpperCase()}`;

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    const t = e.touches[0];
    if (!t) return;
    swipeStartRef.current = { x: t.clientX, y: t.clientY };
  }

  function handleTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) <= 48 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;

    if (dx < 0) {
      if (hasActiveRoute && nextRouteNode) {
        onJumpToPlace(nextRouteNode);
      } else if (place.shots.length > 1) {
        onSelectShot((shotIndex + 1) % place.shots.length);
      }
    } else if (hasActiveRoute && prevRouteNode) {
      onJumpToPlace(prevRouteNode);
    } else if (place.shots.length > 1) {
      onSelectShot((shotIndex - 1 + place.shots.length) % place.shots.length);
    }
  }

  return (
    <div className="pov-stage">
      {/* Full-bleed real photo (swipe left/right for next step or angle) */}
      <div
        className="pov-stage__photo"
        key={activeShot.id}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <img
          src={activeShot.fullSrc}
          alt={`${place.name} — ${activeShot.label}`}
          decoding="async"
        />
        <div className="pov-stage__scrim" />
      </div>

      {/* Subtle mini radar */}
      <div className="pov-radar" aria-hidden="true">
        <svg viewBox="-38 -38 76 76" width="58" height="58">
          <circle cx="0" cy="0" r="33" fill="rgba(11,11,13,0.72)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
          <circle cx="0" cy="0" r="18" fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="2,2" />
          {activeShot.bearing !== null && (
            <path
              d="M 0 0 L -11 -24 A 26 26 0 0 1 11 -24 Z"
              fill="var(--accent)"
              fillOpacity="0.35"
              transform={`rotate(${activeShot.bearing})`}
            />
          )}
          {radarDots.map((dot) => (
            <circle key={dot.id} cx={dot.x} cy={dot.y} r="3" fill="#f7f2e9" fillOpacity="0.88" />
          ))}
          <circle cx="0" cy="0" r="4" fill="var(--accent)" stroke="#0b0b0d" strokeWidth="1.2" />
        </svg>
      </div>

      {/* Floating top bar */}
      <header className="pov-topbar">
        <button
          type="button"
          className="pov-topbar__pill"
          onClick={onExitPov}
          style={{ marginRight: 'auto' }}
          aria-label="Return to campus road map"
        >
          <span className="pov-topbar__change">← Road Map</span>
        </button>

        {onToggleLiveWalk && (
          <button
            type="button"
            className={`pov-topbar__pill${liveWalkActive ? ' is-live' : ''}`}
            onClick={onToggleLiveWalk}
            aria-pressed={liveWalkActive}
          >
            <span className="pov-topbar__change">
              {liveWalkActive ? 'Live Walk: ON' : 'Live Walk'}
            </span>
          </button>
        )}

        {onToggleVoiceListen && voiceSupported && (
          <button
            type="button"
            className={`pov-topbar__pill${listening ? ' is-listening' : ''}`}
            onClick={onToggleVoiceListen}
            aria-pressed={listening}
            aria-label={listening ? 'Stop voice listening' : 'Ask voice direction'}
          >
            <span className="pov-topbar__change">
              {listening ? 'Listening…' : 'Mic'}
            </span>
          </button>
        )}

        {ttsSupported && onSpeakCurrentStep && (
          <button
            type="button"
            className={`pov-topbar__pill${speaking || voiceEnabled ? ' is-live' : ''}`}
            onClick={
              speaking
                ? onStopSpeaking
                : voiceEnabled && onToggleVoiceEnabled
                  ? onToggleVoiceEnabled
                  : onSpeakCurrentStep
            }
            aria-label={speaking ? 'Stop spoken directions' : 'Speak current direction'}
          >
            <span className="pov-topbar__change">
              {speaking ? 'Stop' : voiceEnabled ? 'Voice ON' : 'Read'}
            </span>
          </button>
        )}

        <button
          type="button"
          className="pov-topbar__pill"
          onClick={onOpenSearchDrawer}
        >
          <span className="pov-topbar__route">
            <strong>{place.shortLabel}</strong>
            {routeEstimate
              ? ` · ${Math.round(routeEstimate.duration_s / 60)} min (${routeEstimate.distance_m}m)`
              : ` · ${place.zone}`}
          </span>
          <span className="pov-topbar__change">Jump ▾</span>
        </button>
      </header>

      {/* Bottom exploration sheet */}
      <section className="pov-sheet" aria-label="Step-by-step photo walking guide">
        <div className="pov-sheet__handle" aria-hidden="true" />

        {listening && (
          <div className="pov-voice-banner" role="status" aria-live="polite">
            {interimTranscript
              ? `Hearing: "${interimTranscript}"`
              : 'Listening… Say "Next step", "Repeat", or a destination'}
          </div>
        )}

        <div className="pov-sheet__head">
          <div className={`pov-sheet__dir${isArrived ? ' is-arrived' : ''}`} aria-hidden="true">
            <span>{dirSymbol}</span>
          </div>

          <div className="pov-sheet__titles">
            <h1 className="pov-sheet__title">{sheetTitle}</h1>
            <span className="pov-sheet__eyebrow">{sheetEyebrow}</span>
          </div>
        </div>

        <p className="pov-sheet__hint">
          <strong>Look out for:</strong> {place.landmarkTip}
        </p>

        {/* Angle selector if multiple shots exist at this location */}
        {place.shots.length > 1 && (
          <div className="pov-step-track" role="tablist" aria-label="Photo angles">
            {place.shots.map((s, idx) => {
              const active = idx === shotIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`pov-step-segment${active ? ' is-active' : ''}`}
                  onClick={() => onSelectShot(idx)}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Nearby photo hops */}
        {nearby.length > 0 && (
          <div>
            <p
              style={{
                fontSize: '0.68rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--muted)',
                margin: '0 0 6px',
              }}
            >
              Other places nearby
            </p>
            <div className="pov-nearby-row">
              {nearby.slice(0, 5).map((hop) => (
                <button
                  key={hop.place.id}
                  type="button"
                  className="pov-hop-chip"
                  onClick={() => onJumpToPlace(hop.place)}
                >
                  <img
                    src={hop.place.shots[0].thumbSrc}
                    alt=""
                    width={36}
                    height={36}
                    loading="lazy"
                  />
                  <div>
                    <strong>{hop.place.shortLabel}</strong>
                    <span>
                      {formatWalkTime(hop.distanceM)} · {formatDistance(hop.distanceM)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {(hasActiveRoute || place.shots.length > 1) && (
          <p className="pov-swipe-note">
            Swipe photo left/right for next step or angle
          </p>
        )}

        <div className="pov-sheet__actions">
          {hasActiveRoute && prevRouteNode ? (
            <button
              type="button"
              className="pov-sheet__back"
              onClick={() => onJumpToPlace(prevRouteNode)}
              aria-label={`Previous step: ${prevRouteNode.shortLabel}`}
            >
              ‹
            </button>
          ) : (
            <button
              type="button"
              className="pov-sheet__shuttle-btn"
              onClick={onExitPov}
              style={{ flex: 0.9 }}
            >
              <Icon name="map" /> Map
            </button>
          )}

          {hasActiveRoute ? (
            nextRouteNode && nextRouteLeg ? (
              <button
                type="button"
                className="pov-sheet__next"
                onClick={() => onJumpToPlace(nextRouteNode)}
              >
                Next: {nextRouteNode.shortLabel} ({formatWalkTime(nextRouteLeg.distanceM)}) →
              </button>
            ) : (
              <button
                type="button"
                className="pov-sheet__next"
                onClick={onExitPov}
              >
                Arrived · Back to Road Map ✓
              </button>
            )
          ) : (
            nextHop && (
              <button
                type="button"
                className="pov-sheet__next"
                onClick={() => onJumpToPlace(nextHop.place)}
              >
                Walk to {nextHop.place.shortLabel} ({formatWalkTime(nextHop.distanceM)}) →
              </button>
            )
          )}
        </div>
      </section>
    </div>
  );
}
