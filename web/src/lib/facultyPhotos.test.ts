// @ts-ignore -- Node built-in used in Vitest; @types/node is not in web/package.json
import { existsSync } from 'node:fs';
// @ts-ignore -- Node built-in used in Vitest; @types/node is not in web/package.json
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { faculties } from '../mocks/fixtures';
import { FACULTY_PHOTO_SIZE, getFacultyPhoto } from './facultyPhotos';

const rootDir = (globalThis as unknown as { process: { cwd: () => string } }).process.cwd();

describe('faculty building photos', () => {
  it('uses a uniform 16:9 aspect ratio (800x450)', () => {
    expect(FACULTY_PHOTO_SIZE.width / FACULTY_PHOTO_SIZE.height).toBeCloseTo(16 / 9, 3);
  });

  it('provides an existing WebP building photo for every school in fixtures and returns undefined for unknown codes', () => {
    for (const fac of faculties) {
      const photo = getFacultyPhoto(fac.short_name);
      expect(photo, `Missing photo for ${fac.short_name}`).toBeDefined();
      const abs = resolve(rootDir, 'public', photo!.src.slice(1));
      expect(existsSync(abs), `File missing: ${abs}`).toBe(true);
    }
    expect(getFacultyPhoto('UNKNOWN')).toBeUndefined();
    expect(getFacultyPhoto(null)).toBeUndefined();
  });
});
