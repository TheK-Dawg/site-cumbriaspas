// The working half of town.mjs. Everything is readable with this switched off: it only folds and joins what is there.
(() => {
  const all = (s, r = document) => [...r.querySelectorAll(s)], make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const label = (i) => (i.querySelector('.ct-name') ?? i).textContent.replace(/\s+/g, ' ').trim().replace(/^(?:step \w+|\d+)\s*[:.)-]\s*/i, '');
  const quote = (fn) => { if (window.csQuote) fn(window.csQuote); else document.addEventListener('cs-ready', () => fn(window.csQuote), { once: true }); };
  const PICK = /\b(types?|materials?|systems?|options?|services?|repairs?|problems?|signs?|which|choos|courses?|covers?|work|faults?|causes?|styles?|finish|sizes?|jobs?)\b/i;
  const add = (box, answers) => { const b = make('button', 'ct-add', 'Add this to my quote'); b.type = 'button'; b.hidden = true; box.append(b); let u; quote((q) => { b.hidden = false; u = q.button(b, answers); }); return () => u?.update(); };
  let n = 0;

  all('.ct-tabs').forEach((box) => {
    const items = all(':scope > .ct-item', box), bar = make('div', 'ct-bar'), id = `ct-${++n}`, topic = box.dataset.topic;
    bar.setAttribute('role', 'tablist'); if (topic) bar.setAttribute('aria-label', topic);
    let now = 0, told = () => {};
    const go = (k, focus) => { now = (k + items.length) % items.length; items.forEach((it, i) => { it.classList.toggle('on', i === now); tabs[i].setAttribute('aria-selected', String(i === now)); tabs[i].tabIndex = i === now ? 0 : -1; }); if (focus) tabs[now].focus(); if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: tabs[now].offsetLeft - 20, behavior: 'smooth' }); told(); };
    const tabs = items.map((it, i) => { const b = make('button', '', label(it)); b.type = 'button'; b.id = `${id}-t${i}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', `${id}-p${i}`); it.id = `${id}-p${i}`; it.setAttribute('role', 'tabpanel'); it.setAttribute('aria-labelledby', b.id); b.addEventListener('click', () => go(i)); bar.append(b); return b; });
    bar.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); go(now + d, true); } });
    const stage = make('div', 'ct-stage'); stage.append(...items); box.append(bar, stage); box.classList.add('js');
    if (topic && PICK.test(topic)) { const foot = make('div', 'ct-foot'); stage.append(foot); told = add(foot, () => [[topic, label(items[now])]]); }
    go(0);
  });

  all('.ct-step').forEach((box) => {
    const items = all('li', box).filter((l) => l.classList.contains('ct-item')), bar = make('div', 'ct-prog'), nav = make('div', 'ct-nav'), back = make('button', '', 'Back'), next = make('button', '', 'Next'), at = make('span');
    back.type = next.type = 'button'; at.setAttribute('aria-live', 'polite'); let now = 0;
    const dots = items.map((it, i) => { const b = make('button', '', String(i + 1)); b.type = 'button'; b.setAttribute('aria-label', `Step ${i + 1}: ${label(it).slice(0, 60)}`); b.addEventListener('click', () => go(i)); bar.append(b); return b; });
    const go = (k) => { now = Math.max(0, Math.min(items.length - 1, k)); items.forEach((it, i) => it.classList.toggle('on', i === now)); dots.forEach((d, i) => { d.classList.toggle('done', i <= now); if (i === now) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); }); bar.style.setProperty('--at', String(now / Math.max(1, items.length - 1))); back.disabled = !now; next.disabled = now === items.length - 1; at.textContent = `${now + 1} of ${items.length}`; };
    back.addEventListener('click', () => go(now - 1)); next.addEventListener('click', () => go(now + 1));
    nav.append(back, at, next); box.prepend(bar); box.append(nav); box.classList.add('js'); go(0);
  });

  all('.ct-slide').forEach((box) => {
    const track = box.querySelector('.ct-track'), nav = make('div', 'ct-nav'), back = make('button', '', 'Back'), next = make('button', '', 'Next'), at = make('span'), cards = [...track.children];
    back.type = next.type = 'button'; const w = () => cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
    const see = () => { const i = Math.round(track.scrollLeft / w()), end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; back.disabled = i < 1 && track.scrollLeft < 4; next.disabled = end; at.textContent = `${end ? cards.length : i + 1} of ${cards.length}`; nav.hidden = track.scrollWidth <= track.clientWidth + 4; };
    back.addEventListener('click', () => track.scrollBy({ left: -w(), behavior: 'smooth' })); next.addEventListener('click', () => track.scrollBy({ left: w(), behavior: 'smooth' }));
    track.addEventListener('scroll', see, { passive: true }); addEventListener('resize', see); nav.append(back, at, next); box.append(nav); see();
  });

  all('.ct-ticks').forEach((list) => {
    const topic = list.dataset.topic, items = [...list.children], foot = make('div', 'ct-foot'), say = make('p', 'ct-say', 'Tick anything that sounds like yours.'); say.setAttribute('aria-live', 'polite');
    list.classList.add('js'); let told = () => {};
    const on = () => items.filter((i) => i.querySelector('input').checked);
    items.forEach((li) => { const l = make('label'), b = make('input'); b.type = 'checkbox'; const s = make('span'); s.append(...li.childNodes); l.append(b, s); li.append(l); b.addEventListener('change', () => { const k = on().length; say.textContent = k ? `${k} ticked. Put ${k === 1 ? 'it' : 'them'} in your quote and we'll start there.` : 'Tick anything that sounds like yours.'; told(); }); });
    foot.append(say); list.after(foot); told = add(foot, () => { const k = on().map((i) => i.textContent.replace(/\s+/g, ' ').trim().slice(0, 90)); return k.length ? [[topic, k.join('; ')]] : []; });
  });

  // One card open at a time, so the row stays level.
  all('.ct-flip').forEach((box) => { const d = all('details', box); d.forEach((x) => x.addEventListener('toggle', () => { if (x.open) d.forEach((y) => { if (y !== x) y.open = false; }); })); });

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const see = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); see.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    all('.ct-pic, .ct-line li, .ct-tile, .ct-row').forEach((e) => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('wait'); see.observe(e); } });
  }
})();
