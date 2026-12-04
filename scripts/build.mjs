/**
 * Build olog.cc: src/layout.html + src/pages/*.html + public/ → dist/
 *
 *   src/layout.html          the shell every page is wrapped in
 *   src/pages/*.html         page bodies, with {{slot}} placeholders
 *   public/                  static assets, copied verbatim
 *
 * The SKILL.md published at /SKILL.md is the one from the sibling `olog` repo —
 * the skill is the source of truth, the site only serves it. When the sibling
 * checkout is not around (a plain `npm run build` here), the copy in
 * src/SKILL.md is used instead.
 */

import { readFile, writeFile, mkdir, rm, readdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const PAGES = path.join(SRC, 'pages');
const STATIC = path.join(ROOT, 'public');
const DIST = path.join(ROOT, 'dist');

const ORIGIN = 'https://olog.cc';
const REPO = 'https://github.com/olog-cc/olog';
const YEAR = new Date().getFullYear();

/** The pages, and the strings the layout needs per language. */
const LANGS = {
  en: {
    label: 'English',
    other: 'zh',
    htmlLang: 'en',
    ogLocale: 'en_US',
    tagline: 'The log is the state machine.',
    readLabel: 'Read',
    buildLabel: 'Build',
    moreLabel: 'More',
    homeLabel: 'Concept',
    specLabel: 'Spec',
    skipText: 'Skip to content',
    menuLabel: 'Menu',
    themeLabel: 'Toggle colour scheme',
    altLabel: '中文',
  },
  zh: {
    label: '中文',
    other: 'en',
    htmlLang: 'zh-Hans',
    ogLocale: 'zh_CN',
    tagline: '日志即状态机。',
    readLabel: '读',
    buildLabel: '动手',
    moreLabel: '更多',
    homeLabel: '理念',
    specLabel: '规范',
    skipText: '跳到正文',
    menuLabel: '菜单',
    themeLabel: '切换配色',
    altLabel: 'English',
  },
};

const NAV = {
  en: [
    { href: '/', label: 'Concept' },
    { href: '/spec', label: 'Spec' },
    { href: '/SKILL.md', label: 'Skill' },
  ],
  zh: [
    { href: '/zh', label: '理念' },
    { href: '/zh/spec', label: '规范' },
    { href: '/SKILL.md', label: 'Skill' },
  ],
};

/** file → { out, path, lang, title, desc, bodyClass }
 *  `out` is where the file lands in dist/; `path` is its URL. */
const PAGE_MAP = {
  'index.html': { out: 'index.html', path: '/', lang: 'en', title: 'olog — the log is the state machine', desc: 'Ontology-organized logging for the AI era. Every log line is a typed state transition, so the log replays into a state machine and machine-checkable anomalies become the debugging output.' },
  'zh.html': { out: 'zh.html', path: '/zh', lang: 'zh', title: 'olog —— 日志即状态机', desc: '为 AI 时代而生的本体化日志：每一行日志都是一个有类型的状态转移，日志因此可以重放成状态机，机器可判的异常就是排错输出。' },
  'spec.html': { out: 'spec.html', path: '/spec', lang: 'en', title: 'olog — spec', desc: 'The olog spec: the ontology format, the event format, replay semantics, the anomaly classes, and the consistency vector every implementation reproduces.', bodyClass: 'doc' },
  'zh-spec.html': { out: 'zh/spec.html', path: '/zh/spec', lang: 'zh', title: 'olog —— 规范', desc: 'olog 规范：本体格式、事件格式、重放语义、异常分类，以及每个实现都必须复现的一致性向量。', bodyClass: 'doc' },
  '404.html': { out: '404.html', path: '/404.html', lang: 'en', title: 'olog — not found', desc: '404.', bodyClass: 'doc', noAlt: true },
};

/* ------------------------------------------------------------------ utils */

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** A short id for the current assets — appended to asset URLs so a deploy
 *  invalidates the browser cache instead of serving last week's CSS. */
async function buildId() {
  const hash = createHash('sha256');
  for (const dir of [STATIC, PAGES]) {
    if (!existsSync(dir)) continue;
    await hashDir(hash, dir);
  }
  return hash.digest('hex').slice(0, 8);
}

/** Hash a directory tree, in a stable order. */
async function hashDir(hash, dir) {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) =>
    a.name < b.name ? -1 : 1,
  )) {
    const full = path.join(dir, entry.name);
    hash.update(entry.name);
    if (entry.isDirectory()) await hashDir(hash, full);
    else hash.update(await readFile(full));
  }
}

/** /spec ↔ /zh/spec — the same page in the other language.
 *  Keyed on the *current* page's language: a zh path drops the /zh prefix,
 *  an en path gains it. */
function altPath(lang, p) {
  if (lang === 'zh') return p.replace(/^\/zh/, '') || '/';
  return p === '/' ? '/zh' : '/zh' + p;
}

/* ------------------------------------------------------------------ build */

