// Measures the boxes the full-bleed background photos fill (hero slides, CTA band, article hero) on every built route
// over 27 widths x 10 heights, and writes src/data/bg-bands.json: per component and width band, the narrowest and
// widest box shape (width / height) and the tallest box. scripts/img-variants.mjs crops and sizes each background
// photo from these numbers (responsive-images round, 7 Dec 2026).
//
//   npm run build && node scripts/serve-dist.cjs & PW_CORE=<playwright-core> node scripts/bg-boxes.cjs http://127.0.0.1:8791
//
// Re-run after a layout change to the hero, CTA band or article hero (new copy lengths alone are covered by the
// margin in img-variants.mjs). Photos are blocked while measuring: the boxes do not depend on them.
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
const { readdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const base = process.argv[2] || 'http://127.0.0.1:8791';
const routes = [];
(function walk(dir, rel) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) walk(join(dir, e.name), `${rel}${e.name}/`);
    else if (e.name === 'index.html') routes.push(rel);
  }
})(join(ROOT, 'dist'), '/');
routes.sort();

const W = [320, 360, 375, 390, 412, 430, 480, 540, 600, 640, 700, 760, 761, 800, 860, 900, 901, 960, 1024, 1100, 1280, 1366, 1440, 1536, 1680, 1920, 2560];
const H = [568, 640, 700, 768, 844, 900, 1024, 1080, 1200, 1440];
// Width bands: phones, large phones, tablets, small desktops, desktops. The last has no media query (the <img> itself).
const BANDS = [430, 600, 900, 1279, Infinity];
const SEL = { hero: '.hero__slide', cta: '.cb__bg', ah: '.ah__bg' };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.route(/\.(webp|jpe?g|png|woff2)(\?|$)/, (r) => r.abort());
  const agg = {};
  for (const r of routes) {
    await p.goto(base + r, { waitUntil: 'domcontentloaded' });
    for (const w of W) for (const h of H) {
      if (w < 900 && h > 1080) continue;
      await p.setViewportSize({ width: w, height: h });
      const m = await p.evaluate((sel) => Object.fromEntries(Object.entries(sel).map(([k, s]) => {
        const e = document.querySelector(s);
        if (!e) return [k, null];
        // offsetWidth/Height: the layout box, without the hero zoom transform.
        return [k, [e.offsetWidth, e.offsetHeight]];
      })), SEL);
      const band = BANDS.findIndex((x) => w <= x);
      for (const [k, v] of Object.entries(m)) {
        if (!v || !v[1]) continue;
        const a = v[0] / v[1];
        const g = ((agg[k] ??= {})[band] ??= { aMin: Infinity, aMax: 0, hMax: 0, n: 0 });
        g.aMin = Math.min(g.aMin, a); g.aMax = Math.max(g.aMax, a); g.hMax = Math.max(g.hMax, v[1]); g.n++;
      }
    }
  }
  await b.close();
  const out = { measured: new Date().toISOString().slice(0, 10), routes: routes.length, components: {} };
  for (const k of Object.keys(SEL)) {
    out.components[k] = BANDS.map((max, i) => {
      const g = agg[k]?.[i];
      if (!g) throw new Error(`no ${k} boxes in band ${i}`);
      return {
        mq: max === Infinity ? null : `(max-width: ${max}px)`,
        // Box width: full-bleed on phones and tablets; inside the 16px page gutters from 761px.
        w: i <= 2 ? '100vw' : 'calc(100vw - 32px)',
        aMin: +g.aMin.toFixed(3), aMax: +g.aMax.toFixed(3), hMax: g.hMax, n: g.n,
      };
    });
  }
  writeFileSync(join(ROOT, 'src/data/bg-bands.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(JSON.stringify(out.components, null, 1));
})();
