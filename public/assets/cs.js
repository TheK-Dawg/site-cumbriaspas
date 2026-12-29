(()=>{"use strict";
const m_core = (() => {
const all = (sel, root = document) => [...root.querySelectorAll(sel)];

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x !== null && x !== undefined));
  return n;
}

function svg(tag, attrs = {}, ...kids) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
}

const slug = (s, max = 48) =>
  String(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '');
function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h ^ (h >>> 15)) >>> 0;
}

const clean = (s) => String(s).replace(/\s+/g, ' ').trim();
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let uid = 0;
const newId = (p) => `cs-${p}-${++uid}`;
const OFF_LIMITS = new RegExp([
  '\\bbudget', 'price (range|bracket)', '\\bdeadline', '\\basap\\b', 'as soon as possible', '\\b(how|is (it|this|that)) urgent', '\\burgency\\b',
  'how (soon|quickly|fast)\\b', 'how long can (you|it|the (work|job)) wait', 'time ?-?(scale|frame|line)',
  '(start|finish|completion|preferred|ideal|target) date', '\\byou\\b.*\\b(spend|afford)\\b', 'how much (do|would|can|could|will|are|were) you\\b.*\\b(pay|invest|put)',
  '\\bwhen (do|would|will|are|should|could|can|must|is)\\b(?!.*\\b(hear|notice|see|smell|feel)\\b).*\\b(want|need|start|begin|like|look|hop(e|ing)|plan|finish|done|complete[d]?|book|move in)',
  'need (it|this|us|them|the (work|job))\\b.*\\b(today|tonight|tomorrow|this (week|month)|next (week|month)|by )',
].join('|'), 'i');
const asksWhenOrMoney = (root) =>
  [root.getAttribute('data-title'), root.getAttribute('data-ask'), ...all('summary, thead th, tr:first-child th', root).map((n) => n.textContent)]
    .some((t) => t && OFF_LIMITS.test(t));

const FORMS = {
  picker: ['tabs', 'cards', 'single', 'finder', 'line', 'cover', 'spots', 'sift'],
  steps: ['rail', 'timeline', 'tap', 'drawing', 'spread'],
  compare: ['cards', 'toggle', 'slider', 'grow'],
  checklist: ['ticks', 'cards', 'quick'],
  gauge: ['dial', 'bar', 'moving', 'finds'],
  beforeafter: ['wipe', 'swap'],
  builder: ['sheet', 'stages', 'areas', 'plan', 'stage'],
  months: ['bars'],
  bill: ['slide'],
  size: ['draw'],
  taste: ['pairs', 'board'],
  colour: ['roll', 'split'],
  finish: ['light', 'strips'],
  towns: ['names', 'map'],
  shelf: ['wall', 'rail'],
  trace: ['line', 'walk'],
  triage: ['sheet', 'ask'],
  drip: ['tap', 'count'],
  meter: ['walk', 'readings'],
};
const DRAWN = { steps: { drawing: 'figure svg', spread: 'figure svg' }, gauge: { moving: 'figure svg [data-move]', finds: 'figure svg [data-move]' }, picker: { spots: 'figure [data-spot]', sift: '[data-for]' }, builder: { areas: 'figure [data-area]', plan: 'figure [data-when]', stage: 'figure [data-when]' }, towns: { map: 'li[data-at]' }, meter: { walk: 'figure svg' } };
const SHELLS = {
  picker: ['open', 'card', 'band', 'photo', 'aside'],
  steps: ['open', 'band', 'card'],
  compare: ['open', 'card', 'band'],
  checklist: ['card', 'open', 'aside', 'photo'],
  gauge: ['band', 'card', 'open', 'aside'],
  beforeafter: ['band', 'open', 'card'],
  builder: ['card', 'open', 'band'],
  months: ['band', 'open', 'card'],
  bill: ['card', 'open', 'band'],
  size: ['open', 'band', 'card'],
  taste: ['open', 'band', 'card'],
  colour: ['band', 'open', 'card'],
  finish: ['card', 'open', 'band'],
  towns: ['open', 'band', 'card'],
  shelf: ['open', 'band', 'card'],
  trace: ['card', 'open', 'band'],
  triage: ['card', 'open', 'band'],
  drip: ['band', 'open', 'card'],
  meter: ['open', 'card', 'band'],
};
const SMALL = ['single', 'line', 'bar', 'quick', 'ticks'];
function planShells(parts, seed) {
  let last = '';
  const used = {};
  return parts.map(({ kind, form, photo }, n) => {
    const can = SHELLS[kind].filter((x) => x !== last && (x !== 'photo' || photo) && x !== 'aside' && (n || x !== 'card'));
    const best = can.slice().sort((a, b) => (b === 'photo') - (a === 'photo') || (used[a] || 0) - (used[b] || 0) || hash(`${seed}${n}${a}`) - hash(`${seed}${n}${b}`))[0] || 'open';
    used[best] = (used[best] || 0) + 1;
    last = best;
    return best;
  });
}

function settings() {
  const host = document.querySelector('[data-cs-site]') || document.body;
  const get = (k, d = '') => host.getAttribute(`data-cs-${k}`) ?? d;
  const lists = (text, known) => {
    const out = {};
    for (const part of text.split(';')) {
      const [kind, list] = part.split('=').map((x) => x && x.trim());
      if (known[kind] && list) out[kind] = list.split(',').map((x) => x.trim()).filter((x) => known[kind].includes(x));
    }
    return out;
  };
  return {
    site: get('site', location.hostname),
    niche: get('niche'),
    service: get('service'),
    quote: get('quote', '#quote'),
    tray: get('tray', 'pill'),
    trayName: get('tray-name', 'My quote'),
    formAt: get('form-at'),
    sentWhen: get('sent-when'),
    quoteOpen: get('quote-open'),
    callAt: get('call-at'),
    track: get('track', 'on'),
    trayAbove: get('tray-above'),
    keep: get('keep', 'visit'),
    forms: lists(get('forms'), FORMS),
    shells: lists(get('shells'), SHELLS),
  };
}

function chooseForm(root, kind, nth, set) {
  const asked = root.getAttribute('data-form');
  const drawn = DRAWN[kind] || {};
  if (FORMS[kind].includes(asked) && (!drawn[asked] || root.querySelector(drawn[asked]))) return asked;
  const list = FORMS[kind].filter((f) => !drawn[f]);
  const own = set.forms[kind]?.filter((f) => !drawn[f]);
  if (own && own.length) return own[nth % own.length];
  return list[(hash(set.site + location.pathname + kind) + nth) % list.length];
}
function stack(parts, fit) {
  const box = el('div', { class: fit ? 'cs-stack cs-fit' : 'cs-stack' }, ...parts);
  const show = (i) =>
    parts.forEach((p, n) => {
      p.classList.toggle('cs-now', n === i);
      p.inert = n !== i;
    });
  show(0);
  return { box, show };
}
function chips(id, ask, opts, pick, { seen, many, cls = 'cs-opts' } = {}) {
  const name = newId('grp');
  const boxes = opts.map((o, n) => el('input', { type: many ? 'checkbox' : 'radio', name, value: o.text, id: newId('opt'), 'data-event': 'click_ui', 'data-cta': `${id}.${slug(o.text)}`, on: { change: () => pick(n) } }));
  const view = el('fieldset', { class: 'cs-group' }, el('legend', { class: seen ? null : 'cs-sr', text: ask }),
    el('div', { class: cls }, ...boxes.map((b, n) => el('span', { class: 'cs-chip' }, b, el('label', { for: b.id }, dot(opts[n].colour), el('span', { text: opts[n].text }))))));
  return { view, boxes };
}
function dot(colour) {
  if (!colour) return null;
  const d = el('i', { class: 'cs-dot', 'aria-hidden': 'true' });
  d.style.background = colour;
  return d;
}
function paged(id, views, count, moved = () => {}) {
  const { box, show } = stack(views);
  const words = el('span', { class: 'cs-count', role: 'status' });
  const nav = (dir, d, text) => el('button', { type: 'button', class: `cs-nav cs-nav-${dir}`, 'data-event': 'click_ui', 'data-cta': `${id}.${dir}`, text, on: { click: () => go(at + d) } });
  let at = 0;
  const back = nav('back', -1, 'Back'), next = nav('next', 1, 'Next');
  const go = (n) => {
    const f = document.activeElement;
    at = Math.max(0, Math.min(views.length - 1, n));
    show(at); words.textContent = count(at); moved(at);
    back.disabled = at === 0; next.disabled = at === views.length - 1;
    if (f === next && next.disabled) back.focus(); if (f === back && back.disabled) next.focus();
  };
  go(0);
  return { box, go, navs: el('div', { class: 'cs-navs' }, words, back, next) };
}
let shelf = null;
function openShelf(keep) {
  shelf = null;
  if (keep === 'page') return;
  try { sessionStorage.setItem('cs-try', '1'); sessionStorage.removeItem('cs-try'); shelf = sessionStorage; } catch { /* blocked: this page only */ }
}
const carries = () => !!shelf;
const stored = (k) => { try { return shelf && JSON.parse(shelf.getItem(k)); } catch { return null; } };
const store = (k, v) => { try { if (shelf) v === null ? shelf.removeItem(k) : shelf.setItem(k, JSON.stringify(v)); } catch { /* full or blocked */ } };
function roving(list, buttons) {
  const go = (i) => {
    const b = buttons[(i + buttons.length) % buttons.length];
    buttons.forEach((x) => (x.tabIndex = x === b ? 0 : -1));
    b.focus();
  };
  list.addEventListener('keydown', (e) => {
    const i = buttons.indexOf(document.activeElement);
    if (i < 0) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) go(i + step);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(buttons.length - 1);
    else return;
    e.preventDefault();
  });
}
function onSight(node, run) {
  const eye = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) { eye.disconnect(); run(); } }, { threshold: 0.45 });
  eye.observe(node);
}
function nudge(node, range, paint) {
  if (calm()) return;
  const from = Number(range.value), step = Number(range.step) || 1, span = Number(range.max) - Number(range.min);
  const by = Math.max(step, Math.round(span / 40 / step) * step), far = Math.min(Number(range.max), from + span / 4);
  let mine = true, out = true;
  const stop = () => { mine = false; };
  ['pointerdown', 'keydown', 'input'].forEach((e) => range.addEventListener(e, stop));
  const go = () => {
    if (!mine) return;
    const v = Number(range.value) + (out ? by : -by);
    if (out && v > far) out = false;
    else { range.value = String(Math.max(from, v)); paint(); if (!out && v <= from) return; }
    setTimeout(go, Math.min(260, 2600 * by / span));
  };
  onSight(node, () => setTimeout(go, 500));
}

let live;
function say(text) {
  if (!live || !live.isConnected) {
    live = el('div', { class: 'cs-sr', role: 'status', 'aria-live': 'polite' });
    document.body.append(live);
  }
  live.textContent = '';
  setTimeout(() => (live.textContent = text), 60);
}

