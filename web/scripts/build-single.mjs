// Builds one self-contained HTML file that runs from disk (file://) with no
// server, no install and no network. Output: dist-single/LUTA-FUTA-Fresher-Companion.html
//
//   node scripts/build-single.mjs
//
// Why this exists: the shipped build is a PWA with hashed chunks, absolute asset
// paths and path-based routing — none of which survive being double-clicked.
import { execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(webRoot, 'dist-single');

console.log('› building single-file preview…');
execFileSync(process.execPath, [
  join(webRoot, 'node_modules', 'vite', 'bin', 'vite.js'),
  'build',
  '--config',
  'vite.single.config.ts',
], {
  cwd: webRoot,
  stdio: 'inherit',
  env: { ...process.env, VITE_SINGLE_FILE: 'true' },
});

const assetDir = join(outDir, 'assets');
const assets = await readdir(assetDir);
const jsName = assets.find((f) => f.endsWith('.js'));
const cssName = assets.find((f) => f.endsWith('.css'));
if (!jsName) throw new Error('no JS bundle produced');

let js = await readFile(join(assetDir, jsName), 'utf8');
let css = cssName ? await readFile(join(assetDir, cssName), 'utf8') : '';

// Public images are referenced as absolute paths in the app (and possibly in
// CSS); inline every one so the single file has no external requests.
async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

const mimeFor = (file) =>
  file.endsWith('.webp')
    ? 'image/webp'
    : file.endsWith('.png')
      ? 'image/png'
      : file.endsWith('.svg')
        ? 'image/svg+xml'
        : file.endsWith('.avif')
          ? 'image/avif'
          : 'image/jpeg';

let inlined = 0;
try {
  for await (const file of walk(join(outDir, 'images'))) {
    const bytes = await readFile(file);
    const rel = file.slice(outDir.length + 1).split('\\').join('/');
    const dataUri = `data:${mimeFor(file)};base64,${bytes.toString('base64')}`;
    js = js.split(`/${rel}`).join(dataUri);
    css = css.split(`/${rel}`).join(dataUri);
    inlined += 1;
  }
} catch {
  // No images is not fatal.
}

let html = await readFile(join(outDir, 'index.html'), 'utf8');

// Favicon -> data URI so the tab still looks right offline.
try {
  const icon = await readFile(join(outDir, 'icons', 'icon-192.png'));
  const dataUri = `data:image/png;base64,${icon.toString('base64')}`;
  html = html.replace(/(?:\.\/|\/)?icons\/icon-192\.png/g, () => dataUri);
} catch {
  // Optional.
}

// Replacer functions: the bundle contains `$&` and `$'` sequences that a string
// replacement would expand into the matched tag and corrupt the file.
html = html
  .replace(/<link[^>]+rel="modulepreload"[^>]*>/g, '')
  .replace(/<link[^>]+rel="manifest"[^>]*>/g, '')
  .replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/, '')
  .replace(/<link[^>]+rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`);

// The bundle is emitted as a deferred module, but a classic inline script runs
// where it sits — so it must go at the end of <body>, after #root exists.
html = html.replace(
  '</body>',
  () => `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>\n  </body>`,
);

const target = join(outDir, 'LUTA-FUTA-Fresher-Companion.html');
await writeFile(target, html, 'utf8');

const { size } = await stat(target);
console.log(`✓ ${target}`);
console.log(`  ${(size / 1024).toFixed(0)} KB, ${inlined} image(s) inlined`);
