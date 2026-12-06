// Pure voice-command parser, spoken route builder, and zero-dependency
// Web Speech API wrappers for hands-free FUTA campus navigation.
import {
  formatDistance,
  formatWalkTime,
  type PhotoRouteResult,
} from './geo';
import { resolvePlaceQuery, SABI_PLACES, type SabiGeoPlace } from './sabiPlaces';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export type VoiceCommand =
  | { kind: 'next-step'; raw: string }
  | { kind: 'prev-step'; raw: string }
  | { kind: 'repeat'; raw: string }
  | { kind: 'stop-speaking'; raw: string }
  | { kind: 'locate-me'; raw: string }
  | { kind: 'open-street-view'; raw: string }
  | { kind: 'open-road-map'; raw: string }
  | {
      kind: 'route';
      from: SabiGeoPlace | null;
      to: SabiGeoPlace;
      useCurrentLocation: boolean;
      openWalkMode: boolean;
      raw: string;
    }
  | { kind: 'unknown'; raw: string; suggestion: string };

const VOICE_HELP_SUGGESTION =
  'Try saying "Take me to ETF", "From Senate to SBMS", or "Next step".';

const ACRONYM_REPLACEMENTS: [RegExp, string][] = [
  [/\be\s*t\s*f\b/g, 'etf'],
  [/\bl\s*t\s*(?:1|one)\b/g, 'lt 1'],
  [/\blecture\s+theat(?:re|er)\s*(?:1|one)\b/g, 'lt 1'],
  [/\bg\s*n\s*s\b/g, 'gns'],
  [/\bgeneral\s+studies\b/g, 'gns'],
  [/\bs\s*l\s*i\s*t\b/g, 'slit'],
  [/\blogistics(?:\s+and\s+innovation\s+tech(?:nology)?)?\b/g, 'slit'],
  [/\bs\s*e\s*m\s*s\b/g, 'sems'],
  [/\bearth\s+and\s+mineral(?:\s+sciences?)?\b/g, 'sems'],
  [/\bmineral\s+sciences?\b/g, 'sems'],
  [/\bs\s*b\s*m\s*s\b/g, 'sbms'],
  [/\bbasic\s+medical(?:\s+sciences?)?\b/g, 'sbms'],
  [/\bmedical(?:\s+sciences?)?\b/g, 'sbms'],
  [/\bs\s*p\s*s\b/g, 'sps'],
  [/\bphysical\s+sciences?\b/g, 'sps'],
  [/\bs\s*a\s*a\s*t\b/g, 'saat'],
  [/\bagriculture\b/g, 'saat'],
  [/\bs\s*i\s*m\s*m\s*e\b/g, 'simme'],
  [/\bmining\b/g, 'simme'],
  [/\bmetallurgical\b/g, 'simme'],
  [/\bs\s*l\s*s\b/g, 'sls'],
  [/\blife\s+sciences?\b/g, 'sls'],
  [/\bf\s*b\s*n\b/g, 'fbn'],
  [/\bfirst\s+bank\b/g, 'fbn'],
  [/\b(?:three|3)\s*[-]?\s*in\s*[-]?\s*(?:one|1)\b/g, '3-in-1'],
  [/\b(?:two|2)\s*[-]?\s*in\s*[-]?\s*(?:one|1)\b/g, '2-in-1'],
  [/\b(?:one\s+thousand|1,?000)\s+cap(?:acity)?\b/g, '1k'],
  [/\b(?:1\s+k|one\s+k)\b/g, '1k'],
  [/\bnorth\s*gate\b/g, 'north gate'],
  [/\bs\s*e\s*t\b/g, 'set'],
];

const EXTRA_VOICE_ALIASES: [RegExp, string][] = [
  [/\bnew\s*1k\b/, 'new-1k-cap'],
  [/\bold\s*1k\b/, 'fbn-old-1k'],
  [/\bbrick\s*(?:path|walkway)\b/, 'central-brick-walkway'],
  [/\bplaza\b/, 'junction-1k-3in1'],
  [/\badmin(?:istration)?\b/, 'senate'],
  [/\bwalkway\b/, 'central-brick-walkway'],
];

const CURRENT_LOCATION_PHRASE =
  /^(?:here|my\s+location|where\s+i\s+am|current\s+location|this\s+place|this\s+spot)$/;

