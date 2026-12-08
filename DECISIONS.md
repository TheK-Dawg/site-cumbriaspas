# DECISIONS: Cumbria Spas (cumbriaspas.co.uk), full site build, 5 Nov 2026

Sources, in precedence order: the operator's brief of 5 Nov 2026 (`plan/BUILD-BRIEF-2026-11-05.md`, which overrides the
plan where they disagree), the approved site plan (`plan/SITE-PLAN.md`, fingerprint `f604099b93602bfa`), the seed
(`plan/seed.json`), then the SiteBuilder v4 law set (`plugin-sitebuilder-v4-starter-astra/.claude/rules/`, latest
operator ruling first). This repository started from the approved preview 2 one-pager (commit `25b8cc1`); the earlier
`DECISIONS.md` / `BUILD-REPORT.md` / `media/manifest.json` / `media/CREDITS.md` in it belonged to another client's test
build (247 Plumbers Norwich) and were replaced.

## Look
- **Preview 2 kept as-is** (brief item 1; plan flag 9), except the navies, lifted brighter on 5 Nov (correction
  round 1: `#1c2f4b` / `#253c5e` / `#121f33` became `#17355e` / `#1f416f` / `#0e213f`): its palette (navy, sky `#4faadf`, orange
  CTA `#ff7a1a` with dark text), Figtree, the floating pill header with the `square.jpg` stacked wordmark, the rounded
  slabs and pill buttons. Preview 1 is not used.
- **No brand logos** (brief item 2): the "Brands we sell" strip and the Arctic Spas, Kubilų pasaulis and Spa Boy badge
  images are removed (files deleted from `public/images/`), the feature-row logo insets are gone, and the QA walk fails
  any `logo` image other than the site's own wordmark. The Chill Gardens image is deleted too (flag 8).
- The favicon PNG/ICO set is resized from the client's own `square.jpg`; no generated imagery anywhere.
- The WhatsApp button is a darker green (`#146c3e`) than WhatsApp's brand green so white text clears 4.5:1.

