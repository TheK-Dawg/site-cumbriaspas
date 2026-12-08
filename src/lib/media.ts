/**
 * Image lookup. Every photo the site shows comes from the shared R2 pool,
 * listed in src/data/media.json (written by the media pipeline: see
 * media/R2-MANIFEST.json for provenance). Per-page picks follow the plan's
 * hub-image table, hero first. If media.json is missing the build falls back
 * to the live-site photos already in public/images, so a page never renders
 * without an image.
 */
import withdrawn from '../data/withdrawn.json';

export interface Img { src: string; full?: string; alt: string; w?: number; h?: number; folder?: string; tags?: string[] }
interface MediaFile { base?: string; hubs?: Record<string, Img[]>; pool?: Img[]; gallery?: Img[] }

const found = import.meta.glob<{ default: MediaFile }>('../data/media.json', { eager: true });
const media: MediaFile = Object.values(found)[0]?.default ?? {};
// Withdrawn photos (src/data/withdrawn.json, 8 Dec 2026) never render, even if a regenerated media.json lists them.
const withdrawnStems = (withdrawn.imageStems as string[]).map((s) => s.toLowerCase());
const ok = (im: Img) => !withdrawnStems.some((s) => im.src.toLowerCase().includes(s) || (im.full ?? '').toLowerCase().includes(s));

// The old site's wood-fired marketing photos and its cube-sauna render (new-20top-20image.jpg, wood-tub.jpg,
// newhome.png, saunas-sauna1.jpg) were withdrawn on 8 Dec 2026: they came from the old site's section for a company
// David says is not his manufacturer. They are no longer in public/ and must not come back.
const local = {
  arctic: { src: '/images/arctic-artic-20spa-1-.jpg', alt: 'Arctic Spas hot tub with a cedar cabinet set into a stone bed by a lake', w: 1239, h: 654 },
  smallSpa: { src: '/images/small-IMG-20260611-WA0004.jpg', alt: 'Looking into a small two-seat spa with jets and a grey shell', w: 900, h: 1200 },
  smallCabinet: { src: '/images/small-IMG-20260611-WA0003.jpg', alt: 'Timber clad spa cabinet in the Cumbria Spas workshop', w: 900, h: 1200 },
  saunaInside: { src: '/images/saunas-IMG-20260529-WA0061.jpg', alt: 'Inside a sauna: two-tier slatted benches and a heater', w: 900, h: 1200 },
  tubAndSauna: { src: '/images/saunas-IMG-20260529-WA0087.jpg', alt: 'Wood-fired hot tub and cube sauna side by side on a timber deck', w: 1200, h: 900 },
} satisfies Record<string, Img>;

const fallback: Record<string, Img[]> = {
  home: [local.tubAndSauna, local.arctic, local.smallCabinet, local.saunaInside],
  'wood-fired-hot-tubs': [local.tubAndSauna, local.smallCabinet, local.smallSpa],
  'hot-tub-repair-and-servicing': [local.smallSpa, local.smallCabinet, local.tubAndSauna],
  'electric-hot-tubs': [local.arctic, local.smallSpa, local.smallCabinet],
  'hot-tub-installation': [local.tubAndSauna, local.smallCabinet, local.arctic],
  'swimming-pools-and-swim-spas': [local.arctic, local.smallSpa, local.tubAndSauna],
  saunas: [local.tubAndSauna, local.saunaInside],
  'arctic-spas-dealer': [local.arctic, local.smallSpa, local.smallCabinet],
  'commercial-and-mosaic-tiled-spas': [local.smallSpa, local.arctic, local.smallCabinet],
  'trade-and-holiday-park-hot-tubs': [local.tubAndSauna, local.saunaInside],
  about: [local.tubAndSauna, local.smallCabinet],
  chemicals: [local.smallSpa],
  parts: [local.smallCabinet],
  contact: [local.tubAndSauna],
  reviews: [local.tubAndSauna],
};

/** The picks for a page, hero first. Always at least three, topped up from the page's fallback. */
export function picks(key: string, min = 3): Img[] {
  const chosen = (media.hubs?.[key] ?? []).filter(ok);
  for (const f of [...(fallback[key] ?? []), ...fallback.home]) {
    if (chosen.length >= min) break;
    if (!chosen.some((c) => c.src === f.src)) chosen.push(f);
  }
  return chosen;
}

/** Image i of a page's picks, wrapping round when a page has fewer picks than slots. */
export function pick(key: string, i: number): Img {
  const p = picks(key, Math.max(3, i + 1));
  return p[i % p.length];
}

/** The one shared gallery set (up to 40), the same on every page. */
export function gallery(): Img[] {
  const g = (media.gallery?.length ? media.gallery : Object.values(local)).filter(ok);
  return g.slice(0, 40);
}

export const hasR2Media = Boolean(media.hubs);

/*
 * Same-origin copies and smaller widths (PageSpeed round, 7 Dec 2026; scripts/img-variants.mjs).
 * `sameOrigin(src)` swaps an R2 web copy for its byte-identical same-origin copy. `rimg(src, boxes)` adds a srcset of
 * narrower WebPs plus a `sizes` worked out from the box the photo fills: each box is [media query | null, box width,
 * box height / box width]. Under object-fit: cover a photo wider than its box must be wider than the box to fill it,
 * so the size is scaled by that ratio; the browser therefore never picks a file smaller than the pixels it shows.
 * Any src not in the map (a new drip photo, a public/images fallback) comes back unchanged.
 */
