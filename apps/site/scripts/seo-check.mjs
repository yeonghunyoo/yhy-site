// SEO 회귀 점검(11/09, docs/01-frontend.md "SEO·GEO" → "자동 점검", S-015). 빌드 결과(dist/client)의 HTML·sitemap·robots를 읽는다.
// 사용: pnpm seo:check (먼저 pnpm build). 배포 스크립트(scripts/deploy.sh)가 빌드 뒤 돌리고, 오류가 있으면 배포를 멈춘다.
//       pnpm seo:check --url https://bettercurl.dev — 블로그처럼 빌드에 없는 페이지(요청 때 그림)를 운영·로컬 주소에서 받아 같은 규칙으로(11/10, docs/08-blog.md).
//       /sitemap-blog.xml의 주소를 그 origin에서 받는다
// 오류 = 검색·공유에 바로 문제가 되는 것, 경고 = 고치면 좋은 것(종료 코드에 영향 없음). 라이브러리 없이 정규식으로 읽는다 — 빌드 HTML은 Astro가 만든 모양이 일정하다.
import { sitemapDates } from './sitemap-dates.mjs';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../dist/client', import.meta.url)));
const urlArg = process.argv.indexOf('--url');
const ORIGIN = urlArg > -1 ? process.argv[urlArg + 1]?.replace(/\/$/, '') : null;
if (urlArg > -1 && !/^https?:\/\//.test(ORIGIN ?? '')) {
  console.error('--url 뒤에 주소(https://…)');
  process.exit(1);
}
if (!ORIGIN && !existsSync(ROOT)) {
  console.error('dist/client가 없다 — 먼저 pnpm build');
  process.exit(1);
}

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

// ── 읽기 도우미 ─────────────────────────────────────────────
const tagsOf = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => m[0]);
/** 속성값. 값 없는 속성(`alt`)은 '' */
function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}(?:="([^"]*)"|(?=[\\s>/]))`));
  return m ? (m[1] ?? '') : undefined;
}
const decode = (s) => s?.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const textOf = (s) => decode(s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());

function htmlFiles(dir) {
  const out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...htmlFiles(p));
    else if (p.endsWith('.html')) out.push(p);
  }
  return out;
}

// ── 페이지마다 ─────────────────────────────────────────────
const LIMIT = { title: { ko: 40, en: 65 }, desc: { ko: [40, 120], en: [70, 170] } };
const pages = [];

/** og:image 파일이 있는지 — 빌드 모드는 dist에서, 주소 모드는 그 origin에 HEAD */
async function ogExists(u) {
  const path = new URL(u).pathname;
  if (!ORIGIN) return existsSync(join(ROOT, path));
  const res = await fetch(`${ORIGIN}${path}`, { method: 'HEAD' }).catch(() => null);
  return Boolean(res?.ok);
}

