# Cumbria Spas: domain go-live checkpoint (prepared 7 Dec 2026, NOT activated)

This is a checkpoint, not an instruction to run. There are two steps, and Vince gives each order separately:

1. **Nameserver switch** (Vince, at Namecheap). The old website and the old mail keep working.
2. **Full live** (Vince's explicit second order). The domain moves onto this Worker.

Do not combine them.

## State at preparation (7 Dec 2026)
- Registrar: Namecheap (public WHOIS, updated 5 Dec 2026). The .uk delegation is still ns1-4.ukwebsolutionsdirect.com
  (A2A / UK Web Solutions Direct, cPanel server 195.8.196.104, reverse DNS a2a.co.uk). No DS record, so there is no
  DNSSEC to unwind.
- Cloudflare zone `d5b1e19ec2044ec99714655c9bb17a37` (account 95d517ae…): **pending**. Nameservers
  **tegan.ns.cloudflare.com** and **trace.ns.cloudflare.com**. Cloudflare DNSSEC is disabled; leave it disabled until
  the zone is active.
- The zone mirrors the old host's live DNS. Every record is DNS-only (grey cloud):
  - apex A 195.8.196.104;
  - www CNAME apex;
  - MX 0 apex;
  - A 195.8.196.104 for mail, webmail, autodiscover, autoconfig, ftp, cpanel, webdisk, cpcalendars, cpcontacts and whm;
  - the DKIM TXT `default._domainkey`;
  - SRV `_autodiscover._tcp` (443, cpanelemaildiscovery.cpanel.net);
  - SRV `_caldav(s)._tcp` and `_carddav(s)._tcp` (2079/2080, zeus.ukwebsolutionsdirect.com), each with TXT `path=/`.
- Deliberate difference: on the old host, `mail` is a CNAME to the apex. Here it is an A record to the same IP. It
  resolves the same today, and it stays on the mail server when the apex later moves to the Worker.
- Not copied: the `_acme-challenge` TXT. This is the old host's stale DNS-01 certificate token, not a website or mail
  record.
- There is no SPF and no DMARC on the old host. None was invented here.
- Worker `site-cumbriaspires-preview2`: no bindings, no routes and no custom domains. It serves workers.dev only, and
  everything is noindex (meta, `X-Robots-Tag` in `public/_headers`, robots `Disallow: /`).
- Formlane form `f_OTUvZjx2lNRyaokpaP6p`: config loads (not paused) for cumbriaspas.co.uk, www and the preview host,
  and is refused (403) for other origins. It redirects to `/thank-you`.

## Before step 1 (nameserver switch)
- [ ] The old zone could not be transferred (AXFR refused), so it was listed by probing about 100 common names. Get the
      zone export from the A2A cPanel (Zone Editor) and diff it against the Cloudflare zone. Add anything missing as
      DNS-only.
- [ ] Vince sets the Namecheap nameservers to exactly `tegan.ns.cloudflare.com` and `trace.ns.cloudflare.com`.
- [ ] After the switch, check that the zone shows active. `dig @1.1.1.1` for the apex, MX, mail and webmail should
      show the same answers as above. The old website should still load from 195.8.196.104.

## Before step 2 (full live): blockers
- **Mail routing (must be fixed first).** The MX points at the apex. Once the apex is a Worker custom domain (proxied),
  mail to @cumbriaspas.co.uk would go to Cloudflare and fail.
  - Fix: change the MX to `0 mail.cumbriaspas.co.uk` (DNS-only A 195.8.196.104) at least one TTL before the apex moves.
  - This is only safe while the A2A cPanel account still hosts the mailboxes. **Owner decision (David/Vince):** keep
    A2A for mail, or move to another provider. If the A2A account is cancelled, mail stops whatever the DNS says.
  - Also check that autodiscover, webmail and the SRV records stay pointed at A2A.
- **Indexing.** Build with `PUBLIC_INDEXABLE=1` and remove the `X-Robots-Tag` block in `public/_headers`. The VPS drip
  cron rebuilds and deploys whenever `main` moves. Confirm its build gets `PUBLIC_INDEXABLE=1`, for example from a
  committed env file. Otherwise the next drip deploy puts noindex back.
- **Attach the domain.** Add Worker custom domains for `cumbriaspas.co.uk` and `www.cumbriaspas.co.uk` on
  `site-cumbriaspires-preview2`. Do not create a new Worker. These replace the apex A and www CNAME; leave the mail
  records alone.
  - Set SSL/TLS: Always Use HTTPS on. It is currently off, and SSL mode is "full".
  - Redirect www to the apex, or the apex to www, to match the canonical form (`astro.config.mjs` uses the apex).
- **Old URLs.** The old site's 13 sitemap URLs are all `/?Page_Name` query forms of `/`. On the new site they serve
  the homepage (200, not 404). Mapping them to specific pages needs Worker code; `_redirects` cannot match query
  strings. This is optional.
- **Article routes.** Articles live at `/resources/<slug>/`. The root form `/<slug>/` returns 404. If the engine,
  IndexNow or any outside link uses the root form, add redirects before or at go-live (wrangler v4 is needed for
  `_redirects`).
- **Open content items** (from `BUILD-REPORT.md`):
  - placeholder Google Sheet links (`href="#"`) on `/chemicals/` and `/parts/`;
  - phone number 0744 5450908 not yet confirmed by David;
  - `david@cumbriaspas.co.uk` shown as plain text because no mailbox is confirmed;
  - the Formlane recipient `admin@apexaimarketing.com` still needs operator confirmation;
  - charity line and About giving-back block;
  - no company number, GBP or `sameAs`;
  - the engine's "free quote" CTA conflict (B1054).
- **Leads.** Only Vince submits a test lead, after go-live.

## Go-live progress (Vince's second order, 7 Dec 2026)
- Zone **active** since 2026-12-07T11:56:21Z (NS tegan/trace confirmed at the .uk registry).
- **MX changed 2026-12-07T12:42:24Z** to `0 mail.cumbriaspas.co.uk` (A 195.8.196.104, DNS-only). Verified on tegan,
  trace and 8.8.8.8. DKIM, the SRV records and the mail/webmail/autodiscover A records were not touched.
- **Earliest Worker attach: 2026-12-07T14:00:00Z** (the old 3600 s MX TTL plus a buffer). Do not attach the apex sooner.
- Source: `.env.production` (committed) sets `PUBLIC_INDEXABLE=1` for every build, including drip rebuilds.
  `worker/index.js` (`run_worker_first`) decides by host: on the apex it serves the build as is; www returns a 301 to the
  apex; any other host (workers.dev) gets `X-Robots-Tag` noindex, meta robots rewritten to noindex, and a robots.txt
  that disallows everything. A 404 at `/<slug>/` redirects to `/resources/<slug>/` when that article exists.
  `public/_headers` now applies noindex only to `/thank-you/*`.
- Still to do in phase 2: attach Worker custom domains for the apex and www. This replaces the DNS-only apex A and the
  www CNAME, and leaves every mail record alone.