return { all, el, svg, slug, hash, clean, calm, newId, OFF_LIMITS, asksWhenOrMoney, FORMS, DRAWN, SHELLS, SMALL, planShells, settings, chooseForm, stack, chips, dot, paged, openShelf, carries, stored, store, roving, onSight, nudge, say };
})();
const m_words = (() => {
const { hash } = m_core;

const WORDS = {
  picker: [
    ['Put this in my quote', 'add'], ['Get a quote for this', 'go'], ['Find out how much', 'go'],
    ['Ask about this', 'add'], ['This is my problem', 'add'], ['Get this priced', 'go'],
  ],
  compare: [
    ['Ask about this one', 'add'], ['Put this in my quote', 'add'], ['Get a price for this', 'go'],
    ['This sounds like mine', 'add'], ['Find out how much', 'go'],
  ],
  checklist: [
    ['Add to my list', 'add'], ['Mention this for me', 'add'], ['Put this in my quote', 'add'], ['Tell them this', 'add'],
  ],
  gauge: [
    ['Send this reading', 'go'], ['Put my reading in the quote', 'add'], ['Ask about this reading', 'add'],
    ['Find out how much to fix', 'go'],
  ],
  beforeafter: [['I want this done', 'add'], ['Get a quote for this', 'go'], ['Ask about this', 'add']],
  builder: [
    ['Put this job in my quote', 'add'], ['Get a price for this job', 'go'], ['Find out how much', 'go'],
    ['Send this job over', 'go'],
  ],
  bill: [['Ask about this', 'add'], ['Put this in my quote', 'add'], ['Get this priced', 'go']],
  size: [['Put this size in my quote', 'add'], ['Get a price for this size', 'go'], ['Ask about a job this size', 'add']],
  taste: [['Put my taste in the quote', 'add'], ['Send what I like', 'go'], ['Ask about these', 'add']],
  colour: [['Put this colour in my quote', 'add'], ['Ask about this colour', 'add'], ['Get a price in this colour', 'go']],
  finish: [['Put this finish in my quote', 'add'], ['Ask for this finish', 'add'], ['Get a price with this finish', 'go']],
  towns: [['Put this place in my quote', 'add'], ['Get a quote here', 'go'], ['Ask about work here', 'add']],
  trace: [['Put this in my quote', 'add'], ['Ask them to find it', 'add'], ['Get this looked at', 'go']],
  triage: [['Tell them what I found', 'add'], ['Put my answers in the quote', 'add'], ['Send these answers', 'go']],
  drip: [['Put this drip in my quote', 'add'], ['Get the drip fixed', 'go'], ['Tell them how fast it drips', 'add']],
  meter: [['Put the meter test in my quote', 'add'], ['Ask them to find the leak', 'go'], ['Tell them what the meter did', 'add']],
  link: [
    ['Add this to my quote', 'add'], ['Put this in my quote', 'add'], ['Add to my list', 'add'], ['Ask about this', 'add'],
  ],
};

const MAIN_CTA = 'Quick Quote Online';

const used = new Set();
const forgetWords = () => used.clear();
function wordFor(kind, site, page, nth, own) {
  const list = WORDS[kind] || WORDS.link;
  if (own) return list.find((w) => w[0].toLowerCase() === own.toLowerCase()) || [own, 'add'];
  const start = hash(`${site}|${page}|${kind}|${nth}`);
  for (let i = 0; i < list.length; i++) {
    const w = list[(start + i) % list.length];
    if (!used.has(w[0])) return used.add(w[0]), w;
  }
  return list[start % list.length];
}

return { WORDS, MAIN_CTA, forgetWords, wordFor };
})();
const m_track = (() => {
let base = {};
const once = new Set();

function trackStart(set) {
  base = { site: set.site, niche: set.niche, service: set.service, off: set.track === 'off' };
  once.clear();
}

function hub() {
  for (const s of document.querySelectorAll('script[data-site][src]')) {
    if (s.type && !/^(module|text\/javascript|application\/javascript)$/i.test(s.type)) continue;
    let end = s.getAttribute('data-endpoint');
    if (!end && /\/tracker(\.min)?\.js/.test(s.src) && new URL(s.src).origin !== location.origin) end = new URL(s.src).origin;
    if (end) return { site: s.getAttribute('data-site'), url: `${end.replace(/\/$/, '')}/track` };
  }
  return null;
}
function track(event, d = {}, key) {
  if (key) {
    const k = `${event}|${key}`;
    if (once.has(k)) return;
    once.add(k);
  }
  const meta = { niche: base.niche || null, service: base.service || null };
  for (const k of ['element', 'kind', 'form', 'question', 'choice', 'wording', 'via', 'act', 'items', 'count'])
    if (d[k] !== undefined && d[k] !== null) meta[k] = typeof d[k] === 'string' ? d[k].slice(0, 60) : d[k];
  document.dispatchEvent(new CustomEvent('cs-event', { detail: { event, site: base.site, page: location.pathname, ...meta } }));
  if (base.off) return;
  const h = hub();
  if (!h) return;
  const body = JSON.stringify({
    site: h.site, event, page: location.pathname, referrer: document.referrer.split(/[?#]/)[0],
    cta: [d.element, d.question, d.choice].filter(Boolean).join('.').slice(0, 120) || null,
    wd: navigator.webdriver ? 1 : 0, meta,
  });
  try {
    if (!(navigator.sendBeacon && navigator.sendBeacon(h.url, body)))
      fetch(h.url, { method: 'POST', body, keepalive: true }).catch(() => {});
  } catch { /* tracking must never break the page */ }
}
function watchShown(root, ctx) {
  if (!('IntersectionObserver' in window)) return;
  let timer;
  const io = new IntersectionObserver((list) => {
    const e = list[list.length - 1];
    const good = e.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= innerHeight * 0.5);
    clearTimeout(timer);
    if (good) timer = setTimeout(() => {
      if (document.visibilityState !== 'visible') return;
      io.disconnect();
      for (const q of ctx.asks || [ctx.q]) track('question_shown', about(ctx, { question: q }), `${ctx.id}|${q}`);
    }, 1000);
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.75, 1] });
  io.observe(root);
}

const about = (ctx, more = {}) => ({
  element: ctx.id, kind: ctx.kind, form: ctx.form, question: ctx.q, wording: ctx.word && ctx.word[0], act: ctx.word && ctx.word[1], ...more,
});

const answered = (ctx, choice, q = ctx.q) =>
  track('question_answered', about(ctx, { question: q, choice }), `${ctx.id}|${q}|${choice}`);

return { trackStart, hub, track, watchShown, about, answered };
})();
const m_tray = (() => {
const { all, el, clean, say, calm, newId, stored, store, carries } = m_core;
const { track, about } = m_track;
const { MAIN_CTA, wordFor } = m_words;

const KEY = 'cs-list';
let set = {};
let items = [];
const hear = new Set();

const read = () => { const v = stored(KEY); return Array.isArray(v) ? v.filter((i) => i && ['id', 'q', 'c', 'text'].every((k) => typeof i[k] === 'string')) : []; };
const write = () => store(KEY, items);

const listItems = () => items.slice();
const onList = (fn) => (hear.add(fn), fn(items));
const changed = () => { write(); hear.forEach((fn) => fn(items)); };
const safe = (t) => clean(t).replace(/https?:\/\/\S+|www\.\S+|\S+@\S+|\+?\d[\d\s().-]{8,}\d/gi, '').slice(0, 140).trim();

function putItem(ctx, { q = ctx.q, c, text, only, quiet }) {
  text = safe(text);
  if (!text) return;
  const id = `${q}:${c}`;
  const had = items.find((i) => i.id === id);
  if (had && had.text === text) return;
  items = items.filter((i) => i.id !== id && !(only && i.q === q));
  items.push({ id, q, c, text });
  changed();
  if (!had && !quiet) track('added_to_quote', about(ctx, { question: q, choice: c }), id);
}
function dropItem(id) { items = items.filter((i) => i.id !== id); changed(); }
function clearList() { items = []; changed(); }
const has = (id) => items.some((i) => i.id === id);
const tidyPath = (p) => p.replace(/index\.html?$/, '').replace(/\/+$/, '') || '/';
function quoteHere() {
  try { const u = new URL(set.quote, location.href); return u.origin === location.origin && tidyPath(u.pathname) === tidyPath(location.pathname); } catch { return false; }
}
const quoteId = () => (quoteHere() ? decodeURIComponent((set.quote.split('#')[1] || '').trim()) : '');
function quoteSpot() {
  const id = quoteId();
  return (id && document.getElementById(id)) || document.querySelector('[data-lead-form]');
}
const reachable = (n) => n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden' && !n.closest('[aria-hidden="true"]');
let ours = false;
const callCard = () => { const spot = quoteSpot(); return (set.callAt && quoteHere() && !(spot && reachable(spot)) && all(set.callAt).find(reachable)) || null; };
let ready;
function onCard() {
  const card = callCard();
  if (!card || !items.length) { if (ready) { ready.remove(); ready = null; } return card; }
  if (!ready) ready = el('div', { class: 'cs-ready' });
  ready.replaceChildren(el('p', { class: 'cs-ready-h', text: 'Have these ready when you ring' }), el('ul', {}, ...items.map((i) => el('li', { text: i.text }))));
  if (ready.parentElement !== card) card.append(ready);
  return card;
}
function goTo(n) {
  shut();
  n.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  if (!n.hasAttribute('tabindex')) n.tabIndex = -1;
  n.focus({ preventScroll: true });
}
function openHidden(spot) {
  const by = set.quoteOpen && all(set.quoteOpen).find((n) => n.getClientRects().length);
  const box = spot.closest('dialog, details, [popover]');
  if (by) { shut(); ours = true; by.click(); ours = false; return; }
  if (box && box.tagName === 'DIALOG' && box.showModal && !box.open) { shut(); box.showModal(); return; }
  if (box && box.tagName === 'DETAILS') { shut(); box.open = true; spot.scrollIntoView({ block: 'start' }); return; }
  if (box && box.showPopover) { shut(); try { box.showPopover(); } catch { /* open already */ } return; }
  console.warn('the quote form is hidden. Set data-cs-quote-open to the button that opens it.');
  byHand.hidden = false;
  note.textContent = 'The form is closed at the moment. Your choices are put in when you open it, or copy them here.';
  unfold();
}
const willReach = () => carries() && !quoteHere();
function openQuote(via, ctx) {
  track('quote_opened', ctx ? about(ctx, { via }) : { via, wording: MAIN_CTA }, `${via}|${ctx ? ctx.id : ''}`);
  const spot = quoteSpot(), card = onCard();
  if (card) return goTo(card);
  if (!spot) {
    if (willReach() || !items.length || (via === 'tray' && !quoteHere())) return location.assign(set.quote);
    if (quoteHere()) console.warn(`no quote form found at "${set.quote}". Set data-cs-quote to where it is.`);
    return unfold();
  }
  if (!reachable(spot)) return openHidden(spot);
  goTo(spot);
}
const HEAD = 'What I need help with:';
const lineFor = (i) => `- ${i.text}`;
const asText = (list) => (list.length ? [HEAD, ...list.map(lineFor)].join('\n') : '');
function copyButton(getList, from) {
  const b = el('button', { type: 'button', class: 'cs-quiet', text: 'Copy these for the form', 'data-event': 'click_ui', 'data-cta': 'quote-list.copy', on: { click: async () => {
    try { await navigator.clipboard.writeText(asText(getList())); b.textContent = 'Copied. Paste them into the form'; say('Copied'); }
    catch {
      const r = document.createRange(); r.selectNodeContents(from);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      b.textContent = 'Selected. Copy and paste them into the form';
    }
  } } });
  return b;
}
function addButton(ctx, { q = ctx.q, c, text: words, only }) {
  const text = () => (typeof words === 'function' ? words() : words);
  const [word, act] = ctx.word;
  const id = `${q}:${c}`;
  const label = el('span', { class: 'cs-add-t', text: word });
  const b = el('button', { type: 'button', class: 'cs-add', 'aria-pressed': 'false', 'data-cs-item': id, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.add` },
    el('span', { class: 'cs-add-i', 'aria-hidden': 'true' }), label);
  const more = el('span', { class: 'cs-sr', text: `: ${text()}` });
  b.append(more);
  b.addEventListener('click', () => {
    if (has(id)) { dropItem(id); say(`Taken off: ${text()}`); return; }
    putItem(ctx, { q, c, text: text(), only });
    say(`Added to ${set.trayName}: ${text()}`);
    if (act === 'go') openQuote('element', ctx);
  });
  hear.add((list) => {
    const inIt = list.some((i) => i.id === id);
    b.setAttribute('aria-pressed', String(inIt));
    label.textContent = inIt ? 'On your list' : word;
  });
  const inIt = has(id);
  b.setAttribute('aria-pressed', String(inIt));
  if (inIt) label.textContent = 'On your list';
  return b;
}
function swapAdds(ctx, root, opts = {}) {
  const links = all('a[data-add]', root).filter((a) => !a.hasAttribute('href'));
  for (const a of links) {
    const text = a.getAttribute('data-add');
    const own = a.getAttribute('data-words');
    const b = addButton(own ? { ...ctx, word: wordFor(ctx.kind, '', '', 0, own) } : ctx, { ...opts, c: opts.c || a.getAttribute('data-choice') || text.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48), text });
    const p = a.parentElement;
    a.replaceWith(b);
    if (p && p.tagName === 'P' && p.textContent === b.textContent) p.classList.add('cs-act');
  }
  return links.length;
}

let panel, opener, head, note, byHand;
const unfold = () => {
  panel.hidden = false;
  opener.setAttribute('aria-expanded', 'true');
  head.focus({ preventScroll: true });
};
const shut = (back) => {
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  opener.setAttribute('aria-expanded', 'false');
  if (back) opener.focus();
};

function startTray(settings) {
  set = settings;
  items = read();
  hear.clear();
  const count = el('span', { class: 'cs-tray-n' });
  const rows = el('ul', { class: 'cs-tray-list' });
  const go = el('a', { href: set.quote, class: 'cs-go', 'data-event': 'click_quote_cta', 'data-cta': 'quote-list.quote', text: MAIN_CTA });
  note = el('p', { class: 'cs-tray-note' });
  byHand = el('p', { class: 'cs-tray-hand' }, copyButton(listItems, rows));
  const pid = newId('tray');
  opener = el('button', { type: 'button', class: 'cs-tray-open', 'aria-expanded': 'false', 'aria-controls': pid, 'data-event': 'click_ui', 'data-cta': 'quote-list.open' },
    el('span', { class: 'cs-tray-name', text: set.trayName }), count);
  head = el('p', { class: 'cs-tray-head', tabindex: '-1', text: set.trayName });
  panel = el('div', { class: 'cs-tray-panel', id: pid, role: 'group', 'aria-label': set.trayName, hidden: true },
    el('div', { class: 'cs-tray-top' }, head,
      el('button', { type: 'button', class: 'cs-tray-shut', 'aria-label': 'Close', 'data-event': 'click_ui', 'data-cta': 'quote-list.close', on: { click: () => shut(true) } })),
    rows,
    note, byHand,
    el('div', { class: 'cs-tray-foot' },
      go,
      el('button', { type: 'button', class: 'cs-quiet', 'data-event': 'click_ui', 'data-cta': 'quote-list.clear', text: 'Clear all', on: { click: () => { clearList(); say('List cleared'); } } })));
  const tray = el('div', { role: 'complementary', class: `cs-tray cs-tray-${['pill', 'bar', 'slip'].includes(set.tray) ? set.tray : 'pill'}`, 'aria-label': set.trayName, hidden: true }, panel, opener);
  document.body.append(tray);

  opener.addEventListener('click', () => {
    if (!panel.hidden) return shut();
    unfold();
  });
  tray.addEventListener('keydown', (e) => e.key === 'Escape' && shut(true));
  go.addEventListener('click', (e) => { if (!go.getAttribute('href').startsWith('tel:')) { e.preventDefault(); openQuote('tray'); } });
  const near = new Set();
  const aside = () => {
    const danger = all('.cs-safety').some((n) => !n.closest('[inert]') && !n.closest('details:not([open])') && n.getClientRects().length);
    if (danger) shut();
    const on = danger || near.size > 0;
    tray.classList.toggle('cs-away', on);
    tray.inert = on;
  };

  let last = -1;
  const draw = (list) => {
    tray.hidden = !list.length;
    if (!list.length) shut();
    count.textContent = String(list.length);
    const spot = quoteSpot(), card = onCard(), lost = !card && !spot && !willReach();
    byHand.hidden = !lost;
    note.textContent = card ? 'Have these ready when you ring. They are on the card with the number too.'
      : !lost ? 'These go into the quote form for you. You can change them there.'
      : quoteHere() ? 'There is no form on this page to put these in. Copy them, or read them out when you ring.'
        : 'Your browser will not carry these to the form. Copy them here, then paste them in.';
    const ring = (card && card.querySelector('a[href^="tel:"]')) || ((lost || card) && quoteHere() && document.querySelector('a[href^="tel:"]'));
    go.textContent = ring ? `Call ${ring.getAttribute('href').slice(4)}` : MAIN_CTA;
    go.setAttribute('href', ring ? ring.getAttribute('href') : set.quote);
    opener.setAttribute('aria-label', `${set.trayName}, ${list.length} ${list.length === 1 ? 'thing' : 'things'}. Open the list`);
    rows.replaceChildren(...list.map((i, n) =>
      el('li', {}, el('span', { text: i.text }),
        el('button', { type: 'button', class: 'cs-tray-x', 'aria-label': `Take off: ${i.text}`, 'data-event': 'click_ui', 'data-cta': 'quote-list.remove', on: { click: () => {
          dropItem(i.id);
          say(`Taken off: ${i.text}`);
          const next = rows.querySelectorAll('button')[Math.min(n, items.length - 1)];
          if (next) next.focus(); 
        } } }))));
    if (last >= 0 && list.length > last && !calm()) { opener.classList.remove('cs-bump'); void opener.offsetWidth; opener.classList.add('cs-bump'); }
    last = list.length;
    if (list.length) lift(tray);
    document.body.classList.toggle('cs-has-bar', set.tray === 'bar' && !!list.length);
  };
  onList(draw);
  aside();
  let was = callCard();
  addEventListener('resize', () => { const is = callCard(); if (is !== was) { was = is; draw(items); } if (!tray.hidden) lift(tray); }, { passive: true });
  let t; const soon = () => { clearTimeout(t); t = setTimeout(() => { aside(); if (!tray.hidden) lift(tray); }, 120); };
  addEventListener('scroll', soon, { passive: true });
  for (const e of ['transitionend', 'animationend']) document.addEventListener(e, (x) => tray.contains(x.target) || soon());
  new MutationObserver((l) => l.some((m) => !tray.contains(m.target)) && soon()).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'inert'] });
  addEventListener('pageshow', (e) => { if (e.persisted && carries()) { items = read(); hear.forEach((fn) => fn(items)); } });

  const ends = [quoteSpot(), ...(set.callAt ? all(set.callAt) : [])].filter(Boolean);
  if (ends.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((e) => { e.forEach((x) => near[x.isIntersecting ? 'add' : 'delete'](x.target)); aside(); }, { rootMargin: '0px 0px -25% 0px' });
    ends.forEach((n) => io.observe(n));
  }
}
function lift(tray) {
  const pinned = (n) => { for (; n && n !== document.body; n = n.parentElement) if (/fixed|sticky/.test(getComputedStyle(n).position)) return n; return null; };
  let bars = [];
  if (set.trayAbove) bars = all(set.trayAbove);
  else for (const x of [0.12, 0.5, 0.94]) for (const up of [6, 40]) for (const n of document.elementsFromPoint(innerWidth * x, innerHeight - up)) { const b = !tray.contains(n) && pinned(n); if (b) bars.push(b); }
  const tops = bars.filter((b) => b.getClientRects().length && !b.contains(tray)).map((b) => b.getBoundingClientRect()).filter((r) => r.height < innerHeight * 0.3 && r.bottom > innerHeight - 40).map((r) => r.top);
  tray.style.setProperty('--cs-lift', `${tops.length ? Math.max(0, Math.round(innerHeight - Math.min(...tops))) : 0}px`);
}
function watchQuoteLinks() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || ours || a.closest('.cs-tray')) return;
    const h = a.getAttribute('href');
    if (/^(tel|mailto|sms|whatsapp):|\/\/(wa\.me|api\.whatsapp\.com)\b/i.test(h)) return;
    if (h === set.quote || a.closest('p.cta') || (set.quote.includes('#') && h.endsWith(`#${set.quote.split('#')[1]}`)))
      track('quote_opened', { via: 'link', wording: clean(a.textContent).slice(0, 40) }, 'link');
  });
}

return { listItems, onList, putItem, dropItem, clearList, has, quoteHere, quoteId, quoteSpot, openQuote, HEAD, lineFor, asText, copyButton, addButton, swapAdds, startTray, watchQuoteLinks };
})();
const m_carry = (() => {
const { all, el, stored, store } = m_core;
const { listItems, onList, clearList, quoteSpot, quoteId, copyButton, asText, lineFor, HEAD } = m_tray;
const { track } = m_track;

const LAST = 'cs-put';
let set = {};
const touched = new WeakSet();
const mine = new WeakMap();
const framed = new WeakMap();

const seen = (f) => !!f && !f.disabled && !f.readOnly && f.type !== 'hidden' && f.getClientRects().length > 0 &&
  getComputedStyle(f).visibility !== 'hidden' && !f.closest('[aria-hidden="true"]');
const trap = (f) => /captcha|honey|hp_|website|url/i.test(`${f.name} ${f.id}`) || f.tabIndex < 0;

function findForm() {
  const usable = (n) => { const f = n.tagName === 'FORM' ? n : n.querySelector('form') || n; return f.querySelector('textarea, select') ? f : null; };
  const spot = quoteId() ? document.getElementById(quoteId()) : null;
  const near = spot ? [spot.matches('form, [data-lead-form]') ? spot : null, ...all('[data-lead-form], form', spot)].filter(Boolean) : [];
  if (!set.formAt && near.length) return near.map(usable).find(Boolean) || null;
  for (const p of [set.formAt, '[data-lead-form]', 'form[data-form="quote"]', '#quote form', '#contact form', '#quote-form form', '#quote-form-card form'].filter(Boolean))
    for (const n of all(p)) { const f = usable(n); if (f) return f; }
  return null;
}

function roomIn(box) {
  if (box.maxLength > 0) return box.maxLength;
  const m = /\/\s*([\d,]+)\s*$/.exec((box.parentElement && box.parentElement.querySelector('.lf-n') || {}).textContent || '');
  return m ? Number(m[1].replace(/,/g, '')) : 4000;
}

function set_(field, value, quiet) {
  const proto = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLSelectElement;
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(field, value);
  field.dispatchEvent(new Event('input', { bubbles: !quiet }));
  if (!quiet) field.dispatchEvent(new Event('change', { bubbles: true }));
}
const wrote = new WeakMap();
function memory(box) {
  if (wrote.has(box)) return wrote.get(box);
  const m = { put: [], left: [] };
  const old = stored(LAST);
  if (box.value && old && old.at === location.pathname && Array.isArray(old.put)) {
    const lines = box.value.split('\n');
    m.put = old.put.filter((i) => i && typeof i.text === 'string' && lines.includes(lineFor(i)));
    if (m.put.length) m.left = old.put.filter((i) => i && !m.put.includes(i)).map((i) => i.id);
  }
  if (old && Array.isArray(old.left)) m.left.push(...old.left.filter((id) => typeof id === 'string'));
  wrote.set(box, m);
  return m;
}

const keepNote = (m) => store(LAST, { at: location.pathname, put: m.put, left: m.left });
function notice(box) {
  const m = memory(box), lines = box.value.split('\n');
  for (const i of m.put.slice()) if (!lines.includes(lineFor(i))) { m.put.splice(m.put.indexOf(i), 1); m.left.push(i.id); }
  return m;
}

function fillMessage(box, list, quiet) {
  const now = box.value, m = notice(box);
  const lines = now ? now.split('\n') : [];
  m.left = m.left.filter((id) => list.some((i) => i.id === id));
  const theirs = lines.filter((l) => l !== HEAD && !m.put.some((i) => lineFor(i) === l)).join('').trim();

  for (const i of m.put.slice()) {
    const same = list.find((x) => x.id === i.id), at = lines.indexOf(lineFor(i));
    if (same && same.text !== i.text) { lines[at] = lineFor(same); i.text = same.text; }
    if (!same) { lines.splice(at, 1); m.put.splice(m.put.indexOf(i), 1); }
  }
  const room = roomIn(box), size = () => lines.join('\n').length, unfit = [];
  for (const i of list) {
    if (m.put.some((x) => x.id === i.id) || m.left.includes(i.id)) continue;
    if (lines.includes(lineFor(i))) { m.put.push({ id: i.id, text: i.text }); continue; }
    let at = m.put.length ? lines.indexOf(lineFor(m.put[m.put.length - 1])) : lines.indexOf(HEAD);
    while (at >= 0 && /^- /.test(lines[at + 1] || '')) at++;
    const add = at >= 0 || m.put.length ? [lineFor(i)] : [...(lines.join('').trim() ? [''] : []), HEAD, lineFor(i)];
    if (size() + add.join('\n').length + (lines.length ? 1 : 0) > room) { unfit.push(i); continue; }
    if (at >= 0) lines.splice(at + 1, 0, ...add); else lines.push(...add);
    m.put.push({ id: i.id, text: i.text });
  }
  const top = lines.indexOf(HEAD);
  if (!m.put.length && top >= 0 && !/^- /.test(lines[top + 1] || '')) lines.splice(top, 1);
  let next = lines.join('\n');
  if (!m.put.length && next !== now) next = theirs ? next.replace(/^\n+|\n+$/g, '') : '';
  keepNote(m);
  if (next !== now) set_(box, next, quiet);
  return unfit;
}

const tokens = (s) => new Set(String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
  .map((w) => w.replace(/(ings?|ation|ed|s)$/, '')).filter((w) => w.length > 2 && !['the', 'and', 'for', 'our', 'other', 'your'].includes(w)));
function bestOption(options, phrases) {
  for (const p of phrases) {
    const exact = options.find((o) => o.trim().toLowerCase() === p.trim().toLowerCase());
    if (exact) return exact;
  }
  for (const p of phrases) {
    const want = tokens(p);
    const hits = options.map((o) => [o, tokens(o)]).filter(([, t]) => t.size && [...t].every((w) => want.has(w)));
    const most = Math.max(0, ...hits.map(([, t]) => t.size));
    const top = hits.filter(([, t]) => t.size === most);
    if (top.length === 1) return top[0][0];
  }
  return null;
}

function fillSelects(form, list, quiet) {
  const phrases = [set.service, ...list.map((i) => i.text)].filter(Boolean);
  for (const s of all('select', form)) {
    const tiles = s.parentElement && s.parentElement.querySelector('.lf-g');
    const name = `${s.name} ${s.getAttribute('aria-label') || ''} ${(s.labels && s.labels[0] && s.labels[0].textContent) || ''}`;
    if (/budget|start|when|date|time|soon|urgen/i.test(name)) continue;
    if ((!seen(s) && !tiles) || touched.has(s) || (s.value && s.value !== (mine.get(s) || {}).now)) continue;
    const options = [...s.options].filter((o) => o.value && !o.disabled);
    const hit = bestOption(options.map((o) => o.textContent), phrases);
    const opt = hit && options.find((o) => o.textContent === hit);
    const next = opt ? opt.value : mine.has(s) ? mine.get(s).was : s.value;
    if (next === s.value) continue;
    const was = mine.has(s) ? mine.get(s).was : s.value;
    set_(s, next, quiet);
    if (opt) mine.set(s, { now: next, was }); else mine.delete(s);
    if (tiles) all('button', tiles).forEach((b) => b.setAttribute('aria-pressed', String(b.value === s.value)));
  }
}

let copy;
function showCopy(before, list, title = 'Your choices so far') {
  if (!list.length) { if (copy) copy.remove(); copy = null; return; }
  if (!copy || !copy.isConnected) {
    const ul = el('ul');
    copy = el('div', { class: 'cs-copy' }, el('p', { class: 'cs-copy-h' }), ul);
    copy.append(copyButton(() => copy.list, ul));
    before.before(copy);
  }
  copy.list = list;
  copy.firstChild.textContent = title;
  copy.querySelector('ul').replaceChildren(...list.map((i) => el('li', { text: i.text })));
}
function prefillFrame(frame, list) {
  const key = frame.getAttribute('data-cs-prefill');
  if (framed.has(frame)) return framed.get(frame) === asText(list);
  if (!key || !list.length) return false;
  const u = new URL(frame.src, location.href);
  const text = asText(list);
  if (text.length > 1500) return false;
  u.searchParams.set(key, text);
  framed.set(frame, text);
  frame.src = u.href;
  return true;
}
const boxIn = (form) => all('textarea', form).find((t) => wrote.has(t)) || all('textarea', form).find((t) => seen(t) && !trap(t)) || null;

function apply(late) {
  const list = listItems();
  const form = findForm();
  if (form) {
    const box = boxIn(form);
    const quiet = form.classList.contains('lf-f') || !!form.querySelector('.lf-f');
    fillSelects(form, list, quiet);
    if (box) { const over = fillMessage(box, list, quiet); showCopy(form, over, over.length === list.length ? undefined : 'These did not fit in the message'); return; }
    if (late) showCopy(form.closest('[data-lead-form]') || form, list);
    return;
  }
  const spot = quoteSpot();
  const frame = spot && (spot.tagName === 'IFRAME' ? spot : spot.querySelector('iframe'));
  if (frame) { if (!prefillFrame(frame, list)) showCopy(frame, list); }
  else if (late && spot) showCopy(spot.querySelector('[data-lead-form]') || spot.lastElementChild || spot, list);
}

const DONE = '.lf-m, .elementor-message-success, .wpforms-confirmation-container-full, .wpcf7-mail-sent-ok, .gform_confirmation_message, [data-form-success]';
const PEND = 'cs-sending';
const THANKS = /(^|[/_-])(thank-?you|thanks)([/._-]|$)|[/_-](success|sent)([/.]|$)/i;
function inForm() {
  const f = findForm(), box = f && boxIn(f);
  if (!box) return [];
  const lines = box.value.split('\n');
  return memory(box).put.filter((i) => lines.includes(lineFor(i))).map((i) => i.id);
}

function sent(had) {
  store(PEND, null);
  const ids = [];
  for (const i of had) if (JSON.stringify([...ids, i]).length < 700) ids.push(i);
  track('form_sent', { items: ids, count: had.length, form: 'quote' }, 'sent');
  store(LAST, null);
  clearList();
}

const showing = (n) => n.getClientRects().length > 0 && !!n.textContent.trim();
const WRAP = '[data-lead-form], .wpforms-container, .gform_wrapper, .wpcf7, .elementor-widget-form';
function watchSent(spot) {
  let try_ = null;
  const marks = () => all(set.sentWhen ? `${DONE}, ${set.sentWhen}` : DONE).filter(showing);
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (!f || !f.closest || !(f === findForm() || (spot && spot.contains(f)))) return;
    const wrap = f.closest(WRAP) || f;
    try_ = { at: Date.now(), had: inForm(), f, slot: f.closest('[data-lead-form]'), near: wrap.parentElement, old: new Set(marks()) };
    store(PEND, { at: try_.at, had: try_.had });
  }, true);
  return () => {
    if (!try_ || Date.now() - try_.at > 45000) return;
    const { f, slot, near, old, had } = try_;
    const formlane = slot && slot !== f && !slot.querySelector('form') && slot.querySelector('.lf-m');
    const said = !(slot && slot !== f) && marks().some((n) => {
      if (old.has(n)) return false;
      if (set.sentWhen && n.matches(set.sentWhen)) return true;
      const other = n.closest('form');
      return f.contains(n) || (near && near.contains(n) && (!other || other === f));
    });
    if (formlane || said) { try_ = null; sent(had); }
  };
}

function startCarry(settings) {
  set = settings;
  copy = null;
  const p = stored(PEND);
  if (p && Date.now() - p.at < 60000 && (document.querySelector('[data-cs-sent]') || THANKS.test(location.pathname))) sent(Array.isArray(p.had) ? p.had : []);
  else if (p) store(PEND, null);

  document.addEventListener('input', (e) => {
    if (!e.isTrusted) return;
    if (e.target.tagName === 'SELECT') touched.add(e.target);
    if (wrote.has(e.target)) keepNote(notice(e.target));
  }, true);
  document.addEventListener('click', (e) => {
    const tile = e.isTrusted && e.target.closest && e.target.closest('.lf-g button');
    if (tile) all('select', tile.closest('.lf-g').parentElement).forEach((s) => touched.add(s));
  }, true);

  const spot = quoteSpot();
  const look = watchSent(spot);
  let had = null, wait;
  let late = false;
  const check = () => {
    look();
    const f = findForm(), box = f && boxIn(f);
    if (f && (box || f) !== had) { had = box || f; apply(late); }
  };
  const soon = () => { clearTimeout(wait); wait = setTimeout(check, 40); };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'open', 'aria-hidden'] });
  document.addEventListener('focusin', soon);
  document.addEventListener('transitionend', soon);
  onList((list) => {
    const o = stored(LAST);
    if (o && Array.isArray(o.left) && o.left.some((id) => !list.some((i) => i.id === id))) store(LAST, { ...o, left: o.left.filter((id) => list.some((i) => i.id === id)) });
    apply(late);
  });
  setTimeout(() => { late = true; apply(true); }, 6000);
}

