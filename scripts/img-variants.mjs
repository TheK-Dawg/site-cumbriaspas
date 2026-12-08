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
//
// 5. Full-bleed backgrounds (responsive-images round, 7 Dec 2026): hero slides, the CTA-band photo and the article
//    hero. Each one is a <picture> with one source per width band from src/data/bg-bands.json (measured box shapes;
//    scripts/bg-boxes.cjs). Under object-fit: cover a box only ever shows a centred window of the photo, so where a
//    band's widest (or narrowest) box shows clearly less than the whole photo, that band gets a CENTRED CROP that
//    still holds every box in the band plus a margin: the visible frame stays the same, only unseen pixels go.
//    Crops are cut from the R2 ORIGINAL resized to the web copy's size (lanczos3, the same as the web copy itself),
//    so their pixel density never exceeds what is shown today, and each file is encoded at the lowest WebP quality
//    whose fidelity (PSNR against that reference at the file's own size) is at least the web copy's, cut and resized
//    the same way, so no file is softer than today's file shown at that size. One file per frame (see LADDER).
//    Components mark a background with data-bg-pending until this step has run; the map then carries the finished
//    srcset/sizes per band (map[url].bg[component]). New names for new pixels: /img/* is cached immutable.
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

// src -> full (R2 original) for every photo media.json knows, and full -> src the other way.
const media = JSON.parse(await readFile(join(ROOT, 'src/data/media.json'), 'utf8'));
const fullOf = {}, webOf = {};
(function walk(o) {
  if (Array.isArray(o)) return o.forEach(walk);
  if (o && typeof o === 'object') {
    if (typeof o.src === 'string' && typeof o.full === 'string') { fullOf[o.src] = o.full; webOf[o.full] = o.src; }
    Object.values(o).forEach(walk);
  }
})(media);

const PENDING = /data-bg-pending="(hero|cta|ah)\|([^"]+)"/g;
const urls = new Map();
for await (const f of html(DIST)) {
  const t = await readFile(f, 'utf8');
  for (const m of t.matchAll(RE)) urls.set(m[0], { folder: m[1], name: m[2] });
  // A background given as its R2 original (a drip article's hero_image) uses that original's web copy.
  for (const m of t.matchAll(PENDING)) for (const w of (webOf[m[2]] ?? '').matchAll(RE)) urls.set(w[0], { folder: w[1], name: w[2] });
}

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
// ---- 5. Full-bleed backgrounds -------------------------------------------------------------------------------------
const BANDS = JSON.parse(await readFile(join(ROOT, 'src/data/bg-bands.json'), 'utf8')).components;
const MARGIN = 0.1; // crops hold boxes up to 10% wider / narrower than any measured
// A crop that drops less than 25% of the pixels is not worth a separate file: when the same photo also shows lower
// down the page at full size (DPR 3 phones, 2x desktops), the browser would fetch both instead of one.
const MIN_SAVING = 0.25;
// Crop shapes snap to one grid (10% steps), so the hero, CTA band and article hero of one photo share files.
const GRID = Array.from({ length: 24 }, (_, i) => +(0.4 * 1.1 ** i).toFixed(3));
// No narrower ladder for backgrounds (measured 7 Dec 2026): at the web copy's fidelity a 1320px file of the home hero
// is 249.5 KiB against 254 KiB for the 1600px web copy, and it visibly loses fine texture (grass) next to the browser
// scaling the 1600px file down (Laplacian energy -30% at a 1318px box). So every frame is ONE file at the web copy's
// density: the whole web copy, or a centred crop of it. The savings come from crops only.
const LADDER = [];
const QUALITIES = [76, 78, 80, 82, 84, 86, 88];
const CACHE = join(ROOT, 'media/_src/r2'); // originals, fetched read-only from R2 (gitignored)

// A background from public/images (a page topped up with the live-site fallback photos) is its own original: its
// crops go to public/img/local/, and its whole frame stays the original file, so nothing else on the page changes.
const localBg = new Set(Object.keys(prev).filter((k) => k.startsWith('/images/')));
for await (const f of html(DIST)) for (const m of (await readFile(f, 'utf8')).matchAll(PENDING)) if (m[2].startsWith('/images/')) localBg.add(m[2]);
for (const src of localBg) {
  const orig = join(ROOT, 'public', src);
  if (!(await exists(orig))) { console.warn(`bg skip (missing): ${src}`); continue; }
  const meta = await sharp(orig).metadata();
  map[src] = { p: `/img/local/${src.split('/').pop().replace(/\.[a-z]+$/i, '')}`, w: meta.width, h: meta.height, v: [], whole: src };
}
await mkdir(join(OUT, 'local'), { recursive: true });

