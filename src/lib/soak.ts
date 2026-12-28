/**
 * Helpers for the upgraded pages (28 Dec 2026 preview): finds a photo in the shared pool by the start of its
 * file name, and keeps a page from showing the same photo twice.
 */
import { gallery, rimg, sameOrigin, type Box, type Img } from './media';
import data from '../data/media.json';

const every: Img[] = [...(data.pool as Img[]), ...Object.values(data.hubs as Record<string, Img[]>).flat(), ...(data.gallery as Img[])];
const file = (src: string) => src.split('/').pop() ?? src;

export function photo(start: string): Img {
  const hit = every.find((im) => file(im.src).startsWith(start));
  if (!hit || sameOrigin(hit.src) === hit.src) throw new Error(`soak: no same-origin photo starting "${start}"`);
  return hit;
}

/** src, srcset and sizes for a photo filling a box, plus its alt and natural size. */
export function shot(start: string, boxes: Box[]) {
  const im = photo(start);
  return { ...rimg(im.src, boxes), alt: im.alt, width: im.w ?? 1200, height: im.h ?? 900 };
}

/** The shared gallery without the photos already on the page. */
export function restOfGallery(used: string[], max = 18): Img[] {
  return gallery().filter((g) => !used.some((u) => file(g.src).startsWith(u))).slice(0, max);
}