## Pages
- Plan inventory: home, the nine hubs at their plan URLs, `/chemicals/`, `/parts/`, `/reviews/`, `/about/`,
  `/contact/`, `/terms-and-conditions/`, `/privacy-policy/`. Standard pages added by law: `/services/` (text-linked
  list), `/gallery/`, `/sitemap/` (HTML), `/thank-you/` (noindex, Formlane's redirect target), the 404, `/sitemap.xml`,
  `/robots.txt`, `/llms.txt`.
- **Added in correction round 1 (operator, 5 Nov 2026):** `/resources/` (the article index; articles moved to
  `/resources/<hub>-<town-slug>/`), `/faq/` and `/areas/`. This reverses the earlier "not built" call on `/areas/` and
  `/resources/`. No cookie, accessibility or complaints page: the plan names only the two legal pages, and cookies are
  covered inside the privacy policy (brief).
- Hub pages are landing pages: hero (breadcrumbs above the H1, Quick Quote Online + call, CTA line, trust bullets) →
  trust strip → intro + 2-4 alternating image/text rows → mid-page CTA band → process → FAQ accordions → related
  services → town articles (when published) → gallery → areas (map + towns) → quote form.

## Reviews
- None exist (flag 2; factory law 17 Oct supersedes the written-reviews rule). No review band, strip, widget, stars or
  Review/AggregateRating markup anywhere; a fact strip takes the slot under every hero. `/reviews/` says plainly there
  are none yet, with the call to action and the form only. No Google listing link or widget (flag 3); the showroom map
  embed is used.

## Contact, form and CTA
- NAP exactly as the plan: Cumbria Spas, Hight Bridge Lodge, Kirkby In Furness, Cumbria, LA17 7TT · 0744 5450908.
  The email `david@cumbriaspas.co.uk` is shown as plain text, never a mailto link: the mailbox is not live (brief 4).
- CTA line word for word on every hero, CTA band, form section and legal rail: "Contact by the quote form, call now,
  or by WhatsApp."
- Form: Formlane, website `cumbriaspas` ("Cumbria Spas website"), form `cumbriaspas-quick-quote-online-form` renamed
  "Cumbria Spas — Quick Quote Online", Live at creation, fields name / email / phone (below email) / postcode /
  message, allowed on `cumbriaspas.co.uk`, `www.cumbriaspas.co.uk` and the preview2 workers.dev host, button in the site
  orange. Direct embed (no Worker change). No test submission was made.
- **Destination spelling:** the brief says `admin@apexiamarketing.com`. That domain has no MX records, so mail to it
  would bounce. The operator's own saved Formlane default, and the address the Formlane skill spells out
  (a-p-e-x-a-i), is `admin@apexaimarketing.com`, which has live MX. The form's one destination is
  `admin@apexaimarketing.com`. The operator should confirm; it is a one-field change in the dashboard if wrong.
- Section `id="contact"`, the form card `id="quote"`: every Quick Quote Online link lands on the fields; pages without
  a form send it to `/contact/#quote`.
- Floating WhatsApp button on every page (404 included, because the plan says every page), on phones only: hidden
  from 768px up (operator, 5 Nov 2026, correction round 1). Phones: the sticky Quick
  Quote / Call bar shows from the first screen (plan: "keep the phone number and the quote request visible at all
  times") and hides only while the form itself is on screen; the WhatsApp circle rides above it.

## Prices
- None anywhere, on any page, article or schema: "contact for prices" / "contact for a quote" (never "free quote").
  The Repair & Servicing "Servicing from £250, depending on your location" exception (plan exception 2) was withdrawn
  on 7 Dec 2026 (David, 11 Nov WhatsApp: visitors enquire rather than see prices). The QA walk and the dist check fail
  any `£` figure on every page.
- Chemicals and parts: the Google Sheet price-list link was a dead `#` placeholder and was removed on 7 Dec 2026; the
  card now jumps to the quote form. Re-add it only with the real sheet URL from David. No checkout until scoped.

## Content
- Every fact is from plan Section 1 or the seed's content notes. The manufacturer sentence is word for word, in the
  footer (so on every page) and on the hubs that name the range. The residential-and-commercial line is on every hub.
- The mosaic manufacturer is never named, its brochure PDF is not linked (it carries the name), and its model names
  (Martinique, St Lucia, Puerto Rico) are not used until David decides.
- Not published, per the plan: the trade VAT mechanism (needs checking), "Arctic has no Yorkshire dealer" (not
  affirmed), the electric sauna option, any service frequency, hours, warranties beyond the trade parts-only term.
- The mosaic manufacturer's "does not sell direct" pool line is not a headline anywhere (flag 10).
- Word bans checked by `scripts/qa.mjs`: em dashes, guides, advice, free quote, directory, expert(s), staff team,
  trusted, peace of mind, checkout, stars/ratings, Google listing, company/VAT numbers, supplier sites.

## Schema and indexing
- One JSON-LD graph per page around one `HomeGoodsStore` node at `https://cumbriaspas.co.uk/#business` (the closest
  truthful LocalBusiness subtype for a hot tub, sauna and spa retailer that also services). `sameAs` ships empty: no
  GBP place id, no verified Facebook page and no company number are on file (operator questions). Hub pages add
  Service + FAQPage, and breadcrumbs add BreadcrumbList.
- The preview on workers.dev is noindex everywhere (`<meta robots>`, `X-Robots-Tag` in `public/_headers`, robots.txt
  `Disallow: /`). At go-live on the real domain: build with `PUBLIC_INDEXABLE=1` and drop the `_headers` noindex;
  robots.txt then allows search and answer crawlers and blocks training crawlers.

## Footer credit
- The v4 one-link credit ("Local business websites" by the Local Map Booster mark, nofollow) is in the bottom bar, the
  factory default since 20 Oct. No approved trade phrase exists, so the generic phrase is used. This is a client site:
  if the operator prefers no agency credit on it, that is his call (D-176 open-conflict rule).

## Article engine
- Wired, not generating (brief): collection, route, template, queue of 900 in publish order. See
  `docs/ARTICLE-ENGINE.md`. Verified with a temporary fixture article that was removed before commit.

## 17 Nov 2026: the SEO engine's drip articles, and Ballycastle removed
Kieran, 17 Nov 2026: the engine side may write to this repo to wire it and fix content (claude-seo-engine
`FIX-SITE-REPO-WIRING-2026-11-17.md`, D-2026-11-17-700). The drip worker and the engine are unchanged; this site was
made to read what they already produce.
- **Drip articles render here.** The drip worker (TheK-Dawg/worker-drip-worker) commits the engine's articles to
  `src/content/resources/<slug>.md`: a JSON frontmatter (title, slug, description, seo_title, hero_lead, category,
  published, faqs [{question, answer}], optional related_service, tag, hero_image) over an HTML body. A second
  collection, `resources` (`src/content.config.ts`), takes that file as written, with a lenient schema so a worker
  commit can never break the build. `src/lib/articles.ts` merges it with the hand-written `articles` collection.
  Everything that lists articles (resources index, hub pages, sitemap, llms.txt, related links) reads that one list.
  Both kinds render at `/resources/<slug>/` through the same template, with the same hero, rail, contents, figures,
  FAQ and form.
  - The hub is the slug's `<hub>-` prefix. An engine topical with no hub takes the home picks and the
    generic quote-form heading already used on `/resources/`.
  - The plan requires the residential-and-commercial line on every article (QA checks it). An engine body without it
    gets the site's own `customersLine` as a paragraph under the body, never inside it.
  - **Open conflict (claude-seo-engine B1054):** the engine's CTA line says "free quote", which `scripts/qa.mjs`
    bans. QA will fail each engine article on that phrase until Kieran settles it at source. The site never rewrites
    the engine's words.
  - The body's words are untouched. The page only changes addresses:
    - the engine's absolute `cumbriaspas.co.uk` links become site-relative, and a root-form `/<slug>/` link to an
      article this site serves becomes `/resources/<slug>/`;
    - the CTA's own-page `#contact` becomes `#quote`.
- **Same URL, newest article wins.** The engine's December article `wood-fired-hot-tubs-kirkby-in-furness` has the
  same URL as the hand-written 5 Nov article. When a drip file and a hand-written article share a slug, the drip
  file renders and the hand-written one stops. That is the drip worker's own rule (v8: the newest article owns its
  URL), and the URL never changes, so no link breaks. The hand-written file stays in git and serves until the
  engine's file is committed on its date.
- **The engine's CTA and takeaways boxes** (`.lmb-cta*`, `.lmb-takeaways*`) are styled in `src/styles/global.css`.
  The rules are global, because set:html content never takes an Astro-scoped rule. Every value is copied from this
  site's own article takeaways box, article rail and `.btn-primary`; no new colour. The engine's site CSS gate
  checks these classes before it loads or releases any article.
- **Ballycastle removed** (Kieran: dropped from the approved plan; engine D-2026-11-15-230). Removed from:
  - `src/data/towns.json`, which leaves the 99 approved towns in the engine brief's order;
  - the two hub sentences on Hot Tub Repair & Servicing (body and FAQ). Bedale stays.
  - the nine queue rows in `src/data/article-queue.json` (`towns` 99).
  The `plan/` copies are the approved plan's record and keep it. **`npm run queue` regenerates `src/data` from
  `plan/seed.json` and would put Ballycastle back:** do not run it until site-planner drops the town and the plan is
  re-approved (claude-seo-engine B791).
- "Hight Bridge Lodge" stays exactly as it is (Kieran, 17 Nov: correct).
- **Deploys.** This repo is in claude-seo-engine's drip deploy registry (`scripts/drip-deploy-sites.json`): the
  VPS cron builds and deploys `site-cumbriaspires-preview2` whenever `main` moves. Push to `main`, and never deploy
  this Worker from another checkout: a deploy from an older checkout rolls the site back.

## 7 Dec 2026: page speed (media delivery law for this site)
- **Photos are served from the site's own origin.** Every R2 web copy the pages use is copied byte-identical to
  `public/img/<folder>/<name>.webp` (same file, same pixels) and the pages point there; R2 stays the source of truth
  and nothing on it was changed or deleted. Lightbox full-size originals (`data-full`) and `og:image` still point at R2.
- **Smaller widths, never fewer pixels than shown.** `scripts/img-variants.mjs` writes 240/400/560/720/960px WebPs
  (q82, resized from that same web copy, so crop and colour match) and `src/data/img-local.json`. Components use
  `rimg(src, BOX.<component>)` from `src/lib/media.ts`, which adds `srcset` plus a `sizes` that allows for
  object-fit: cover (a wide photo in a tall box needs more width). Checked: 1,498 picks across 8 viewports, none below
  the pixels displayed. Hero slides, the CTA-band background and the article hero use the full web copy (`sameOrigin`)
  because they are already shown at or above its resolution. WebP only, no AVIF.
- **Hero slides 2-5 load after the page has loaded**, one at a time, and a slide only fades in once it has decoded.
  Same order, same 5.5s timing, same fade and zoom. Reduced motion: only the first slide is ever fetched.
- **Logo:** `public/img/square-{56,84,112,168,252}.webp` (from `square.jpg`, q90) with 1x/2x/3x srcsets. `square.jpg`
  stays for schema and the favicons.
- **Figtree latin** is preloaded (same hashed file as the stylesheet), which removed the desktop font-swap shift.
- `/img/*` is cached for a year (immutable): **never re-encode a file in place; new pixels need a new name.**
- New photos (e.g. a drip article's): `npm run build && node scripts/img-variants.mjs && npm run build`. A photo not
  in the map keeps its R2 URL exactly as before, so nothing breaks if this step is skipped.
- Not done: CSS inlining (about +1 mobile point locally, inside run-to-run noise, at +9 KiB on every page) and a
  smaller hero file (the current one is already about q80; any smaller encode measurably loses detail).

## 7 Dec 2026: responsive backgrounds (hero, CTA band, article hero)
- **Every full-bleed background photo is a `<picture>`** (`rbg(src, 'hero' | 'cta' | 'ah')` in `src/lib/media.ts`;
  `picture.bgpic { display: contents }`, so the `<img>` lays out exactly as before). This replaces the single full
  web copy these three parts kept in the PageSpeed round.
- **Crops are centred and never cut into what can be seen.** `src/data/bg-bands.json` holds the measured box shapes of
  each part over every route at 27 widths x 10 heights, in five width bands (<=430, <=600, <=900, <=1279, wider;
  `scripts/bg-boxes.cjs`). A band gets a crop only when its boxes show clearly less than the whole photo (25%+ of the
  pixels unseen), and the crop is made 10% wider (or taller) than the widest (or tallest) box measured over every
  part the photo is used in, snapped to a 10%-step ratio grid, so one photo has one crop per band. Under 25% the
  whole photo is kept: the same photo often also shows lower down at full size, and one file then serves both.
  Every slide is `object-position: center`, so the visible window is the same pixels as before. Phones get a
  narrow crop of a landscape photo; desktops get a letterbox crop of a portrait one.
- **Density never goes above or below today's.** Crops are cut from the R2 original resized to the web copy's own size
  (lanczos3: the web copy is exactly that, 37 dB), so a phone gets the same pixels per CSS px as before, minus the
  unseen sides. Each crop is encoded at the lowest WebP quality (76-88) whose PSNR against that reference is at
  least the web copy's at that size (public/images fallbacks, which have no web copy: 44 dB against the original).
  `sizes` is cover-aware per band.
- **No narrower desktop widths for backgrounds.** Measured: at the web copy's fidelity a 1320px home hero is 249.5 KiB
  against 254 KiB for the 1600px file, and it visibly loses fine texture (grass; Laplacian energy -30% at a 1318px
  box) next to the browser scaling the 1600px file down. So a landscape photo on desktop keeps the full web copy, and
  Lighthouse's "1600 px for a 1303 px slot" note on desktop stays: it is cheaper in pixels than in bytes.
- **Hero slides 2+ stay deferred:** their `<source>`s carry `media="not all"` (nothing fetched) and the real query in
  `data-media`; the slide script switches the sources on, sets the srcset, then loads, so a phone fetches only its
  phone crop. Order, timing, fade and zoom unchanged. Reduced motion still fetches slide 1 only.
- A drip article's hero named by its R2 original (`hero_image`) now uses that original's web copy and derivatives.
- **Regenerate** after new photos or a layout change: `npm run build && node scripts/img-variants.mjs && npm run build`
  (a background without derivatives yet carries `data-bg-pending` and keeps its single file until then). Re-measure
  with `scripts/bg-boxes.cjs` only if the hero, CTA band or article hero layout changes. Originals are cached
  read-only in `media/_src/r2/` (gitignored); nothing on R2 is written or deleted. New pixels always get new names.

## Withdrawn supplier (8 Dec 2026, David via Vince; supersedes the 4 Nov manufacturer sentence)
- David: the company named as the wood-fired range's maker is NOT his manufacturer. Its name, the partnership sentence
  (`manufacturerLine` is deleted from `src/data/site.ts`), the country claim, its build/testing/configurator claims and
  the "same manufacturer / same maker / same shapes" lines are removed from every page, hub, article (hand-written and
  drip), meta description, FAQ, llms.txt and the footer. No manufacturer is named for the wood-fired, electric or sauna
  ranges. Facts David gave himself (heat-up, 13-amp jets and lights, sizes, sauna specification from his own old site,
  trade terms, try before you buy) stay.
- Photos withdrawn: the old site's wood-fired marketing photos from `UserFiles/Image/2026/` (the folder that held that
  company's logo) and `newhome.png`, plus the `sauna1.jpg` cube-sauna render: R2 stems `live-site-square-wood-fired-tub-
  external-stove-courtyard`, `-round-wood-fired-tub-night-blue-lighting`, `-square-wood-fired-tub-integrated-stove-
  lakeside-deck`, `-round-wood-fired-tub-steps-chimney-garden`, `-wood-fired-tub-patio-palm`, `live-site-cube-sauna-lit-
  glass-front`, and `public/images/` `new-20top-20image.jpg`, `wood-tub.jpg`, `newhome.png`, `saunas-sauna1.jpg`. Their
  same-origin copies and derivatives are deleted from `public/`; R2 originals and Git history are kept (not served by the
  site; the r2.dev URLs still resolve, see the result report). The default og:image is now David's own tub-and-sauna
  photo (`saunas-IMG-20260529-WA0087.jpg`).
- Kept, with evidence: the 18 Oct 2026 WhatsApp batch (David, 15 Oct: "My manufacturer will send more pics over the
  weekend"), i.e. photos from his real, unnamed manufacturer, with no third-party branding found on inspection; the old
  site's `IMG-2026*-WA*` photos (David's own WhatsApp images); the mosaic dealer range and brochure (a different
  manufacturer, unaffected); the Arctic Spas photo.
- Guards: `src/data/withdrawn.json` (names + photo stems) read by `src/lib/articles.ts` (build fails on a published
  article naming it; withdrawn photos dropped from picks), `src/lib/media.ts` (picks/gallery filter),
  `scripts/guard-supplier.mjs` (`npm run build` fails on any built file naming it or referencing a withdrawn photo) and
  `scripts/qa.mjs` (visible text + raw HTML). The drip source rows (kv-control-tower D1 `articles`) were corrected to the
  same text so the worker cannot re-commit the old wording.

## Outdoor kitchen pod media and chemicals notice (8 Dec 2026, Vince)

- Vince confirmed David works with the outdoor kitchen pod maker and approved the 7 Dec 16:52 album (9 brochure pages) and
  both promo clips for the home page and /gallery/ only. This supersedes the earlier rights hold for those 11 assets
  ONLY. The other 10 assets of that batch (Workspace, payment, credentials, correction screenshots) stay private. It does
  not restore the withdrawn manufacturer association, and it does not commission an outdoor kitchen page, shop or
  article programme.
- Public files are price-free crops of brochure pages 01, 02, 04, 05 and 06. Pages 03, 07, 08 and 09 are excluded
  (thumbnails too small, prices next to the images, or no photo at all). The raw pages stay in the private archive. Both
  MP4s are published byte-for-byte unchanged.
- R2: `site-images/cumbriaspas/outdoor-kitchens/` holds the crops plus `web/` WebPs, and `video/` holds the clips.
  Per-asset provenance is in `media/OUTDOOR-KITCHENS-MEDIA.json`.
- The media sits in `src/data/outdoor-kitchens.json`, never in media.json, so no hot-tub or sauna picker and no shared
  gallery can use it. It is always labelled as the maker's media, never as Cumbria Spas installs.
- `src/components/OutdoorKitchens.astro` gives click-to-play facades. There is no `<video>` element and no video
  request until the visitor presses play. Posters are lazy same-origin WebPs.
- /chemicals/ shows "List coming soon." above the existing enquiry link. There is still no shop or checkout.
