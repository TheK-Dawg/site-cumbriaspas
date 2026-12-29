/**
 * Which photos a service-in-a-town page may use: his own first (wood-fired-*, live-site-*), then the ranges he sells, then stock the
 * pages already carried. His own say what they show; a maker's photo is marked as one; stock has no caption, so none is taken for his work.
 */
import { photo } from './soak';
import { sameOrigin } from './media';
export interface Photo { src: string; alt: string; note?: string; w: number; h: number; own?: boolean }
const S: Record<string, [string, number, number]> = {
  'acrylic-hot-tub-blue-led-lighting': ['Acrylic hot tub lit blue from under the water', 1400, 934],
  'acrylic-hot-tub-headrests-water': ['Headrests along the edge of an acrylic hot tub', 1400, 933],
  'acrylic-hot-tub-jets-water-cascade': ['Jets and a small water cascade in an acrylic hot tub', 1400, 934],
  'acrylic-hot-tub-led-lights-garden-night': ['Hot tub with blue lights in a garden at night', 1400, 934],
  'acrylic-hot-tub-snowy-garden-winter': ['Hot tub running in a snowy garden', 1400, 1050],
  'acrylic-hot-tub-sunk-into-timber-deck': ['Hot tub sunk into a timber deck with a handrail', 1400, 934],
  'acrylic-spa-seat-jets-close-up': ['Massage jets in the seat of an acrylic spa', 923, 1400],
  'adding-sanitiser-tablet-hot-tub': ['A sanitiser tablet held over a hot tub filter', 1400, 921],
  'blue-mosaic-tiled-pool-stone-coping': ['Blue mosaic pool with a curved stone edge', 1400, 932],
  'covered-hot-tub-steps-paved-gravel-base': ['Covered hot tub with steps on paving and gravel', 1400, 934],
  'covered-hot-tub-timber-deck-garden': ['Covered hot tub on a timber deck in a garden', 1400, 934],
  'covered-wood-fired-tub-beside-cabin-pod': ['Covered wood-fired tub beside a cabin', 1400, 934],
  'electric-hot-tub-under-timber-gazebo': ['Hot tub under a timber garden shelter', 1400, 934],
  'filling-acrylic-hot-tub-with-water': ['A hot tub being filled with fresh water', 1400, 934],
  'hot-tub-beside-holiday-cabins-hills': ['Hot tub beside holiday cabins in the hills', 1400, 934],
  'hot-tub-cartridge-filter-replacement': ['A cartridge filter going back into a hot tub', 1400, 934],
  'hot-tub-water-chemistry-test-kit': ['Water test kit on the edge of a hot tub', 1400, 944],
  'hot-tub-water-test-kit': ['A water test held above a hot tub', 1400, 934],
  'indoor-pool-curved-mosaic-tile-edge': ['Curved mosaic edge of an indoor pool', 1400, 934],
  'indoor-sunken-spa-handrail-overflow-grille': ['Sunken indoor spa with a handrail and overflow grille', 1400, 934],
  'opening-hot-tub-thermal-cover': ['Lifting the cover off a wooden hot tub', 1400, 934],
  'paving-laid-level-on-sand-bed': ['Paving being laid level on a bed of sand', 1400, 935],
  'pool-water-test-kit': ['A pool water test held up to the light', 1400, 934],
  'replacing-hot-tub-cartridge-filter': ['Hands lifting a cartridge filter out of a hot tub', 1400, 934],
  'round-acrylic-hot-tub-garden-overhead': ['Round hot tub in a garden, seen from above', 1400, 887],
  'round-spa-mosaic-tiled-room': ['Round spa in a room of mosaic tiles', 1400, 1050],
  'two-wooden-hot-tubs-cabin-deck-snow': ['Two wooden tubs on a snowy cabin deck', 1400, 934],
  'wood-burning-hot-tub-stove-door-chimney': ['Stove door and chimney on a wood-burning hot tub', 1400, 934],
  'wood-fired-tub-beside-a-frame-cabin': ['Wood-fired tub beside an A-frame cabin', 1400, 934],
  'wooden-hot-tub-chimney-control-buttons-patio': ['Wooden hot tub with a chimney on a patio', 1400, 917],
  'wrapped-hot-tub-lifted-by-crane-garden': ['A wrapped hot tub being lifted into a garden by crane', 1400, 934],
};
/** A name is the start of a file name in the shared pool, or a stock picture's own name. */
function get(name: string): Photo {
  if (S[name]) return { src: `/images/town/${name}.webp`, alt: S[name][0], w: S[name][1], h: S[name][2] };
  const im = photo(name), own = /^(?:wood-fired|live-site)/.test(name), alt = im.alt.replace(/ \(manufacturer range photo\)$/, '');
  return { src: sameOrigin(im.src), alt: im.alt, note: own ? alt : `${alt}. The maker’s own photo.`, w: im.w ?? 1200, h: im.h ?? 900, own };
}
const tubs = ['wood-fired-square-thermowood-tub-chimney-patio-lawn', 'wood-fired-round-charcoal-tub-chimney-steps-garden--', 'wood-fired-square-tub-jets-running-wide-garden', 'wood-fired-square-tub-sited-beside', 'wood-fired-round-charcoal-tub-chimney-steps-patio', 'wood-fired-square-tub-jets-running-chimney-garden', 'wood-fired-square-thermowood-tub-external-stove', 'wood-fired-square-tub-external-stove-garden-hedge', 'wood-fired-square-tub-jets-running-chimney-patio', 'wood-fired-square-tub-rear-view', 'wood-fired-square-thermowood-tub-by-house', 'wood-fired-round-charcoal-tub-chimney-steps-garden-2'];
const close = ['wood-fired-jets-running-close-up', 'wood-fired-round-white-shell-seats', 'wood-fired-shell-control-buttons-and', 'wood-fired-square-tub-clear-water', 'wood-fired-round-thermowood-tub-air', 'wood-fired-round-white-shell-jets-running-overhead', 'wood-fired-round-charcoal-tub-control', 'wood-fired-round-marbled-shell'];
const saunas = ['live-site-hot-tub-and-cube', 'live-site-barrel-sauna', 'live-site-sauna-interior-benches-heater-wide', 'live-site-sauna-curved-glass', 'live-site-cube-sauna-glass-door', 'live-site-sauna-glass-door', 'live-site-sauna-electric-heater', 'live-site-sauna-interior-benches-heater.'];