async function main() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  const layout = await readFile(path.join(SRC, 'layout.html'), 'utf8');
  const id = await buildId();

  for (const [file, meta] of Object.entries(PAGE_MAP)) {
    const body = await readFile(path.join(PAGES, file), 'utf8');
    const lang = LANGS[meta.lang];
    const other = LANGS[lang.other];
    const canonical = ORIGIN + meta.path;
    const altCanonical = meta.noAlt ? canonical : ORIGIN + altPath(meta.lang, meta.path);
    const altLink = meta.noAlt
      ? ''
      : `<link rel="alternate" hreflang="${other.htmlLang}" href="${altCanonical}">`;

    const nav = NAV[meta.lang]
      .map((i) => `<a href="${i.href}">${esc(i.label)}</a>`)
      .join('\n        ');

    const html = layout
      .replace(/\{\{content\}\}/g, body)
      .replace(/\{\{nav\}\}/g, nav)
      .replace(/\{\{title\}\}/g, esc(meta.title))
      .replace(/\{\{desc\}\}/g, esc(meta.desc))
      .replace(/\{\{htmlLang\}\}/g, lang.htmlLang)
      .replace(/\{\{altHtmlLang\}\}/g, other.htmlLang)
      .replace(/\{\{canonical\}\}/g, canonical)
      .replace(/\{\{altCanonical\}\}/g, altCanonical)
      .replace(/\{\{altLink\}\}/g, altLink)
      .replace(/\{\{ogLocale\}\}/g, lang.ogLocale)
      .replace(/\{\{ogLocaleAlt\}\}/g, other.ogLocale)
      .replace(/\{\{origin\}\}/g, ORIGIN)
      .replace(/\{\{extraHead\}\}/g, '')
      .replace(/\{\{bodyClass\}\}/g, meta.bodyClass || '')
      .replace(/\{\{skipText\}\}/g, esc(lang.skipText))
      .replace(/\{\{menuLabel\}\}/g, esc(lang.menuLabel))
      .replace(/\{\{themeLabel\}\}/g, esc(lang.themeLabel))
      .replace(/\{\{altLabel\}\}/g, esc(lang.altLabel))
      .replace(/\{\{altPath\}\}/g, altPath(meta.lang, meta.path))
      .replace(/\{\{home\}\}/g, lang.other === 'zh' ? '/zh' : '/')
      .replace(/\{\{spec\}\}/g, lang.other === 'zh' ? '/zh/spec' : '/spec')
      .replace(/\{\{repo\}\}/g, REPO)
      .replace(/\{\{tagline\}\}/g, esc(lang.tagline))
      .replace(/\{\{readLabel\}\}/g, esc(lang.readLabel))
      .replace(/\{\{buildLabel\}\}/g, esc(lang.buildLabel))
      .replace(/\{\{moreLabel\}\}/g, esc(lang.moreLabel))
      .replace(/\{\{homeLabel\}\}/g, esc(lang.homeLabel))
      .replace(/\{\{specLabel\}\}/g, esc(lang.specLabel))
      .replace(/\{\{year\}\}/g, String(YEAR))
      .replace(/\{\{buildId\}\}/g, id);

    const out = path.join(DIST, meta.out);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, html);
  }

  // static assets, verbatim
  await copyDir(STATIC, DIST);

  // the skill — the sibling repo is the source of truth.
// Locally it sits next to this repo (../olog/SKILL.md); in the Pages workflow
// the sibling is checked out inside the workspace (./olog/SKILL.md).
  const candidates = [
    path.resolve(ROOT, '..', 'olog', 'SKILL.md'),
    path.join(ROOT, 'olog', 'SKILL.md'),
    path.join(SRC, 'SKILL.md'),
  ];
  const skill = candidates.find((p) => existsSync(p));
  if (skill) {
    await copyFile(skill, path.join(DIST, 'SKILL.md'));
    console.log(`  SKILL.md ← ${path.relative(ROOT, skill)}`);
  } else {
    console.warn('warn: no SKILL.md found — /SKILL.md will be missing');
  }

  // CNAME — GitHub Pages needs it for a custom domain
  await writeFile(path.join(DIST, 'CNAME'), 'olog.cc\n');

  // sitemap
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = ['/', '/spec', '/zh', '/zh/spec'];
  await writeFile(
    path.join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls
        .map(
          (u) =>
            `  <url><loc>${ORIGIN}${u === '/' ? '/' : u}</loc><lastmod>${lastmod}</lastmod></url>`,
        )
        .join('\n') +
      `\n</urlset>\n`,
  );

  // the IndexNow key has to be fetchable from the site's own root, at
  // https://olog.cc/<key>.txt
  const keyFile = path.join(ROOT, 'scripts', 'indexnow.key');
  if (existsSync(keyFile)) {
    const key = (await readFile(keyFile, 'utf8')).trim();
    await writeFile(path.join(DIST, `${key}.txt`), key);
  }

  console.log(`built → dist/  (${Object.keys(PAGE_MAP).length} pages, build ${id})`);
}

async function copyDir(from, to) {
  if (!existsSync(from)) return;
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(src, dst);
    else await copyFile(src, dst);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