return { findForm, fillMessage, bestOption, startCarry };
})();
const m_picker = (() => {
const { all, el, slug, clean, newId, stack, roving } = m_core;
const { answered } = m_track;
const { addButton, swapAdds } = m_tray;
const DANGER = /\bsmell\w*( of)?( the)? gas\b|\bgas (smell|leak|escap)|\bcarbon monoxide\b|\bco (alarm|detector)\b/i;
const isDanger = (d, label) => (d.hasAttribute('data-safety') ? d.getAttribute('data-safety') !== 'no' : DANGER.test(label));

function parts(ctx) {
  return all(':scope > details', ctx.root).map((d) => {
    const s = d.querySelector('summary');
    const label = clean(s.textContent);
    const c = d.getAttribute('data-choice') || slug(label);
    const body = el('div', { class: 'cs-body' });
    body.append(...[...d.childNodes].filter((n) => n !== s));
    if (isDanger(d, label)) {
      body.classList.add('cs-safety');
      all('a[data-add]', body).forEach((a) => { const p = a.parentElement; a.remove(); if (p.tagName === 'P' && !clean(p.textContent)) p.remove(); });
    } else if (!swapAdds(ctx, body, { c })) body.append(el('p', { class: 'cs-act' }, addButton(ctx, { c, text: label })));
    return { d, s, label, c, body };
  });
}

const attrs = (ctx, c) => ({ type: 'button', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${c}` });

function tabs(ctx, items) {
  const btns = items.map((i, n) => {
    i.id = newId('tab'); i.pid = newId('panel');
    return el('button', { ...attrs(ctx, i.c), role: 'tab', id: i.id, 'aria-controls': i.pid, 'aria-selected': String(n === 0), tabindex: n ? '-1' : '0', class: 'cs-tab', text: i.label });
  });
  const panels = items.map((i) => el('div', { role: 'tabpanel', id: i.pid, 'aria-labelledby': i.id, tabindex: '0', class: 'cs-panel' },
    el('p', { class: 'cs-answer', text: i.label }), i.body));
  const { box, show } = stack(panels);
  const list = el('div', { role: 'tablist', 'aria-labelledby': ctx.titleId, class: 'cs-tabs' }, ...btns);
  btns.forEach((b, n) => b.addEventListener('click', () => {
    btns.forEach((x, m) => { x.setAttribute('aria-selected', String(m === n)); x.tabIndex = m === n ? 0 : -1; });
    show(n);
    answered(ctx, items[n].c);
  }));
  roving(list, btns);
  return el('div', { class: 'cs-split' }, list, box);
}

function cards(ctx, items) {
  return el('ul', { class: 'cs-cards' }, ...items.map((i, n) => {
    i.body.id = newId('card');
    i.body.hidden = true;
    const b = el('button', { ...attrs(ctx, i.c), class: 'cs-card-b', 'aria-expanded': 'false', 'aria-controls': i.body.id },
      el('span', { class: 'cs-no', 'aria-hidden': 'true', text: String(n + 1) }), el('span', { text: i.label }), el('span', { class: 'cs-plus', 'aria-hidden': 'true' }));
    const li = el('li', { class: 'cs-card' }, b, i.body);
    b.addEventListener('click', () => {
      const open = i.body.hidden;
      i.body.hidden = !open;
      li.classList.toggle('cs-open', open);
      b.setAttribute('aria-expanded', String(open));
      if (open) answered(ctx, i.c);
    });
    return li;
  }));
}

function single(ctx, items) {
  const btns = items.map((i) => el('button', { ...attrs(ctx, i.c), class: 'cs-opt', text: i.label }));
  const ask = el('div', { class: 'cs-ask', role: 'group', 'aria-labelledby': ctx.titleId }, ...btns);
  const answers = items.map((i, n) => {
    i.head = el('p', { class: 'cs-answer', tabindex: '-1', text: i.label });
    return el('div', { class: 'cs-reply' },
      el('button', { ...attrs(ctx, 'back'), class: 'cs-quiet cs-back', text: 'Pick a different one', on: { click: () => { show(0); btns[n].focus({ preventScroll: true }); } } }), i.head, i.body);
  });
  const { box, show } = stack([ask, ...answers], true);
  btns.forEach((b, n) => b.addEventListener('click', () => { show(n + 1); items[n].head.focus({ preventScroll: true }); answered(ctx, items[n].c); }));
  return box;
}

function finder(ctx, items) {
  const box = el('input', { type: 'search', id: newId('find'), class: 'cs-find', autocomplete: 'off', spellcheck: 'false', placeholder: 'Type a word that fits', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.find` });
  const note = el('p', { class: 'cs-found', role: 'status', text: `${items.length} to look through` });
  const none = el('p', { class: 'cs-none', hidden: true, text: 'Nothing here matches that word. Try another, or describe it in the quote form.' });
  for (const i of items) {
    i.d.append(i.body);
    i.d.classList.add('cs-row');
    i.s.setAttribute('data-event', 'click_ui');
    i.s.setAttribute('data-cta', `${ctx.id}.${i.c}`);
    i.words = `${i.label} ${i.body.textContent}`.toLowerCase();
    i.d.addEventListener('toggle', () => i.d.open && answered(ctx, i.c));
  }
  box.addEventListener('input', () => {
    const want = box.value.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    let n = 0;
    for (const i of items) { const ok = want.every((w) => i.words.includes(w)); i.d.hidden = !ok; n += ok; }
    note.textContent = want.length ? `${n} of ${items.length} match` : `${items.length} to look through`;
    none.hidden = n > 0;
  });
  return el('div', { class: 'cs-finder' },
    el('div', { class: 'cs-find-bar' }, el('label', { for: box.id, text: 'What are you noticing?' }), box, note),
    el('div', { class: 'cs-rows' }, ...items.map((i) => i.d), none));
}
function line(ctx, items) {
  const id = newId('line');
  const pick = el('select', { id, class: 'cs-line-s', 'aria-labelledby': `${ctx.titleId} ${id}-t`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.pick` },
    el('option', { value: '', text: ctx.root.getAttribute('data-first') || 'choose what fits' }), ...items.map((i, n) => el('option', { value: String(n), text: i.label.charAt(0).toLowerCase() + i.label.slice(1) })));
  const say = ctx.root.getAttribute('data-say');
  const panels = items.map((i) => el('div', { class: 'cs-reply' }, i.body));
  const { box, show } = stack([el('p', { class: 'cs-hint', text: 'Pick the closest. The answer comes up here.' }), ...panels], true);
  box.setAttribute('aria-live', 'polite');
  pick.addEventListener('change', () => { const n = pick.value === '' ? -1 : Number(pick.value); show(n + 1); pick.classList.toggle('cs-set', n >= 0); if (n >= 0) answered(ctx, items[n].c); });
  return el('div', { class: 'cs-lined' }, el('p', { class: 'cs-line-p' }, say ? el('label', { for: id, id: `${id}-t`, text: say }) : el('span', { id: `${id}-t`, class: 'cs-sr', text: 'Choose' }), ' ', pick), box);
}
function cover(ctx, items) {
  const btns = items.map((i, n) => el('button', { ...attrs(ctx, i.c), role: 'radio', 'aria-checked': 'false', tabindex: n ? '-1' : '0', class: 'cs-tab', text: i.label }));
  const list = el('div', { class: 'cs-tabs', role: 'radiogroup', 'aria-labelledby': ctx.titleId }, ...btns);
  const { box, show } = stack([el('p', { class: 'cs-wait', text: 'Tap the closest answer.' }), ...items.map((i) => el('div', { class: 'cs-reply' }, el('p', { class: 'cs-answer', text: i.label }), i.body))]);
  box.setAttribute('aria-live', 'polite');
  const surface = ctx.root.getAttribute('data-surface');
  const wall = el('div', { class: `cs-wall cs-wall-${['brick', 'boards'].includes(surface) ? surface : 'tiles'}` }, el('span', { class: 'cs-coat', 'aria-hidden': 'true' }), box);
  btns.forEach((b, n) => b.addEventListener('click', () => {
    btns.forEach((x, m) => { x.setAttribute('aria-checked', String(m === n)); x.tabIndex = m === n ? 0 : -1; });
    show(n + 1);
    wall.classList.remove('cs-covered'); void wall.offsetWidth; wall.classList.add('cs-covered'); // so it sweeps again
    answered(ctx, items[n].c);
  }));
  roving(list, btns);
  return el('div', { class: 'cs-split' }, list, wall);
}
function spots(ctx, items) {
  const figure = ctx.root.querySelector('figure'), marks = all('[data-spot]', figure);
  const at = (m) => Number(m.getAttribute('data-spot')) - 1;
  const btns = items.map((i, n) => el('button', { ...attrs(ctx, i.c), role: 'radio', 'aria-checked': 'false', tabindex: n ? '-1' : '0', class: 'cs-tab', text: i.label }));
  const list = el('div', { class: 'cs-tabs', role: 'radiogroup', 'aria-labelledby': ctx.titleId }, ...btns);
  const { box, show } = stack([el('p', { class: 'cs-wait', text: 'Tap the picture, or choose from the list.' }), ...items.map((i) => el('div', { class: 'cs-reply' }, el('p', { class: 'cs-answer', text: i.label }), i.body))]);
  box.setAttribute('aria-live', 'polite');
  const go = (n) => {
    btns.forEach((x, m) => { x.setAttribute('aria-checked', String(m === n)); x.tabIndex = m === n ? 0 : -1; });
    marks.forEach((m) => m.classList.toggle('cs-spot-on', at(m) === n));
    figure.setAttribute('data-now', String(n + 1));
    show(n + 1);
    answered(ctx, items[n].c);
  };
  btns.forEach((b, n) => b.addEventListener('click', () => go(n)));
  marks.forEach((m) => {
    if (!items[at(m)]) return;
    m.classList.add('cs-spot');
    const [x, y] = (m.getAttribute('data-at') || '').split(' ');
    if (y) { m.classList.add('cs-pin'); m.setAttribute('aria-hidden', 'true'); m.style.setProperty('left', `${x}%`); m.style.setProperty('top', `${y}%`); }
    m.addEventListener('click', () => go(at(m)));
  });
  roving(list, btns);
  figure.classList.add('cs-spots-f');
  return el('div', { class: 'cs-spots' }, figure, el('div', {}, list, box));
}
function sift(ctx, items) {
  const rows = all('[data-for]', ctx.root), list = rows[0].closest('ul, ol') || rows[0].parentElement;
  const wanted = (r) => r.getAttribute('data-for').split(/\s+/).map((n) => Number(n) - 1);
  const btns = items.map((i) => el('button', { ...attrs(ctx, i.c), class: 'cs-tab', 'aria-pressed': 'false', text: i.label }));
  const replies = items.map((i) => el('div', { class: 'cs-reply' }, i.body));
  const { box, show } = stack([el('p', { class: 'cs-hint', text: 'Pick the closest, and the services that deal with it stand out below.' }), ...replies], true);
  const found = el('p', { class: 'cs-found', role: 'status' });
  let now = -1;
  const go = (n) => {
    now = n === now ? -1 : n;
    btns.forEach((b, m) => b.setAttribute('aria-pressed', String(m === now)));
    show(now + 1);
    let hits = 0;
    rows.forEach((r) => { const on = now >= 0 && wanted(r).includes(now); hits += on; r.classList.toggle('cs-sift-on', on); });
    list.classList.toggle('cs-sifting', now >= 0 && hits > 0);
    found.textContent = now < 0 || !hits ? '' : `${hits} of ${rows.length} ${hits === 1 ? 'deals' : 'deal'} with this`;
    if (now >= 0) answered(ctx, items[now].c);
  };
  btns.forEach((b, n) => b.addEventListener('click', () => go(n)));
  list.classList.add('cs-sift-l');
  return el('div', { class: 'cs-sift' }, el('div', { class: 'cs-sift-q', role: 'group', 'aria-labelledby': ctx.titleId }, ...btns), box, found, list);
}

function picker(ctx) {
  const items = parts(ctx);
  if (items.length < 2) return null;
  const made = { tabs, cards, single, finder, line, cover, spots, sift }[ctx.form](ctx, items);
  if (ctx.form !== 'finder') items.forEach((i) => i.d.remove());
  return made;
}

return { isDanger, parts, picker };
})();
const m_steps = (() => {
const { all, el, calm, newId, onSight } = m_core;
const { swapAdds } = m_tray;

function tidy(li, n, ctx) {
  swapAdds(ctx, li, { only: ctx.form === 'spread' });
  const name = li.querySelector(':scope > strong, :scope > p:first-child > strong');
  const body = el('div', { class: 'cs-step-b' });
  body.append(...li.childNodes);
  if (name) { name.classList.add('cs-step-t'); body.prepend(name); }
  li.append(el('span', { class: 'cs-step-n', 'aria-hidden': 'true', text: String(n + 1) }), body);
  li.classList.add('cs-step');
}

function rail(ctx, ol, lis) {
  const box = el('div', { class: 'cs-rail' }, el('span', { class: 'cs-line', 'aria-hidden': 'true' }), ol);
  let busy = false;
  const draw = () => {
    busy = false;
    const r = ol.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const at = innerHeight * 0.62;
    box.style.setProperty('--cs-fill', String(Math.max(0, Math.min(1, (at - r.top) / r.height)).toFixed(3)));
    lis.forEach((li) => li.classList.toggle('cs-lit', li.getBoundingClientRect().top < at));
  };
  const ask = () => { if (!busy) { busy = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
  requestAnimationFrame(draw);
  return box;
}

const nav = (ctx, dir, text) => el('button', { type: 'button', class: `cs-nav cs-nav-${dir}`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${dir}`, text });

function timeline(ctx, ol, lis) {
  const back = nav(ctx, 'back', 'Back'), next = nav(ctx, 'next', 'Next');
  const count = el('span', { class: 'cs-count', role: 'status' });
  ol.classList.add('cs-slide');
  ol.tabIndex = 0;
  ol.setAttribute('aria-labelledby', ctx.titleId);
  let at = 0;
  const width = () => (lis[1] ? lis[1].offsetLeft - lis[0].offsetLeft : 0) || ol.clientWidth || 1; // 0 until the styles land
  const paint = () => {
    const end = ol.scrollLeft + ol.clientWidth >= ol.scrollWidth - 4;
    const seen = Math.max(1, Math.round(ol.clientWidth / width()));
    at = Math.round(ol.scrollLeft / width());
    const from = at + 1, to = end ? lis.length : Math.min(lis.length, at + seen);
    const t = from >= to ? `Step ${to} of ${lis.length}` : `Steps ${from} to ${to} of ${lis.length}`;
    if (count.textContent !== t) count.textContent = t;
    back.disabled = ol.scrollLeft < 4; next.disabled = end;
    lis.forEach((li, n) => li.classList.toggle('cs-lit', n < to));
  };
  const go = (d) => ol.scrollTo({ left: (at + d) * width(), behavior: calm() ? 'auto' : 'smooth' });
  back.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  let t; ol.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(paint, 60); }, { passive: true });
  addEventListener('resize', paint, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(paint).observe(ol); // the styles can load after the script
  requestAnimationFrame(paint);
  return el('div', { class: 'cs-timeline' }, ol, el('div', { class: 'cs-navs' }, count, back, next));
}

function tap(ctx, ol, lis) {
  ol.classList.add('cs-stack', 'cs-taps');
  const back = nav(ctx, 'back', 'Back'), next = nav(ctx, 'next', 'Next');
  const count = el('span', { class: 'cs-count', role: 'status' });
  const bars = lis.map(() => el('span'));
  let at = 0;
  const show = (n) => {
    at = Math.max(0, Math.min(lis.length - 1, n));
    lis.forEach((li, i) => { li.classList.toggle('cs-now', i === at); li.inert = i !== at; });
    bars.forEach((b, i) => b.classList.toggle('cs-lit', i <= at));
    count.textContent = `Step ${at + 1} of ${lis.length}`;
    back.disabled = at === 0;
    next.disabled = at === lis.length - 1;
  };
  back.addEventListener('click', () => { show(at - 1); if (back.disabled) next.focus(); });
  next.addEventListener('click', () => { show(at + 1); if (next.disabled) back.focus(); });
  show(0);
  return el('div', { class: 'cs-tap' }, el('div', { class: 'cs-bars', 'aria-hidden': 'true' }, ...bars), ol, el('div', { class: 'cs-navs' }, count, back, next));
}
function drawing(ctx, ol, lis) {
  const art = ctx.root.querySelector('figure'), pic = art.querySelector('svg');
  const some = all('[data-on]', pic).map((n) => ({ n, on: n.getAttribute('data-on').split(/\s+/).map(Number) }));
  let timer = 0, held = false;
  const btns = lis.map((li, n) => {
    const name = li.querySelector('.cs-step-t'), num = li.querySelector('.cs-step-n');
    const b = el('button', { type: 'button', class: 'cs-step-go', 'aria-pressed': 'false', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.step-${n + 1}`, on: { click: () => { held = true; clearTimeout(timer); show(n); } } },
      num, el('span', { class: 'cs-step-t', text: name ? name.textContent : `Step ${n + 1}` }));
    if (name) name.remove();
    li.prepend(b);
    return b;
  });
  const show = (n) => {
    pic.setAttribute('data-step', String(n + 1));
    some.forEach((x) => x.n.classList.toggle('cs-off', !x.on.includes(n + 1)));
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    lis.forEach((li, i) => li.classList.toggle('cs-now', i === n));
  };
  const rest = Math.max(0, Math.min(lis.length, Number(ctx.root.getAttribute('data-rest')) || lis.length) - 1);
  if (calm()) show(rest);
  else {
    show(0);
    const play = (n) => { if (held) return; show(n); if (n < lis.length - 1) timer = setTimeout(() => play(n + 1), 2400); else if (rest !== n) timer = setTimeout(() => !held && show(rest), 2400); };
    onSight(art, () => play(0));
  }
  return el('div', { class: 'cs-drawn' }, art, ol);
}
function spread(ctx, ol, lis) {
  const art = ctx.root.querySelector('figure'), top = lis.length - 1;
  const read = (k) => all(`[data-${k}]`, art).map((n) => [n, ...n.getAttribute(`data-${k}`).trim().split(/\s+/).map(Number)]);
  const grows = read('grows'), fades = read('fades'), shifts = read('shift');
  const names = lis.map((li, n) => (li.querySelector('.cs-step-t') || { textContent: `Stage ${n + 1}` }).textContent.trim().replace(/[.:]$/, ''));
  const id = newId('spread');
  const r = el('input', { type: 'range', id, class: 'cs-range', min: '0', max: String(top), step: '0.02', value: '0', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.drag` });
  let at = -1, frame = 0;
  const part = (v, k) => (k < 1 ? 1 : Math.max(0, Math.min(1, (v - k + 0.75) / 0.75)));
  const put = (v) => {
    r.value = String(v);
    r.style.setProperty('--cs-at', String(v / top));
    for (let k = 1; k <= top; k++) art.style.setProperty(`--cs-s${k}`, part(v, k).toFixed(3));
    grows.forEach(([n, k]) => { n.style.opacity = String(part(v, k)); });
    fades.forEach(([n, k]) => { n.style.opacity = String(1 - part(v, k)); });
    shifts.forEach(([n, k, x = 0, y = 0, turn = 0]) => { const s = part(v, k); n.style.transform = `translate(${x * s}px, ${y * s}px) rotate(${turn * s}deg)`; });
    const now = Math.round(v);
    if (now === at) return;
    at = now;
    lis.forEach((li, i) => { li.classList.toggle('cs-now', i === at); li.inert = i !== at; });
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
    r.setAttribute('aria-valuetext', names[at]);
  };
  const glide = (to) => {
    cancelAnimationFrame(frame);
    if (calm()) { put(to); return; }
    const from = Number(r.value), began = performance.now();
    const go = (t) => { const p = Math.max(0, Math.min(1, (t - began) / 650)); put(from + (to - from) * (1 - (1 - p) ** 3)); if (p < 1) frame = requestAnimationFrame(go); };
    frame = requestAnimationFrame(go);
  };
  const btns = names.map((n, i) => el('button', { type: 'button', class: 'cs-tab', 'aria-pressed': 'false', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.stop-${i + 1}`, text: n, on: { click: () => glide(i) } }));
  r.addEventListener('input', () => { cancelAnimationFrame(frame); put(Number(r.value)); });
  r.addEventListener('change', () => { if (Number(r.value) % 1) glide(Math.round(Number(r.value))); });
  r.addEventListener('keydown', (e) => {
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: top }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    glide(Math.max(0, Math.min(top, to)));
  });
  ol.classList.add('cs-stack', 'cs-taps');
  ol.setAttribute('aria-live', 'polite');
  put(0);
  return el('div', { class: 'cs-spread' }, art, el('div', { class: 'cs-spread-c' },
    el('label', { for: id, class: 'cs-hint', text: ctx.root.getAttribute('data-ask') || 'Slide along to see what happens next' }), r, el('div', { class: 'cs-spread-s' }, ...btns), ol));
}

function steps(ctx) {
  const ol = ctx.root.querySelector('ol');
  const lis = ol ? all(':scope > li', ol) : [];
  if (lis.length < 2) return null;
  lis.forEach((li, n) => tidy(li, n, ctx));
  return { rail, timeline, tap, drawing, spread }[ctx.form](ctx, ol, lis);
}

return { steps };
})();
const m_compare = (() => {
const { all, el, slug, clean, newId, stack, roving } = m_core;
const { answered } = m_track;
const { addButton, swapAdds } = m_tray;

function grid(table, by) {
  let m = all('tr', table).map((r) => all('th,td', r));
  if (by === 'column') m = m[0].map((_, i) => m.map((r) => r[i]));
  const [head, ...rows] = m;
  return { head: head.map((h) => clean(h.textContent)), rows: rows.filter((r) => r.length === head.length) };
}

const copyOf = (cell) => { const s = el('span'); s.append(...[...cell.childNodes].map((n) => n.cloneNode(true))); return s; };

function asCards(ctx, table) {
  table.setAttribute('role', 'table');
  all('thead,tbody', table).forEach((n) => n.setAttribute('role', 'rowgroup'));
  all('tr', table).forEach((n) => n.setAttribute('role', 'row'));
  all('thead th', table).forEach((n) => n.setAttribute('role', 'columnheader'));
  const top = all('th,td', table.querySelector('tr')).map((h) => clean(h.textContent));
  all('tbody tr', table).forEach((tr) => [...tr.children].forEach((c, i) => {
    c.setAttribute('role', i ? 'cell' : 'rowheader');
    if (top[i]) c.setAttribute('data-label', top[i]);
  }));
  swapAdds(ctx, table);
  return el('div', { class: 'cs-table' }, table);
}

function verdicts(ctx, g) {
  return g.rows.map((r) => {
    const label = clean(r[0].textContent), c = slug(label);
    const own = r.map((x) => x.querySelector('a[data-add]')).find(Boolean);
    const facts = el('dl', { class: 'cs-facts' });
    r.slice(1).forEach((cell, i) => {
      const v = copyOf(cell); all('a[data-add]', v).forEach((a) => a.remove());
      facts.append(el('div', {}, el('dt', { text: g.head[i + 1] }), el('dd', {}, v)));
    });
    return { label, c, view: el('div', { class: 'cs-verdict' }, el('p', { class: 'cs-answer', text: label }), facts,
      el('p', { class: 'cs-act' }, addButton(ctx, { c, text: own ? own.getAttribute('data-add') : label, only: true }))) };
  });
}

function whole(table, words = 'See them all side by side') {
  all('a[data-add]', table).forEach((a) => a.remove());
  return el('details', { class: 'cs-whole' }, el('summary', { text: words, 'data-event': 'click_ui' }), el('div', { class: 'cs-scroll', tabindex: '0', role: 'region', 'aria-label': 'Full table' }, table));
}

function toggle(ctx, table, g) {
  const v = verdicts(ctx, g);
  const { box, show } = stack(v.map((x) => x.view));
  const name = newId('cmp');
  const btns = v.map((x, n) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(n === 0), tabindex: n ? '-1' : '0', class: 'cs-tab', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${x.c}`, text: x.label }));
  const list = el('div', { class: 'cs-tabs', role: 'radiogroup', 'aria-labelledby': name }, ...btns);
  btns.forEach((b, n) => b.addEventListener('click', () => {
    btns.forEach((x, m) => { x.setAttribute('aria-checked', String(m === n)); x.tabIndex = m === n ? 0 : -1; });
    show(n); answered(ctx, v[n].c);
  }));
  roving(list, btns);
  return el('div', {}, el('div', { class: 'cs-split' }, el('div', {}, el('p', { class: 'cs-hint', id: name, text: g.head[0] || 'Pick one' }), list), box), whole(table));
}

function slider(ctx, table, g) {
  const v = verdicts(ctx, g);
  const { box, show } = stack(v.map((x) => x.view));
  const id = newId('range');
  const r = el('input', { type: 'range', id, class: 'cs-range', min: '0', max: String(v.length - 1), step: '1', value: '0', 'aria-valuetext': v[0].label, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.slide` });
  const paint = () => { const n = Number(r.value); show(n); r.setAttribute('aria-valuetext', v[n].label); r.style.setProperty('--cs-at', String(n / (v.length - 1))); };
  r.addEventListener('input', paint);
  r.addEventListener('change', () => answered(ctx, v[Number(r.value)].c));
  paint();
  const ticks = v.map((x, i) => el('span', { text: x.label, on: { click: () => { r.value = String(i); paint(); answered(ctx, x.c); } } }));
  r.addEventListener('input', () => ticks.forEach((t, i) => t.classList.toggle('cs-lit', i === Number(r.value))));
  ticks[0].classList.add('cs-lit');
  return el('div', {}, el('div', { class: 'cs-slider' },
    el('label', { for: id, class: 'cs-hint', text: `${g.head[0] || 'Slide'}: slide to yours` }), r,
    el('div', { class: 'cs-ticks', 'aria-hidden': 'true' }, ...ticks), box), whole(table));
}

function grow(ctx, table, g) {
  const v = verdicts(ctx, g);
  const row = el('ul', { class: v.length > 4 ? 'cs-grow cs-grow-many' : 'cs-grow' });
  const cards = v.map((x, n) => {
    const art = g.rows[n][0].querySelector('svg, img');
    x.view.querySelector('.cs-answer').remove();
    x.view.id = newId('grow');
    const b = el('button', { type: 'button', class: 'cs-grow-b', 'aria-controls': x.view.id, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${x.c}` }, art && el('span', { class: 'cs-grow-art', 'aria-hidden': 'true' }, art), el('span', { class: 'cs-grow-n', text: x.label }));
    return { b, view: x.view, li: el('li', { class: 'cs-grow-c' }, b, x.view) };
  });
  const set = (card, on) => { card.view.hidden = !on; card.li.classList.toggle('cs-open', on); card.b.setAttribute('aria-expanded', String(on)); };
  cards.forEach((card, n) => {
    set(card, !n);
    card.b.addEventListener('click', () => {
      if (getComputedStyle(row).display === 'flex') cards.forEach((c) => set(c, c === card));
      else set(card, card.view.hidden);
      if (!card.view.hidden) answered(ctx, v[n].c);
    });
  });
  row.append(...cards.map((c) => c.li));
  return el('div', { class: 'cs-grow-w' }, row);
}

function compare(ctx) {
  const table = ctx.root.querySelector('table');
  if (!table) return null;
  const g = grid(table, ctx.root.getAttribute('data-by'));
  if (g.rows.length < 2 || g.head.length < 2) return null;
  return { cards: asCards, toggle, slider, grow }[ctx.form](ctx, table, g);
}

return { whole, compare };
})();
const m_checklist = (() => {
const { all, el, slug, clean, say, newId, stack } = m_core;
const { answered } = m_track;
const { swapAdds, openQuote, putItem, dropItem, listItems, onList, has } = m_tray;
const { MAIN_CTA } = m_words;

function read(ctx, ul, signs) {
  return all(':scope > li', ul).map((li) => {
    if (signs) {
      const a = li.querySelector('a[data-add]:not([href])');
      const say = a && a.getAttribute('data-add');
      if (a) a.remove();
      const text = clean(li.textContent);
      return { li, extra: null, c: slug(text), text: say || text };
    }
    const extra = el('span', { class: 'cs-act' });
    swapAdds(ctx, li);
    extra.append(...all('.cs-add', li));
    const c = slug(li.textContent);
    return { li, extra: extra.childNodes.length ? extra : null, c };
  });
}

const ready = (ctx) => el('p', { class: 'cs-ready' }, el('span', { text: "That's everything. You're ready to ask for a price." }), ' ',
  el('button', { type: 'button', class: 'cs-go', 'data-event': 'click_quote_cta', 'data-cta': `${ctx.id}.quote`, text: MAIN_CTA, on: { click: () => openQuote('checklist', ctx) } }));
function sender(ctx, items, ticked) {
  const label = el('span', { class: 'cs-add-t', text: ctx.word[0] });
  const b = el('button', { type: 'button', class: 'cs-add', 'aria-pressed': 'false', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.add` }, el('span', { class: 'cs-add-i', 'aria-hidden': 'true' }), label);
  let live = items.some((i) => has(`${ctx.q}:${i.c}`));
  const put = () => items.forEach((i, n) => {
    const id = `${ctx.q}:${i.c}`;
    if (ticked(n)) putItem(ctx, { c: i.c, text: i.text });
    else if (has(id)) dropItem(id);
  });
  b.addEventListener('click', () => {
    const on = listItems().filter((i) => i.q === ctx.q);
    if (on.length) { live = false; on.forEach((i) => dropItem(i.id)); say('Taken off your list'); return; }
    live = true; put(); say('Added to your list');
    if (ctx.word[1] === 'go') openQuote('element', ctx);
  });
  onList((l) => {
    const on = l.some((i) => i.q === ctx.q);
    b.setAttribute('aria-pressed', String(on));
    label.textContent = on ? 'On your list' : ctx.word[0];
  });
  return { b, follow: () => { if (live && !listItems().some((i) => i.q === ctx.q)) live = false; if (live) put(); } };
}

function list(ctx, ul, items, look, signs) {
  const n = el('b', { text: '0' }), bar = el('span', { class: 'cs-bar', 'aria-hidden': 'true' });
  const count = el('p', { class: 'cs-tally', role: 'status' }, n, signs ? ' ticked' : ` of ${items.length} ready`);
  const send = signs && sender(ctx, items, (i) => boxes[i].checked);
  const foot = stack([el('p', { class: 'cs-hint', text: signs ? 'Tick any you have noticed.' : 'Tick what you have. A few gaps are fine.' }), signs ? el('p', { class: 'cs-ready' }, send.b) : ready(ctx)]);
  foot.box.classList.add('cs-check-foot');
  const boxes = items.map((i) => {
    const id = newId('tick');
    const box = el('input', { type: 'checkbox', id, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${i.c}` });
    const label = el('label', { for: id }); label.append(...i.li.childNodes);
    i.li.append(box, label); if (i.extra) i.li.append(i.extra);
    box.addEventListener('change', () => {
      paint();
      if (send) send.follow();
      if (box.checked) answered(ctx, i.c);
    });
    return box;
  });
  const paint = () => {
    const done = boxes.filter((b) => b.checked).length;
    n.textContent = String(done);
    bar.style.setProperty('--cs-fill', String(done / items.length));
    items.forEach((i, k) => i.li.classList.toggle('cs-done', boxes[k].checked));
    foot.show(done >= (signs ? 1 : items.length) ? 1 : 0);
  };
  if (signs) { items.forEach((i, k) => { boxes[k].checked = has(`${ctx.q}:${i.c}`); }); paint(); }
  return el('div', { class: `cs-check cs-check-${look}` }, el('div', { class: 'cs-check-top' }, count, signs ? null : bar), ul, foot.box);
}