async function checkPage(path, html) {
  const head = html.slice(0, html.indexOf('</head>'));
  const metas = tagsOf(head, 'meta');
  const links = tagsOf(head, 'link');
  const meta = (k) => metas.filter((t) => attr(t, 'name') === k || attr(t, 'property') === k).map((t) => decode(attr(t, 'content')));
  const linkHrefs = (rel) => links.filter((t) => attr(t, 'rel') === rel && !attr(t, 'hreflang')).map((t) => attr(t, 'href'));

  const lang = html.match(/<html\b[^>]*\slang="([^"]+)"/)?.[1];
  const locale = path.split('/')[1];
  const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1]);
  const desc = meta('description')[0];
  const noindex = /noindex/.test(meta('robots')[0] ?? '');
  const canonical = linkHrefs('canonical');
  const hreflang = links.filter((t) => attr(t, 'hreflang')).map((t) => ({ lang: attr(t, 'hreflang'), href: attr(t, 'href') }));
  const page = { path, locale, title, desc, noindex, canonical: canonical[0], hreflang };
  pages.push(page);

  // 1. 문서 기본
  if (!/^<head>\s*<meta charset/i.test(html.slice(html.indexOf('<head>')))) err(path, 'charset가 <head> 첫 태그가 아니다');
  if (!meta('viewport').length) err(path, 'viewport 없음');
  if (lang !== locale && ['ko', 'en'].includes(locale)) err(path, `<html lang="${lang}">이 경로 언어(${locale})와 다르다`);
  if (!title) err(path, '<title> 없음');
  if (!desc) err(path, 'description 없음');
  if (!linkHrefs('icon').length) err(path, '파비콘 없음');
  if (!linkHrefs('apple-touch-icon').length) warn(path, 'apple-touch-icon 없음');
  if (noindex) return; // 아래는 색인 페이지만

  const lim = LIMIT.title[locale] ?? 65;
  if (title && title.length > lim) warn(path, `title ${title.length}자(권장 ${lim}자 이내): ${title}`);
  const [dmin, dmax] = LIMIT.desc[locale] ?? [70, 170];
  if (desc && (desc.length < dmin || desc.length > dmax)) warn(path, `description ${desc.length}자(권장 ${dmin}~${dmax}자)`);

  if (canonical.length !== 1) err(path, `canonical ${canonical.length}개`);
  else if (!/^https:\/\//.test(canonical[0]) || new URL(canonical[0]).pathname !== path) err(path, `canonical이 자기 절대 주소가 아니다: ${canonical[0]}`);

  // 2. OG·Twitter
  for (const k of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt', 'og:type', 'og:site_name', 'og:locale', 'twitter:card']) {
    const v = meta(k);
    if (!v.length) err(path, `${k} 없음`);
    else if (v.length > 1) err(path, `${k} 중복 ${v.length}번`);
  }
  if (meta('og:url')[0] !== canonical[0]) err(path, `og:url ≠ canonical`);
  const ogImage = meta('og:image')[0];
  if (ogImage) {
    if (!/^https:\/\//.test(ogImage)) err(path, `og:image가 절대 주소가 아니다: ${ogImage}`);
    else if (!(await ogExists(ogImage))) err(path, `og:image 파일이 없다: ${ogImage}`);
  }

  // 3. 다국어
  const english = hreflang.find((h) => h.lang === 'en');
  for (const lang of ['en-US', 'en-GB']) {
    const linksForRegion = hreflang.filter((h) => h.lang === lang);
    if (english ? linksForRegion.length !== 1 || linksForRegion[0].href !== english.href : linksForRegion.length > 0)
      err(path, lang + ' 링크는 영문판이 있을 때만 en 주소와 같아야 한다');
  }
  const self = hreflang.find((h) => h.lang === locale);
  if (!self) err(path, 'hreflang에 자기 언어가 없다');
  else if (self.href !== canonical[0]) err(path, `hreflang 자기 주소 ≠ canonical: ${self.href}`);
  if (!hreflang.some((h) => h.lang === 'x-default')) err(path, 'hreflang x-default 없음');

  // 6. 구조
  const h1 = [...html.matchAll(/<h1\b[\s\S]*?<\/h1>/g)].map((m) => textOf(m[0]));
  if (h1.length !== 1) err(path, `h1 ${h1.length}개`);
  const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  levels.forEach((lv, i) => i > 0 && lv > levels[i - 1] + 1 && warn(path, `제목 단계 건너뜀 h${levels[i - 1]} → h${lv}`));
  if (!html.includes('<main')) err(path, '<main> 없음');

  // 7. JSON-LD
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(m[1]);
    } catch {
      err(path, 'JSON-LD를 읽을 수 없다');
    }
  }

  // 9. 이미지
  for (const img of tagsOf(html, 'img')) {
    const src = attr(img, 'src');
    if (attr(img, 'alt') === undefined) err(path, `img alt 없음: ${src}`);
    if (!attr(img, 'width') || !attr(img, 'height')) warn(path, `img width·height 없음(CLS): ${src}`);
  }

  // 11. 새 창 링크
  for (const a of tagsOf(html, 'a')) {
    if (attr(a, 'target') === '_blank' && !/noopener|noreferrer/.test(attr(a, 'rel') ?? '')) warn(path, `target=_blank에 rel=noopener 없음: ${attr(a, 'href')}`);
  }
}

// ── 모드 ───────────────────────────────────────────────────
let sitemapLocs = [];
if (ORIGIN) {
  const sm = await fetch(`${ORIGIN}/sitemap-blog.xml`).catch(() => null);
  if (!sm?.ok) err('sitemap-blog.xml', `받을 수 없다(HTTP ${sm?.status ?? '연결 실패'})`);
  else sitemapLocs = [...(await sm.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));
  for (const loc of sitemapLocs) {
    const path = new URL(loc).pathname;
    const res = await fetch(`${ORIGIN}${path}`).catch(() => null);
    if (!res?.ok) {
      err(path, `HTTP ${res?.status ?? '연결 실패'}`);
      continue;
    }
    await checkPage(path, await res.text());
  }
  const robots = await fetch(`${ORIGIN}/robots.txt`).then((r) => (r.ok ? r.text() : ''), () => '');
  if (!/^Sitemap: \S+\/sitemap-blog\.xml$/m.test(robots)) err('robots.txt', 'sitemap-blog.xml 줄 없음');
} else {
  for (const file of htmlFiles(ROOT).sort()) await checkPage('/' + relative(ROOT, file).replace(/index\.html$/, ''), readFileSync(file, 'utf8'));
}

