// @ts-ignore -- Node built-in used in Vitest; @types/node is not in web/package.json
import { existsSync } from 'node:fs';
// @ts-ignore -- Node built-in used in Vitest; @types/node is not in web/package.json
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HOME_HERO_GATE } from '../pages/Home';

const rootDir = (globalThis as unknown as { process: { cwd: () => string } }).process.cwd();

describe('Home South Gate hero asset', () => {
  it('points to existing optimized FUTA South Gate WebP files with accessible alt text', () => {
    expect(HOME_HERO_GATE.srcSmall).toBe('/images/gate-360.webp');
    expect(HOME_HERO_GATE.srcLarge).toBe('/images/gate-577.webp');
    expect(HOME_HERO_GATE.alt.toLowerCase()).toContain('south gate');
    expect(existsSync(resolve(rootDir, 'public', HOME_HERO_GATE.srcSmall.slice(1)))).toBe(true);
    expect(existsSync(resolve(rootDir, 'public', HOME_HERO_GATE.srcLarge.slice(1)))).toBe(true);
  });
});