const want = new Map(); // web url -> Set(component)
const addWant = (url, comp) => { const u = map[url] ? url : webOf[url]; if (u && map[u]) (want.get(u) ?? want.set(u, new Set()).get(u)).add(comp); else console.warn(`bg skip (not local): ${url}`); };
for await (const f of html(DIST)) for (const m of (await readFile(f, 'utf8')).matchAll(PENDING)) addWant(m[2].replaceAll('&amp;', '&'), m[1]);
for (const [url, e] of Object.entries(prev)) for (const comp of Object.keys(e.bg ?? {})) addWant(url, comp);

const psnr = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return s ? 10 * Math.log10((255 * 255) / (s / a.length)) : 99; };
const raw = (img) => img.removeAlpha().toColourspace('srgb').raw().toBuffer();

// The frame (centred crop, or the whole photo) and sizes for one band.
// `u` is the band's shape range over every part this photo is used in (one crop per photo and band, shared by its
// hero, CTA and article uses); `b` is this part's own band, for its sizes.
function frame(W, H, b, minW, u) {
  const a = W / H, hi = u.aMax * (1 + MARGIN), lo = u.aMin / (1 + MARGIN), hMax = Math.ceil(b.hMax * 1.05);
  let cw = W, ch = H;
  if (a > hi) cw = Math.round(H * GRID.find((g) => g >= hi)); else if (a < lo) ch = Math.round(W / GRID.findLast((g) => g <= lo));
  // Even margins, so the centred crop starts on a whole pixel and lines up exactly with today's centred window.
  if ((W - cw) % 2) cw++;
  if ((H - ch) % 2) ch++;
  if (1 - (cw * ch) / (W * H) < MIN_SAVING) { cw = W; ch = H; }
  const fa = cw / ch;
  // Rendered width under cover = max(box width, box height x photo aspect).
  let sizes, need;
  if (fa <= b.aMin) { sizes = b.w; need = minW; } // always width-limited
  else if (fa >= b.aMax) { sizes = `${Math.ceil(hMax * fa)}px`; need = Math.ceil(hMax * fa); } // always height-limited
  else { sizes = `max(${b.w}, ${Math.ceil(hMax * fa)}px)`; need = Math.max(minW, Math.ceil(hMax * fa)); }
  // Phone bands (up to 600px) are 2x screens or denser, so their ladder starts at twice the box; elsewhere 1x.
  // This only decides which narrower files are worth making; the browser still picks by sizes x its own density.
  if (b.mq && +b.mq.match(/\d+/)[0] <= 600) need *= 2;
  return { cw, ch, sizes, need };
}

