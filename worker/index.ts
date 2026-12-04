/**
 * olog.cc — the edge.
 *
 * The site is static and lives in this Worker's assets. This code answers for
 * the two things a static asset server cannot:
 *
 *   www.olog.cc/*   →  301 to the apex
 *   *.md             →  text/markdown, revalidated every time
 *
 * And it puts CORS on everything, so an agent can fetch the site from a page
 * it does not control.
 */

export interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

const MARKDOWN = /\.md$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // www → the apex
    if (url.hostname.startsWith('www.')) {
      const target = new URL(request.url);
      target.hostname = target.hostname.replace(/^www\./, '');
      target.protocol = 'https:';
      target.port = '';
      return new Response(null, { status: 301, headers: { location: target.toString() } });
    }

    const res = await env.ASSETS.fetch(request);
    const headers = new Headers(res.headers);
    headers.set('access-control-allow-origin', '*');
    headers.set('x-olog-host', 'olog.cc');

    if (MARKDOWN.test(path)) {
      headers.set('content-type', 'text/markdown; charset=utf-8');
      headers.set('cache-control', 'public, max-age=300');
    }

    return new Response(res.body, { status: res.status, headers });
  },
};
