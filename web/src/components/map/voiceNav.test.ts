import { describe, expect, it } from 'vitest';
import { findPhotoRoute } from './geo';
import { SABI_PLACES } from './sabiPlaces';
import {
  buildRouteSpeech,
  buildStepSpeech,
  normalizeSpokenText,
  parseVoiceCommand,
  pickBestVoiceCommand,
  resolveSpokenPlace,
} from './voiceNav';

describe('voice navigation parser & spoken scripts', () => {
  it('normalizes spoken acronyms, numbers, and landmarks', () => {
    expect(normalizeSpokenText('Take me to E T F, please!')).toBe('take me to etf please');
    expect(normalizeSpokenText('walk to L T one')).toBe('walk to lt 1');
    expect(normalizeSpokenText('Three in One hall')).toBe('3-in-1 hall');
    expect(normalizeSpokenText('one thousand capacity')).toBe('1k');

    expect(resolveSpokenPlace('E T F')?.id).toBe('etf');
    expect(resolveSpokenPlace('L T one')?.id).toBe('lt-1');
    expect(resolveSpokenPlace('three in one')?.id).toBe('three-in-one');
    expect(resolveSpokenPlace('1000 capacity')?.id).toBe('new-1k-cap');
    expect(resolveSpokenPlace('G N S building')?.id).toBe('gns-building');
    expect(resolveSpokenPlace('First Bank')?.id).toBe('fbn-old-1k');
    expect(resolveSpokenPlace('100L clearance')?.id).toBe('senate');
  });

  it('parses from-to, to-from, current location, and single destination queries', () => {
    const cmd1 = parseVoiceCommand('From Senate to SBMS');
    expect(cmd1.kind).toBe('route');
    if (cmd1.kind === 'route') {
      expect(cmd1.from?.id).toBe('senate');
      expect(cmd1.to.id).toBe('sbms');
      expect(cmd1.useCurrentLocation).toBe(false);
    }

    const cmd2 = parseVoiceCommand('Take me to ETF from North Gate');
    expect(cmd2.kind).toBe('route');
    if (cmd2.kind === 'route') {
      expect(cmd2.from?.id).toBe('main-gate');
      expect(cmd2.to.id).toBe('etf');
    }

    const cmd3 = parseVoiceCommand('Directions from my location to GNS');
    expect(cmd3.kind).toBe('route');
    if (cmd3.kind === 'route') {
      expect(cmd3.from).toBeNull();
      expect(cmd3.useCurrentLocation).toBe(true);
      expect(cmd3.to.id).toBe('gns-building');
    }

    const cmd4 = parseVoiceCommand('Walk me to LT one');
    expect(cmd4.kind).toBe('route');
    if (cmd4.kind === 'route') {
      expect(cmd4.to.id).toBe('lt-1');
      expect(cmd4.openWalkMode).toBe(true);
    }

    const bare = parseVoiceCommand('Senate');
    expect(bare.kind).toBe('route');
    if (bare.kind === 'route') {
      expect(bare.to.id).toBe('senate');
      expect(bare.from).toBeNull();
    }
  });

  it('parses hands-free playback and step control commands', () => {
    expect(parseVoiceCommand('Next step').kind).toBe('next-step');
    expect(parseVoiceCommand('go back').kind).toBe('prev-step');
    expect(parseVoiceCommand('repeat directions').kind).toBe('repeat');
    expect(parseVoiceCommand('stop speaking').kind).toBe('stop-speaking');
    expect(parseVoiceCommand('where am I').kind).toBe('locate-me');
    expect(parseVoiceCommand('open street view').kind).toBe('open-street-view');
    expect(parseVoiceCommand('back to map').kind).toBe('open-road-map');
  });

  it('picks the best recognition alternative and reports helpful fallback when unknown', () => {
    const picked = pickBestVoiceCommand(['take me to ETS', 'take me to ETF']);
    expect(picked.kind).toBe('route');
    if (picked.kind === 'route') {
      expect(picked.to.id).toBe('etf');
    }

    const unknown = parseVoiceCommand('order pizza');
    expect(unknown.kind).toBe('unknown');
    if (unknown.kind === 'unknown') {
      expect(unknown.suggestion).toContain('ETF');
    }
  });

  it('builds natural spoken route and step scripts without arrow symbols', () => {
    const route = findPhotoRoute('senate', 'etf', SABI_PLACES);
    expect(route).not.toBeNull();

    const routeSpeech = buildRouteSpeech(route!);
    expect(routeSpeech).toContain('Directions from Senate to ETF');
    expect(routeSpeech).toContain('Step 1:');
    expect(routeSpeech).toContain('Arrive at ETF Lecture Theatre');
    expect(routeSpeech).not.toContain('→');

    const firstStep = buildStepSpeech(route!.nodes[0], route);
    expect(firstStep).toContain(`Step 1 of ${route!.nodes.length}`);
    expect(firstStep).toContain('At Senate');
    expect(firstStep).toContain('Look out for:');

    const arrived = buildStepSpeech(route!.nodes[route!.nodes.length - 1], route);
    expect(arrived).toContain('You have arrived at ETF Lecture Theatre');
  });
});
