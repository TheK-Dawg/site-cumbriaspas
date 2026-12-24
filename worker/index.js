/**
 * Cumbria Spas Worker: serves the static build (ASSETS) and decides indexing by host, so no
 * build or drip deploy can hide the live site or expose the preview.
 * - cumbriaspas.co.uk: the build as is (built with PUBLIC_INDEXABLE=1 from .env.production).
 * - www.cumbriaspas.co.uk: 301 to the apex (the canonical form in astro.config.mjs).
 * - any other host (workers.dev preview): X-Robots-Tag noindex, meta robots rewritten to noindex,
 *   robots.txt Disallow all, and the Olympus tag (apex-only origin) removed.
 * - a 404 at /<slug>/ whose article exists at /resources/<slug>/ redirects there (301).
 */
const APEX = 'cumbriaspas.co.uk';
const NOINDEX = 'noindex, nofollow';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    if (host === `www.${APEX}`) {
      url.hostname = APEX;
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }
    const isPublic = host === APEX;

    if (!isPublic && url.pathname === '/robots.txt') {
      return new Response('User-agent: *\nDisallow: /\n', {
        headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': NOINDEX },
      });
    }

    let res = await env.ASSETS.fetch(request);

    if (res.status === 404 && (request.method === 'GET' || request.method === 'HEAD')) {
      const m = url.pathname.match(/^\/([a-z0-9-]+)\/?$/);
      if (m) {
        const alt = new URL(`/resources/${m[1]}/`, url);
        const probe = await env.ASSETS.fetch(new Request(alt.toString(), { method: 'HEAD' }));
        if (probe.status === 200) return Response.redirect(alt.toString() + url.search, 301);
      }
    }

    if (isPublic) return res;

    const headers = new Headers(res.headers);
    headers.set('x-robots-tag', NOINDEX);
    const out = new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    if ((headers.get('content-type') || '').includes('text/html')) {
      return new HTMLRewriter()
        .on('meta[name="robots"]', { element(e) { e.setAttribute('content', NOINDEX); } })
        // Olympus (project 02143a15…) is registered for the apex origin only: drop its tag off-apex.
        .on('script[data-project="02143a15-04ba-429e-abf0-51276a157e6e"]', { element(e) { e.remove(); } })
        .transform(out);
    }
    return out;
  },
};
