// Owner: Maps/GIS. Visual first-glance campus road guide + photo-by-photo Street View.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiGet } from '../api/client';
import type { Building, RouteResponse } from '../api/types';
import { EmptyState, ErrorState, Loading, StaleNotice } from '../components/States';
import VerifiedMeta from '../components/VerifiedMeta';
import Icon from '../components/icons';
import GeoPhotoMap from '../components/map/GeoPhotoMap';
import PhotoExplorerDrawer, {
  computeNearbyPlaces,
} from '../components/map/PhotoExplorerDrawer';
import WalkPovStage from '../components/map/WalkPovStage';
import VoiceGuideBar from '../components/map/VoiceGuideBar';
import {
  buildRouteSpeech,
  buildStepSpeech,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  pickBestVoiceCommand,
  speakText,
  startVoiceListening,
  stopSpeaking,
} from '../components/map/voiceNav';
import {
  distanceMeters,
  findPhotoRoute,
  formatDistance,
  formatWalkTime,
} from '../components/map/geo';
import '../components/map/map.css';
import {
  resolvePlaceQuery,
  SABI_PLACES,
  type SabiGeoPlace,
} from '../components/map/sabiPlaces';
import {
  filterCampusBuildings,
  matchesNormalizedQuery,
  type CampusDirectoryCategory,
} from '../lib/campusSearch';
import { useCollection, type Offline } from '../lib/useCollection';

const readBuildings = (offline: Offline) => offline.listBuildings();

const DIRECTORY_CATEGORIES: {
  key: CampusDirectoryCategory;
  label: string;
}[] = [
  { key: 'all', label: 'All places' },
  { key: 'lecture', label: 'Lecture Halls' },
  { key: 'faculty', label: 'Schools' },
  { key: 'hostel', label: 'Hostels' },
  { key: 'facilities', label: 'Library & Facilities' },
  { key: 'landmark', label: 'Gates & Landmarks' },
];