/**
 * Normalize speech transcripts so spoken acronyms, numbers, and punctuation
 * match FUTA campus building names consistently.
 */
export function normalizeSpokenText(raw: string): string {
  let text = raw
    .toLowerCase()
    .replace(/[.,?!;:'"()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, replacement] of ACRONYM_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, ' ').trim();
}

function stripLeadingFillers(phrase: string): string {
  return phrase
    .replace(/^(?:please|the|to|at|from|near)\s+/g, '')
    .trim();
}

function findPlaceById(id: string, places: SabiGeoPlace[]): SabiGeoPlace | null {
  return places.find((p) => p.id === id) ?? null;
}

/**
 * Resolve a spoken location phrase to a SabiGeoPlace, tolerating spoken filler
 * words and campus landmarks like "Student Affairs", "First Bank", or "3 in 1".
 */
export function resolveSpokenPlace(
  phrase: string,
  places: SabiGeoPlace[] = SABI_PLACES,
): SabiGeoPlace | null {
  const norm = stripLeadingFillers(normalizeSpokenText(phrase));
  if (!norm) return null;

  if (/\bstudent\s+affairs?\b/.test(norm)) {
    const id = /\b(way|road|walkway)\b/.test(norm)
      ? 'saat-student-affairs-way'
      : 'senate';
    const hit = findPlaceById(id, places);
    if (hit) return hit;
  }

  for (const [pattern, targetId] of EXTRA_VOICE_ALIASES) {
    if (pattern.test(norm)) {
      const hit = findPlaceById(targetId, places);
      if (hit) return hit;
    }
  }

  const direct = resolvePlaceQuery(norm, places);
  if (direct) return direct;

  const withoutSuffix = norm
    .replace(/\s+(?:building|hall|complex|centre|center)$/g, '')
    .trim();
  if (withoutSuffix && withoutSuffix !== norm) {
    return resolvePlaceQuery(withoutSuffix, places);
  }

  return null;
}

function stripRouteLeadIn(text: string): string {
  return text
    .replace(
      /^(?:(?:please|hey|ok|okay)\s+)*(?:(?:can\s+you|could\s+you|i\s+want\s+to|i\s+need\s+to|show\s+me|give\s+me|get\s+me)\s+)?(?:(?:how\s+do\s+i\s+get|how\s+to\s+get|take\s+me|directions|navigate|guide\s+me|walk\s+me|start\s+walking|street\s+view|walk|go|route|where\s+is|find|show|open)\s+)?/i,
      '',
    )
    .replace(/^to\s+/i, '')
    .trim();
}

/**
 * Parse a spoken or typed natural-language campus navigation request into a
 * structured VoiceCommand.
 */
export function parseVoiceCommand(
  transcript: string,
  places: SabiGeoPlace[] = SABI_PLACES,
): VoiceCommand {
  const raw = transcript.trim();
  const norm = normalizeSpokenText(raw);
  if (!norm) {
    return { kind: 'unknown', raw, suggestion: VOICE_HELP_SUGGESTION };
  }

  // Control commands checked first so short phrases never misroute.
  if (
    /^(?:next|next\s+step|continue|go\s+forward|move\s+forward|forward)$/.test(norm)
  ) {
    return { kind: 'next-step', raw };
  }
  if (
    /^(?:prev|previous|previous\s+step|go\s+back|back|last\s+step)$/.test(norm)
  ) {
    return { kind: 'prev-step', raw };
  }
  if (
    /^(?:repeat|say\s+again|read\s+again|read\s+directions?|speak\s+directions?|repeat\s+directions?)$/.test(
      norm,
    )
  ) {
    return { kind: 'repeat', raw };
  }
  if (
    /^(?:stop|stop\s+speaking|stop\s+audio|quiet|mute|be\s+quiet|shut\s+up)$/.test(
      norm,
    )
  ) {
    return { kind: 'stop-speaking', raw };
  }
  if (/^(?:where\s+am\s+i|my\s+location|locate\s+me|find\s+me)$/.test(norm)) {
    return { kind: 'locate-me', raw };
  }
  if (
    /^(?:street\s+view|open\s+street\s+view|walk\s+mode|start\s+walking|full\s+screen)$/.test(
      norm,
    )
  ) {
    return { kind: 'open-street-view', raw };
  }
  if (
    /^(?:road\s+map|show\s+map|open\s+map|back\s+to\s+map|map\s+view)$/.test(norm)
  ) {
    return { kind: 'open-road-map', raw };
  }

  const openWalkMode =
    /\b(?:walk\s+me\s+to|start\s+walking\s+to|street\s+view\s+to|guide\s+me\s+walking\s+to)\b/.test(
      norm,
    );

  // Pattern 1: "... from <A> to <B>"
  const fromToMatch = norm.match(/\bfrom\s+(.+?)\s+\bto\s+(.+)$/);
  if (fromToMatch) {
    const fromPhrase = stripLeadingFillers(fromToMatch[1]);
    const toPlace = resolveSpokenPlace(fromToMatch[2], places);
    if (toPlace) {
      if (CURRENT_LOCATION_PHRASE.test(fromPhrase)) {
        return {
          kind: 'route',
          from: null,
          to: toPlace,
          useCurrentLocation: true,
          openWalkMode,
          raw,
        };
      }
      const fromPlace = resolveSpokenPlace(fromPhrase, places);
      if (fromPlace) {
        return {
          kind: 'route',
          from: fromPlace,
          to: toPlace,
          useCurrentLocation: false,
          openWalkMode,
          raw,
        };
      }
    }
  }

  // Pattern 2: "<intent?> <B> from <A>" (e.g. "Take me to ETF from Senate")
  const stripped = stripRouteLeadIn(norm);
  const toFromMatch = stripped.match(/^(.+?)\s+\bfrom\s+(.+)$/);
  if (toFromMatch) {
    const toPlace = resolveSpokenPlace(toFromMatch[1], places);
    const fromPhrase = stripLeadingFillers(toFromMatch[2]);
    if (toPlace) {
      if (CURRENT_LOCATION_PHRASE.test(fromPhrase)) {
        return {
          kind: 'route',
          from: null,
          to: toPlace,
          useCurrentLocation: true,
          openWalkMode,
          raw,
        };
      }
      const fromPlace = resolveSpokenPlace(fromPhrase, places);
      if (fromPlace) {
        return {
          kind: 'route',
          from: fromPlace,
          to: toPlace,
          useCurrentLocation: false,
          openWalkMode,
          raw,
        };
      }
    }
  }

  // Pattern 3: Single destination (e.g. "Take me to ETF", "100L clearance", "Senate")
  const singlePlace = resolveSpokenPlace(stripped || norm, places);
  if (singlePlace) {
    return {
      kind: 'route',
      from: null,
      to: singlePlace,
      useCurrentLocation: false,
      openWalkMode,
      raw,
    };
  }

  return { kind: 'unknown', raw, suggestion: VOICE_HELP_SUGGESTION };
}

/**
 * Evaluate recognition n-best alternatives in order and pick the first transcript
 * that resolves to a valid navigation command.
 */
export function pickBestVoiceCommand(
  alternatives: string[],
  places: SabiGeoPlace[] = SABI_PLACES,
): VoiceCommand {
  let fallback: VoiceCommand | null = null;
  for (const alt of alternatives) {
    const trimmed = alt.trim();
    if (!trimmed) continue;
    const parsed = parseVoiceCommand(trimmed, places);
    if (!fallback) fallback = parsed;
    if (parsed.kind !== 'unknown') return parsed;
  }
  return (
    fallback ?? {
      kind: 'unknown',
      raw: alternatives[0] ?? '',
      suggestion: VOICE_HELP_SUGGESTION,
    }
  );
}

/**
 * Build a plain-English spoken overview + step-by-step walking script for a
 * computed campus route. Uses plain words (no arrow symbols) for clear TTS.
 */
export function buildRouteSpeech(route: PhotoRouteResult<SabiGeoPlace>): string {
  if (route.nodes.length === 0) return '';
  const start = route.nodes[0];
  const dest = route.nodes[route.nodes.length - 1];
  if (route.nodes.length === 1) {
    return `You are already at ${dest.name}. Look out for: ${dest.landmarkTip}`;
  }

  const intro = `Directions from ${start.shortLabel} to ${dest.shortLabel}, about ${formatWalkTime(route.totalDistanceM)} (${formatDistance(route.totalDistanceM)}).`;
  const steps = route.legs.map((leg, idx) => {
    const nextNode = route.nodes[idx + 1];
    return `Step ${idx + 1}: ${leg.turnCue} to ${nextNode.shortLabel}, about ${formatWalkTime(leg.distanceM)}.`;
  });
  const arrival = `Arrive at ${dest.name}. Look out for: ${dest.landmarkTip}`;
  return [intro, ...steps, arrival].join(' ');
}

/**
 * Build a short spoken instruction for the current photo step (used in Street View
 * and GPS Live Walk auto-guidance).
 */
export function buildStepSpeech(
  place: SabiGeoPlace,
  routeResult: PhotoRouteResult<SabiGeoPlace> | null,
): string {
  if (!routeResult || routeResult.nodes.length <= 1) {
    return `${place.name}. ${place.description} Look out for: ${place.landmarkTip}`;
  }

  const idx = routeResult.nodes.findIndex((n) => n.id === place.id);
  if (idx < 0) {
    return `${place.name}. Look out for: ${place.landmarkTip}`;
  }

  const nextNode =
    idx < routeResult.nodes.length - 1 ? routeResult.nodes[idx + 1] : null;
  const nextLeg = nextNode ? routeResult.legs[idx] : null;

  if (!nextNode || !nextLeg) {
    return `You have arrived at ${place.name}. Look out for: ${place.landmarkTip}`;
  }

  return `Step ${idx + 1} of ${routeResult.nodes.length}. At ${place.shortLabel}. ${nextLeg.turnCue} to ${nextNode.shortLabel}, about ${formatWalkTime(nextLeg.distanceM)}. Look out for: ${place.landmarkTip}`;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech engine teardown errors
  }
}

export function speakText(
  text: string,
  opts?: {
    onStart?: () => void;
    onEnd?: () => void;
    rate?: number;
  },
): boolean {
  const clean = text.trim();
  if (!clean || !isSpeechSynthesisSupported()) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const preferredVoice =
      voices.find((v) => v.lang.toLowerCase() === 'en-ng') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.lang = preferredVoice?.lang ?? 'en-NG';
    utterance.rate = opts?.rate ?? 1;
    utterance.onstart = () => opts?.onStart?.();
    utterance.onend = () => opts?.onEnd?.();
    utterance.onerror = () => opts?.onEnd?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    opts?.onEnd?.();
    return false;
  }
}

