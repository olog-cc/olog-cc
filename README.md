# olog-cc

> **olog.cc** —— the site. The concept, the spec, and the front door to the skill
> and the implementations.

Static site, served by **GitHub Pages**; a **Cloudflare Worker** in front of it
for the paths that want an edge answer (`/SKILL.md` with the right content type).
Same topology as `datalink-ac`.

## Layout

```
src/layout.html        the shell every page is wrapped in
src/pages/*.html       page bodies ({{slot}} placeholders)
public/                static assets, copied verbatim
scripts/build.mjs      build → dist/
worker/index.ts        the Cloudflare Worker
wrangler.toml          Worker config
CNAME                  olog.cc
```

## Build

```sh
npm install
npm run build     # → dist/
npm run dev       # build + wrangler dev
npm run deploy    # build + wrangler deploy
```

## The SKILL is the source of truth

`/SKILL.md` is served from the sibling `olog-cc/olog` repository — the skill is
the spec, the site only serves it. The Pages workflow checks out both repos
before building. For a local build without the sibling checkout, drop a copy at
`src/SKILL.md` and it will be used instead.

## License

Apache-2.0