function findNearestPlace(lat: number, lng: number, nameHint?: string): SabiGeoPlace {
  if (nameHint) {
    const lower = nameHint.toLowerCase();
    const byExact = SABI_PLACES.find((p) => p.name.toLowerCase() === lower);
    if (byExact) return byExact;
    const byPartial = SABI_PLACES.find((p) => p.name.toLowerCase().includes(lower));
    if (byPartial) return byPartial;
  }
  let best = SABI_PLACES[0];
  let bestDist = Infinity;
  for (const p of SABI_PLACES) {
    const d = distanceMeters({ lat, lng }, p);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

const FRESHER_TASKS = [
  { label: '100L Clearance', to: 'senate' },
  { label: 'General Lectures', to: 'etf' },
  { label: '1K / 3-in-1 Halls', to: 'three-in-one' },
  { label: 'GNS Building', to: 'gns-building' },
  { label: 'Medical / SBMS', to: 'sbms' },
] as const;

const POPULAR_DEST_IDS = [
  'etf',
  'senate',
  'lt-1',
  'three-in-one',
  'new-1k-cap',
  'gns-building',
  'saat',
  'slit-main',
  'sems',
  'sbms',
] as const;

export default function MapPage() {
  const [searchParams] = useSearchParams();
  const {
    items: buildings,
    state,
    stale,
    error,
    refresh,
  } = useCollection<Building>('buildings', readBuildings);

  const [viewMode, setViewMode] = useState<'map' | 'pov'>('map');
  const [selectedId, setSelectedId] = useState<string>('main-gate');
  const [shotIndex, setShotIndex] = useState<number>(0);
  const [directoryCategory, setDirectoryCategory] = useState<CampusDirectoryCategory>('all');
  const [search, setSearch] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [routeStartId, setRouteStartId] = useState<string | null>('main-gate');
  const [routeEndId, setRouteEndId] = useState<string | null>('etf');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [liveWalkActive, setLiveWalkActive] = useState(false);
  const [routeEstimate, setRouteEstimate] = useState<{
    distance_m: number;
    duration_s: number;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const voiceSupported = useMemo(() => isSpeechRecognitionSupported(), []);
  const ttsSupported = useMemo(() => isSpeechSynthesisSupported(), []);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(msg);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  const stopAudio = useCallback(() => {
    stopSpeaking();
    setSpeaking(false);
  }, []);

  const speakMessage = useCallback(
    (text: string) => {
      if (!ttsSupported || !text.trim()) return;
      speakText(text, {
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
      });
    },
    [ttsSupported],
  );

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        window.clearTimeout(toastTimeoutRef.current);
      }
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  // Resolve ?to=... and ?from=... deep links (e.g. from Timetable / Schools pages)
  const toQuery = searchParams.get('to') ?? '';
  const fromQuery = searchParams.get('from') ?? '';
  useEffect(() => {
    if (!toQuery) return;
    const matchedTo = resolvePlaceQuery(toQuery);
    if (!matchedTo) return;
    const matchedFrom = fromQuery ? resolvePlaceQuery(fromQuery) : null;
    const startId = matchedFrom?.id ?? 'main-gate';
    setRouteStartId(startId);
    setRouteEndId(matchedTo.id);
    setSelectedId(startId);
    setShotIndex(0);
    showToast(`Road shown to ${matchedTo.shortLabel}`);
  }, [fromQuery, showToast, toQuery]);

  const placeById = useMemo(
    () => new Map(SABI_PLACES.map((p) => [p.id, p])),
    [],
  );

  // Grouped select options: Landmarks & Schools -> Lecture Halls -> Walkways
  const groupedSelectPlaces = useMemo(() => {
    const landmarksAndSchools = SABI_PLACES.filter(
      (p) => p.category === 'landmark' || p.category === 'faculty',
    );
    const lectureHalls = SABI_PLACES.filter((p) => p.category === 'lecture');
    const walkways = SABI_PLACES.filter((p) => p.category === 'walkway');
    return { landmarksAndSchools, lectureHalls, walkways };
  }, []);

  // Filter Sabi photo-nodes by directory category + normalized search query
  const filteredPlaces = useMemo(() => {
    if (directoryCategory === 'hostel') return [];
    return SABI_PLACES.filter((p) => {
      if (directoryCategory === 'lecture' && p.category !== 'lecture') return false;
      if (directoryCategory === 'faculty' && p.category !== 'faculty') return false;
      if (directoryCategory === 'landmark' && p.category !== 'landmark') return false;
      if (directoryCategory === 'facilities' && p.id !== 'senate') return false;
      return matchesNormalizedQuery(
        `${p.name} ${p.shortLabel} ${p.zone} ${p.description} ${p.shots.map((s) => s.label).join(' ')}`,
        search,
      );
    });
  }, [directoryCategory, search]);

  const selectedPlace = useMemo(
    () => SABI_PLACES.find((p) => p.id === selectedId) ?? filteredPlaces[0] ?? SABI_PLACES[0],
    [filteredPlaces, selectedId],
  );

  const nearbyPlaces = useMemo(
    () => computeNearbyPlaces(selectedPlace, SABI_PLACES, 6),
    [selectedPlace],
  );

  const nearbyIdSet = useMemo(
    () => new Set(nearbyPlaces.map((n) => n.place.id)),
    [nearbyPlaces],
  );

  const routeResult = useMemo(() => {
    if (!routeStartId || !routeEndId || routeStartId === routeEndId) return null;
    return findPhotoRoute(routeStartId, routeEndId, SABI_PLACES);
  }, [routeStartId, routeEndId]);

  const routeResultRef = useRef(routeResult);
  routeResultRef.current = routeResult;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const selectedPlaceRef = useRef(selectedPlace);
  selectedPlaceRef.current = selectedPlace;
  const routeStartIdRef = useRef(routeStartId);
  routeStartIdRef.current = routeStartId;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const userLocationRef = useRef(userLocation);
  userLocationRef.current = userLocation;
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;

  const routeNodeIds = useMemo(
    () => (routeResult ? routeResult.nodes.map((n) => n.id) : []),
    [routeResult],
  );

  const routeSummary = useMemo(() => {
    if (!routeResult || routeResult.nodes.length < 2) return null;
    const from = routeResult.nodes[0].shortLabel;
    const to = routeResult.nodes[routeResult.nodes.length - 1].shortLabel;
    return `${from} → ${to} · ${formatWalkTime(routeResult.totalDistanceM)}`;
  }, [routeResult]);

  const filteredBuildings = useMemo(
    () => filterCampusBuildings(buildings, search, directoryCategory),
    [buildings, search, directoryCategory],
  );

  // Synced buildings from Dexie that are >65m from any visible Sabi photo-node
  const extraBuildings = useMemo(
    () =>
      filteredBuildings.filter(
        (b) => !filteredPlaces.some((p) => distanceMeters(b, p) < 65),
      ),
    [filteredBuildings, filteredPlaces],
  );

  const nearestPlaceByBuildingId = useMemo(() => {
    const map = new Map<string, SabiGeoPlace>();
    for (const b of buildings) {
      map.set(b.id, findNearestPlace(b.lat, b.lng, b.name));
    }
    return map;
  }, [buildings]);

  function selectPlace(place: SabiGeoPlace, openPov = false) {
    setSelectedId(place.id);
    setShotIndex(0);
    setRouteEstimate(null);
    if (openPov) {
      setViewMode('pov');
      setDrawerOpen(false);
    }
    showToast(`${place.name} · ${place.shots.length} photo${place.shots.length === 1 ? '' : 's'}`);
  }

  function selectBuildingDestination(b: Building) {
    const target =
      nearestPlaceByBuildingId.get(b.id) ?? findNearestPlace(b.lat, b.lng, b.name);
    setSelectedId(target.id);
    setRouteEndId(target.id === (routeStartId ?? 'main-gate') ? null : target.id);
    setShotIndex(0);
    setDrawerOpen(false);
    setRouteEstimate(null);
    setViewMode('pov');
    if (target.name.toLowerCase() !== b.name.toLowerCase()) {
      showToast(`${b.name} · nearest photo: ${target.shortLabel}`);
    }

    void apiGet<RouteResponse>('/campus/route', {
      from_lat: 7.3011,
      from_lng: 5.1366,
      to_building_id: b.id,
    })
      .then((res) => {
        setRouteEstimate({ distance_m: res.distance_m, duration_s: res.duration_s });
      })
      .catch(() => {
        // Offline or /campus/route stubbed: fall back silently to local distance metadata
      });
  }

  function handleCopyCoordinates() {
    const shot = selectedPlace.shots[shotIndex] ?? selectedPlace.shots[0];
    const coordsStr = `${shot.lat.toFixed(5)}, ${shot.lng.toFixed(5)}`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(coordsStr).catch(() => {});
    }
    showToast(`GPS copied: ${coordsStr}`);
  }

  function handleQuickDestination(destId: string) {
    const startId = routeStartId ?? 'main-gate';
    setRouteStartId(startId);
    setRouteEndId(destId);
    setSelectedId(startId);
    setShotIndex(0);
    const dest = placeById.get(destId);
    const start = placeById.get(startId);
    if (dest && start) {
      showToast(`Road shown: ${start.shortLabel} → ${dest.shortLabel}`);
    }
  }

  function handleSwapRoute() {
    if (!routeStartId && !routeEndId) return;
    const nextStart = routeEndId ?? 'main-gate';
    const nextEnd = routeStartId ?? 'etf';
    setRouteStartId(nextStart);
    setRouteEndId(nextEnd);
    setSelectedId(nextStart);
    setShotIndex(0);
  }

  function handleClearRoute() {
    setRouteStartId(null);
    setRouteEndId(null);
  }

  function handleSetRouteStart(place: SabiGeoPlace) {
    setRouteStartId(place.id);
    if (routeEndId && routeEndId !== place.id) {
      showToast(`Road updated from ${place.shortLabel}`);
    } else {
      setRouteEndId(null);
      showToast(`Start set: ${place.shortLabel}. Pick a destination above.`);
    }
  }

  function handleSelectPin(place: SabiGeoPlace) {
    if (routeNodeIds.includes(place.id)) {
      selectPlace(place);
      return;
    }
    selectPlace(place);
  }

  function handleLocateMe() {
    if (!navigator.geolocation) {
      showToast('GPS is not supported in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const nearest = findNearestPlace(here.lat, here.lng);
        const dist = distanceMeters(here, nearest);
        if (dist <= 3000) {
          setUserLocation(here);
          setSelectedId(nearest.id);
          setRouteStartId(nearest.id);
          setShotIndex(0);
          showToast(`Nearest photo: ${nearest.shortLabel} (${formatDistance(dist)})`);
        } else {
          setUserLocation(null);
          showToast(
            `You are ${formatDistance(dist)} from campus — showing ${nearest.shortLabel}`,
          );
        }
      },
      () => {
        setLocating(false);
        showToast('Allow location access to snap to the nearest campus photo.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  }

  function handleToggleLiveWalk() {
    if (liveWalkActive) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = null;
      setLiveWalkActive(false);
      showToast('Live Walk paused.');
      return;
    }

    if (!navigator.geolocation) {
      showToast('Live GPS is not supported in this browser.');
      return;
    }

    setLiveWalkActive(true);
    showToast('Live Walk ON: your blue dot updates as you move.');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const nearest = findNearestPlace(here.lat, here.lng);
        const distFromCampus = distanceMeters(here, nearest);
        if (distFromCampus > 3000) {
          setUserLocation(null);
          return;
        }
        setUserLocation(here);

        const activeRoute = routeResultRef.current;
        if (activeRoute && activeRoute.nodes.length > 1) {
          const curIdx = activeRoute.nodes.findIndex((n) => n.id === selectedIdRef.current);
          const nextNode =
            curIdx >= 0 && curIdx < activeRoute.nodes.length - 1
              ? activeRoute.nodes[curIdx + 1]
              : null;
          if (nextNode && distanceMeters(here, nextNode) <= 25) {
            setSelectedId(nextNode.id);
            setShotIndex(0);
            showToast(`Reached ${nextNode.shortLabel}!`);
            if (voiceEnabledRef.current) {
              speakMessage(buildStepSpeech(nextNode, activeRoute));
            }
          }
        }
      },
      () => {
        if (watchIdRef.current !== null && navigator.geolocation) {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = null;
        setLiveWalkActive(false);
        showToast('Allow location access to use Live Walk.');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
    );
  }

  function handleTaskShortcut(label: string, destId: string) {
    const startId = routeStartId ?? 'main-gate';
    setRouteStartId(startId);
    setRouteEndId(destId);
    setSelectedId(startId);
    setShotIndex(0);
    const dest = placeById.get(destId);
    showToast(`${label} → ${dest?.shortLabel ?? destId}`);
  }

  function handleSpeakRoute() {
    if (!routeResult) return;
    setVoiceEnabled(true);
    speakMessage(buildRouteSpeech(routeResult));
  }

  function handleSpeakCurrentStep() {
    setVoiceEnabled(true);
    speakMessage(buildStepSpeech(selectedPlace, routeResult));
  }

  function handleToggleVoiceEnabled() {
    if (voiceEnabled) {
      setVoiceEnabled(false);
      stopAudio();
      showToast('Auto-Voice OFF');
      return;
    }
    setVoiceEnabled(true);
    showToast('Auto-Voice ON');
    if (viewMode === 'pov') {
      speakMessage(buildStepSpeech(selectedPlace, routeResult));
    } else if (routeResult) {
      speakMessage(buildRouteSpeech(routeResult));
    }
  }

  function executeVoiceAlternatives(alternatives: string[]) {
    const heard = alternatives[0]?.trim() ?? '';
    if (heard) setLastTranscript(heard);

    const cmd = pickBestVoiceCommand(alternatives, SABI_PLACES);
    switch (cmd.kind) {
      case 'route': {
        const gpsNearest =
          cmd.useCurrentLocation && userLocationRef.current
            ? findNearestPlace(userLocationRef.current.lat, userLocationRef.current.lng)
            : null;
        const startId =
          cmd.from?.id ?? gpsNearest?.id ?? routeStartIdRef.current ?? 'main-gate';
        const computed = findPhotoRoute(startId, cmd.to.id, SABI_PLACES);
        const startPlace = placeById.get(startId) ?? SABI_PLACES[0];

        setRouteStartId(startId);
        setRouteEndId(cmd.to.id);
        setSelectedId(startId);
        setShotIndex(0);
        setVoiceEnabled(true);

        if (cmd.openWalkMode) {
          setDrawerOpen(false);
          setViewMode('pov');
        }

        const routeLabel = computed
          ? `${startPlace.shortLabel} → ${cmd.to.shortLabel} · ${formatWalkTime(computed.totalDistanceM)}`
          : cmd.to.name;
        setVoiceStatus(`Heard "${cmd.raw}" · ${routeLabel}`);
        showToast(routeLabel);

        const script =
          cmd.openWalkMode || viewModeRef.current === 'pov'
            ? buildStepSpeech(startPlace, computed)
            : computed
              ? buildRouteSpeech(computed)
              : `Showing ${cmd.to.name}.`;
        speakMessage(script);

        if (cmd.useCurrentLocation && !userLocationRef.current && navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
              const nearest = findNearestPlace(here.lat, here.lng);
              if (distanceMeters(here, nearest) <= 3000) {
                setUserLocation(here);
                setRouteStartId(nearest.id);
                setSelectedId(nearest.id);
                setShotIndex(0);
                const refreshed = findPhotoRoute(nearest.id, cmd.to.id, SABI_PLACES);
                if (refreshed) {
                  setVoiceStatus(
                    `GPS start: ${nearest.shortLabel} → ${cmd.to.shortLabel} · ${formatWalkTime(refreshed.totalDistanceM)}`,
                  );
                }
              }
            },
            () => {},
            { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 },
          );
        }
        break;
      }

      case 'next-step':
      case 'prev-step': {
        const activeRoute = routeResultRef.current;
        if (!activeRoute || activeRoute.nodes.length < 2) {
          const msg = 'Set a destination first so you can step through directions.';
          setVoiceStatus(msg);
          speakMessage(msg);
          break;
        }
        const curIdx = Math.max(
          0,
          activeRoute.nodes.findIndex((n) => n.id === selectedIdRef.current),
        );
        const targetIdx =
          cmd.kind === 'next-step'
            ? Math.min(activeRoute.nodes.length - 1, curIdx + 1)
            : Math.max(0, curIdx - 1);
        const nextNode = activeRoute.nodes[targetIdx];
        setSelectedId(nextNode.id);
        setShotIndex(0);
        setVoiceEnabled(true);
        const stepMsg = buildStepSpeech(nextNode, activeRoute);
        setVoiceStatus(`Step ${targetIdx + 1} of ${activeRoute.nodes.length}: ${nextNode.shortLabel}`);
        showToast(nextNode.shortLabel);
        speakMessage(stepMsg);
        break;
      }

      case 'repeat': {
        setVoiceEnabled(true);
        const activeRoute = routeResultRef.current;
        const script =
          viewModeRef.current === 'pov' || !activeRoute
            ? buildStepSpeech(selectedPlaceRef.current, activeRoute)
            : buildRouteSpeech(activeRoute);
        setVoiceStatus('Repeating spoken directions…');
        speakMessage(script);
        break;
      }

      case 'stop-speaking':
        stopAudio();
        setVoiceStatus('Voice audio stopped.');
        break;

      case 'locate-me':
        setVoiceStatus('Checking your GPS location on campus…');
        handleLocateMe();
        break;

      case 'open-street-view': {
        setDrawerOpen(false);
        const activeRoute = routeResultRef.current;
        const focusNode = activeRoute?.nodes[0] ?? selectedPlaceRef.current;
        if (activeRoute && activeRoute.nodes.length > 0) {
          setSelectedId(focusNode.id);
          setShotIndex(0);
        }
        setViewMode('pov');
        setVoiceEnabled(true);
        setVoiceStatus(`Street View: ${focusNode.shortLabel}`);
        speakMessage(buildStepSpeech(focusNode, activeRoute));
        break;
      }

      case 'open-road-map':
        setDrawerOpen(false);
        setViewMode('map');
        setVoiceStatus('Switched to Road Map.');
        break;

      case 'unknown': {
        const msg = `Didn't match "${cmd.raw}". ${cmd.suggestion}`;
        setVoiceStatus(msg);
        showToast('Try saying a building like "ETF" or "Senate"');
        if (voiceEnabledRef.current) {
          speakMessage(`Sorry, I did not recognize that place. ${cmd.suggestion}`);
        }
        break;
      }
    }
  }

  function handleToggleVoiceListen() {
    stopAudio();
    if (listening) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setListening(false);
      setInterimTranscript('');
      return;
    }

    if (!voiceSupported) {
      setVoiceStatus(
        'Voice mic is unavailable on this browser. Type or tap a sample phrase below.',
      );
      return;
    }

    setInterimTranscript('');
    setVoiceStatus('Listening… speak your destination.');
    const handle = startVoiceListening({
      onInterim: (text) => setInterimTranscript(text),
      onResult: (alts) => {
        recognitionRef.current = null;
        setListening(false);
        setInterimTranscript('');
        executeVoiceAlternatives(alts);
      },
      onError: (errMsg) => {
        recognitionRef.current = null;
        setListening(false);
        setInterimTranscript('');
        setVoiceStatus(errMsg);
        showToast(errMsg);
      },
      onEnd: () => {
        recognitionRef.current = null;
        setListening(false);
        setInterimTranscript('');
      },
    });

    if (handle) {
      recognitionRef.current = handle;
      setListening(true);
    }
  }

  const startLabel = routeStartId ? (placeById.get(routeStartId)?.shortLabel ?? null) : null;

  return (
    <div className="map-page-wrapper">
      <div
        className={`toast-popup${toastMessage ? ' is-visible' : ''}`}
        role="status"
        aria-live="polite"
      >
        {toastMessage}
      </div>

      {viewMode === 'map' ? (
        <div className="geomap-page">
          <header className="geomap-head">
            <div>
              <h2 className="geomap-head__title">Campus Road Guide</h2>
              <p className="geomap-head__sub">
                Pick where you are and see the road with real photos
              </p>
            </div>
            <div className="map-mode-pill" role="tablist" aria-label="Map view mode">
              <button
                type="button"
                role="tab"
                aria-selected={true}
                className="map-mode-pill__btn is-active"
                onClick={() => setViewMode('map')}
              >
                Road Map
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={false}
                className="map-mode-pill__btn"
                onClick={() => setViewMode('pov')}
              >
                Street View
              </button>
            </div>
          </header>

          {/* Hands-free Voice Directions */}
          <VoiceGuideBar
            supported={voiceSupported}
            ttsSupported={ttsSupported}
            listening={listening}
            speaking={speaking}
            voiceEnabled={voiceEnabled}
            interimTranscript={interimTranscript}
            lastTranscript={lastTranscript}
            statusMessage={voiceStatus}
            hasRoute={routeResult !== null && routeResult.nodes.length > 1}
            onToggleListen={handleToggleVoiceListen}
            onSpeakRoute={handleSpeakRoute}
            onStopSpeaking={stopAudio}
            onToggleVoiceEnabled={handleToggleVoiceEnabled}
            onSubmitTextCommand={(phrase) => executeVoiceAlternatives([phrase])}
          />

          {/* Simple "Find Your Road" From -> To picker */}
          <section className="road-finder" aria-label="Find your road">
            <div className="road-finder__row">
              <label className="road-finder__label" htmlFor="road-from-select">
                I&apos;m at
              </label>
              <select
                id="road-from-select"
                className="road-finder__select"
                value={routeStartId ?? ''}
                onChange={(e) => {
                  const val = e.target.value || null;
                  setRouteStartId(val);
                  if (val) setSelectedId(val);
                }}
              >
                <option value="">Choose start place…</option>
                <optgroup label="Main Landmarks &amp; Schools">
                  {groupedSelectPlaces.landmarksAndSchools.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Lecture Halls">
                  {groupedSelectPlaces.lectureHalls.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Walkways &amp; Junctions">
                  {groupedSelectPlaces.walkways.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="road-finder__row">
              <label className="road-finder__label" htmlFor="road-to-select">
                Take me to
              </label>
              <select
                id="road-to-select"
                className="road-finder__select"
                value={routeEndId ?? ''}
                onChange={(e) => {
                  const val = e.target.value || null;
                  if (val && !routeStartId) setRouteStartId('main-gate');
                  setRouteEndId(val);
                }}
              >
                <option value="">Choose destination…</option>
                <optgroup label="Main Landmarks &amp; Schools">
                  {groupedSelectPlaces.landmarksAndSchools.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Lecture Halls">
                  {groupedSelectPlaces.lectureHalls.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Walkways &amp; Junctions">
                  {groupedSelectPlaces.walkways.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              <button
                type="button"
                className="road-finder__action"
                onClick={handleSwapRoute}
                aria-label="Swap start and destination"
                title="Swap start and destination"
              >
                ⇅
              </button>
              {(routeStartId || routeEndId) && (
                <button
                  type="button"
                  className="road-finder__action"
                  onClick={handleClearRoute}
                  aria-label="Clear road"
                  title="Browse freely without a route"
                >
                  ✕
                </button>
              )}
            </div>

            {/* First-week task shortcuts */}
            <div className="task-shortcut-row" aria-label="First week tasks">
              <span className="task-shortcut-label">First week:</span>
              {FRESHER_TASKS.map((task) => {
                const active = routeEndId === task.to;
                return (
                  <button
                    key={task.label}
                    type="button"
                    className={`task-shortcut-chip${active ? ' is-active' : ''}`}
                    onClick={() => handleTaskShortcut(task.label, task.to)}
                  >
                    {task.label}
                  </button>
                );
              })}
            </div>

            {/* 1-tap popular destinations */}
            <div className="quick-dest-row" aria-label="Popular destinations">
              {POPULAR_DEST_IDS.map((destId) => {
                const dest = placeById.get(destId);
                if (!dest) return null;
                const active = routeEndId === destId;
                return (
                  <button
                    key={destId}
                    type="button"
                    className={`quick-dest-chip${active ? ' is-active' : ''}`}
                    onClick={() => handleQuickDestination(destId)}
                  >
                    {dest.shortLabel}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Illustrated Campus Road Map */}
          {filteredPlaces.length === 0 && extraBuildings.length === 0 ? (
            <EmptyState title="No matching photo locations">
              <p className="muted">Try clearing your search or switching back to All places.</p>
            </EmptyState>
          ) : (
            <GeoPhotoMap
              places={filteredPlaces}
              allPlaces={SABI_PLACES}
              selectedId={selectedPlace.id}
              nearbyIds={nearbyIdSet}
              routeNodeIds={routeNodeIds}
              routeSummary={routeSummary}
              showWalkways={false}
              userLocation={userLocation}
              locating={locating}
              liveWalkActive={liveWalkActive}
              extraBuildings={extraBuildings}
              onSelectPlace={handleSelectPin}
              onSelectExtraBuilding={(b) => {
                const nearest =
                  nearestPlaceByBuildingId.get(b.id) ?? findNearestPlace(b.lat, b.lng, b.name);
                showToast(
                  `${b.name} · nearest photo: ${nearest.shortLabel} (${formatDistance(distanceMeters(b, nearest))})`,
                );
                selectPlace(nearest);
              }}
              onLocateMe={handleLocateMe}
              onToggleLiveWalk={handleToggleLiveWalk}
            />
          )}

          {/* Photo-by-photo road strip + selected place preview + nearby strip */}
          <PhotoExplorerDrawer
            place={selectedPlace}
            shotIndex={shotIndex}
            nearby={nearbyPlaces}
            routeStartId={routeStartId}
            routeStartLabel={startLabel}
            routeResult={routeResult}
            onSelectShot={setShotIndex}
            onSelectNearby={(place) => selectPlace(place)}
            onOpenWalkPov={() => {
              if (routeResult && routeResult.nodes.length > 0) {
                setSelectedId(routeResult.nodes[0].id);
                setShotIndex(0);
              }
              setViewMode('pov');
            }}
            onCopyCoords={handleCopyCoordinates}
            onRouteFromStart={() => {
              const startId = routeStartId ?? 'main-gate';
              setRouteStartId(startId);
              setRouteEndId(selectedPlace.id);
              const startName = placeById.get(startId)?.shortLabel ?? 'North Gate';
              showToast(`Road shown: ${startName} → ${selectedPlace.shortLabel}`);
            }}
            onSetRouteStart={() => handleSetRouteStart(selectedPlace)}
            onClearRoute={handleClearRoute}
            onSelectRouteStep={(stepPlace) => selectPlace(stepPlace)}
            ttsSupported={ttsSupported}
            speaking={speaking}
            onSpeakRoute={handleSpeakRoute}
            onStopSpeaking={stopAudio}
          />

          {/* Lower Browse & Synced Campus Directory */}
          <div
            className="section-head geomap-directory-head"
            style={{ marginTop: 18, marginBottom: 10 }}
          >
            <div>
              <h3 style={{ fontSize: '16px' }}>Browse all campus spots</h3>
              <p style={{ fontSize: '11px', color: 'var(--muted)' }}>
                Filter the map or search saved offline buildings
              </p>
            </div>
            {state === 'ready' && (
              <span className="geomap-directory-count" aria-live="polite">
                Showing {filteredBuildings.length} of {buildings.length} campus places
              </span>
            )}
          </div>

          <div className="search-input-box" style={{ marginBottom: 10 }}>
            <Icon name="search" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ETF, LT 1, Library, Abiola Hostel, Clinic, South Gate…"
              aria-label="Search campus buildings and photo locations"
            />
          </div>

          <div className="chip-row" style={{ marginBottom: 12 }}>
            {DIRECTORY_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                className={`chip-pill${directoryCategory === cat.key ? ' is-active' : ''}`}
                onClick={() => setDirectoryCategory(cat.key)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {state === 'loading' && <Loading label="Loading campus places…" />}
          {state === 'error' && error && <ErrorState message={error} onRetry={refresh} />}
          {stale && <StaleNotice />}

          {state === 'ready' && filteredBuildings.length === 0 && (
            <EmptyState title="No matching directory entries">
              <p className="muted">Try another building name or browse the photo pins above.</p>
            </EmptyState>
          )}

          <ul className="auth-dept-list" style={{ marginTop: 8 }}>
            {filteredBuildings.map((b) => {
              const nearest =
                nearestPlaceByBuildingId.get(b.id) ?? findNearestPlace(b.lat, b.lng, b.name);
              const thumb = nearest.shots[0].thumbSrc;
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    className="pov-place-item"
                    onClick={() => selectBuildingDestination(b)}
                  >
                    <img
                      src={thumb}
                      alt=""
                      className="pov-place-item__img"
                      width={52}
                      height={52}
                      loading="lazy"
                    />
                    <div className="pov-place-item__body">
                      <strong>{b.name}</strong>
                      {b.description && <small>{b.description}</small>}
                      <VerifiedMeta
                        verification={b.verification}
                        updatedAt={b.updated_at}
                      />
                    </div>
                    <span className="auth-dept-item__badge">View →</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <>
          <WalkPovStage
            place={selectedPlace}
            shotIndex={shotIndex}
            nearby={nearbyPlaces}
            routeResult={routeResult}
            routeEstimate={routeEstimate}
            liveWalkActive={liveWalkActive}
            onToggleLiveWalk={handleToggleLiveWalk}
            onSelectShot={setShotIndex}
            onJumpToPlace={(place) => {
              selectPlace(place, true);
              if (voiceEnabledRef.current) {
                speakMessage(buildStepSpeech(place, routeResult));
              }
            }}
            onOpenSearchDrawer={() => setDrawerOpen(true)}
            onExitPov={() => {
              setDrawerOpen(false);
              setViewMode('map');
            }}
            voiceSupported={voiceSupported}
            ttsSupported={ttsSupported}
            listening={listening}
            speaking={speaking}
            voiceEnabled={voiceEnabled}
            interimTranscript={interimTranscript}
            onToggleVoiceListen={handleToggleVoiceListen}
            onSpeakCurrentStep={handleSpeakCurrentStep}
            onStopSpeaking={stopAudio}
            onToggleVoiceEnabled={handleToggleVoiceEnabled}
          />

          {/* Quick Jump Bottom Sheet in Street View mode */}
          {drawerOpen && (
            <div
              className="auth-sheet-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="map-dest-title"
              onClick={(e) => {
                if (e.target === e.currentTarget) setDrawerOpen(false);
              }}
            >
              <div className="auth-dept-sheet">
                <div className="auth-glass__handle" />
                <div className="auth-dept-sheet__header">
                  <strong id="map-dest-title">Jump to any photo spot</strong>
                  <button
                    type="button"
                    className="auth-dept-sheet__done"
                    onClick={() => setDrawerOpen(false)}
                  >
                    Close
                  </button>
                </div>

                <div className="auth-input-shell auth-dept-sheet__search">
                  <Icon name="search" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search LT 1, ETF, SLIT, SEMS, SBMS, walkway…"
                    aria-label="Search photo locations"
                  />
                </div>

                <ul className="auth-dept-list">
                  {filteredPlaces.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        className="pov-place-item"
                        onClick={() => selectPlace(p, true)}
                      >
                        <img
                          src={p.shots[0].thumbSrc}
                          alt=""
                          className="pov-place-item__img"
                          width={52}
                          height={52}
                          loading="lazy"
                        />
                        <div className="pov-place-item__body">
                          <strong>{p.name}</strong>
                          <small>
                            {p.zone} · {p.shots.length} photo{p.shots.length === 1 ? '' : 's'}
                          </small>
                          <VerifiedMeta
                            verification={p.verification}
                            updatedAt={p.capturedAt}
                          />
                        </div>
                        <span className="auth-dept-item__badge">Explore →</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
