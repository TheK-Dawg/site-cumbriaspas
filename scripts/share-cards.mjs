#!/usr/bin/env node
// Every page in /resources gets a picture of its own: its hero photo beside the service and the town, with a water line between.
// (Figtree has to be installed on the computer that makes them, as FigtreeX.)
//   npm run build && node scripts/share-cards.mjs && npm run build
// It is the page's featured picture (og:image), and a small copy goes on its card in the article list. --all makes every one again.
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
const all = process.argv.includes('--all'), out = 'public/images/share/'; mkdirSync(out, { recursive: true });
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), un = (t) => t.replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, '’');
const looks = [['#0a1728', '#fff', '#ff9a4d', '#1c5d8d'], ['#ff7a1a', '#1a1208', '#1a1208', '#ffb27a'], ['#dbe8ef', '#0a1728', '#a94600', '#8fb8ce']];
/** Where to look along a wide photo, when the middle isn't it. */
const ACROSS = [[/overhead/, .3], [/cabins/, .3]];
let made = 0, n = -1;
for (const id of readdirSync('dist/resources', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const h = readFileSync(`dist/resources/${id}/index.html`, 'utf8'), src = /data-hero="([^"]+)"/.exec(h)?.[1]; n++;
  if (!src || (!all && existsSync(`${out}${id}.jpg`))) continue;
  const h1 = un(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(h)[1].replace(/<[^>]+>/g, '').trim()), [, what, town] = /^(.*?) in (.*)$/.exec(h1) ?? [, '', h1];
  // A name too wide for the left side takes two or three lines, broken at its spaces and hyphens.
  const [bg, fg, tint, line] = looks[n % 3], words = town.split(/(?<=(?<!\bin)[ -])/), size = Math.min(112, Math.floor(500 / (Math.max(...words.map((w) => w.trim().length)) * .54)));
  const rows = (list, max) => list.reduce((a, w) => { if (a.length && (a.at(-1) + w).trim().length <= max) a[a.length - 1] += w; else a.push(w); return a; }, []);
  const big = rows(words, Math.floor(500 / (size * .54))), small = what ? rows(what.split(/(?<= )/), 25) : [], tall = small.length * 46 + 12 + big.length * size * .98, top = 315 - tall / 2, f = n % 2 ? -1 : 1;
  const wave = (dx) => { const x = 560 + dx; return `M${x} 0C${x + 56 * f} 90 ${x - 56 * f} 190 ${x} 300S${x + 56 * f} 480 ${x} 630H0V0Z`; };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><path d="${wave(26)}" fill="${line}" opacity=".75"/><path d="${wave(0)}" fill="${bg}"/><g font-family="FigtreeX">${small.map((s, k) => `<text x="56" y="${top + 34 + k * 46}" font-size="36" fill="${tint}">${esc(s.trim())}</text>`).join('')}${big.map((s, k) => `<text x="52" y="${top + small.length * 46 + 12 + size * .8 + k * size * .98}" font-size="${size}" letter-spacing="-${size * .035}" fill="${fg}">${esc(s.trim())}</text>`).join('')}</g></svg>`;
  // Tall photos keep their lower part, where the tub stands.
  const file = `dist${decodeURIComponent(src)}`, m = await sharp(file).metadata(), w = 700, k = Math.max(w / m.width, 630 / m.height), W = Math.ceil(m.width * k), H = Math.ceil(m.height * k);
  const photo = await sharp(file).resize(W, H).extract({ left: Math.floor((W - w) * (ACROSS.find(([r]) => r.test(src))?.[1] ?? .5)), top: Math.floor((H - 630) * .62), width: w, height: 630 }).toBuffer();
  const full = await sharp({ create: { width: 1200, height: 630, channels: 3, background: bg } }).composite([{ input: photo, left: 500, top: 0 }, { input: Buffer.from(svg) }]).png().toBuffer();
  await sharp(full).jpeg({ quality: 70, mozjpeg: true }).toFile(`${out}${id}.jpg`);
  await sharp(full).resize(640, 336).webp({ quality: 70 }).toFile(`${out}${id}-s.webp`); made++;
}
console.log(`${made} made`);