// ── 페이지 사이 ────────────────────────────────────────────
const indexed = pages.filter((p) => !p.noindex);
// 제목·설명 중복: 서로 hreflang 대응인 페이지(같은 글의 ko·en)끼리는 고유명사 제목이 같을 수 있어 뺀다
const pairs = (p, q) => p.hreflang.some((h) => h.href === q.canonical);
for (const key of ['title', 'desc']) {
  for (let i = 0; i < indexed.length; i++) {
    for (let j = i + 1; j < indexed.length; j++) {
      const [p, q] = [indexed[i], indexed[j]];
      if (p[key] && p[key] === q[key] && !(key === 'title' && pairs(p, q))) err(`${p.path} · ${q.path}`, `${key === 'title' ? 'title' : 'description'}이 같다: ${p[key]}`);
    }
  }
}
// hreflang 양방향: A가 B를 가리키면 B도 A를 가리킨다
const byUrl = new Map(indexed.map((p) => [p.canonical, p]));
for (const p of indexed) {
  for (const h of p.hreflang) {
    if (h.lang === 'x-default') continue;
    const q = byUrl.get(h.href);
    if (!q && ORIGIN) continue; // 주소 모드는 블로그 sitemap만 받는다 — 밖의 대상은 건너뛴다
    if (!q) err(p.path, `hreflang ${h.lang} 대상이 색인 페이지가 아니다: ${h.href}`);
    else if (!q.hreflang.some((b) => b.href === p.canonical)) err(p.path, `hreflang이 한쪽으로만 간다: ${h.href}`);
  }
}

// ── 4. sitemap·robots·llms.txt ────────────────────────────
const sitemapFile = join(ROOT, 'sitemap.xml');
if (ORIGIN) {
  // 주소 모드: 블로그 sitemap의 주소 = 그 페이지 canonical
  for (const p of indexed) if (!sitemapLocs.includes(p.canonical)) err('sitemap-blog.xml', `canonical이 sitemap 주소와 다르다: ${p.canonical}`);
} else if (!existsSync(sitemapFile)) err('sitemap.xml', '없음');
else {
  const dates = sitemapDates();
  const locs = [];
  for (const [, entry] of readFileSync(sitemapFile, 'utf8').matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = decode(entry.match(/<loc>([^<]+)<\/loc>/)?.[1] ?? '');
    if (!loc) { err('sitemap.xml', 'loc 없음'); continue; }
    locs.push(loc);
    const page = byUrl.get(loc);
    if (!page) continue;
    const date = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    if (date !== dates[page.path]) err(loc, 'lastmod가 Git 변경일과 다르다');
    const links = entry.match(/<xhtml:link\b[^>]*>/g) ?? [];
    for (const { lang, href } of page.hreflang) {
      if (lang === 'x-default') continue;
      const matches = links.filter((link) => attr(link, 'hreflang') === lang);
      if (matches.length !== 1 || attr(matches[0], 'href') !== href) err(loc, 'sitemap 언어 링크 불일치: ' + lang);
    }
  }
  const canonicals = new Set(indexed.map((p) => p.canonical).filter(Boolean));
  for (const u of locs) if (!canonicals.has(u)) err('sitemap.xml', `색인 페이지가 아닌 주소(없는 페이지·noindex): ${u}`);
  for (const u of canonicals) if (!locs.includes(u)) err('sitemap.xml', `빠진 페이지: ${u}`);
}
const robotsFile = join(ROOT, 'robots.txt');
if (ORIGIN) {
  /* robots는 위에서 */
} else if (!existsSync(robotsFile)) err('robots.txt', '없음');
else {
  const robots = readFileSync(robotsFile, 'utf8');
  if (!/^Sitemap: https:\/\/\S+\/sitemap\.xml$/m.test(robots)) err('robots.txt', 'Sitemap 줄 없음');
  if (/^Disallow: \/\s*$/m.test(robots)) err('robots.txt', '사이트 전체를 막고 있다(Disallow: /)');
}
if (!ORIGIN && !existsSync(join(ROOT, 'llms.txt'))) warn('llms.txt', '없음');

// ── 결과 ──────────────────────────────────────────────────
console.log(`SEO 점검: 페이지 ${pages.length}(색인 ${indexed.length}) · 오류 ${errors.length} · 경고 ${warnings.length}`);
for (const e of errors) console.log(`  ✗ ${e}`);
for (const w of warnings) console.log(`  △ ${w}`);
process.exit(errors.length ? 1 : 0);