function quick(ctx, ul, items, signs) {
  const got = items.map(() => null);
  const count = el('span', { class: 'cs-count', role: 'status' });
  const bars = items.map(() => el('span'));
  const sum = el('p', { class: 'cs-answer', tabindex: '-1' }), left = el('ul', { class: 'cs-left' });
  const again = el('button', { type: 'button', class: 'cs-quiet', text: 'Go through it again', on: { click: () => go(0) } });
  const send = signs && sender(ctx, items, (i) => got[i]);
  const last = el('div', { class: 'cs-quick-end' }, sum, left, el('p', { class: 'cs-act' },
    signs ? send.b : el('button', { type: 'button', class: 'cs-go', 'data-event': 'click_quote_cta', 'data-cta': `${ctx.id}.quote`, text: MAIN_CTA, on: { click: () => openQuote('checklist', ctx) } }), again));
  const views = items.map((i, n) => {
    const p = el('div', { class: 'cs-quick-q' }); p.append(...i.li.childNodes);
    const say = (yes) => { got[n] = yes; answered(ctx, `${i.c.slice(0, 40)}-${yes ? 'yes' : 'no'}`); go(n + 1); };
    return el('div', { class: 'cs-quick' }, p, i.extra,
      el('div', { class: 'cs-yn' },
        el('button', { type: 'button', class: 'cs-opt', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${i.c}.yes`, text: signs ? 'Yes' : 'Got it', on: { click: () => say(true) } }),
        el('button', { type: 'button', class: 'cs-opt', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${i.c}.no`, text: signs ? 'No' : 'Not yet', on: { click: () => say(false) } })));
  });
  const { box, show } = stack([...views, last], true);
  const paint = (n) => {
    show(n);
    bars.forEach((b, i) => b.classList.toggle('cs-lit', i < n));
    count.textContent = n < items.length ? `${n + 1} of ${items.length}` : 'Done';
    if (n < items.length) return;
    const have = got.filter(Boolean).length;
    if (signs) { send.b.hidden = !have; send.follow(); }
    sum.textContent = signs ? (have ? `You've noticed ${have} of ${items.length}.` : "You haven't noticed any of these.") : have === items.length ? `You've got all ${have}. You're ready to ask for a price.` : `You've got ${have} of ${items.length}. Send what you have, the rest can follow.`;
    left.replaceChildren(...views.filter((_, i) => (signs ? got[i] : !got[i])).map((v) => el('li', { text: clean(v.querySelector('.cs-quick-q').textContent) })));
  };
  const go = (n) => { paint(n); (n < items.length ? views[n].querySelector('.cs-opt') : sum).focus({ preventScroll: true }); };
  paint(0);
  ul.remove();
  return el('div', { class: 'cs-check' }, el('div', { class: 'cs-bars', 'aria-hidden': 'true' }, ...bars), count, box);
}

function checklist(ctx) {
  const ul = ctx.root.querySelector('ul');
  if (!ul) return null;
  const signs = ctx.root.getAttribute('data-list') === 'signs';
  const items = read(ctx, ul, signs);
  if (items.length < 2) return null;
  return ctx.form === 'quick' ? quick(ctx, ul, items, signs) : list(ctx, ul, items, ctx.form, signs);
}

