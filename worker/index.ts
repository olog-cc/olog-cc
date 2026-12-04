/**
 * olog.cc — the edge.
 *
 * The site is static and served by GitHub Pages. This Worker answers for the
 * two paths an agent wants to fetch with the right content type, and forwards
 * everything else to the static assets.
 *
 *   /SKILL.md   →  text/markdown, no-cache (it changes with every release)
 *   /llms.txt   →  text/plain
 *   /*          →  the static site
 */

export interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

const MARKDOWN = /^.*\.md$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/SKILL.md' || MARKDOWN.test(path)) {
      const res = await env.ASSETS.fetch(request);
      if (!res.ok) return res;
      const headers = new Headers(res.headers);
      headers.set('content-type', 'text/markdown; charset=utf-8');
      headers.set('cache-control', 'public, max-age=300');
      headers.set('access-control-allow-origin', '*');
      return new Response(res.body, { status: res.status, headers });
    }

    const res = await env.ASSETS.fetch(request);
    const headers = new Headers(res.headers);
    headers.set('access-control-allow-origin', '*');
    headers.set('x-olog-host', 'olog.cc');
    return new Response(res.body, { status: res.status, headers });
  },
};