interface LocalImg { p: string; w: number; h: number; v: number[]; whole?: string }
const localFound = import.meta.glob<{ default: Record<string, LocalImg> }>('../data/img-local.json', { eager: true });
const localMap: Record<string, LocalImg> = Object.values(localFound)[0]?.default ?? {};
export type Box = [string | null, string, number];

export function sameOrigin(src: string): string {
  const m = localMap[src];
  return m ? (m.whole ?? `${m.p}.webp`) : src;
}

export function rimg(src: string, boxes: Box[]): { src: string; srcset?: string; sizes?: string } {
  const m = localMap[src];
  if (!m || !m.v.length) return { src: sameOrigin(src) };
  const ratio = m.w / m.h;
  const sizes = boxes.map(([mq, w, aspect]) => {
    const f = Math.max(1, aspect * ratio);
    const len = f > 1.001 ? `calc(${w} * ${f.toFixed(3)})` : w;
    return mq ? `${mq} ${len}` : len;
  }).join(', ');
  const srcset = [...m.v.map((v) => `${m.p}-${v}.webp ${v}w`), `${m.p}.webp ${m.w}w`].join(', ');
  return { src: `${m.p}.webp`, srcset, sizes };
}

/** The boxes each component's photos fill (measured at 360-1920px; phone gutters are 20px a side or more; never under). */
export const BOX = {
  services: [['(max-width: 600px)', '104px', 1], ['(max-width: 980px)', '50vw', 0.75], [null, 'min(33vw, 360px)', 0.75]],
  related: [['(max-width: 560px)', 'calc(100vw - 40px)', 0.75], ['(max-width: 1000px)', '50vw', 0.75], [null, 'min(25vw, 320px)', 0.75]],
  feature: [['(max-width: 960px)', 'calc(100vw - 40px)', 0.75], [null, 'min(50vw, 640px)', 1.08]],
  galleryLead: [['(max-width: 900px)', 'calc(100vw - 40px)', 0.75], ['(max-width: 1100px)', '50vw', 1], [null, 'min(33vw, 430px)', 1]],
  gallery: [['(max-width: 900px)', 'calc(50vw - 20px)', 1], ['(max-width: 1100px)', '25vw', 1], [null, 'min(17vw, 215px)', 1]],
  trade: [['(max-width: 960px)', 'calc(100vw - 40px)', 0.625], [null, 'min(50vw, 620px)', 0.75]],
  about: [['(max-width: 700px)', 'calc(100vw - 40px)', 0.75], [null, '320px', 1.25]],
  process: [['(max-width: 960px)', 'calc(100vw - 40px)', 0.625], [null, 'min(45vw, 600px)', 0.625]],
  resources: [['(max-width: 640px)', 'calc(100vw - 40px)', 0.625], ['(max-width: 1000px)', '50vw', 0.625], [null, 'min(33vw, 420px)', 0.625]],
  article: [['(max-width: 1000px)', '100vw', 0.5625], [null, 'min(72vw, 920px)', 0.5625]],
} satisfies Record<string, Box[]>;

/*
 * Full-bleed backgrounds (responsive-images round, 7 Dec 2026; scripts/img-variants.mjs step 5). `rbg(src, part)` gives
 * a hero slide, CTA-band photo or article hero its <picture>: per width band a centred crop that still holds every box
 * that band can show (so the visible frame is unchanged) or the whole photo (one file each, at the web copy's density), and a
 * `sizes` worked out from the measured boxes (src/data/bg-bands.json). Until the generator has run for a photo, it
 * keeps today's single file and carries `pending` (a data-bg-pending marker the generator looks for). A public/images
 * fallback photo is handled the same way, with its own file as the whole frame.
 */
export type BgPart = 'hero' | 'cta' | 'ah';
interface BgSet { sources: { media: string; srcset: string; sizes: string }[]; img: { src: string; srcset: string; sizes: string } }
export interface BgPic { src: string; srcset?: string; sizes?: string; sources: BgSet['sources']; pending?: string }

// A drip article names its hero by the R2 original; the original's web copy carries the derivatives.
const webOfFull: Record<string, string> = {};
for (const im of [...Object.values(media.hubs ?? {}).flat(), ...(media.pool ?? []), ...(media.gallery ?? [])]) if (im.full) webOfFull[im.full] = im.src;

export function rbg(src: string, part: BgPart): BgPic {
  const key = localMap[src] ? src : webOfFull[src];
  const bg = (key ? (localMap[key] as LocalImg & { bg?: Partial<Record<BgPart, BgSet>> }) : undefined)?.bg?.[part];
  if (bg) return { src: bg.img.src, srcset: bg.img.srcset, sizes: bg.img.sizes, sources: bg.sources };
  const known = (media.base && src.startsWith(media.base)) || src.startsWith('/images/');
  return { src: sameOrigin(src), sources: [], pending: known ? `${part}|${src}` : undefined };
}