return { checklist };
})();
const m_seeds = (() => {
const { all, el, svg, slug, clean, newId, stack, nudge, OFF_LIMITS, dot, calm, chips } = m_core;
const { isDanger } = m_picker;
const { answered } = m_track;
const { addButton, swapAdds, putItem, onList, listItems, openQuote, dropItem } = m_tray;
function gauge(ctx) {
  const { root } = ctx;
  const ul = root.querySelector('ul');
  const lis = ul ? all(':scope > li', ul) : [];
  const num = (k, d) => Number(root.getAttribute(`data-${k}`) ?? d);
  const min = num('min', 0), max = num('max', 10), step = num('step', 1), unit = root.getAttribute('data-unit') || '';
  if (lis.length < 2 || !(max > min)) return null;
  const say = (v) => `${v.toFixed(step < 1 ? 1 : 0)}${unit ? ` ${unit}` : ''}`;
  const example = root.hasAttribute('data-example');
  let from = min;
  const zones = lis.map((li) => {
    const name = li.querySelector('strong'), label = clean((name || li).textContent);
    const a = li.querySelector('a[data-add]');
    const z = { label, c: slug(label), danger: isDanger(li, label), see: Number(li.getAttribute('data-see') ?? NaN), from, to: Math.min(max, Number(li.getAttribute('data-to') || max)), tone: li.getAttribute('data-tone') || 'good', text: a ? a.getAttribute('data-add') : `${ctx.title} ${label}` };
    from = z.to;
    if (a) a.remove();
    if (name) name.remove();
    const body = el('div', { class: 'cs-body' }); body.append(...li.childNodes);
    z.say = () => (example ? z.text : `${z.text} (${say(Number(r.value))})`);
    z.act = el('p', { class: 'cs-act' });
    if (z.danger) body.classList.add('cs-safety');
    z.view = el('div', { class: `cs-zone cs-tone-${z.tone}` }, el('p', { class: 'cs-answer', text: label }), body, z.danger ? null : z.act);
    return z;
  });
  const { box, show } = stack(zones.map((z) => z.view));
  const id = newId('gauge');
  const r = el('input', { type: 'range', id, class: 'cs-range', min: String(min), max: String(max), step: String(step), value: String(num('value', min)), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.set` });
  const out = el('output', { for: id, class: 'cs-read' });
  let face, needle, moves;
  const share = (v) => (v - min) / (max - min);
  if (ctx.form === 'dial') {
    const pt = (s, rad) => { const t = Math.PI * (0.8 + 1.4 * s); return [100 + rad * Math.cos(t), 100 + rad * Math.sin(t)]; };
    const arc = (a, b, rad) => { const [x1, y1] = pt(a, rad), [x2, y2] = pt(b, rad); return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${rad} ${rad} 0 ${b - a > 0.714 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; };
    face = svg('svg', { viewBox: '0 0 200 200', class: 'cs-dial', 'aria-hidden': 'true', focusable: 'false' }, svg('circle', { cx: 100, cy: 100, r: 97, class: 'cs-dial-face' }));
    zones.forEach((z) => face.append(svg('path', { d: arc(share(z.from), share(z.to), 80), class: `cs-arc cs-tone-${z.tone}` })));
    const big = [1, 2, 5, 10, 20, 50].find((s) => (max - min) / s <= 8) || (max - min) / 5;
    for (let v = min; v <= max + 1e-9; v += big / 5) {
      const main = Math.abs((v - min) / big - Math.round((v - min) / big)) < 1e-6, [x1, y1] = pt(share(v), 72), [x2, y2] = pt(share(v), main ? 62 : 67);
      face.append(svg('line', { x1, y1, x2, y2, class: main ? 'cs-mark cs-mark-main' : 'cs-mark' }));
      if (main) { const [x, y] = pt(share(v), 51), t = svg('text', { x, y: y + 4.5, class: 'cs-dial-n' }); t.textContent = String(Math.round(v * 10) / 10); face.append(t); }
    }
    needle = svg('g', { class: 'cs-needle' }, svg('path', { d: 'M96.5 112 L98.9 34 L101.1 34 L103.5 112 Z' }), svg('circle', { cx: 100, cy: 100, r: 8 }));
    face.append(needle);
  } else if (ctx.form === 'moving' || ctx.form === 'finds') {
    face = root.querySelector('figure');
    const pairs = (n, k) => n.getAttribute(k).trim().split(/\s+/);
    const rate = num('rate', 1), rateUnit = root.getAttribute('data-rate-unit') || unit;
    const go = all('[data-move]', face).map((n) => [n, pairs(n, 'data-move').map(Number)]);
    const change = all('[data-set]', face).map((n) => [n, pairs(n, 'data-set')]);
    const amount = all('[data-amount]', face);
    moves = (v) => {
      const s = share(v);
      go.forEach(([n, [x, y = 0]]) => { n.style.transform = `translate(${x * s}px, ${y * s}px)`; });
      change.forEach(([n, [k, a, b]]) => n.setAttribute(k, String(+a + (b - a) * s)));
      amount.forEach((n) => { n.textContent = `${(v * rate).toFixed(1).replace(/\.0$/, '')} ${rateUnit}`; });
    };
  } else {
    face = el('div', { class: 'cs-scale', 'aria-hidden': 'true' }, ...zones.map((z) => { const s = el('span', { class: `cs-tone-${z.tone}`, text: z.label }); s.style.setProperty('flex-grow', String(share(z.to) - share(z.from))); return s; }));
  }
  zones.forEach((z) => z.danger || z.act.append(addButton(ctx, { c: z.c, text: z.say, only: true })));
  let at = -1, live = false;
  const paint = () => {
    const v = Number(r.value), n = Math.max(0, zones.findIndex((z, i) => v < z.to || i === zones.length - 1));
    out.textContent = say(v);
    r.setAttribute('aria-valuetext', `${say(v)}, ${zones[n].label}`);
    r.style.setProperty('--cs-at', String(share(v)));
    if (needle) needle.style.transform = `rotate(${-126 + 252 * share(v)}deg)`;
    if (moves) moves(v);
    if (n !== at) { at = n; show(n); }
    follow(n);
  };
  const follow = (n) => {
    const mine = live && listItems().find((i) => i.q === ctx.q);
    if (mine && zones[n].danger) dropItem(mine.id);
    else if (mine) putItem(ctx, { c: zones[n].c, text: zones[n].say(), only: true, quiet: true });
  };
  r.addEventListener('input', paint);
  r.addEventListener('change', () => answered(ctx, zones[at].c));
  paint();
  live = true;
  ul.remove();
  if (ctx.form === 'finds') {
    const spot = (z) => Math.min(max, Math.max(min, Number.isNaN(z.see) ? (z.from + z.to) / 2 : z.see));
    let frame, now = 0, v = Number(r.value);
    const at = (x) => { v = x; moves(x); out.textContent = say(x); };
    const go = (n) => {
      now = n; r.value = String(spot(zones[n])); boxes[n].checked = true; show(n); follow(n);
      back.disabled = n === 0; on.disabled = n === zones.length - 1;
      cancelAnimationFrame(frame);
      const from = v, to = spot(zones[n]), t0 = performance.now(), take = 500 + 1400 * Math.abs(to - from) / (max - min);
      if (calm()) return at(to);
      const step = (t) => { const s = Math.min(1, Math.max(0, t - t0) / take), e = s < .5 ? 2 * s * s : 1 - (2 - 2 * s) ** 2 / 2; at(from + (to - from) * e); if (s < 1) frame = requestAnimationFrame(step); };
      frame = requestAnimationFrame(step);
    };
    const pick = (n) => { go(n); answered(ctx, zones[n].c); };
    const { view, boxes } = chips(ctx.id, root.getAttribute('data-ask') || 'Pick one and go to it', zones.map((z) => ({ text: z.label })), pick, { seen: true, cls: 'cs-finds-l' });
    boxes.forEach((b, n) => b.nextElementSibling.prepend(el('b', { text: say(spot(zones[n])) })));
    const nav = (d, dir, text) => el('button', { type: 'button', class: `cs-nav cs-nav-${dir}`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${dir}`, text, on: { click: (e) => { pick(now + d); if (e.currentTarget.disabled) (d > 0 ? back : on).focus(); } } });
    const back = nav(-1, 'back', root.getAttribute('data-back') || 'Back'), on = nav(1, 'next', root.getAttribute('data-next') || 'Next');
    go(0); cancelAnimationFrame(frame); at(spot(zones[0]));
    return el('div', { class: 'cs-finds' }, el('div', { class: 'cs-finds-f' }, face, el('div', { class: 'cs-navs' }, out, back, on)), view, box);
  }
  if (moves) nudge(root, r, paint);
  return el('div', { class: `cs-gauge cs-gauge-${ctx.form}` },
    el('div', { class: 'cs-gauge-face' }, face, out, el('label', { for: id, class: 'cs-hint', text: root.getAttribute('data-ask') || 'Set it to match yours' }), r), box);
}
function beforeafter(ctx) {
  const [a, b] = all('figure', ctx.root);
  if (!a || !b) return null;
  const cap = (f, d) => clean((f.querySelector('figcaption') || {}).textContent || d);
  const names = [cap(a, 'Before'), cap(b, 'After')];
  all('figcaption', ctx.root).forEach((c) => c.remove());
  a.classList.add('cs-ba-a'); b.classList.add('cs-ba-b');
  const pic = el('div', { class: 'cs-ba-pic' }, a, b);
  const rest = el('div', { class: 'cs-body' }); 
  let control;
  if (ctx.form === 'wipe') {
    const id = newId('wipe');
    const r = el('input', { type: 'range', id, class: 'cs-range', min: '0', max: '100', value: '50', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.wipe` });
    const paint = () => { pic.style.setProperty('--cs-cut', `${r.value}%`); r.style.setProperty('--cs-at', String(r.value / 100)); r.setAttribute('aria-valuetext', `${r.value}% ${names[0]}`); };
    r.addEventListener('input', paint); paint();
    pic.append(el('label', { class: 'cs-sr', for: id, text: 'Slide between the two pictures' }), r,
      el('span', { class: 'cs-ba-bar', 'aria-hidden': 'true' }, el('span', { class: 'cs-ba-knob' })),
      ...names.map((n, i) => el('span', { class: `cs-ba-n cs-ba-n${i}`, text: n })));
    control = null;
  } else {
    const btns = names.map((n, i) => el('button', { type: 'button', class: 'cs-tab', 'aria-pressed': String(i === 0), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${i ? 'after' : 'before'}`, text: n, on: { click: () => {
      btns.forEach((x, m) => x.setAttribute('aria-pressed', String(m === i)));
      pic.style.setProperty('--cs-cut', i ? '0%' : '100%');
    } } }));
    pic.style.setProperty('--cs-cut', '100%');
    control = el('div', { class: 'cs-tabs cs-ba-t' }, ...btns);
  }
  rest.append(...ctx.root.childNodes);
  swapAdds(ctx, rest);
  return el('div', { class: `cs-ba cs-ba-${ctx.form}` }, el('div', { class: 'cs-ba-w' }, ...[pic, control].filter(Boolean)), rest);
}
function builder(ctx) {
  const groups = all('[data-group]', ctx.root).map((g) => ({ name: g.getAttribute('data-group'), ask: clean((g.querySelector('p') || {}).textContent || g.getAttribute('data-group')), many: g.getAttribute('data-pick') === 'many', opts: all('li', g).map((l) => clean(l.textContent)), tints: all('li', g).map((l) => l.getAttribute('data-colour')), root: g }))
    .filter((g) => g.opts.length > 1 && !OFF_LIMITS.test(`${g.name} ${g.ask}`));
  if (!groups.length) return null;
  const rows = el('dl', { class: 'cs-sheet-rows' });
  const send = el('button', { type: 'button', class: 'cs-add', 'aria-disabled': 'true', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.add` }, el('span', { class: 'cs-add-i', 'aria-hidden': 'true' }), el('span', { class: 'cs-add-t', text: ctx.word[0] }));
  const hint = el('p', { class: 'cs-hint', role: 'status', text: 'Pick something first' });
  const sheet = el('div', { class: 'cs-sheet' }, el('p', { class: 'cs-sheet-h', text: 'Your job so far' }), rows, el('p', { class: 'cs-act' }, send), hint);
  let inList = false;
  const picks = (g) => g.boxes.filter((b) => b.checked).map((b) => b.value);
  const figure = /^(plan|stage)$/.test(ctx.form) ? ctx.root.querySelector('figure') : null;
  const draw = figure ? drawer(figure, groups, picks) : () => {};
  const q = (g) => g.root.getAttribute('data-q') || slug(`${ctx.q.slice(0, 24)} ${g.name}`);
  ctx.asks = groups.map(q);
  const put = () => groups.forEach((g) => {
    const p = picks(g);
    if (p.length) putItem(ctx, { q: q(g), c: p.map((x) => slug(x, 20)).join('+').slice(0, 60), text: `${g.name}: ${p.join(', ')}`, only: true });
    else listItems().filter((i) => i.q === q(g)).forEach((i) => dropItem(i.id));
  });
  const paint = () => {
    const some = groups.some((g) => picks(g).length);
    groups.forEach((g) => { const p = picks(g); g.dd.textContent = p.length ? p.join(', ') : 'Not picked yet'; g.dd.classList.toggle('cs-empty', !p.length); });
    send.setAttribute('aria-disabled', String(!some));
    hint.textContent = some ? (inList ? 'On your list. Change anything above and it updates.' : 'Skip anything you are not sure about') : 'Pick something first';
    if (inList) put();
    draw();
  };
  groups.forEach((g) => {
    const name = newId('grp');
    g.dd = el('dd'); g.line = el('div', {}, el('dt', { text: g.name }), g.dd); rows.append(g.line);
    g.boxes = g.opts.map((o) => el('input', { type: g.many ? 'checkbox' : 'radio', name, value: o, id: newId('opt'), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(g.name)}.${slug(o)}`, on: { change: (e) => { if (e.target.checked) answered(ctx, slug(o), q(g)); paint(); } } }));
    g.view = el('fieldset', { class: 'cs-group' }, el('legend', { text: g.ask }), g.many ? el('p', { class: 'cs-hint', text: 'Pick as many as fit' }) : null,
      el('div', { class: 'cs-opts' }, ...g.boxes.map((b, n) => el('span', { class: 'cs-chip' }, b, el('label', { for: b.id }, dot(g.tints[n]), el('span', { text: b.value }))))));
  });
  send.addEventListener('click', () => {
    if (send.getAttribute('aria-disabled') === 'true') return;
    inList = true; put(); paint();
    if (ctx.word[1] === 'go') openQuote('element', ctx);
  });
  onList((l) => {
    const on = groups.some((g) => l.some((i) => i.q === q(g)));
    if (inList && !on) { inList = false; paint(); }
    send.setAttribute('aria-pressed', String(on));
    send.lastChild.textContent = on ? 'On your list' : ctx.word[0];
  });
  paint();
  groups.forEach((g) => g.root.remove());
  if (ctx.form === 'areas') return areas(ctx, groups, sheet, paint);
  if (ctx.form === 'plan') return el('div', { class: 'cs-planned' }, el('div', { class: 'cs-planned-d' }, figure, sheet), el('div', { class: 'cs-groups' }, ...groups.map((g) => g.view)));
  if (ctx.form === 'sheet') return el('div', { class: 'cs-build' }, el('div', { class: 'cs-groups' }, ...groups.map((g) => g.view)), sheet);

  const { box, show } = stack(groups.map((g) => g.view));
  const bars = [...groups, 0].map(() => el('span'));
  const count = el('span', { class: 'cs-count', role: 'status' });
  const nav = (dir, d, text) => el('button', { type: 'button', class: `cs-nav cs-nav-${dir}`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${dir}`, text, on: { click: () => go(at + d) } });
  let at = 0;
  const back = nav('back', -1, 'Back'), next = nav('next', 1, 'Next');
  const go = (n) => {
    at = Math.max(0, Math.min(groups.length, n)); const end = at === groups.length;
    box.hidden = end; sheet.hidden = !end; if (!end) show(at);
    bars.forEach((b, i) => b.classList.toggle('cs-lit', i <= at));
    count.textContent = at < groups.length ? `Question ${at + 1} of ${groups.length}` : 'Your job';
    const f = document.activeElement;
    back.disabled = at === 0; next.disabled = at === groups.length;
    if (f === next && next.disabled) back.focus(); if (f === back && back.disabled) next.focus();
  };
  go(0);
  return el('div', { class: 'cs-build cs-build-stages' }, figure, el('div', { class: 'cs-bars', 'aria-hidden': 'true' }, ...bars), box, sheet, el('div', { class: 'cs-navs' }, count, back, next));
}
function drawer(figure, groups, picks) {
  const by = (name) => groups.find((g) => g.name === name);
  const now = (g) => { const p = picks(g), s = g.root.getAttribute('data-start'); return p.length || !s ? p : [s]; };
  const bits = all('[data-when]', figure).map((n) => ({ n, all: n.getAttribute('data-when').split(';').map((w) => { const [name, any = ''] = w.split(':').map(clean); return { g: by(name), any: any.split('|').map(clean) }; }).filter((w) => w.g) }));
  const tints = all('[data-tint]', figure).map((n) => ({ n, g: by(n.getAttribute('data-tint')) })).filter((t) => t.g);
  return () => {
    bits.forEach(({ n, all: need }) => n.toggleAttribute('hidden', !need.every(({ g, any }) => now(g).some((p) => any.includes(p)))));
    tints.forEach(({ n, g }) => { const i = g.boxes.findIndex((b) => b.value === now(g)[0]); n.style.fill = (i >= 0 && g.tints[i]) || ''; });
  };
}

function areas(ctx, groups, sheet, paint) {
  const figure = ctx.root.querySelector('figure');
  const none = el('p', { class: 'cs-hint', text: 'Tap each place you want done, on the drawing or here.' });
  const spots = all('[data-area]', figure);
  const on = (g) => g.boxes.some((b) => b.checked);
  const show = () => {
    groups.forEach((g) => {
      const o = on(g);
      g.view.hidden = !o; g.line.hidden = !o;
      g.btn.setAttribute('aria-pressed', String(o));
      g.at.forEach((s) => s.classList.toggle('cs-spot-on', o));
    });
    none.hidden = groups.some(on);
  };
  const flip = (g) => {
    if (on(g)) g.boxes.forEach((b) => { b.checked = false; });
    else { const usual = g.root.getAttribute('data-usual'), b = g.boxes.find((x) => x.value === usual) || g.boxes[0]; b.checked = true; answered(ctx, slug(b.value), g.root.getAttribute('data-q') || slug(`${ctx.q.slice(0, 24)} ${g.name}`)); }
    paint(); show();
  };
  groups.forEach((g) => {
    g.at = spots.filter((s) => clean(s.getAttribute('data-area')) === g.name);
    g.btn = el('button', { type: 'button', class: 'cs-tab', 'aria-pressed': 'false', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(g.name)}`, text: g.name, on: { click: () => flip(g) } });
    g.at.forEach((s) => { s.classList.add('cs-spot'); s.addEventListener('click', () => flip(g)); });
    g.boxes.forEach((b) => b.addEventListener('change', show));
  });
  show();
  figure.classList.add('cs-spots-f');
  return el('div', { class: 'cs-areas' }, el('div', {}, figure, el('div', { class: 'cs-tabs', role: 'group', 'aria-labelledby': ctx.titleId }, ...groups.map((g) => g.btn))),
    el('div', {}, none, el('div', { class: 'cs-groups' }, ...groups.map((g) => g.view)), sheet));
}