function mapRecognitionError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was blocked. Allow mic permission or type your request below.';
    case 'no-speech':
      return 'Did not hear anything. Tap the mic again and say a destination like "ETF".';
    case 'audio-capture':
      return 'No microphone was found on this device. You can still type or tap a request below.';
    case 'network':
      return 'Speech-to-text needs an internet connection on this browser. Typed commands & audio directions still work offline.';
    case 'aborted':
      return 'Voice listening stopped.';
    default:
      return 'Could not recognize speech. Try again or type a place below.';
  }
}

/**
 * Start a one-shot browser speech recognition session returning n-best transcript
 * alternatives when the user finishes speaking.
 */
export function startVoiceListening(handlers: {
  onInterim?: (text: string) => void;
  onResult: (alternatives: string[]) => void;
  onError: (message: string) => void;
  onEnd?: () => void;
}): { stop: () => void } | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  let settled = false;
  const recognition = new Ctor();
  recognition.lang = 'en-NG';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  recognition.onresult = (ev) => {
    const resultCount = ev.results.length;
    if (resultCount === 0) return;

    let interim = '';
    const finalAlternatives: string[] = [];
    for (let i = ev.resultIndex; i < resultCount; i++) {
      const res = ev.results[i];
      if (!res || res.length === 0) continue;
      if (res.isFinal) {
        for (let j = 0; j < res.length; j++) {
          const t = res[j]?.transcript?.trim();
          if (t) finalAlternatives.push(t);
        }
      } else {
        const t = res[0]?.transcript?.trim();
        if (t) interim = t;
      }
    }

    if (interim) handlers.onInterim?.(interim);
    if (finalAlternatives.length > 0 && !settled) {
      settled = true;
      handlers.onResult(finalAlternatives);
    }
  };

  recognition.onerror = (ev) => {
    if (settled) return;
    settled = true;
    handlers.onError(mapRecognitionError(ev.error));
  };

  recognition.onend = () => {
    handlers.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    handlers.onError('Could not start microphone. Please try again.');
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        try {
          recognition.abort();
        } catch {
          // Ignore teardown error
        }
      }
    },
  };
}
