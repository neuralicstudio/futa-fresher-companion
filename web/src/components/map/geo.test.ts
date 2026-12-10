import { describe, expect, it } from 'vitest';
import {
  bearingDegrees,
  compassLabel,
  createGeoBounds,
  describeTurn,
  distanceMeters,
  findPhotoRoute,
  projectPoint,
  smoothPathD,
} from './geo';
import { resolvePlaceQuery, SABI_PLACES } from './sabiPlaces';

describe('geo projection & Sabi dataset', () => {
  it('contains all 55 Sabi field photos across named geo-nodes', () => {
    const sabiShots = SABI_PLACES.flatMap((p) =>
      p.shots.filter((s) => s.fullSrc.startsWith('/images/sabi/')),
    );
    expect(sabiShots).toHaveLength(55);
    const ids = new Set(sabiShots.map((s) => s.id));
    expect(ids.size).toBe(55);
  });

  it('has valid connectedIds references on every geo-node', () => {
    const placeIds = new Set(SABI_PLACES.map((p) => p.id));
    for (const p of SABI_PLACES) {
      for (const target of p.connectedIds) {
        expect(placeIds.has(target)).toBe(true);
      }
    }
  });

  it('projects north above south and east right of west with metric accuracy', () => {
    const bounds = createGeoBounds(SABI_PLACES, 1000, 860, 90);
    const simme = SABI_PLACES.find((p) => p.id === 'simme')!;
    const sbms = SABI_PLACES.find((p) => p.id === 'sbms')!;
    const pNorth = projectPoint(simme, bounds);
    const pSouth = projectPoint(sbms, bounds);
    expect(pNorth.y).toBeLessThan(pSouth.y);
    expect(pNorth.x).toBeGreaterThan(pSouth.x);

    const dist = distanceMeters(sbms, simme);
    expect(dist).toBeGreaterThan(700);
    expect(dist).toBeLessThan(950);

    const deg = bearingDegrees(sbms, simme);
    expect(compassLabel(deg)).toBe('NE');
  });

  it('finds a shortest walkable photo route across the campus graph', () => {
    const route = findPhotoRoute('main-gate', 'sbms', SABI_PLACES);
    expect(route).not.toBeNull();
    expect(route!.nodes[0].id).toBe('main-gate');
    expect(route!.nodes[route!.nodes.length - 1].id).toBe('sbms');
    expect(route!.legs.length).toBe(route!.nodes.length - 1);
    expect(route!.totalDistanceM).toBeGreaterThan(600);
    expect(route!.totalDistanceM).toBeLessThan(1500);
    expect(route!.legs[0].turnCue).toBe('Start walking this way');
    expect(describeTurn(0, 90)).toEqual({ cue: 'Turn right', arrow: '→' });
    expect(describeTurn(0, 270)).toEqual({ cue: 'Turn left', arrow: '←' });
    expect(describeTurn(10, 20)).toEqual({ cue: 'Keep going straight', arrow: '↑' });
  });

  it('builds smooth SVG Bezier paths and resolves deep-link queries', () => {
    expect(smoothPathD([])).toBe('');
    expect(smoothPathD([{ x: 0, y: 0 }])).toBe('');
    expect(smoothPathD([{ x: 0, y: 0 }, { x: 10, y: 20 }])).toBe('M 0.0 0.0 L 10.0 20.0');
    const curved = smoothPathD([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ]);
    expect(curved).toContain('Q 10.0 0.0 10.0 5.0');

    expect(resolvePlaceQuery('ETF Lecture Theatre · Obakekere')?.id).toBe('etf');
    expect(resolvePlaceQuery('SLIT')?.id).toBe('slit-main');
    expect(resolvePlaceQuery('100L Clearance')?.id).toBe('senate');
    expect(resolvePlaceQuery('unknown-xyz')).toBeNull();
  });
});