return { gauge, beforeafter, builder };
})();
const m_figures = (() => {
const { all, el, clean, newId, stack, nudge } = m_core;
const { answered } = m_track;
const { addButton, swapAdds } = m_tray;
const { whole } = m_compare;

const cells = (tr) => [...tr.children];
const num = (s) => { const m = /\d+(\.\d+)?/.exec(s); return m ? Number(m[0]) : NaN; };
function months(ctx) {
  const table = ctx.root.querySelector('table'), source = ctx.root.querySelector('.info-source');
  if (!table || !source) return null;
  const [top, ...rows] = all('tr', table).map(cells);
  if (!top || rows.length !== 12 || rows.some((r) => r.length !== top.length)) return null;
  const text = rows.map((r) => r.map((c) => clean(c.textContent)));
  const sets = top.slice(1).map((h, i) => ({ i: i + 1, name: clean(h.textContent).replace(/\s*\(.*\)$/, ''), unit: (/\((.+)\)/.exec(h.textContent) || [])[1] || '' }))
    .filter((s) => text.every((r) => /^((under|about|over) )?\d/i.test(r[s.i])));
  if (!sets.length || sets.length > 2) return null;
  const fixed = Number(ctx.root.getAttribute('data-top')) || 0;
  sets.forEach((s) => { s.top = fixed || Math.max(...text.map((r) => num(r[s.i]))) || 1; });

  const name = newId('month'), now = new Date().getMonth();
  const { box, show } = stack(rows.map((r, n) => {
    const facts = el('dl', { class: 'cs-year-f' }, ...sets.map((s) => el('div', {}, el('dt', { text: s.name }), el('dd', { text: `${text[n][s.i]} ${s.unit}`.trim() }))));
    const words = r.map((c, i) => [c, i]).filter(([, i]) => i && !sets.some((s) => s.i === i)).map(([c]) => { const d = el('div', { class: 'cs-body' }); d.append(...[...c.childNodes].map((x) => x.cloneNode(true))); return d; });
    const view = el('div', {}, el('p', { class: 'cs-answer', text: text[n][0] }), facts, ...words);
    swapAdds(ctx, view);
    return view;
  }));
  box.setAttribute('aria-live', 'polite');
  const picks = rows.map((_, n) => {
    const input = el('input', { type: 'radio', name, value: String(n), id: newId('m'), checked: n === now, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${n + 1}`, on: { change: () => show(n) } });
    const bars = el('span', { class: 'cs-year-b', 'aria-hidden': 'true' }, ...sets.map((s, i) => { const b = el('i', { class: `cs-year-${i}` }); b.style.setProperty('--cs-h', String(Math.min(1, num(text[n][s.i]) / s.top))); return b; }));
    return el('span', { class: 'cs-year-m' }, input, el('label', { for: input.id }, bars, el('span', { 'aria-hidden': 'true', text: text[n][0].slice(0, 3) }), el('span', { class: 'cs-sr', text: text[n][0] })));
  });
  show(now);
  const key = el('p', { class: 'cs-year-k', 'aria-hidden': 'true' }, ...sets.map((s, i) => el('span', { class: `cs-year-${i}`, text: s.unit ? `${s.name}, ${s.unit}` : s.name })));
  const rest = [...ctx.root.childNodes].filter((n) => n !== table && n !== source);
  return el('div', { class: 'cs-year' }, ...rest, key,
    el('div', { class: 'cs-year-g' }, el('fieldset', {}, el('legend', { class: 'cs-sr', text: 'Pick a month' }), ...picks), box), source, whole(table, 'See all twelve months'));
}
function bill(ctx) {
  const { root } = ctx, table = root.querySelector('table'), source = root.querySelector('.info-source');
  const first = root.querySelector('tr[data-first]'), each = root.querySelector('tr[data-each]');
  if (!table || !source || !first || !each) return null;
  const price = (tr) => /^([£$€])\s?(\d[\d,]*(?:\.\d{2})?)$/.exec(clean(tr.lastElementChild.textContent));
  const a = price(first), b = price(each), from = Number(first.getAttribute('data-first')), step = Number(each.getAttribute('data-each')), max = Number(root.getAttribute('data-max'));
  if (!a || !b || !(from > 0) || !(step > 0) || !(max > from)) return null;
  const worth = (m) => Math.round(Number(m[2].replace(/,/g, '')) * 100);
  const money = (p) => a[1] + (p % 100 ? (p / 100).toFixed(2) : String(p / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const unit = root.getAttribute('data-unit') || 'hours', one = unit.replace(/s$/, '');
  const size = (v) => `${Math.floor(v) || ''}${{ 0.25: '¼', 0.5: '½', 0.75: '¾' }[v % 1] || (v % 1 ? (v % 1).toFixed(2).slice(1) : '')} ${v <= 1 ? one : unit}`;
  const id = newId('bill');
  const r = el('input', { type: 'range', id, class: 'cs-range', min: '0', max: String(Math.floor((max - from) / step + 1e-9)), step: '1', value: '0', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.slide` });
  const how = el('p', { class: 'cs-hint' }), total = el('output', { for: id, class: 'cs-read' });
  const lines = all('tr', table).filter((tr) => tr.querySelector('td')).map((tr) => ({ tr, dd: el('dd', { text: clean(tr.lastElementChild.textContent) }), name: clean(tr.firstElementChild.textContent) }));
  const sum = () => worth(a) + Number(r.value) * worth(b);
  const time = () => size(from + Number(r.value) * step);
  const paint = () => {
    const n = Number(r.value);
    how.textContent = time(); total.textContent = money(sum());
    lines.find((l) => l.tr === each).dd.textContent = n ? `${n} × ${money(worth(b))} = ${money(n * worth(b))}` : 'none';
    r.style.setProperty('--cs-at', String(n / Number(r.max)));
    r.setAttribute('aria-valuetext', `${time()}, ${money(sum())}`);
  };
  r.addEventListener('input', paint);
  r.addEventListener('change', () => answered(ctx, `step-${r.value}`));
  paint(); nudge(root, r, paint);
  const ask = root.getAttribute('data-ask') || 'Slide to see the price';
  const act = el('p', { class: 'cs-act' }, addButton(ctx, { c: 'price', text: () => `${ask}: ${time()} (${money(sum())} on the price list)`, only: true }));
  const rest = [...root.childNodes].filter((n) => n !== table && n !== source);
  return el('div', { class: 'cs-billed' }, ...rest, el('div', { class: 'cs-bill-g' },
    el('div', {}, el('label', { for: id, class: 'cs-bill-q', text: ask }), r, el('p', { class: 'cs-bill-e', 'aria-hidden': 'true' }, el('span', { text: size(from) }), el('span', { text: size(from + Number(r.max) * step) })), source),
    el('div', { class: 'cs-sheet' }, how, total, el('dl', { class: 'cs-sheet-rows' }, ...lines.map((l) => el('div', {}, el('dt', { text: l.name }), l.dd))), act)), whole(table, 'See the price list'));
}

return { months, bill };
})();
const m_size = (() => {
const { all, el, svg, clean, newId, nudge } = m_core;
const { answered } = m_track;
const { addButton, listItems, putItem } = m_tray;
function size(ctx) {
  const { root } = ctx;
  const three = (k) => (root.getAttribute(`data-${k}`) || '').trim().split(/\s+/).map(Number);
  const [w, h] = [three('wide'), three('tall')];
  if ([w, h].some((x) => x.length !== 3 || x.some((n) => !(n > 0)) || x[1] <= x[0])) return null;
  const unit = root.getAttribute('data-unit') === 'ft' ? 'ft' : 'm', square = unit === 'ft' ? 'sq ft' : 'm²';
  const wall = root.getAttribute('data-view') === 'wall', tallest = unit === 'ft' ? 5.6 : 1.7, step = unit === 'ft' ? 1 : 0.1;
  const source = root.querySelector('.info-source'), list = root.querySelector('ul');
  const counts = source ? all('li[data-per]', root).map((li) => ({ per: Number(li.getAttribute('data-per')), name: clean(li.textContent), dd: el('dd') })).filter((c) => c.per > 0) : [];
  const tidy = (v) => String(Math.round(v * 10) / 10);
  const people = (n) => (n >= 1000 ? Math.round(n / 10) * 10 : Math.round(n)).toLocaleString('en-GB');

  const FLOOR = 206, face = svg('svg', { viewBox: '0 0 480 234', class: 'cs-size-pic', 'aria-hidden': 'true', focusable: 'false' });
  const [cw, ch] = three('cell'), pid = newId('cell');
  const line = svg('path', { class: 'cs-size-cell' }), cell = svg('pattern', { id: pid, patternUnits: 'userSpaceOnUse', x: 24, y: FLOOR }, line);
  const tiled = cw > 0 && ch > 0;
  if (tiled) face.append(svg('defs', {}, cell));
  const shape = svg('rect', { x: 24, class: 'cs-size-s' }), skin = svg('rect', { x: 24, fill: tiled ? `url(#${pid})` : 'none' });
  const across = svg('text', { class: 'cs-size-n', y: FLOOR + 22 }), up = svg('text', { class: 'cs-size-n' });
  face.append(shape, skin, across, up);
  const body = wall ? svg('path', { class: 'cs-size-who', d: 'M0-100a7 7 0 1 1 .1 0zM-10-82q10-7 20 0l3 36h-5L6-66 7 0H1l-1-42L-1 0h-6l1-66-2 20h-5z' }) : null;
  if (body) face.append(svg('path', { d: `M8 ${FLOOR}H472`, class: 'cs-size-floor' }), body);

  const slider = (name, [min, max, start]) => {
    const id = newId('size'), out = el('output', { for: id });
    const r = el('input', { type: 'range', id, class: 'cs-range', min: String(min), max: String(max), step: String(step), value: String(start), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${name.toLowerCase()}` });
    return { name, r, out, row: el('div', { class: 'cs-size-r' }, el('label', { for: id, text: name }), out, r) };
  };
  const wide = slider(root.getAttribute('data-wide-name') || (wall ? 'Length' : 'Width'), w), tall = slider(root.getAttribute('data-tall-name') || (wall ? 'Height' : 'Length'), h);
  const total = el('output', { for: `${wide.r.id} ${tall.r.id}`, class: 'cs-read' });
  const area = () => Number(wide.r.value) * Number(tall.r.value);
  const paint = () => {
    const a = Number(wide.r.value), b = Number(tall.r.value);
    [wide, tall].forEach((s) => { s.out.textContent = `${tidy(Number(s.r.value))} ${unit}`; s.r.setAttribute('aria-valuetext', s.out.textContent); s.r.style.setProperty('--cs-at', String((s.r.value - s.r.min) / (s.r.max - s.r.min))); });
    const k = Math.min((wall ? 370 : 430) / Math.max(a, w[1] / 4), 172 / Math.max(b, h[1] / 4, wall ? tallest : 0));
    for (const n of [shape, skin]) { n.setAttribute('width', a * k); n.setAttribute('height', b * k); n.setAttribute('y', FLOOR - b * k); }
    if (tiled) { // every other row starts half way along, as bricks and most tiles do
      const x = cw * k, y = ch * k;
      cell.setAttribute('width', x); cell.setAttribute('height', y * 2);
      line.setAttribute('d', `M0 0H${x}M0 ${y}H${x}M0 0V${y}M${x / 2} ${y}V${y * 2}`);
    }
    across.setAttribute('x', 24 + a * k / 2); across.textContent = wide.out.textContent;
    up.setAttribute('x', 24 + a * k / 2); up.setAttribute('y', FLOOR - b * k - 8); up.textContent = tall.out.textContent;
    if (body) body.setAttribute('transform', `translate(${24 + a * k + 30} ${FLOOR}) scale(${tallest * k / 114})`);
    total.textContent = `${tidy(area())} ${square}`;
    counts.forEach((c) => { c.dd.textContent = `about ${people(area() * c.per)}`; });
  };
  const words = () => `${root.getAttribute('data-say') || 'Size'}: ${wide.name.toLowerCase()} ${wide.out.textContent}, ${tall.name.toLowerCase()} ${tall.out.textContent} (${total.textContent})`;
  const moved = () => { paint(); if (listItems().some((i) => i.q === ctx.q)) putItem(ctx, { c: 'size', text: words(), only: true, quiet: true }); };
  for (const s of [wide, tall]) { s.r.addEventListener('input', moved); s.r.addEventListener('change', () => answered(ctx, `about-${Math.round(area())}`)); }
  const act = el('p', { class: 'cs-act' }, addButton(ctx, { c: 'size', text: words, only: true }));
  paint(); nudge(root, wide.r, paint);
  const rest = [...root.childNodes].filter((n) => n !== list && n !== source);
  return el('div', { class: 'cs-sized' }, el('div', { class: 'cs-size-d' }, face, wide.row, tall.row),
    el('div', {}, ...rest, el('p', { class: 'cs-hint', text: 'That comes to' }), total, counts.length ? el('dl', { class: 'cs-sheet-rows' }, ...counts.map((c) => el('div', {}, el('dt', { text: c.name }), c.dd))) : null, act, source));
}

return { size };
})();
const m_taste = (() => {
const { all, el, slug, clean, newId, paged, OFF_LIMITS } = m_core;
const { answered } = m_track;
const { addButton, listItems, putItem } = m_tray;
function taste(ctx) {
  const { root } = ctx;
  const pairs = all('[data-pair]', root).map((p) => ({ name: clean(p.getAttribute('data-pair')), sides: all('figure', p).map((f) => ({ pic: f.querySelector('svg, img, picture'), text: clean((f.querySelector('figcaption') || {}).textContent || '') })) }))
    .filter((p) => p.sides.length === 2 && p.sides.every((s) => s.pic && s.text) && !OFF_LIMITS.test(p.name));
  if (pairs.length < 2) return null;
  pairs.forEach((p) => p.sides.forEach((s) => { if (s.pic.tagName === 'svg' && !s.pic.hasAttribute('preserveAspectRatio')) s.pic.setAttribute('preserveAspectRatio', 'xMidYMid slice'); }));
  const say = root.getAttribute('data-say') || 'I like', q = (p) => slug(`${ctx.q.slice(0, 24)} ${p.name}`);
  ctx.asks = pairs.map(q);
  const liked = () => pairs.filter((p) => p.pick >= 0).map((p) => p.sides[p.pick].text);
  const words = () => { const l = liked().map((t) => t[0].toLowerCase() + t.slice(1)); return `${say}: ${l.join(', ')}`; };
  const act = el('p', { class: 'cs-act cs-wait' }, addButton(ctx, { c: 'taste', text: words, only: true }));
  const sum = el('ul', { class: 'cs-taste-sum' }), hint = el('p', { class: 'cs-hint' });
  const paint = () => {
    const l = liked();
    pairs.forEach((p) => { p.sum.textContent = p.pick >= 0 ? p.sides[p.pick].text : p.pick === -1 ? 'Either is fine' : 'Not picked yet'; p.sum.classList.toggle('cs-empty', !(p.pick >= 0)); });
    act.classList.toggle('cs-wait', !l.length);
    hint.textContent = l.length ? 'Change your mind as often as you like.' : 'Tap the one you like best in each pair.';
    if (l.length && listItems().some((i) => i.q === ctx.q)) putItem(ctx, { c: 'taste', text: words(), only: true, quiet: true });
  };
  let after = () => {};
  pairs.forEach((p) => {
    const name = newId('pair');
    p.sum = el('span'); sum.append(el('li', {}, el('span', { class: 'cs-hint', text: p.name }), p.sum));
    const one = (n, text, pic) => {
      const b = el('input', { type: 'radio', name, id: newId('opt'), value: text, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(text)}`, on: { change: () => { p.pick = n; answered(ctx, slug(text), q(p)); paint(); } } });
      const label = el('label', { for: b.id }, pic ? el('span', { class: 'cs-taste-p' }, pic) : null, el('span', { class: 'cs-taste-t', text }));
      label.addEventListener('click', (e) => { if (e.detail) after(p); });
      return el('span', { class: pic ? 'cs-taste-o' : 'cs-chip cs-taste-e' }, b, label);
    };
    p.view = el('fieldset', { class: 'cs-group cs-taste-v' }, el('legend', { text: p.name }), el('div', { class: 'cs-taste-two' }, ...p.sides.map((s, n) => one(n, s.text, s.pic))), one(-1, 'Either is fine'));
  });
  paint();
  const end = el('div', { class: 'cs-sheet cs-taste-end' }, el('p', { class: 'cs-sheet-h', text: 'What you like' }), sum, act, hint);
  if (ctx.form === 'board') return el('div', { class: 'cs-taste-b' }, el('div', { class: 'cs-taste-g' }, ...pairs.map((p) => p.view)), end);
  const bars = [...pairs, 0].map(() => el('span'));
  const { box, go, navs } = paged(ctx.id, [...pairs.map((p) => p.view), end], (n) => (n < pairs.length ? `Pair ${n + 1} of ${pairs.length}` : 'Your taste'), (n) => bars.forEach((b, i) => b.classList.toggle('cs-lit', i <= n)));
  let soon;
  after = (p) => { clearTimeout(soon); soon = setTimeout(() => p.view.classList.contains('cs-now') && go(pairs.indexOf(p) + 1), 420); };
  return el('div', { class: 'cs-taste-one' }, el('div', { class: 'cs-bars', 'aria-hidden': 'true' }, ...bars), box, navs);
}

return { taste };
})();
const m_colour = (() => {
const { all, el, svg, slug, clean, calm, newId, stack, chips, nudge } = m_core;
const { answered } = m_track;
const { addButton, listItems, putItem } = m_tray;

const slider = (ctx, name, value, paint) => {
  const id = newId('slide'), r = el('input', { type: 'range', id, class: 'cs-range', min: '0', max: '100', step: '1', value: String(value), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(name)}` });
  const go = () => { r.style.setProperty('--cs-at', String(r.value / 100)); paint(r.value / 100); };
  r.addEventListener('input', go);
  return { r, go, row: el('div', { class: 'cs-slide-r' }, el('label', { for: id, text: name }), r) };
};
const follow = (ctx, c, words) => {
  const act = el('p', { class: 'cs-act cs-wait' }, addButton(ctx, { c, text: words, only: true }));
  return { act, moved: () => { act.classList.remove('cs-wait'); if (listItems().some((i) => i.q === ctx.q)) putItem(ctx, { c, text: words(), only: true, quiet: true }); } };
};
function colour(ctx) {
  const { root } = ctx, figure = root.querySelector('figure'), pieces = figure ? all('svg [data-paint]', figure) : [];
  const opts = all('li[data-colour]', root).map((l) => ({ text: clean(l.textContent), colour: l.getAttribute('data-colour') })).filter((o) => o.text && CSS.supports('color', o.colour));
  if (!pieces.length || opts.length < 2) return null;
  const say = root.getAttribute('data-say') || 'Colour', art = pieces[0].ownerSVGElement, v = art.viewBox.baseVal;
  const id = newId('paint'), shape = svg('path', { d: '' }), tops = pieces.map((p) => { const t = p.cloneNode(true); t.removeAttribute('data-paint'); p.after(svg('g', { 'clip-path': `url(#${id})` }, t)); return t; });
  art.prepend(svg('defs', {}, svg('clipPath', { id, clipPathUnits: 'userSpaceOnUse' }, shape)));
  const on = (list, c) => list.forEach((n) => { n.style.fill = c; });
  const box = (x, y, w, h) => `M${v.x + x} ${v.y + y}h${w}v${h}h${-w}z`;
  const note = el('p', { class: 'cs-hint', text: 'A screen only gets close to a colour. Ask to see a sample.' });
  const rest = [...root.childNodes].filter((n) => n !== figure && n.nodeName !== 'UL');
  figure.classList.add('cs-colour-f');

  if (ctx.form === 'split') {
    let a = 0, b = 1;
    const line = svg('path', { class: 'cs-colour-l', d: '' });
    art.append(line);
    const words = () => (a === b ? `${say}: ${opts[a].text}` : `${say}: ${opts[a].text} or ${opts[b].text}`);
    const { act, moved } = follow(ctx, 'colour', words);
    const names = el('p', { class: 'cs-colour-n', 'aria-hidden': 'true' }, el('span'), el('span'));
    const paint = () => { on(pieces, opts[a].colour); on(tops, opts[b].colour); names.firstChild.textContent = opts[a].text; names.lastChild.textContent = opts[b].text; };
    const cut = slider(ctx, 'Move the line', 50, (t) => { const x = t * v.width; shape.setAttribute('d', box(x, 0, v.width - x, v.height)); line.setAttribute('d', `M${v.x + x} ${v.y}v${v.height}`); });
    const side = (ask, set, start) => { const c = chips(`${ctx.id}.${slug(ask)}`, ask, opts, (n) => { set(n); paint(); moved(); answered(ctx, slug(opts[n].text)); }, { seen: true }); c.boxes[start].checked = true; return c.view; };
    const left = side('On the left', (n) => { a = n; }, 0), right = side('On the right', (n) => { b = n; }, 1);
    act.classList.remove('cs-wait');
    paint(); cut.go(); nudge(root, cut.r, cut.go);
    return el('div', { class: 'cs-colour-s' }, el('div', {}, figure, names, cut.row), el('div', { class: 'cs-colour-two' }, left, right), el('div', {}, ...rest, act, note));
  }

  let at = -1, frame;
  const roller = root.getAttribute('data-tool') === 'roller';
  const w = v.width / 6, head = svg('g', { class: 'cs-colour-r', hidden: '' }, svg('path', { d: `M0 0h${w * 1.02}v${w * .3}H0z`, class: 'cs-colour-h' }), svg('path', { d: `M${w * 1.02} ${w * .15}h${w * .14}v${w * .4}H${w * .5}v${w * .75}`, class: 'cs-colour-a' }));
  if (roller) art.append(head);
  const words = () => `${say}: ${(opts[at] || opts[0]).text}`;
  const { act, moved } = follow(ctx, 'colour', words);
  const name = el('p', { class: 'cs-answer', role: 'status', text: 'Pick a colour and watch it go on' });
  const put = (n) => {
    cancelAnimationFrame(frame);
    if (at >= 0) on(pieces, opts[at].colour);
    at = n; on(tops, opts[n].colour); name.textContent = opts[n].text;
    const done = () => { on(pieces, opts[n].colour); shape.setAttribute('d', box(0, 0, v.width, v.height)); head.setAttribute('hidden', ''); };
    if (calm()) return done();
    const from = performance.now(), long = roller ? 1500 : 650;
    head.firstChild.style.fill = opts[n].colour;
    if (roller) head.removeAttribute('hidden');
    const step = (now) => {
      const t = Math.min(1, Math.max(0, now - from) / long);
      if (t === 1) return done();
      if (!roller) shape.setAttribute('d', box(0, 0, t * v.width, v.height));
      else { // six strokes, down then up, the way a wall is rolled
        const k = Math.floor(t * 6), part = (t * 6 - k) * v.height, down = k % 2 === 0;
        shape.setAttribute('d', (k ? box(0, 0, k * w, v.height) : '') + box(k * w, down ? 0 : v.height - part, w, part));
        head.setAttribute('transform', `translate(${v.x + k * w} ${v.y + (down ? part : v.height - part) - w * .15})`);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  const { view } = chips(ctx.id, ctx.title || say, opts, (n) => { put(n); moved(); answered(ctx, slug(opts[n].text)); }, { cls: 'cs-colour-c' });
  return el('div', { class: 'cs-colour-o' }, figure, el('div', {}, name, view, ...rest, act, note));
}
function finish(ctx) {
  const { root } = ctx;
  const items = all('li[data-shine]', root).map((l) => {
    const s = l.querySelector('strong'), text = clean((s || l).textContent), body = el('div', { class: 'cs-body' });
    if (s) { s.remove(); body.append(...l.childNodes); }
    return { text, body, shine: Math.min(1, Math.max(0, Number(l.getAttribute('data-shine')) || 0)) };
  });
  if (items.length < 2) return null;
  const surface = ['wall', 'tiles', 'boards', 'metal'].find((x) => x === root.getAttribute('data-surface')) || 'wall', tone = root.getAttribute('data-colour');
  const panel = (shine) => { const p = el('span', { class: `cs-fin cs-fin-${surface}`, 'aria-hidden': 'true' }, el('i'), el('b')); if (tone && CSS.supports('color', tone)) p.style.setProperty('--cs-fin', tone); if (shine !== undefined) p.style.setProperty('--cs-shine', String(shine)); return p; };
  let at = 0;
  const { act, moved } = follow(ctx, 'finish', () => `${root.getAttribute('data-say') || 'Finish'}: ${items[at].text}`);
  const { box, show } = stack(items.map((i) => el('div', { class: 'cs-reply' }, el('p', { class: 'cs-answer', text: i.text }), i.body)));
  const rest = [...root.childNodes].filter((n) => n.nodeName !== 'UL');
  const picked = (n) => { at = n; show(n); moved(); answered(ctx, slug(items[n].text)); };
  const strips = ctx.form === 'strips', big = strips ? null : panel(items[0].shine);
  const light = slider(ctx, 'Move the light', 30, (t) => (strips ? [...view.querySelectorAll('.cs-fin')].forEach((p, n, l) => p.style.setProperty('--cs-lamp', String(t * l.length - n))) : big.style.setProperty('--cs-lamp', String(t))));
  const { view, boxes } = chips(ctx.id, ctx.title || 'Finish', items, (n) => { picked(n); if (strips) { light.r.value = String(Math.round((n + .5) / items.length * 100)); light.go(); } if (big) big.style.setProperty('--cs-shine', String(items[n].shine)); }, { cls: strips ? 'cs-fin-row' : 'cs-opts' });
  if (strips) all('label', view).forEach((l, n) => l.prepend(panel(items[n].shine)));
  boxes[0].checked = true; act.classList.remove('cs-wait');
  light.go(); nudge(root, light.r, light.go);
  return strips ? el('div', { class: 'cs-fin-s' }, view, light.row, el('div', { class: 'cs-fin-t' }, box, el('div', {}, ...rest, act)))
    : el('div', { class: 'cs-fin-o' }, el('div', {}, big, light.row), el('div', {}, view, box, ...rest, act));
}

return { colour, finish };
})();
const m_towns = (() => {
const { all, el, svg, slug, clean, chips } = m_core;
const { answered } = m_track;
const { addButton } = m_tray;
function towns(ctx) {
  const { root } = ctx, say = root.getAttribute('data-say') || 'The job is in';
  const list = all('li', root).map((l) => ({ text: clean(l.textContent), link: l.querySelector('a[href]'), at: (l.getAttribute('data-at') || '').trim().split(/[\s,]+/).map(Number) })).filter((t) => t.text);
  if (list.length < 2) return null;
  const rest = [...root.childNodes].filter((n) => n.nodeName !== 'UL');
  const other = { text: 'Somewhere else nearby', other: true }, opts = [...list, other];
  const onMap = ctx.form === 'map';
  const name = el('p', { class: 'cs-answer', role: 'status', text: 'Tap the nearest one' }), far = el('p', { class: 'cs-hint', text: onMap ? '\u00a0' : '' });
  const spot = el('p', { class: 'cs-act cs-towns-a' });
  const buttons = opts.map((t) => addButton(ctx, { c: slug(t.text), text: t.other ? `${say} somewhere not on the list` : `${say} ${t.text}`, only: true }));
  spot.append(buttons[0]); spot.classList.add('cs-wait');
  const plot = onMap ? map(list, root.getAttribute('data-base')) : null;
  const pick = (n) => {
    const t = opts[n];
    name.textContent = t.other ? 'Not on the list? Ask anyway' : t.text;
    far.textContent = (plot && plot.show(n)) || (t.other ? 'Put the postcode in the form and they can say.' : onMap ? '\u00a0' : '');
    spot.replaceChildren(...[buttons[n], t.link].filter(Boolean)); spot.classList.remove('cs-wait');
    answered(ctx, slug(t.text));
  };
  list.forEach((t) => { if (t.link) { t.link.textContent = `About work in ${t.text}`; } });
  const { view, boxes } = chips(ctx.id, ctx.title || 'Where is the job?', opts, pick, { cls: plot ? 'cs-opts' : 'cs-towns-n' });
  const out = el('div', { class: 'cs-towns-o' }, name, far, spot, ...rest);
  if (!plot) return el('div', { class: 'cs-towns' }, view, out);
  plot.dots.forEach((d, n) => d && d.addEventListener('click', () => { boxes[n].checked = true; pick(n); }));
  return el('div', { class: 'cs-towns cs-towns-m' }, plot.art, el('div', {}, view, out));
}

function map(list, baseName) {
  const ok = (t) => t.at.length === 2 && t.at.every((x) => Number.isFinite(x)), seen = list.filter(ok);
  const base = seen.find((t) => t.text === baseName);
  const mid = base ? base.at : [0, 1].map((k) => (Math.min(...seen.map((t) => t.at[k])) + Math.max(...seen.map((t) => t.at[k]))) / 2);
  const xy = (t) => [(t.at[1] - mid[1]) * 69.17 * Math.cos(mid[0] * Math.PI / 180), (mid[0] - t.at[0]) * 69.05];
  const reach = Math.max(1, ...seen.map((t) => Math.hypot(...xy(t)))), S = 460, C = S / 2, k = (C - 42) / reach;
  const gap = [1, 2, 5, 10, 20, 50].find((g) => reach / g <= 3.4) || 100, art = svg('svg', { viewBox: `0 0 ${S} ${S}`, class: 'cs-map', 'aria-hidden': 'true', focusable: 'false' });
  if (base) for (let r = gap; r * k < C - 4; r += gap) art.append(svg('circle', { cx: C, cy: C, r: r * k, class: 'cs-map-r' }), Object.assign(svg('text', { x: C, y: C - r * k + 13, class: 'cs-map-m' }), { textContent: `${r} mile${r > 1 ? 's' : ''}` }));
  const line = svg('path', { d: '', class: 'cs-map-l' });
  art.append(line);
  const taken = [];
  const free = (b) => b[0] > 2 && b[0] + b[2] < S - 2 && b[1] > 0 && b[1] + b[3] < S && taken.every((o) => b[0] + b[2] < o[0] || o[0] + o[2] < b[0] || b[1] + b[3] < o[1] || o[1] + o[3] < b[1]);
  seen.forEach((t) => { const [x, y] = xy(t); t.x = C + x * k; t.y = C + y * k; taken.push([t.x - 9, t.y - 9, 18, 18]); });
  const dots = list.map((t) => {
    if (!ok(t)) return null;
    const w = t.text.length * 8.6 + 4, h = 20;
    const at = [[t.x + 12, t.y - 10], [t.x - 12 - w, t.y - 10], [t.x - w / 2, t.y - 32], [t.x - w / 2, t.y + 12], [S - w - 4, t.y - 32], [S - w - 4, t.y + 12], [4, t.y - 32], [4, t.y + 12]].find(([x, y]) => free([x, y, w, h]));
    const g = svg('g', { class: t === base ? 'cs-map-d cs-map-b' : 'cs-map-d' }, svg('circle', { cx: t.x, cy: t.y, r: 22, class: 'cs-map-h' }), svg('circle', { cx: t.x, cy: t.y, r: t === base ? 9 : 7, class: 'cs-map-o' }));
    if (at) { taken.push([...at, w, h]); g.append(Object.assign(svg('text', { x: at[0] + w / 2, y: at[1] + 15, class: 'cs-map-t' }), { textContent: t.text })); }
    art.append(g);
    return g;
  });
  const show = (n) => {
    dots.forEach((d, i) => d && d.classList.toggle('cs-on-it', i === n));
    const t = list[n], away = t && ok(t) && base && t !== base;
    line.setAttribute('d', away ? `M${C} ${C}L${t.x} ${t.y}` : '');
    if (!away) return t && t === base ? 'Where they work from' : '';
    const m = Math.hypot(...xy(t));
    return `About ${m < 1.5 ? 'a mile' : `${Math.round(m)} miles`} from ${base.text}, as the crow flies`;
  };
  return { art, dots, show };
}

return { towns };
})();
const m_shelf = (() => {
const { all, el, slug, clean, calm } = m_core;
const { answered } = m_track;
const { addButton, onList } = m_tray;
function shelf(ctx) {
  const { root } = ctx, browse = root.hasAttribute('data-browse'), say = root.getAttribute('data-say');
  const items = all('figure', root).map((f) => {
    const cap = f.querySelector('figcaption'), head = cap && clean((cap.querySelector('strong, h3, a') || cap).textContent);
    return { f, cap, head, kind: clean(f.getAttribute('data-kind') || '') };
  }).filter((i) => i.head);
  if (items.length < 3) return null;
  const rail = ctx.form === 'rail', kinds = [...new Set(items.map((i) => i.kind).filter(Boolean))];
  const text = (i) => i.f.getAttribute('data-add') || (say ? `${say}: ${i.head}` : i.head);
  const cards = items.map((i) => {
    i.li = el('li', { class: 'cs-shelf-i' }, i.f);
    if (!browse) { i.b = addButton({ ...ctx, word: [ctx.word[0], 'add'] }, { c: slug(i.head), text: text(i) }); i.li.append(el('p', { class: 'cs-act' }, i.b)); }
    return i.li;
  });
  const list = el('ul', { class: rail ? 'cs-shelf-r' : 'cs-shelf-w', ...(rail ? { tabindex: '0', role: 'list', 'aria-label': ctx.title || 'Things to look through' } : {}) }, ...cards);
  const count = el('p', { class: 'cs-hint cs-shelf-n', role: 'status' });
  const start = Math.max(3, Number(root.getAttribute('data-show')) || 6);
  let kind = '', open = rail || items.length <= start + 1;
  const more = el('button', { type: 'button', class: 'cs-nav cs-shelf-m', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.more`, text: `Show all ${items.length}` });
  const paint = () => {
    const fits = items.filter((i) => !kind || i.kind === kind);
    items.forEach((i) => { i.li.hidden = !fits.includes(i) || (!open && !kind && items.indexOf(i) >= start); });
    more.hidden = open || !!kind;
  };
  more.addEventListener('click', () => { open = true; paint(); cards[start].tabIndex = -1; cards[start].focus({ preventScroll: true }); });
  const tabs = kinds.length > 1 ? ['', ...kinds].map((k) => el('button', { type: 'button', class: 'cs-tab', 'aria-pressed': String(!k), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(k) || 'all'}`, text: k || 'All', on: { click: (e) => {
    kind = k; tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === e.currentTarget))); paint();
    if (rail) { list.scrollLeft = 0; far(); }
    if (k) answered(ctx, slug(k));
  } } })) : [];
  if (!browse) {
    const ids = items.map((i) => `${ctx.q}:${slug(i.head)}`);
    onList((l) => { const n = l.filter((i) => ids.includes(i.id)).length; count.textContent = n ? `${n} on your list` : 'Pick as many as you like'; items.forEach((i, k) => i.li.classList.toggle('cs-shelf-on', l.some((x) => x.id === ids[k]))); });
  }
  const bar = el('i'), nav = (dir, d, words) => el('button', { type: 'button', class: `cs-nav cs-nav-${dir}`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${dir}`, text: words, on: { click: () => list.scrollBy({ left: d * Math.max(240, list.clientWidth * .8), behavior: calm() ? 'auto' : 'smooth' }) } });
  const back = nav('back', -1, 'Back'), next = nav('next', 1, 'Next');
  const far = () => {
    const all = list.scrollWidth - list.clientWidth, seen = list.clientWidth / (list.scrollWidth || 1);
    bar.style.width = `${Math.min(1, seen) * 100}%`; bar.style.left = `${all > 0 ? list.scrollLeft / all * (1 - seen) * 100 : 0}%`;
    back.disabled = list.scrollLeft < 4; next.disabled = list.scrollLeft > all - 4;
  };
  paint();
  const rest = [...root.childNodes], top = el('div', { class: 'cs-shelf-t' }, tabs.length ? el('div', { class: 'cs-tabs', role: 'group', 'aria-label': 'Show' }, ...tabs) : null, browse ? null : count);
  if (rail) { list.addEventListener('scroll', far, { passive: true }); new ResizeObserver(far).observe(list); }
  return el('div', { class: 'cs-shelf' }, ...rest, top, list, rail ? el('div', { class: 'cs-navs' }, el('span', { class: 'cs-shelf-b', 'aria-hidden': 'true' }, bar), back, next) : more);
}

return { shelf };
})();
const m_trace = (() => {
const { all, el, svg, clean, calm, stack, chips, paged } = m_core;
const { answered } = m_track;
const { parts } = m_picker;
function trace(ctx) {
  const { root } = ctx, figure = root.querySelector('figure');
  if (!figure || !figure.querySelector('svg [data-path]')) return null;
  const items = parts(ctx), art = figure.querySelector('svg'), get = (k, n) => all(`[data-${k}="${n + 1}"]`, art);
  if (items.length < 2) return null;
  items.forEach((i, n) => { i.path = get('path', n)[0]; i.sign = get('sign', n); i.cause = get('cause', n); });
  if (!items.every((i) => i.path)) return null;
  const rest = [...root.childNodes].filter((n) => n !== figure && !items.some((i) => i.d === n));
  const bead = svg('circle', { r: '9', class: 'cs-trace-b', hidden: '' });
  art.append(bead); figure.classList.add('cs-trace-f');
  let frame, at = -1, was = 0;
  const run = (n, from, to) => {
    cancelAnimationFrame(frame);
    items.forEach((i, m) => { i.path.classList.toggle('cs-trace-on', m === n); [...i.sign].forEach((s) => s.classList.toggle('cs-trace-on', m === n)); [...i.cause].forEach((c) => c.classList.toggle('cs-trace-on', m === n && from >= 1 && to >= 1)); });
    const p = items[n].path, long = p.getTotalLength();
    const put = (t) => { p.style.strokeDasharray = `${long * t} ${long + 40}`; const o = p.getPointAtLength(long * t); bead.setAttribute('cx', o.x); bead.setAttribute('cy', o.y); if (t >= 1) items[n].cause.forEach((c) => c.classList.add('cs-trace-on')); };
    bead.removeAttribute('hidden'); was = to;
    if (calm() || from === to) return put(to);
    const t0 = performance.now(), take = 350 + 1100 * Math.abs(to - from);
    const step = (now) => { const t = Math.min(1, Math.max(0, now - t0) / take), e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2; put(from + (to - from) * e); if (t < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
  };
  const tap = (choose) => items.forEach((i, n) => i.sign.forEach((s) => { s.classList.add('cs-spot'); s.addEventListener('click', () => choose(n)); }));
  const ask = ctx.title || 'Where do you see it?', opts = items.map((i) => ({ text: i.label }));

  if (ctx.form === 'walk') {
    const stops = items.map((i) => { const ol = i.body.querySelector('ol'); const l = ol ? all(':scope > li', ol) : []; if (ol) ol.remove(); return l.map((x) => el('div', { class: 'cs-body' }, ...x.childNodes)); });
    if (stops.some((s) => s.length < 2)) { return null; }
    const first = el('p', { class: 'cs-hint', text: 'Tap where you see it, on the drawing or here.' });
    const walks = items.map((i, n) => {
      const last = stops[n].length - 1;
      const views = stops[n].map((s, k) => el('div', { class: 'cs-reply' }, el('p', { class: 'cs-answer', text: k === 0 ? 'You see it here' : k === last ? 'It usually starts here' : 'On the way' }), s, k === last ? i.body : null));
      const w = paged(ctx.id, views, (k) => `Stop ${k + 1} of ${views.length}`, (k) => { if (at === n) run(n, was, k / last); });
      return { ...w, node: el('div', {}, w.box, w.navs) };
    });
    const { box, show } = stack([first, ...walks.map((w) => w.node)]);
    const go = (n) => { at = n; was = 0; boxes[n].checked = true; show(n + 1); walks[n].go(0); answered(ctx, items[n].c); };
    const { view, boxes } = chips(ctx.id, ask, opts, go);
    tap(go);
    return el('div', { class: 'cs-trace cs-trace-w' }, figure, el('div', {}, view), el('div', {}, box, ...rest));
  }

  const first = el('p', { class: 'cs-hint', text: 'Tap where you see it and follow the line back.' });
  const { box, show } = stack([first, ...items.map((i) => el('div', { class: 'cs-reply' }, el('p', { class: 'cs-answer', text: i.label }), i.body))]);
  const go = (n) => { at = n; boxes[n].checked = true; show(n + 1); run(n, 0, 1); answered(ctx, items[n].c); };
  const { view, boxes } = chips(ctx.id, ask, opts, go);
  tap(go);
  return el('div', { class: 'cs-trace' }, figure, el('div', {}, view, box, ...rest));
}

return { trace };
})();
const m_triage = (() => {
const { all, el, slug, clean, stack, chips, OFF_LIMITS } = m_core;
const { answered } = m_track;
const { addButton, dropItem, listItems, putItem } = m_tray;
const { isDanger } = m_picker;
const TO = ['Yes', 'No', 'Not sure'];
const SCALE = ['It can wait', 'Soon', 'Now'];

function triage(ctx) {
  const { root } = ctx, ol = root.querySelector('ol'), clear = root.querySelector('[data-clear]');
  if (!ol || !clear) return null;
  const take = (n, ask) => {
    const a = n.querySelector('a[data-add]'), head = n.querySelector('strong'), text = head && clean(head.textContent), body = el('div', { class: 'cs-body' });
    if (a) a.remove(); if (head) head.remove(); all('[data-if]', n).forEach((x) => x.remove());
    body.append(...n.childNodes);
    return { ask: text, body, add: a && a.getAttribute('data-add'), head: n.getAttribute('data-head'), bad: n.getAttribute('data-bad') === 'no' ? 1 : 0, danger: ask && isDanger(n, text || ''), level: Math.min(2, Math.max(1, Number(n.getAttribute('data-level')) || 1)), at: -1 };
  };
  const qs = all(':scope > li', ol).map((li) => take(li, true)), fine = take(clear);
  if (qs.length < 2 || !fine.ask || qs.some((q) => !q.ask || OFF_LIMITS.test(q.ask))) return null;
  const say = root.getAttribute('data-say');
  const isBad = (q) => q.at === q.bad || q.at === 2;
  const bad = () => qs.filter(isBad).sort((a, b) => b.danger - a.danger || b.level - a.level);
  const words = () => { const l = bad().map((q) => q.add && q.add + (q.at === 2 ? ' (not sure)' : '')).filter(Boolean), t = l.length ? l.join(', ') : fine.add || fine.ask; return say ? `${say}: ${t}` : t; };

  const head = el('p', { class: 'cs-answer', role: 'status', tabindex: '-1' }), rest = el('div', { class: 'cs-triage-b' });
  const scale = el('ol', { class: 'cs-triage-s', 'aria-hidden': 'true' }, ...SCALE.map((t) => el('li', { text: t })));
  const out = el('div', { class: 'cs-triage-v' }, head, rest);
  const act = el('p', { class: 'cs-act' }, addButton(ctx, { c: 'answer', text: words, only: true }));
  const tell = () => {
    const l = bad(), danger = l.filter((q) => q.danger), left = qs.filter((q) => q.at < 0).length, top = l[0];
    const at = danger.length ? 2 : l.length ? top.level : left ? -1 : 0;
    all('li', scale).forEach((n, i) => n.classList.toggle('cs-triage-on', i === at));
    out.classList.toggle('cs-safety', danger.length > 0);
    out.dataset.level = danger.length ? 'danger' : String(at);
    const title = danger.length ? danger[0].head || 'Make it safe first' : l.length ? top.head || (top.level > 1 ? 'Ring now' : 'Get it looked at soon') : left ? 'Answer each one to find out' : fine.ask;
    if (head.textContent !== title) head.textContent = title;
    const show = danger.length ? danger : l.length ? l : left ? [] : [fine];
    const hint = (t) => el('p', { class: 'cs-hint', text: t });
    rest.replaceChildren(...show.map((q) => (show.length > 1 ? el('div', {}, el('p', { class: 'cs-hint', text: q.ask }), q.body) : q.body)),
      ...(!danger.length && left ? [hint(`${left} of ${qs.length} still to answer.`)] : []),
      ...(l.some((q) => q.at === 2) ? [hint('"Not sure" is treated as the worse answer, to be on the safe side.')] : []),
      ...(!danger.length && !left ? [act] : []));
    const mine = listItems().find((i) => i.q === ctx.q);
    if (mine && (danger.length || left)) dropItem(mine.id);
    else if (mine) putItem(ctx, { c: 'answer', text: words(), only: true, quiet: true });
    return danger;
  };
  const put = (q, n) => { q.at = n; answered(ctx, slug(TO[n]), slug(q.ask)); return tell(); };

  if (ctx.form === 'ask') {
    const count = el('p', { class: 'cs-count', role: 'status' }), trail = el('ul', { class: 'cs-triage-t' });
    const views = qs.map((q, n) => { q.p = el('p', { class: 'cs-triage-q', tabindex: '-1', text: q.ask });
      return el('div', {}, q.p, el('div', { class: 'cs-triage-o' }, ...TO.map((t, k) => el('button', { type: 'button', class: 'cs-opt', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(q.ask)}.${slug(t)}`, text: t, on: { click: () => { const d = put(q, k); go(d.length ? qs.length : next(n)); } } })))); });
    const { box, show } = stack([...views, out], true);
    const next = (n) => { const i = qs.findIndex((q) => q.at < 0); return i < 0 ? qs.length : qs.findIndex((q, m) => m > n && q.at < 0) < 0 ? i : qs.findIndex((q, m) => m > n && q.at < 0); };
    const go = (n, quiet) => {
      show(n);
      count.textContent = n < qs.length ? `Question ${n + 1} of ${qs.length}` : 'What to do';
      trail.replaceChildren(...qs.map((q, m) => (q.at < 0 || m === n ? null : el('li', {}, el('button', { type: 'button', class: 'cs-triage-c', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.change`, on: { click: () => go(m) } }, el('span', { text: q.ask }), el('b', { text: TO[q.at] }), el('span', { class: 'cs-sr', text: 'Change this answer' }))))).filter(Boolean));
      if (!quiet) (n < qs.length ? qs[n].p : head).focus({ preventScroll: true });
    };
    tell(); go(0, true);
    return el('div', { class: 'cs-triage-one' }, count, box, trail);
  }

  const side = el('div', { class: 'cs-triage-side' }, scale, out);
  const rows = qs.map((q) => {
    const row = el('div', { class: 'cs-triage-r' });
    row.append(chips(`${ctx.id}.${slug(q.ask)}`, q.ask, TO.map((text) => ({ text })), (k) => {
      const d = put(q, k);
      if (d.length) rows[qs.indexOf(d[0])].append(out); else if (out.parentElement !== side) side.append(out);
    }, { seen: true }).view);
    return row;
  });
  tell();
  return el('div', { class: 'cs-triage-g' }, el('div', { class: 'cs-triage-l' }, ...rows), side);
}

return { triage };
})();
const m_water = (() => {
const { all, el, svg, slug, clean, newId, stack, chips, calm } = m_core;
const { answered } = m_track;
const { addButton, listItems, putItem, dropItem } = m_tray;

const num = (n) => n.toLocaleString('en-GB');
const about = (n) => (n >= 100 ? num(Number(n.toPrecision(2))) : String(n >= 10 ? Math.round(n) : Math.round(n * 10) / 10));
const keep = (ctx, c, words) => { if (listItems().some((i) => i.q === ctx.q)) putItem(ctx, { c, text: words(), only: true, quiet: true }); };
const forget = (ctx) => { const i = listItems().find((x) => x.q === ctx.q); if (i) dropItem(i.id); };
const range = (ctx, name, { min, max, step, value, say }, set) => {
  const id = newId('range'), r = el('input', { type: 'range', id, class: 'cs-range', min: String(min), max: String(max), step: String(step), value: String(value), 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${slug(name)}` });
  const out = el('output', { for: id, class: 'cs-water-o' });
  const paint = () => { const v = Number(r.value); out.textContent = say(v); r.setAttribute('aria-valuetext', say(v)); r.style.setProperty('--cs-at', String((v - min) / (max - min))); };
  r.addEventListener('input', () => { paint(); set(Number(r.value)); });
  paint();
  return { r, view: el('div', { class: 'cs-slide-r cs-water-r' }, el('label', { for: id }, name, out), r) };
};
const rows = (l) => el('dl', { class: 'cs-sheet-rows' }, ...l.map(([a, b]) => el('div', {}, el('dt', { text: a }), el('dd', { text: b }))));
function drip(ctx) {
  const { root } = ctx, per0 = Number(root.getAttribute('data-per')), source = root.querySelector('.info-source'), figure = root.querySelector('figure');
  if (!source || !clean(source.textContent) || !(per0 >= 2000 && per0 <= 5000)) return null;
  const say = root.getAttribute('data-say') || 'Dripping tap', cash = root.getAttribute('data-money') || '£';
  all('table', root).forEach((t) => t.remove());
  const words = [...root.childNodes].filter((n) => n !== figure && n !== source);
  let rate = 0, per = per0, price = 0, fast = false, theirs = false;
  const day = () => (rate * 1440) / per;
  const quote = () => (fast ? `${say}: closer to running than dripping` : `${say}: about ${Math.round(rate) || 'under 1'} drips a minute, roughly ${about(day())} litres a day`);
  const act = el('p', { class: 'cs-act cs-wait' }, addButton(ctx, { c: 'drip', text: quote, only: true }));
  const read = el('p', { class: 'cs-read' }), table = el('div'), sum = el('p', { class: 'cs-hint cs-drip-sum' }), money = el('p', { class: 'cs-drip-m', role: 'status' });
  const bottles = svg('svg', { viewBox: '0 0 300 40', class: 'cs-drip-b', 'aria-hidden': 'true', focusable: 'false' });
  const draw = () => {
    const l = Math.max(day(), .04), n = Math.ceil(l), line = Math.min(15, Math.max(6, Math.ceil(Math.sqrt(n * 3)))), w = 300 / line, high = w * 2.1;
    bottles.setAttribute('viewBox', `0 0 300 ${Math.ceil(n / line) * high}`);
    bottles.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const full = Math.min(1, l - i), g = svg('g', { transform: `translate(${(i % line) * w} ${Math.floor(i / line) * high}) scale(${w / 20})` });
      g.append(svg('rect', { x: 3, y: 38 - 26 * full, width: 14, height: 26 * full, rx: 2, class: 'cs-drip-w' }), svg('path', { d: 'M8 3h4v5q5 2 5 7v21q0 2-2 2H5q-2 0-2-2V15q0-5 5-7z', class: 'cs-drip-o' }));
      return g;
    }));
  };
  const paint = () => {
    const none = !rate && !fast;
    act.classList.toggle('cs-wait', none || !theirs);
    if (none) { read.textContent = 'Not timed yet'; table.replaceChildren(); sum.textContent = ''; money.textContent = ''; forget(ctx); return; }
    if (fast) { read.textContent = 'Running, not dripping'; table.replaceChildren(el('p', { text: 'That is too fast to count. Hold a measuring jug under it for a minute and read the jug instead.' })); sum.textContent = ''; money.textContent = ''; keep(ctx, 'drip', quote); return; }
    read.textContent = `About ${about(day())} litres a day`;
    table.replaceChildren(rows([['Drips a minute', rate < 1 ? 'Under 1' : `About ${Math.round(rate)}`], ['In a week', `About ${about(day() * 7)} litres`], ['In a year, if it never stops', `About ${about(day() * 365)} litres`]]));
    sum.textContent = `The sum: ${rate < 1 ? about(rate) : Math.round(rate)} drips a minute, times 1,440 minutes in a day, divided by ${num(per)} drips to a litre.`;
    money.textContent = price > 0 ? `About ${cash}${about((day() * 365 / 1000) * price)} a year at the rate you typed in, if it never stops.` : '';
    if (ctx.form === 'count') draw();
    keep(ctx, 'drip', quote);
  };
  const size = range(ctx, 'Drips to a litre', { min: 2000, max: 5000, step: 100, value: per0, say: num }, (v) => { per = v; paint(); });
  const pid = newId('rate');
  const typed = el('input', { type: 'number', id: pid, min: '0', step: '0.01', inputmode: 'decimal', class: 'cs-water-i', autocomplete: 'off', on: { input: () => { price = Math.max(0, Number(typed.value) || 0); paint(); } } });
  const how = el('details', { class: 'cs-drip-d', open: ctx.form === 'count' }, el('summary', { text: 'How it is worked out, and change it' }),
    el('p', { text: 'Nobody can say how big your drips are, so this is a guess you can move. Fat, slow drips mean fewer to a litre. Small, quick ones mean more.' }), size.view, source,
    el('div', { class: 'cs-water-f' }, el('label', { for: pid, text: `What does your bill charge for 1,000 litres (one cubic metre), in ${cash === '£' ? 'pounds' : cash}? Leave it blank if you like.` }), typed), money);
  const answer = el('div', { class: 'cs-sheet cs-drip-s' }, read, table, sum, act);

  if (ctx.form === 'count') {
    const c = range(ctx, 'Drips in a minute', { min: 1, max: 200, step: 1, value: Math.min(200, Math.max(1, Number(root.getAttribute('data-value')) || 30)), say: String }, (v) => { rate = v; theirs = true; paint(); });
    c.r.addEventListener('change', () => answered(ctx, 'counted'));
    rate = Number(c.r.value);
    let tick; const clock = el('span', { class: 'cs-drip-k', text: '60' }), told = el('span', { class: 'cs-sr', role: 'status' });
    const label = el('span', { text: 'Time a minute for me' });
    const time = el('button', { type: 'button', class: 'cs-opt cs-drip-t', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.time`, on: { click: () => {
      if (tick) { clearInterval(tick); tick = 0; clock.textContent = '60'; label.textContent = 'Time a minute for me'; return; }
      const end = Date.now() + 60000; label.textContent = 'Counting. Press to stop'; told.textContent = 'Start counting now';
      tick = setInterval(() => { const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); clock.textContent = String(left); if (!left) { clearInterval(tick); tick = 0; label.textContent = 'Stop. Now set your number'; told.textContent = 'Stop counting. Set your number'; } }, 200);
    } } }, clock, label);
    paint();
    return el('div', { class: 'cs-drip-c' }, el('div', {}, ...words, time, told, c.view, how), el('div', {}, answer, el('p', { class: 'cs-hint', text: 'Each bottle is one litre. This is one day.' }), bottles));
  }

  let hits = [];
  const drop = figure && figure.querySelector('[data-drop]'), beat = el('span', { class: 'cs-drip-r', 'aria-hidden': 'true' }), note = el('p', { class: 'cs-hint', role: 'status', text: 'Press four times or more. The longer you go on, the closer it gets.' });
  const press = () => {
    const now = performance.now();
    if (hits.length && now - hits[hits.length - 1] > 60000) hits = [];
    hits = [...hits, now].slice(-9);
    if (drop && !calm() && drop.animate) drop.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${Number(drop.getAttribute('data-drop')) || 120}px)`, opacity: 1, offset: .9 }, { transform: `translateY(${Number(drop.getAttribute('data-drop')) || 120}px)`, opacity: 0 }], { duration: 420, easing: 'ease-in' });
    const gaps = hits.slice(1).map((t, i) => t - hits[i]);
    beat.replaceChildren(...gaps.map((g) => { const s = el('i'); s.style.flexGrow = String(Math.round(g)); return s; }));
    if (gaps.length < 3) { const more = 3 - gaps.length; note.textContent = `${more} more ${more === 1 ? 'press' : 'presses'}, in time with the drips.`; return; }
    const gap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    theirs = true; fast = gap < 250; rate = fast ? 0 : 60000 / gap;
    note.textContent = 'Keep going in time with it, or stop there.';
    if (gaps.length === 3) answered(ctx, 'timed');
    paint();
  };
  const b = el('button', { type: 'button', class: 'cs-drip-p', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.drip`, on: { click: press, keydown: (e) => e.repeat && e.preventDefault() } }, el('span', { text: 'Press each time it drips' }));
  const again = el('button', { type: 'button', class: 'cs-quiet', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.again`, text: 'Start again', on: { click: () => { hits = []; rate = 0; fast = false; beat.replaceChildren(); note.textContent = 'Press each time a drip lands.'; paint(); } } });
  paint();
  return el('div', { class: 'cs-drip-g' }, el('div', { class: 'cs-drip-a' }, ...words, figure, b, beat, note, again), el('div', {}, answer, how));
}
function meter(ctx) {
  const { root } = ctx, figure = root.querySelector('figure'), outs = {};
  const tests = [1, 2].map((n) => all(`ol[data-test="${n}"] > li`, root).map((li) => el('div', { class: 'cs-body' }, ...li.childNodes)));
  for (const li of all('[data-out]', root)) {
    const head = li.querySelector('strong'), a = li.querySelector('a[data-add]'), body = el('div', { class: 'cs-body' });
    if (!head || !a) return null;
    head.remove(); a.remove(); body.append(...li.childNodes);
    outs[li.getAttribute('data-out')] = { head: clean(head.textContent), add: a.getAttribute('data-add'), body };
  }
  if (tests.some((t) => !t.length) || !['still', 'moved', 'under', 'inside'].every((k) => outs[k])) return null;
  const say = root.getAttribute('data-say') || 'Water meter', source = root.querySelector('.info-source');
  let what = '', litres = '';
  const words = () => `${say}: ${(outs[what] || outs.moved).add}${litres}`;
  const act = el('p', { class: 'cs-act' }, addButton(ctx, { c: 'meter', text: words, only: true }));
  const head = el('p', { class: 'cs-answer', role: 'status', tabindex: '-1' }), rest = el('div');
  const tell = (k, more = null) => {
    what = k;
    if (!k) { rest.replaceChildren(...(more ? [more] : [])); forget(ctx); return; }
    head.textContent = outs[k].head; rest.replaceChildren(...[more, outs[k].body, act].filter(Boolean)); keep(ctx, 'meter', words);
  };

  if (ctx.form === 'readings') {
    let shut = -1, openMoved = false;
    const reg = (name) => {
      const id = newId('read'), digits = el('span', { class: 'cs-meter-d', 'aria-hidden': 'true' });
      const input = el('input', { type: 'number', id, min: '0', step: 'any', inputmode: 'decimal', autocomplete: 'off', class: 'cs-water-i', placeholder: '123.456', 'aria-describedby': hint.id, on: { input: () => { face(); work(); } } });
      const face = () => { const v = input.value === '' || !(Number(input.value) >= 0) ? null : Number(input.value), [a, b] = v === null ? ['-----', '---'] : v.toFixed(3).split('.'); digits.replaceChildren(...[...a.padStart(5, '0').slice(-5)].map((x) => el('b', { text: x })), ...[...b].map((x) => el('b', { class: 'cs-meter-r', text: x }))); };
      face();
      return { input, face, view: el('div', { class: 'cs-meter-c' }, el('label', { for: id, text: name }), digits, input) };
    };
    const hint = el('p', { class: 'cs-hint', id: newId('hint'), text: 'Type the red numbers after a point, so 00123 and 456 in red is 123.456. UK meters count in cubic metres, and each one is 1,000 litres.' });
    const one = reg('First reading'), two = reg('Second reading');
    let hours = 1;
    const long = range(ctx, 'Time between them', { min: .5, max: 12, step: .5, value: 1, say: (v) => (v === .5 ? 'Half an hour' : `${v} ${v === 1 ? 'hour' : 'hours'}`) }, (v) => { hours = v; work(); });
    const steps = el('div', { class: 'cs-meter-h' });
    const how = () => { steps.replaceChildren(el('ol', {}, ...tests[shut === 1 ? 1 : 0].map((b) => { const li = el('li'); li.append(b); return li; }))); };
    const tap = chips(`${ctx.id}.stop-tap`, 'Which test is this?', [{ text: 'Everything off, stop tap open' }, { text: 'Stop tap shut as well' }], (n) => {
      if (shut >= 0 && n !== shut) for (const r of [one, two]) { r.input.value = ''; r.face(); }
      shut = n; how(); work();
    }, { seen: true });
    function work() {
      litres = '';
      const a = parseFloat(one.input.value), b = parseFloat(two.input.value);
      if (!(a >= 0) || !(b >= 0)) { head.textContent = 'Put both readings in'; return tell(''); }
      const went = Math.round((b - a) * 10000) / 10;
      if (went < 0) { head.textContent = 'Check the numbers'; return tell('', el('p', { text: 'The second reading should be the same as the first or higher.' })); }
      const hour = went / hours, gone = went && el('p', { class: 'cs-meter-g' }, el('b', { text: `${num(went)} ${went === 1 ? 'litre' : 'litres'}` }), ` went through in ${hours === .5 ? 'half an hour' : `${hours} ${hours === 1 ? 'hour' : 'hours'}`}. That is about ${about(hour)} litres an hour, or ${about(hour * 24)} in a day if it carries on.`);
      if (went) litres = `, about ${about(hour)} litres an hour`;
      if (shut === 0) openMoved = went > 0;
      if (shut === 1 && !went && !openMoved) { head.textContent = 'Nothing got past the stop tap'; return tell('', el('p', { text: 'Now do the same with the stop tap open and everything off. If it moves then, the water is getting out inside.' })); }
      tell(shut === 1 ? (went ? 'under' : 'inside') : went ? 'moved' : 'still', gone || null);
      answered(ctx, what);
    }
    tap.boxes[0].checked = true; shut = 0; how(); work();
    return el('div', { class: 'cs-meter-n' }, el('div', {}, tap.view, steps), el('div', { class: 'cs-meter-two' }, one.view, two.view), el('div', {}, hint, long.view), el('div', { class: 'cs-sheet' }, head, rest), source);
  }

  if (!figure || !figure.querySelector('svg')) return null;
  const n1 = tests[0].length, n2 = tests[1].length, said = [-1, -1];
  const step = (b) => el('div', { class: 'cs-reply' }, b);
  const asks = [['Has it moved?', ['Yes, it has moved', 'No, it is the same']], ['Has it moved with the stop tap shut?', ['Yes, it has moved', 'No, it is the same', "I can't shut it"]]].map(([q, o], i) =>
    el('div', {}, el('p', { class: 'cs-triage-q', tabindex: '-1', text: q }), el('div', { class: 'cs-triage-o' }, ...o.map((t, k) => el('button', { type: 'button', class: 'cs-opt', 'data-event': 'click_ui', 'data-cta': `${ctx.id}.test-${i + 1}.${slug(t)}`, text: t, on: { click: () => { said[i] = k; answered(ctx, slug(t), `${ctx.q}-${i + 1}`); if (!i && k === 1) said[1] = -1; go(at + 1); } } })))));
  const end = el('div', { class: 'cs-reply' }, head, rest);
  const views = [...tests[0].map(step), asks[0], ...tests[1].map(step), asks[1], end], last = views.length - 1;
  const { box, show } = stack(views, true);
  const count = el('span', { class: 'cs-count', role: 'status' });
  const nav = (dir, d, text) => el('button', { type: 'button', class: `cs-nav cs-nav-${dir}`, 'data-event': 'click_ui', 'data-cta': `${ctx.id}.${dir}`, text, on: { click: () => go(at + d) } });
  const back = nav('back', -1, 'Back'), next = nav('next', 1, 'Next');
  let at = 0;
  const go = (n, quiet) => {
    if (said[0] === 1 && n > n1 && n < last) n = n < at ? n1 : last;
    at = Math.min(last, Math.max(0, n));
    show(at);
    const ask = at === n1 || at === last - 1, s = at < n1 ? at + 1 : at > n1 && at < last - 1 ? at : 0;
    const k = at < last ? '' : said[0] === 1 ? 'still' : ['under', 'inside', 'moved'][said[1]];
    if (k) tell(k);
    count.textContent = at === last ? 'What it tells you' : ask ? 'Look at the meter' : at < n1 ? `First test, step ${at + 1} of ${n1}` : `Second test, step ${at - n1} of ${n2}`;
    back.disabled = at === 0; next.hidden = ask || at === last;
    all('[data-see]', figure).forEach((x) => x.toggleAttribute('hidden', !x.getAttribute('data-see').split(/\s+/).includes(s ? String(s) : ask ? 'look' : k)));
    all('[data-leak]', figure).forEach((x) => x.toggleAttribute('hidden', x.getAttribute('data-leak') !== k));
    figure.classList.toggle('cs-meter-on', !!k && k !== 'still' && k !== 'inside');
    if (!quiet) { const f = at === last ? head : ask ? views[at].firstChild : next; f.focus({ preventScroll: true }); }
  };
  go(0, true);
  return el('div', { class: 'cs-meter-w' }, figure, el('div', {}, box, el('div', { class: 'cs-navs' }, count, back, next), source));
}

