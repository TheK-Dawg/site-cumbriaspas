// Same-origin copies + smaller WebP widths of the R2 photos the built site uses (PageSpeed round, 7 Dec 2026).
//
//   npm run build && node scripts/img-variants.mjs && npm run build
//
// 1. Scans dist/**/*.html (or $SCAN_DIST) plus the existing map for R2 `cumbriaspas/<folder>/web/<name>.webp` URLs (the 1600px web copies).
// 2. Copies each one BYTE-IDENTICAL to public/img/<folder>/<name>.webp (same pixels, served from the site's own
//    origin so the page needs no second connection before the hero paints). R2 stays the source of truth; nothing
//    there is changed or deleted. The full-size originals (lightbox `data-full`) stay on R2.
// 3. Writes narrower WebPs (<name>-<w>.webp, widths below the original only) resized from that same web copy, so
//    framing, crop and colour are identical; only the pixel count drops.
// 4. Writes src/data/img-local.json (R2 URL -> local path, size, widths). src/lib/media.ts reads it; any URL not in
//    it (e.g. a new drip article's photo) keeps its R2 src exactly as before.
// Existing files are kept, so re-runs only process new photos. Concurrency 1 (sharp), bounded memory.
import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = process.env.SCAN_DIST || join(ROOT, 'dist');
const OUT = join(ROOT, 'public/img');
const MAP = join(ROOT, 'src/data/img-local.json');
const WIDTHS = [240, 400, 560, 720, 960];
const QUALITY = 82;
const RE = /https:\/\/pub-8fc74d04f59d45b0bc844908de647a05\.r2\.dev\/cumbriaspas\/([a-z0-9-]+)\/web\/([A-Za-z0-9_.-]+?)\.webp/g;

sharp.concurrency(1);
sharp.cache(false);

async function* html(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* html(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}
const exists = (p) => stat(p).then(() => true, () => false);

const urls = new Map();
for await (const f of html(DIST)) for (const m of (await readFile(f, 'utf8')).matchAll(RE)) urls.set(m[0], { folder: m[1], name: m[2] });

// Photos already in the map are re-checked too (the built pages no longer name them once they are local).
let prev = {};
try { prev = JSON.parse(await readFile(MAP, 'utf8')); } catch {}
for (const url of Object.keys(prev)) for (const m of url.matchAll(RE)) urls.set(m[0], { folder: m[1], name: m[2] });
const map = {};
let made = 0;
for (const [url, { folder, name }] of [...urls].sort()) {
  const dir = join(OUT, folder);
  const orig = join(dir, `${name}.webp`);
  await mkdir(dir, { recursive: true });
  if (!(await exists(orig))) {
    const r = await fetch(url);
    if (!r.ok) { console.warn(`skip (HTTP ${r.status}): ${url}`); continue; }
    await writeFile(orig, Buffer.from(await r.arrayBuffer()));
  }
  const meta = await sharp(orig).metadata();
  if (meta.format !== 'webp' || !meta.width) { console.warn(`skip (not a webp): ${url}`); continue; }
  const v = [];
  for (const w of WIDTHS.filter((w) => w < meta.width - 80)) {
    const out = join(dir, `${name}-${w}.webp`);
    if (!(await exists(out))) {
      await sharp(orig).resize({ width: w }).webp({ quality: QUALITY, effort: 5, smartSubsample: true }).toFile(out);
      made++;
    }
    v.push(w);
  }
  map[url] = { p: `/img/${folder}/${name}`, w: meta.width, h: meta.height, v };
}
const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(MAP, JSON.stringify(sorted, null, 1) + '\n');
console.log(`${urls.size} R2 photos in dist; ${Object.keys(sorted).length} in map; ${made} new variants`);