let bgMade = 0;
for (const [url, comps] of [...want].sort(([a], [b]) => a.localeCompare(b))) {
  const e = map[url];
  const W = e.w, H = e.h, file = join(ROOT, 'public', e.whole ?? `${e.p}.webp`);
  // Reference: the original resized to the web copy's size (what the web copy itself was made from).
  let refImg = null, refNote = 'original';
  const full = fullOf[url];
  if (full) {
    const rel = full.replace(/^https:\/\/[^/]+\/cumbriaspas\//, '');
    const cached = join(CACHE, rel);
    if (!(await exists(cached))) {
      const r = await fetch(full);
      if (r.ok) { await mkdir(join(cached, '..'), { recursive: true }); await writeFile(cached, Buffer.from(await r.arrayBuffer())); }
    }
    if (await exists(cached)) refImg = await sharp(cached).rotate().resize({ width: W, height: H, fit: 'fill', kernel: 'lanczos3' }).toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer();
  }
  if (!refImg) { refImg = await sharp(file).rotate().toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer(); refNote = e.whole ? 'local original' : 'web copy'; }
  const qCache = new Map();
  // Lowest quality whose fidelity is at least the web copy's at the same output size: the reference is the original
  // (at web-copy size) cut to the region and resized to `w`; the bar is the web copy cut and resized the same way
  // (which is what a browser showing today's file at that size has to work from).
  const qualityFor = async (rect, w) => {
    const k = `${rect.left},${rect.top},${rect.width}x${rect.height}@${w}`;
    if (qCache.has(k)) return qCache.get(k);
    let q = 86;
    if (refNote === 'local original') {
      // No web copy to match: the lowest quality that is a transparent re-encode of the original (44 dB PSNR; 40 dB measurably lost texture).
      const refBuf = await (w < rect.width ? sharp(refImg).extract(rect).resize({ width: w, kernel: 'lanczos3' }) : sharp(refImg).extract(rect)).png({ compressionLevel: 1 }).toBuffer();
      const ref = await raw(sharp(refBuf));
      q = QUALITIES.at(-1);
      for (const t of QUALITIES) if (psnr(await raw(sharp(await sharp(refBuf).webp({ quality: t, effort: 6, smartSubsample: true }).toBuffer())), ref) >= 44) { q = t; break; }
    } else if (refNote === 'original') {
      const at = (img) => (w < rect.width ? img.resize({ width: w, kernel: 'lanczos3' }) : img);
      const refBuf = await at(sharp(refImg).extract(rect)).png({ compressionLevel: 1 }).toBuffer();
      const ref = await raw(sharp(refBuf));
      const target = psnr(await raw(at(sharp(file).extract(rect))), ref);
      q = QUALITIES.at(-1);
      for (const t of QUALITIES) {
        if (psnr(await raw(sharp(await sharp(refBuf).webp({ quality: t, effort: 6, smartSubsample: true }).toBuffer())), ref) >= target) { q = t; break; }
      }
    }
    qCache.set(k, q);
    return q;
  };
  e.bg = {};
  for (const comp of [...comps].sort()) {
    const bands = BANDS[comp];
    // Narrowest box width in each band (320px phones; the band below's limit + 1, less the 32px desktop gutters).
    const fr = bands.map((b, i) => {
      const vw = i ? +bands[i - 1].mq.match(/\d+/)[0] + 1 : 320;
      const all = [...comps].map((c) => BANDS[c][i]);
      const u = { aMin: Math.min(...all.map((x) => x.aMin)), aMax: Math.max(...all.map((x) => x.aMax)) };
      return { ...frame(W, H, b, b.w === '100vw' ? vw : vw - 32, u), mq: b.mq };
    });
    // One candidate list per frame shape, shared by every band that uses it.
    const shapes = new Map();
    for (const f of fr) {
      const k = `${f.cw}x${f.ch}`;
      const s = shapes.get(k) ?? { cw: f.cw, ch: f.ch, need: Infinity };
      s.need = Math.min(s.need, f.need);
      shapes.set(k, s);
    }
    for (const s of shapes.values()) {
      const whole = s.cw === W && s.ch === H;
      const rect = { left: Math.round((W - s.cw) / 2), top: Math.round((H - s.ch) / 2), width: s.cw, height: s.ch };
      const widths = LADDER.filter((w) => w < s.cw - 64 && w >= s.need); // narrower ones are never picked at 1x
      const cand = [];
      for (const w of widths) {
        let path;
        if (whole && e.v.includes(w)) path = `${e.p}-${w}.webp`; // the PageSpeed round's width, same frame
        else {
          path = whole ? `${e.p}-${w}.webp` : `${e.p}-c${s.cw}x${s.ch}-${w}.webp`;
          const out = join(ROOT, 'public', path);
          if (!(await exists(out))) {
            const q = await qualityFor(rect, w);
            await sharp(refImg).extract(rect).resize({ width: w, kernel: 'lanczos3' }).webp({ quality: q, effort: 6, smartSubsample: true }).toFile(out);
            bgMade++;
          }
        }
        cand.push(`${path} ${w}w`);
      }
      let top = e.whole ?? `${e.p}.webp`;
      if (!whole) {
        top = `${e.p}-c${s.cw}x${s.ch}.webp`;
        const out = join(ROOT, 'public', top);
        if (!(await exists(out))) {
          const q = await qualityFor(rect, s.cw);
          await sharp(refImg).extract(rect).webp({ quality: q, effort: 6, smartSubsample: true }).toFile(out);
          bgMade++;
        }
      }
      cand.push(`${top} ${s.cw}w`);
      s.srcset = cand.join(', ');
      s.top = top;
    }
    // Group neighbouring bands that use the same frame. The last group is the <img>; the others are <source>s
    // (media = the widest band in the group, sizes = each band's own size).
    const groups = [];
    for (const f of fr) {
      const s = shapes.get(`${f.cw}x${f.ch}`);
      const g = groups.at(-1);
      if (g && g.s === s) g.bands.push(f); else groups.push({ s, bands: [f] });
    }
    const sizesOf = (bs) => bs.map((f, i) => (i < bs.length - 1 && f.mq ? `${f.mq} ${f.sizes}` : f.sizes)).join(', ');
    const last = groups.pop();
    e.bg[comp] = {
      sources: groups.map((g) => ({ media: g.bands.at(-1).mq, srcset: g.s.srcset, sizes: sizesOf(g.bands) })),
      img: { src: last.s.top, srcset: last.s.srcset, sizes: sizesOf(last.bands) },
      ref: refNote,
    };
  }
}
for (const [u, e] of Object.entries(map)) if (!want.has(u)) delete e.bg;
console.log(`backgrounds: ${want.size} photos, ${bgMade} new files`);

const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(MAP, JSON.stringify(sorted, null, 1) + '\n');
console.log(`${urls.size} R2 photos in dist; ${Object.keys(sorted).length} in map; ${made} new variants`);