return { drip, meter };
})();
const m_own = (() => {
const { el, slug, say, OFF_LIMITS } = m_core;
const { putItem, dropItem, listItems, onList, openQuote } = m_tray;

const ID = 'set'; // one answer to each question, so a new answer takes the place of the old one
const words = 'On your list';

function ownParts() {
  const ctx = (q) => ({ id: `own-${q}`, kind: 'own', form: 'own', q, word: ['', 'add'] });
  const put = (question, text) => {
    const q = slug(question);
    if (!q || !text) return false;
    if (OFF_LIMITS.test(question) || OFF_LIMITS.test(text)) { console.warn(`"${question}" asks when or how much money, so it was left out`); return false; }
    putItem(ctx(q), { c: ID, text: `${question}: ${text}`, only: true });
    return true;
  };
  const drop = (question) => listItems().filter((i) => i.q === slug(question)).forEach((i) => dropItem(i.id));
  const api = {
    put, drop,
    list: listItems,
    on: onList,
    open: () => openQuote('element'),
    button(node, answers) {
      const label = el('span'); label.append(...node.childNodes); node.append(label);
      const first = label.textContent;
      let on = false, known = [];
      const send = () => {
        const now = answers();
        known.filter((q) => !now.some(([x]) => x === q)).forEach(drop);
        known = now.filter(([q, t]) => put(q, t)).map(([q]) => q);
        if (!known.length) on = false;
      };
      const paint = () => { node.setAttribute('aria-pressed', String(on)); label.textContent = on ? words : first; };
      node.addEventListener('click', () => {
        on = !on;
        if (on) send(); else { const was = known; known = []; was.forEach(drop); }
        paint(); say(on ? words : 'Taken off');
      });
      onList((list) => { if (on && known.length && !known.some((q) => list.some((i) => i.q === slug(q)))) { on = false; known = []; paint(); } });
      paint();
      return { update() { if (on) { send(); paint(); } } };
    },
  };
  window.csQuote = api;
  document.dispatchEvent(new Event('cs-ready'));
}

return { ownParts };
})();
const m_gallery = (() => {
const { all, el, slug } = m_core;
const { addButton } = m_tray;

function gallery() {
  const roots = all('.cs-gallery');
  if (!roots.length || typeof HTMLDialogElement === 'undefined') return;
  let links = [], at = 0;
  const img = el('img', { alt: '' }), cap = el('p', { class: 'cs-big-cap', 'aria-live': 'polite' });
  const button = (text, label, go) => { const b = el('button', { type: 'button', class: 'cs-big-b', 'aria-label': label, text }); b.addEventListener('click', go); return b; };
  const like = el('p', { class: 'cs-big-like', hidden: true }), likes = new Map();
  const show = (i) => {
    at = (i + links.length) % links.length;
    const small = links[at].querySelector('img');
    img.src = links[at].getAttribute('href'); img.alt = small.alt;
    cap.textContent = `${links[at].parentElement.querySelector('figcaption')?.textContent || small.alt} (${at + 1} of ${links.length})`;
    const words = links[at].closest('.cs-gallery').getAttribute('data-like'), held = like.contains(document.activeElement);
    like.hidden = !words;
    if (!words) return;
    if (!likes.has(small.alt)) likes.set(small.alt, addButton({ q: 'photo-liked', id: 'gallery', kind: 'gallery', form: 'large', word: [words, 'add'] }, { c: slug(small.alt), text: `I like the one in this photo: ${small.alt}`, only: true }));
    like.replaceChildren(likes.get(small.alt));
    if (held) like.firstChild.focus();
  };
  const box = el('dialog', { class: 'cs-big', 'aria-label': 'Photos' }, img, cap, like, el('div', { class: 'cs-big-nav' }, button('‹', 'Previous photo', () => show(at - 1)), button('Close', 'Close photos', () => box.close()), button('›', 'Next photo', () => show(at + 1))));
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  document.body.append(box);
  for (const root of roots) root.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || !a.querySelector('img') || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    links = [...root.querySelectorAll('figure > a')];
    show(links.indexOf(a)); box.showModal();
  });
}

