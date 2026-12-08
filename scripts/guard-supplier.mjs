// Withdrawn-supplier guard (8 Dec 2026). Runs after `astro build` (npm run build) and fails the build when any built
// file names the withdrawn manufacturer or serves/links one of its withdrawn photos (src/data/withdrawn.json).
// Scans every text file in dist/ (HTML, XML, TXT, JSON, JS, CSS, webmanifest) and every file name in dist/.
// usage: node scripts/guard-supplier.mjs [distDir]
import { readFileSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const dist = process.argv[2] || join(ROOT, 'dist');
const w = JSON.parse(readFileSync(join(ROOT, 'src/data/withdrawn.json'), 'utf8'));
const text = w.textPatterns.map((p) => new RegExp(p, 'i'));
const stems = w.imageStems.map((s) => s.toLowerCase());
const TEXT = new Set(['.html', '.xml', '.txt', '.json', '.js', '.mjs', '.css', '.webmanifest', '.svg', '']);
const bad = [];
let files = 0;
(function walk(d) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    files++;
    const rel = p.slice(dist.length);
    const lname = e.name.toLowerCase();
    if (stems.some((s) => lname.includes(s))) bad.push(`${rel}: withdrawn image file`);
    if (!TEXT.has(extname(e.name).toLowerCase())) continue;
    const t = readFileSync(p, 'utf8');
    for (const re of text) { const m = t.match(re); if (m) bad.push(`${rel}: names the withdrawn supplier ("${t.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ')}")`); }
    const lt = t.toLowerCase();
    for (const s of stems) if (lt.includes(s)) bad.push(`${rel}: references withdrawn image ${s}`);
  }
})(dist);
if (bad.length) { console.error(`guard-supplier: ${bad.length} problem(s)\n${bad.slice(0, 50).join('\n')}`); process.exit(1); }
console.log(`guard-supplier: ${files} files clean`);