/** Per service: `hero` goes behind the heading, `body` down the page. */
const BY: Record<string, { hero: string[]; body: string[]; reel?: string[] }> = {
  'wood-fired-hot-tubs': { hero: [tubs[0], tubs[1], tubs[2], tubs[6], tubs[4], tubs[5]], body: [tubs[3], close[0], tubs[8], close[1], tubs[7], close[3], 'wood-fired-tubs-lined-up', close[4], tubs[9], close[7]] },
  'hot-tub-repair-and-servicing': { hero: ['wood-fired-jets-running-close-up', 'wood-fired-shell-control-buttons-and', 'replacing-hot-tub-cartridge-filter', 'wood-fired-round-white-shell-seats', 'hot-tub-water-test-kit', 'wood-fired-square-tub-clear-water'], body: ['wood-fired-round-white-shell-jets-running-overhead', 'hot-tub-cartridge-filter-replacement', 'wood-fired-round-marbled-shell', 'adding-sanitiser-tablet-hot-tub', 'wood-fired-round-charcoal-tub-control', 'filling-acrylic-hot-tub-with-water', 'wood-fired-round-thermowood-tub-air', 'opening-hot-tub-thermal-cover'] },
  'electric-hot-tubs': { hero: ['live-site-arctic-spa', 'electric-hot-tub-under-timber-gazebo', 'acrylic-hot-tub-led-lights-garden-night', 'round-acrylic-hot-tub-garden-overhead', 'acrylic-hot-tub-snowy-garden-winter', 'covered-hot-tub-steps-paved-gravel-base'], body: ['brochure-square-white-spa', 'acrylic-hot-tub-jets-water-cascade', 'acrylic-hot-tub-blue-led-lighting', 'covered-hot-tub-timber-deck-garden', 'acrylic-hot-tub-headrests-water', 'acrylic-hot-tub-sunk-into-timber-deck', 'acrylic-spa-seat-jets-close-up'] },
  'hot-tub-installation': { hero: ['wood-fired-square-tub-sited-beside', 'wood-fired-tubs-lined-up', 'wood-fired-square-thermowood-tub-chimney-patio-lawn', 'live-site-hot-tub-and-cube', 'wood-fired-square-tub-jets-running-chimney-patio', 'wood-fired-round-charcoal-tub-chimney-steps-patio'], body: ['wrapped-hot-tub-lifted-by-crane-garden', 'wood-fired-square-tub-rear-view', 'paving-laid-level-on-sand-bed', 'wood-fired-three-tubs', 'brochure-spa-crane-lift', 'wood-fired-square-tub-external-stove-garden-hedge', 'wood-fired-square-thermowood-tub-external-stove', 'covered-hot-tub-steps-paved-gravel-base'] },
  'swimming-pools-and-swim-spas': { hero: ['2026-10-20-011-dealer-range-mosaic-swim-spa', 'blue-mosaic-tiled-pool-stone-coping', 'indoor-pool-curved-mosaic-tile-edge', '2026-10-20-031-dealer-range-oval-spa-pool', '2026-10-20-021-dealer-range-oval-mosaic', '2026-10-20-026-dealer-range-oval-spa'], body: ['brochure-square-mosaic-spa-garden-terrace-handrail', '2026-10-20-041-dealer-range-mosaic-tile', 'pool-water-test-kit', '2026-10-20-043-dealer-range-round-mosaic', 'brochure-green-mosaic-round', '2026-10-20-060-dealer-range-round-spa-deck'] },
  saunas: { hero: [saunas[0], saunas[1], saunas[2], saunas[4]], body: [saunas[3], saunas[7], saunas[5], saunas[6]], reel: [] },
  'arctic-spas-dealer': { hero: ['live-site-arctic-spa', 'acrylic-hot-tub-snowy-garden-winter', 'acrylic-hot-tub-sunk-into-timber-deck', 'acrylic-hot-tub-led-lights-garden-night', 'covered-hot-tub-timber-deck-garden', 'electric-hot-tub-under-timber-gazebo'], body: ['acrylic-hot-tub-jets-water-cascade', 'acrylic-hot-tub-headrests-water', 'acrylic-spa-seat-jets-close-up', 'acrylic-hot-tub-blue-led-lighting', 'covered-hot-tub-steps-paved-gravel-base', 'round-acrylic-hot-tub-garden-overhead'] },
  'commercial-and-mosaic-tiled-spas': { hero: ['2026-10-20-026-dealer-range-oval-spa', '2026-10-20-054-dealer-range-round-mosaic-spa', 'brochure-round-spa-night', '2026-10-20-031-dealer-range-oval-spa-pool', '2026-10-20-060-dealer-range-round-spa-deck', '2026-10-20-021-dealer-range-oval-mosaic'], body: ['2026-10-20-041-dealer-range-mosaic-tile', 'brochure-green-mosaic-round', '2026-10-20-043-dealer-range-round-mosaic', 'brochure-square-mosaic-spa-garden-terrace-handrail', 'indoor-sunken-spa-handrail-overflow-grille', 'round-spa-mosaic-tiled-room'] },
  'trade-and-holiday-park-hot-tubs': { hero: ['wood-fired-three-tubs', 'live-site-hot-tub-and-cube', 'wood-fired-tubs-lined-up', 'hot-tub-beside-holiday-cabins-hills', 'live-site-small-thermowood-hot-tub', 'live-site-barrel-sauna'], body: ['wood-fired-round-charcoal-tub-chimney-steps-garden-2', 'wood-fired-square-tub-jets-running-wide-garden', 'covered-wood-fired-tub-beside-cabin-pod', 'wood-fired-integrated-stove-door', 'two-wooden-hot-tubs-cabin-deck-snow', 'wood-fired-square-tub-external-stove-garden-hedge', 'wood-fired-tub-beside-a-frame-cabin'] },
};
const REEL = [tubs[5], saunas[1], tubs[1], close[5], 'live-site-small-thermowood-hot-tub', tubs[9], saunas[3], 'wood-fired-stove-chimney-spark', tubs[4], 'wood-fired-round-tub-jets-starburst', tubs[7], saunas[0], tubs[8], close[1], 'wood-fired-three-tubs', tubs[6]];
const turnBy = <X,>(l: X[], n: number) => [...l.slice(n % l.length), ...l.slice(0, n % l.length)];

export function townPhotos(service: string, turn: number): { hero: Photo; body: Photo[]; strip: Photo[] } {
  const set = BY[service], hero = turnBy(set.hero, turn), rest = turnBy(set.body, turn * 2).flatMap((s, i) => [s, hero.slice(1)[i]]).concat(hero).filter((s, i, a) => s && s !== hero[0] && a.indexOf(s) === i);
  return { hero: get(hero[0]), body: rest.map(get), strip: turnBy(REEL, turn * 5 + service.length).map(get) };
}