return { gallery };
})();
const m_kv = (() => {
const { all, el, slug, clean, newId, settings, chooseForm, asksWhenOrMoney, planShells, openShelf, SHELLS, SMALL } = m_core;
const { wordFor, forgetWords } = m_words;
const { trackStart, watchShown } = m_track;
const { startTray, addButton, watchQuoteLinks, putItem, dropItem, onList } = m_tray;
const { startCarry } = m_carry;
const { picker } = m_picker;
const { steps } = m_steps;
const { compare } = m_compare;
const { checklist } = m_checklist;
const { gauge, beforeafter, builder } = m_seeds;
const { months, bill } = m_figures;
const { size } = m_size;
const { taste } = m_taste;
const { colour, finish } = m_colour;
const { towns } = m_towns;
const { shelf } = m_shelf;
const { trace } = m_trace;
const { triage } = m_triage;
const { drip, meter } = m_water;
const { ownParts } = m_own;
const { gallery } = m_gallery;

const MAKE = { picker, steps, compare, checklist, gauge, beforeafter, builder, months, bill, size, taste, colour, finish, towns, shelf, trace, triage, drip, meter };

function start() {
  if (document.body.hasAttribute('data-cs-on')) return;
  document.body.setAttribute('data-cs-on', '');
  const set = settings();
  const page = location.pathname;
  forgetWords();
  openShelf(set.keep);
  trackStart(set);
  startTray(set);

  const count = {}, todo = [];
  for (const root of all(Object.keys(MAKE).map((k) => `.ix-${k}`).join(','))) {
    const kind = Object.keys(MAKE).find((k) => root.classList.contains(`ix-${k}`));
    const nth = count[kind] = (count[kind] ?? -1) + 1;
    if (asksWhenOrMoney(root)) continue;
    todo.push({ root, kind, nth, form: chooseForm(root, kind, nth, set), photo: root.getAttribute('data-photo') });
  }
  const plan = planShells(todo, set.site + page);
  todo.forEach(({ root, kind, nth, form, photo }, i) => {
    const title = clean(root.getAttribute('data-title') || '');
    const titleId = newId('title');
    const ctx = { root, kind, nth, title, titleId, id: root.getAttribute('data-id') || `${kind}-${nth + 1}`, form, q: root.getAttribute('data-q') || slug(title) || `${kind}-${nth + 1}` };
    if (kind !== 'steps') ctx.word = wordFor(kind, set.site, page, nth, root.getAttribute('data-words'));
    else ctx.word = ['Ask about this', 'add'];
    const keep = root.innerHTML;
    let made = null;
    try { made = MAKE[kind](ctx); } catch (e) { root.innerHTML = keep; console.warn(`${kind} left as plain reading`, e); }
    if (!made) { if (root.innerHTML !== keep) root.innerHTML = keep; return; }
    const own = set.shells[kind];
    const asked = root.getAttribute('data-shell');
    let shell = SHELLS[kind].includes(asked) ? asked : own && own.length ? own[nth % own.length] : plan[i];
    if ((shell === 'photo' && !photo) || (shell === 'aside' && !SMALL.includes(form))) shell = 'open';
    root.classList.add('cs-on', `cs-${kind}`, `cs-is-${form}`, `cs-in-${shell}`, `cs-n${i % 4}`);
    root.setAttribute('role', 'group');
    root.setAttribute('aria-labelledby', titleId);
    const inner = el('div', { class: 'cs-in' }, el('p', { class: 'cs-title', id: titleId, text: title || 'Pick one' }), made);
    root.replaceChildren(...(shell === 'photo' ? [el('figure', { class: 'cs-photo' }, el('img', { src: photo, alt: root.getAttribute('data-photo-alt') || '', loading: 'lazy', decoding: 'async' }))] : []), inner);
    if (kind !== 'steps' && root.querySelector('.cs-add, .cs-tab, .cs-range, .cs-check')) watchShown(root, ctx);
  });

  all('.cs-in-aside').forEach(settle);
  let n = 0;
  for (const a of all('a[data-add]')) {
    if (a.hasAttribute('href')) continue;
    const text = a.getAttribute('data-add'), c = a.getAttribute('data-choice') || slug(text);
    const ctx = { root: a, kind: 'link', form: 'button', id: `link-${n + 1}`, q: a.getAttribute('data-q') || 'add-this', word: wordFor('link', set.site, page, n, a.getAttribute('data-words')) };
    n += 1;
    const b = addButton(ctx, { c, text });
    a.replaceWith(b);
    watchShown(b, ctx);
  }
  ownParts();
  watchQuoteLinks();
  startCarry(set);
  gallery();
  partEvents();
}
function partEvents() {
  document.addEventListener('ix-add', ({ detail: d }) => {
    if (!d || !d.q || !d.c || !d.text) return;
    const id = slug(d.part || 'own');
    putItem({ id, kind: id, form: 'own', q: String(d.q), word: [d.words || 'Put this in my quote', 'add'] }, { c: slug(d.c), text: String(d.text), only: !!d.only });
  });
  document.addEventListener('ix-drop', ({ detail: d }) => d && dropItem(`${d.q}:${slug(d.c)}`));
  onList((list) => document.dispatchEvent(new CustomEvent('ix-list', { detail: { ids: list.map((i) => i.id) } })));
}
function settle(root) {
  let last = null;
  for (let n = root.nextElementSibling; n && /^(P|UL|OL|H[23])$/.test(n.tagName); n = n.nextElementSibling) last = n;
  if (getComputedStyle(root).float === 'none') return;
  if (!last || last.getBoundingClientRect().bottom < root.getBoundingClientRect().bottom - 60) root.classList.replace('cs-in-aside', 'cs-in-open');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();

return { start };
})();
})();
(() => {
  if (window.partsCounted) return;
  window.partsCounted = true;
  const NAMES = /(?:^|\s)[a-z]{1,8}-(picker|steps|compare|checklist|gauge|beforeafter|builder|months|bill|size|taste|colour|finish|towns|shelf|trace|triage|drip|meter)(?=\s|$)/;
  const CONTROL = 'button,input,select,textarea,summary,label,[role=button],[role=tab],[role=slider],[tabindex],svg,canvas,a[href^="#"],a[data-add]';
  const seen = new Set(), used = new Set(), told = new Set();
  const nameOf = (el) => (el.getAttribute('data-part') || (NAMES.exec(el.getAttribute('class') || '') || [])[1] || '').toLowerCase().slice(0, 40);
  const partOf = (el) => { for (let e = el instanceof Element ? el : null, own = null; ; e = e.parentElement) { if (!e || e === document.body) return own; const n = nameOf(e); if (n) { if (e.hasAttribute('data-part')) return n; own = own || n; } } };
  const send = (event, meta) => {
    if (document.body.matches('[data-parts-track=off]')) return;
    let url, site;
    for (const s of document.querySelectorAll('script[data-site][src]')) {
      if (s.type && !/^(module|(text|application)\/javascript)$/i.test(s.type)) continue;
      url = s.getAttribute('data-endpoint') || (/\/tracker(\.min)?\.js/.test(s.src) && new URL(s.src).origin !== location.origin ? new URL(s.src).origin : '');
      if (url) { site = s.getAttribute('data-site'); break; }
    }
    document.dispatchEvent(new CustomEvent('part-event', { detail: { event, ...meta } }));
    if (!url) return;
    const body = JSON.stringify({ site, event, page: location.pathname, referrer: '', wd: navigator.webdriver ? 1 : 0, meta });
    try { if (!(navigator.sendBeacon && navigator.sendBeacon(`${url.replace(/\/$/, '')}/track`, body))) fetch(`${url.replace(/\/$/, '')}/track`, { method: 'POST', body, keepalive: true }).catch(() => {}); } catch { /* counting must never break the page */ }
  };
  const use = (e) => {
    if (!e.isTrusted || !(e.target instanceof Element) || (e.type === 'click' && !e.target.closest(CONTROL))) return;
    const n = partOf(e.target); if (!n || used.has(n)) return;
    used.add(n); send('part_used', { part: n });
  };
  for (const t of ['click', 'input', 'change']) document.addEventListener(t, use, { capture: true, passive: true });
  const start = () => {
    const wait = new Map();
    const io = new IntersectionObserver((list) => { for (const e of list) {
      const good = e.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= innerHeight * 0.5);
      if (!good) { clearTimeout(wait.get(e.target)); wait.delete(e.target); } else if (!wait.has(e.target)) wait.set(e.target, setTimeout(() => { seen.add(partOf(e.target)); io.unobserve(e.target); }, 1000));
    } }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    for (const el of document.querySelectorAll('[data-part],[class*="-"]')) if (nameOf(el)) io.observe(el);
  };
  const leave = () => { const fresh = [...seen].filter((n) => n && !told.has(n)); if (fresh.length) { fresh.forEach((n) => told.add(n)); send('parts_seen', { parts: fresh.slice(0, 40) }); } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); });
  addEventListener('pagehide', leave);
  if (!('IntersectionObserver' in window)) return;
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
