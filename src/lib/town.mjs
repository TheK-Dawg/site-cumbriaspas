// Turns the words of a service-in-a-town article into a landing page: the same words, in the same order, with the
// article's frame taken off and each stretch given a layout that suits what it says. No site's name, prices or drawings here.
// read(html) → plan(book, …) → a list of bands. A band is { html } or { slot: 'name' }, where the site draws its own part.
const VOID = /^(?:img|br|hr|input|source|wbr|meta|link)$/i;
export const words = (h) => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const count = (h) => words(h).split(' ').filter(Boolean).length;
const esc = (t) => t.replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The elements at the top level of a piece of HTML. Loose words between them become paragraphs, so nothing is dropped. */
export function blocks(html) {
  const out = [], re = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)\b([^>]*?)(\/?)>/gi;
  let m, depth = 0, start = 0, tag = '', attrs = '', open = 0, last = 0;
  const loose = (t) => { if (words(t)) out.push({ tag: 'p', attrs: '', inner: t.trim(), html: `<p>${t.trim()}</p>` }); };
  while ((m = re.exec(html))) {
    if (!m[2]) continue;
    const t = m[2].toLowerCase(), empty = VOID.test(t) || m[4];
    if (!depth) {
      if (m[1]) continue;
      loose(html.slice(last, m.index)); start = m.index; tag = t; attrs = m[3]; open = re.lastIndex;
      if (empty) { out.push({ tag, attrs, inner: '', html: m[0] }); last = re.lastIndex; } else depth = 1;
    } else if (!empty) {
      depth += m[1] ? -1 : 1;
      if (!depth) { out.push({ tag, attrs, inner: html.slice(open, m.index), html: html.slice(start, re.lastIndex) }); last = re.lastIndex; }
    }
  }
  loose(html.slice(last));
  return out;
}
const cls = (b) => /class=["']([^"']*)/i.exec(b.attrs)?.[1] ?? '';
const lis = (b) => blocks(b.inner).filter((x) => x.tag === 'li');

/** The article, sorted into opening, points, sections and asks. @returns {any} */
export function read(html) {
  const book = { opening: [], points: null, sections: [], asks: [], figures: [], faqs: [] };
  const walk = (list) => list.forEach((b) => {
    const c = cls(b), here = book.sections.at(-1);
    if (/^(figure|img)$/.test(b.tag)) return void book.figures.push(b.html);
    if (b.tag === 'h2') return void book.sections.push({ id: /id=["']([^"']+)/.exec(b.attrs)?.[1], h2: b.inner, text: words(b.inner), blocks: [] });
    if (/takeaways/.test(c)) { const k = blocks(b.inner), u = k.find((x) => /^[uo]l$/.test(x.tag)); if (u) { book.points = { heading: words(k[0] === u ? '' : k[0].inner), items: lis(u).map((x) => x.inner) }; const rest = k.filter((x) => x !== u && x !== k[0]); walk(rest); return; } }
    if (/\bcta\b/.test(c)) { const line = blocks(b.inner).find((x) => !/<a\b/i.test(x.inner) || words(x.inner.replace(/<a\b[\s\S]*?<\/a>/gi, ''))); const t = line ? words(line.inner) : ''; const links = [...b.inner.matchAll(/<a\b[\s\S]*?<\/a>/gi)].map((x) => x[0]); if (!book.asks.some((a) => a.text === t)) book.asks.push({ text: t, html: line?.inner ?? '', links, at: book.sections.length }); return; }
    if (/^(div|section|article)$/.test(b.tag) && !/faq-item|ix-|table/.test(c) && blocks(b.inner).length) return walk(blocks(b.inner));
    (here ? here.blocks : book.opening).push(b);
  });
  walk(blocks(html.replace(/\sstyle=["'][^"']*["']/gi, '')));
  return book;
}

const STEP = /^(?:step\b|stage\b|\d+[.):]\s|(?:first|second|third|fourth|fifth|then|finally)\b)/i;
const PROCESS = /\b(how (?:we|it|a|the|our|your|does)|process|step|what happens|what to expect|stages?|from .* to )\b/i;
const SIGNS = /\b(signs?|symptoms?|problems?|faults?|need(?:s|ed)?|when (?:to|do|should|is)|causes?|common|check|look (?:for|out)|warning|damage|issues?|why)\b/i;
const LABEL = /^\s*(?:<p\b[^>]*>\s*)?<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>\s*[:.–-]?\s*/i;

/** Pull the repeating items out of a section: h3 with what follows, or a list whose lines each start with a bold name. */
function itemise(sec) {
  const h3 = sec.blocks.filter((b) => b.tag === 'h3').length, faq = sec.blocks.filter((b) => /faq-item/.test(cls(b)));
  if (faq.length) return { kind: 'faq', items: faq.map((f) => { const k = blocks(f.inner), h = k.find((x) => /^(h\d|summary|dt|strong)$/.test(x.tag)) ?? k[0]; return { name: h.inner, head: true, body: k.filter((x) => x !== h).map((x) => x.html).join('') }; }), before: sec.blocks.slice(0, sec.blocks.indexOf(faq[0])), after: sec.blocks.slice(sec.blocks.indexOf(faq.at(-1)) + 1) };
  if (h3 >= 2) {
    const at = sec.blocks.findIndex((b) => b.tag === 'h3'), items = [];
    sec.blocks.slice(at).forEach((b) => (b.tag === 'h3' ? items.push({ name: b.inner, head: true, body: '' }) : (items.at(-1).body += b.html)));
    const steps = items.filter((i) => STEP.test(words(i.name))).length >= 2 || (PROCESS.test(sec.text) && items.length > 2 && !items.some((i) => /\?$/.test(words(i.name))));
    const asked = items.filter((i) => /\?$/.test(words(i.name))).length > items.length / 2;
    return { kind: asked ? 'faq' : steps ? 'steps' : 'group', items, before: sec.blocks.slice(0, at), after: [] };
  }
  const lists = sec.blocks.filter((b) => /^[uo]l$/.test(b.tag)), list = lists.sort((a, b) => lis(b).length - lis(a).length)[0];
  if (list) {
    const li = lis(list), at = sec.blocks.indexOf(list), before = sec.blocks.slice(0, at), after = sec.blocks.slice(at + 1);
    if (li.length > 1 && li.every((x) => LABEL.test(x.inner) && words(x.inner.replace(LABEL, '')))) return { kind: list.tag === 'ol' ? 'steps' : 'named', items: li.map((x) => ({ name: LABEL.exec(x.inner)[2].replace(/[:.]\s*$/, ''), body: `<p>${x.inner.replace(LABEL, '').replace(/^\s*[:–-]\s*/, '').replace(/<\/?p\b[^>]*>/gi, '')}</p>` })), before, after };
    if (li.length > 1) return { kind: list.tag === 'ol' ? 'steps' : 'list', items: li.map((x) => ({ body: x.inner })), before, after, plain: true };
  }
  return { kind: 'prose', items: [], before: sec.blocks, after: [] };
}

const pick = (list, n) => list[((n % list.length) + list.length) % list.length];
const join = (list) => list.map((b) => b.html).join('\n');

/**
 * x: class prefix. turn: this page's place among the pages for its service, so neighbours differ.
 * photos: [{ src, alt, note, small, w, h }], best first. slots: the site's own parts, in the order to use them.
 * slotTones: { name: 'paper' | 'wash' | 'ink' }, the ground each of those parts stands on, so two the same never meet.
 * ask(text): the site's quote and phone buttons as HTML.
 * @param {any} book
 * @param {any} options
 * @returns {any[]}
 */
export function plan(book, { x = 'tn', turn = 0, photos = [], slots = [], ask = () => '', strip = [], stripHead = '', slotTones = {} }) {
  const c = (s) => s.split(' ').map((n) => `${x}-${n}`).join(' '), left = [...photos], out = [], used = {};
  const nth = (k, list) => pick(list, turn + (used[k] = (used[k] ?? -1) + 1));
  const fig = (more = '') => { const p = left.shift(); if (!p) return ''; return `<figure class="${c('pic')}${p.small ? ` ${x}-pic-s` : ''}${p.h > p.w && !more ? ` ${x}-pic-t` : ''}${more ? ` ${c(more)}` : ''}"><img src="${esc(p.src)}" alt="${esc(p.alt)}"${p.w ? ` width="${p.w}" height="${p.h}"` : ''} loading="lazy" decoding="async">${p.note ? `<figcaption>${esc(p.note)}</figcaption>` : ''}</figure>`; };
  const name = (i, tag = 'h3') => (i.head ? `<${tag} class="${c('name')}">${i.name}</${tag}>` : `<p class="${c('name')}"><strong>${i.name}</strong></p>`);
  let ground = turn % 2 ? 'wash' : 'paper', was = '', idle = 0;
  const band = (inner, { kind = '', lay = '', dark = false, id = '', flat = false } = {}) => {
    const t = dark && ground !== 'ink' ? 'ink' : ground === 'paper' ? 'wash' : 'paper'; was = kind; ground = t; idle = /data-part=/.test(inner) ? 0 : idle + 1;
    out.push({ html: `<section class="${c('band')} ${c(t)}${lay ? ` ${c(lay)}` : ''}"${id ? ` id="${id}"` : ''}><div class="${c(flat ? 'wide' : 'wrap')}">${inner}</div></section>`, kind, tone: t });
  };
  const h2 = (s) => `<h2>${s.h2}</h2>`;
  const small = (t) => `<div class="${c('ask')}">${ask(t)}</div>`;

  /* The items of a section, as a part to use or as a plain layout. */
  const part = {
    tabs: (it, s) => `<div class="${c('tabs')}" data-part="tabs" data-topic="${esc(s.text)}">${it.map((i) => `<div class="${c('item')}">${name(i)}<div class="${c('body')}">${i.body}</div></div>`).join('')}</div>`,
    side: (it, s) => `<div class="${c('tabs side')}" data-part="pick-from-list" data-topic="${esc(s.text)}">${it.map((i) => `<div class="${c('item')}">${name(i)}<div class="${c('body')}">${i.body}</div></div>`).join('')}</div>`,
    open: (it, s, n = 0) => `<div class="${c('open')}" data-part="open-list">${it.map((i, k) => `<details${k === n ? ' open' : ''}><summary>${name(i)}</summary><div class="${c('body')}">${i.body}</div></details>`).join('')}</div>`,
    flip: (it, s) => `<div class="${c('flip')}" data-part="tap-cards" data-topic="${esc(s.text)}">${it.map((i) => `<details class="${c('card')}"><summary>${name(i)}</summary><div class="${c('body')}">${i.body}</div></details>`).join('')}</div>`,
    slide: (it) => `<div class="${c('slide')}" data-part="slide-through"><div class="${c('track')}" tabindex="0" role="group" aria-label="Slide through">${it.map((i) => `<div class="${c('card')}">${name(i)}<div class="${c('body')}">${i.body}</div></div>`).join('')}</div></div>`,
    step: (it) => `<div class="${c('step')}" data-part="step-through"><ol>${it.map((i) => `<li class="${c('item')}">${i.name ? name(i) : ''}<div class="${c('body')}">${i.body}</div></li>`).join('')}</ol></div>`,
    line: (it) => `<ol class="${c('line')}">${it.map((i) => `<li>${i.name ? name(i) : ''}<div class="${c('body')}">${i.body}</div></li>`).join('')}</ol>`,
    tiles: (it) => `<div class="${c('tiles')} ${c(`n${it.length}`)}">${it.map((i) => `<div class="${c('tile')}">${name(i)}<div class="${c('body')}">${i.body}</div></div>`).join('')}</div>`,
    rows: (it) => `<div class="${c('rows')}">${it.map((i) => `<div class="${c('row')}">${name(i)}<div class="${c('body')}">${i.body}</div></div>`).join('')}</div>`,
    ticks: (it, s) => `<ul class="${c('ticks')}" data-part="tick-what-applies" data-topic="${esc(s.text)}">${it.map((i) => `<li>${i.body}</li>`).join('')}</ul>`,
    list: (it) => `<ul class="${c('list')}">${it.map((i) => `<li>${i.body}</li>`).join('')}</ul>`,
  };
  const shortish = (it) => it.every((i) => count(i.body) < 48), big = (it) => it.some((i) => count(i.body) > 90);

  const section = (s) => {
    const a = itemise(s), pre = join(a.before), post = a.after.length ? `<div class="${c('text after')}">${join(a.after)}</div>` : '', it = a.items, id = s.id;
    const lead = pre ? `<div class="${c('text')}">${pre}</div>` : '';
    if (a.kind === 'faq') {
      const v = nth('faq', ['split', 'photo', 'two']);
      const head = `<div class="${c('head')}">${h2(s)}${lead}${v === 'photo' ? fig() : small('faq')}</div>`;
      return band(`<div class="${c(v === 'two' ? 'faq2' : 'faq')}">${head}${part.open(it, s, v === 'two' ? -1 : 0)}</div>${post}`, { kind: 'faq', id });
    }
    if (a.kind === 'steps') {
      let v = nth('steps', it.some((i) => i.name) ? ['step', 'line', 'open', 'step', 'slide'] : ['line', 'step']);
      if (v === 'line' && (idle > 1 || count(pre) + it.reduce((n, i) => n + count(i.body), 0) > 260)) v = 'step';
      if (v === 'open') return band(`<div class="${c('faq')}"><div class="${c('head')}">${h2(s)}${lead}${fig()}</div>${part.open(it, s)}</div>${post}`, { kind: 'steps', id });
      if (v === 'line') return band(`<div class="${c('faq stick')}"><div class="${c('head')}">${h2(s)}${lead}${small('steps')}</div>${part.line(it)}</div>${post}`, { kind: 'steps', id });
      return band(`<div class="${c('top')}">${h2(s)}${lead}</div>${part[v](it, s)}${post}`, { kind: 'steps', id, dark: v === 'step' && was !== 'ink' && turn % 2 === 0 });
    }
    if (a.kind === 'group' || a.kind === 'named') {
      let v = nth(a.kind, a.kind === 'group' ? ['tabs', 'open', 'slide', 'side', 'tiles'] : ['side', 'flip', 'tiles', 'tabs', 'rows', 'open']);
      if (v === 'flip' && (it.length > 6 || big(it))) v = 'side'; if (v === 'tiles' && !shortish(it)) v = a.kind === 'group' ? 'tabs' : 'rows'; if (v === 'rows' && big(it)) v = 'open'; if (v === 'tabs' && it.length > 5) v = 'side'; if (it.length === 2 && /tabs|side|slide/.test(v)) v = 'tiles';
      if (/tiles|rows/.test(v) && (idle > 1 || count(join(a.before)) + it.reduce((n, i) => n + count(i.body), 0) > 260)) v = 'open'; // never a long stretch with nothing to do in it
      if (v === 'open') return band(`<div class="${c('faq')}"><div class="${c('head')}">${h2(s)}${lead}${fig() || small('group')}</div>${part.open(it, s)}</div>${post}`, { kind: v, id });
      const pic = lead && count(pre) < 190 && ((turn + out.length) % 2 || count(pre) > 90) ? fig() : '';
      return band(`<div class="${c(pic ? 'two top' : 'top')}"><div>${h2(s)}${lead}</div>${pic}</div>${part[v](it, s)}${post}`, { kind: v, id });
    }
    if (a.kind === 'list') {
      const signs = SIGNS.test(s.text) || SIGNS.test(words(a.before.at(-1)?.inner ?? '')), v = signs && it.length > 2 ? 'ticks' : 'list';
      const p = nth('list', ['photo', 'panel', 'photo-r']), f = p === 'panel' || v === 'ticks' ? '' : fig();
      if (!f) return band(`<div class="${c('two')}"><div>${h2(s)}${lead}${small('list')}</div><div class="${c('panel')}">${part[v](it, s)}</div></div>${post}`, { kind: v, id });
      return band(`<div class="${c(p === 'photo' ? 'two' : 'two flip2')}"><div>${h2(s)}${lead}${part[v](it, s)}</div>${f}</div>${post}`, { kind: v, id });
    }
    // Words alone: never more than a few short paragraphs side by side with something.
    const ps = a.before, n = count(join(ps));
    if (n > 170 && ps.length > 3) {
      const half = Math.ceil(ps.length / 2), f = fig();
      return band(`<div class="${c(turn % 2 ? 'two' : 'two flip2')}"><div>${h2(s)}<div class="${c('text')}">${join(ps.slice(0, half))}</div></div>${f || `<div class="${c('text panel')}">${join(ps.slice(half))}</div>`}</div>${f ? `<div class="${c('text cols')}">${join(ps.slice(half))}</div>` : ''}`, { kind: 'prose', id });
    }
    let v = nth('prose', ['photo', 'dark', 'photo-r', 'margin', 'over']);
    if ((v === 'dark' || v === 'margin') && was === 'words') v = 'photo';
    if (v.startsWith('photo') || v === 'over') { const f = fig(v === 'over' ? 'back' : ''); if (f) return v === 'over' && ps.length < 4 && n < 130 ? band(`<div class="${c('over')}">${f}<div class="${c('card')}">${h2(s)}<div class="${c('text')}">${join(ps)}</div></div></div>`, { kind: 'photo', id }) : band(`<div class="${c(v === 'photo-r' ? 'two flip2' : 'two')}"><div>${h2(s)}<div class="${c('text')}">${join(ps)}</div>${small('prose')}</div>${f.replace(` ${c('back')}`, '')}</div>`, { kind: 'photo', id }); v = 'margin'; }
    return band(`<div class="${c('margin')}">${h2(s)}<div class="${c('text')}">${join(ps)}${small('prose')}</div></div>`, { kind: 'words', id, dark: v === 'dark' });
  };

  /* Opening words beside the first photo, then the sections, with the site's own parts and the asks spread between them. */
  const gaps = Math.max(1, Math.floor((book.sections.length + 1) / (slots.length + 1))), wait = [...slots], asks = [...book.asks];
  if (book.opening.length) { const f = fig(), n = count(join(book.opening)); band(`<div class="${c(turn % 2 ? 'two' : 'two flip2')}"><div class="${c('text big')}">${join(n > 190 && f ? book.opening.slice(0, 3) : book.opening)}${small('opening')}</div>${f}</div>${n > 190 && f ? `<div class="${c('text cols')}">${join(book.opening.slice(3))}</div>` : ''}`, { kind: 'opening' }); }
  book.sections.forEach((s, i) => {
    if (wait.length && i % gaps === (turn % 2 ? 0 : Math.min(1, gaps - 1)) && i < book.sections.length - 1 && !/faq/.test(was)) { ground = slotTones[wait[0]] ?? 'ink'; out.push({ slot: wait.shift() }); was = 'slot'; idle = 0; }
    if (strip.length > 3 && i === Math.min(book.sections.length - 1, 3 + (turn % 3))) { out.push({ html: `<section class="${c('band strip')}" data-part="photo-strip" aria-label="${esc(stripHead)}"><div class="${c('wrap')}"><p class="${c('striphead')}">${esc(stripHead)}</p></div><div class="${c('reel')}" tabindex="0" role="group" aria-label="${esc(stripHead)}">${strip.map((p) => `<figure><img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy" decoding="async"${p.w ? ` width="${p.w}" height="${p.h}"` : ''}>${p.note ? `<figcaption>${esc(p.note)}</figcaption>` : ''}</figure>`).join('')}</div></section>`, kind: 'strip' }); was = 'strip'; ground = 'ink'; idle = 0; }
    section(s);
    if (asks.length && i === Math.min(book.sections.length - 1, 1 + (turn % 3)) ) { const a = asks.shift(); out.push({ html: `<section class="${c('band call')}"><div class="${c('wrap')}"><p>${a.html}</p>${ask('band')}</div></section>`, kind: 'ask' }); was = 'ask'; }
  });
  wait.forEach((slot) => out.splice(Math.max(1, out.length - 1), 0, { slot }));
  asks.forEach((a) => out.push({ html: `<section class="${c('band call')}"><div class="${c('wrap')}"><p>${a.html}</p>${ask('band')}</div></section>`, kind: 'ask' }));
  return out;
}
