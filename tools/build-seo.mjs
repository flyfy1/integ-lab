// Builds the site into dist/ (or $OUT): the hub, every published page with its generated head
// (title, description, canonical, OG, JSON-LD, the lab:* meta kit.js reads) and "next" links, the head of
// <slug>/<lang>/index.html when it has <!--lab:head--> (from title_<lang>, description_<lang>, keywords_<lang>),
// plus sitemap.xml, robots.txt, llms.txt, 404.html and the IndexNow key file. Every local script and stylesheet
// in the built HTML is referenced as <file>?v=<content hash>, so a new page never runs against a cached old kit.js
// (the plain /kit.js stays for old cached pages). Source of truth: pages.json (public fields only).
// usage: node tools/build-seo.mjs
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { ROOT, loadPages, esc, versionAssets } from './lib.mjs'
import { ORIGIN, SITE_NAME, HUB, LISTED, PUBLISHED, ELSEWHERE, SISTERS, LANGS, OG_LOCALE, UI_DIR } from './site.mjs'

const OUT = process.env.OUT ? resolve(process.env.OUT) : join(ROOT, 'dist')
const TODAY = new Date().toISOString().slice(0, 10)

const pages = loadPages()
const listed = pages.filter((p) => LISTED.includes(p.status))
const published = pages.filter((p) => PUBLISHED.includes(p.status))

const url = (p) => (p.slug === 'home' ? `${ORIGIN}/` : `${ORIGIN}/${p.slug}/`)
// IndexNow key: public by design (search engines fetch it from /<key>.txt to verify a ping)
const INDEXNOW_KEY = readFileSync(join(ROOT, 'indexnow.key'), 'utf8').trim()
const ld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2).replace(/</g, '\\u003c')}\n</script>`

const ORG = { '@type': 'Organization', '@id': 'https://integ.life/#org', name: 'Integ Life', url: 'https://integ.life/' }
const WEBSITE = { '@type': 'WebSite', '@id': `${ORIGIN}/#site`, name: SITE_NAME, url: `${ORIGIN}/`, publisher: { '@id': ORG['@id'] } }

/** `lang`: a LANGS folder for a language version (its fields come from title_<lang> etc.), or undefined for the page itself. */
function jsonld(p, lang) {
  if (p.slug === 'home') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        ORG,
        WEBSITE,
        {
          '@type': 'CollectionPage',
          '@id': `${ORIGIN}/#page`,
          name: HUB.title,
          description: HUB.description,
          url: `${ORIGIN}/`,
          isPartOf: { '@id': WEBSITE['@id'] },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: listed.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: url(x) })),
          },
        },
      ],
    }
  }
  const u = lang ? `${url(p)}${lang}/` : url(p)
  const base = lang
    ? { '@id': `${u}#main`, name: p[`title_${lang}`], url: u, description: p[`description_${lang}`], keywords: p[`keywords_${lang}`].join(', '), isPartOf: { '@id': WEBSITE['@id'] }, inLanguage: LANGS[lang] }
    : { '@id': `${u}#main`, name: p.name, url: u, description: p.description, keywords: p.keywords.join(', '), isPartOf: { '@id': WEBSITE['@id'] }, inLanguage: 'en' }
  let main
  if (p.type === 'essay') main = { '@type': 'Article', ...base, headline: p.name, author: { '@id': ORG['@id'] }, publisher: { '@id': ORG['@id'] } }
  else
    main = {
      '@type': p.type === 'tool' ? 'WebApplication' : ['VideoGame', 'WebApplication'],
      ...base,
      applicationCategory: p.type === 'tool' ? 'UtilitiesApplication' : 'GameApplication',
      operatingSystem: 'Any (web browser)',
      ...(p.type === 'tool' ? {} : { gamePlatform: ['Web browser', 'Mobile web browser'], genre: [p.type === 'puzzle' ? 'Puzzle' : 'Toy', 'Casual'] }),
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
      publisher: { '@id': ORG['@id'] },
    }
  return { '@context': 'https://schema.org', '@graph': [ORG, WEBSITE, main] }
}

/** The generated head of a page (dir: its source folder), or of its language version `lang` (dir: <slug>/<lang>/). */
function head(p, dir, lang) {
  const isHub = p.slug === 'home'
  const u = lang ? `${url(p)}${lang}/` : url(p)
  const name = lang ? p[`title_${lang}`] : isHub ? SITE_NAME : p.title || p.name
  const title = isHub ? HUB.title : `${name} | ${SITE_NAME}`
  const description = lang ? p[`description_${lang}`] : p.description
  const keywords = lang ? p[`keywords_${lang}`] : p.keywords
  // share image: <dir>/og.png (1200x630, made by tools/og.mjs), else the page's own og.png (for a language
  // version), else the hub's, so every page always has a large preview
  const og = existsSync(join(dir, 'og.png'))
    ? `${u}og.png`
    : lang && existsSync(join(ROOT, p.slug, 'og.png'))
      ? `${url(p)}og.png`
      : existsSync(join(ROOT, 'og.png'))
        ? `${ORIGIN}/og.png`
        : ''
  const noindex = !isHub && !LISTED.includes(p.status)
  // a language version: hreflang alternates for all versions of the page (the en page writes its own)
  const alternates = lang
    ? [['en', url(p)], ...Object.keys(LANGS).filter((l) => existsSync(join(ROOT, p.slug, l, 'index.html'))).map((l) => [LANGS[l], `${url(p)}${l}/`]), ['x-default', url(p)]]
    : []
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="keywords" content="${esc(keywords.join(', '))}" />`,
    `<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
    `<link rel="canonical" href="${u}" />`,
    ...alternates.map(([h, href]) => `<link rel="alternate" hreflang="${h}" href="${href}" />`),
    `<link rel="sitemap" type="application/xml" href="/sitemap.xml" />`,
    // GA: a language version keeps the page's name (title "Lab · <name>") with its own path
    `<meta name="lab:slug" content="${esc(p.slug)}" />`,
    `<meta name="lab:name" content="${esc(p.name)}" />`,
    `<meta name="lab:path" content="${isHub ? '/' : `/${p.slug}/${lang ? `${lang}/` : ''}`}" />`,
    `<meta property="og:type" content="${p.type === 'essay' ? 'article' : 'website'}" />`,
    ...(lang ? [`<meta property="og:locale" content="${OG_LOCALE[lang]}" />`] : []),
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${esc(name)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${u}" />`,
    ...(og
      ? [
          `<meta property="og:image" content="${og}" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
          `<meta property="og:image:alt" content="${esc(name)}" />`,
          `<meta name="twitter:image" content="${og}" />`,
        ]
      : []),
    `<meta name="twitter:card" content="${og ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${esc(name)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    ld(jsonld(p, lang)),
  ].join('\n    ')
}

function card(href, portal, pos, name, line) {
  return `<li><a href="${esc(href)}" data-portal="${esc(portal)}" data-pos="${pos}"><b>${esc(name)}</b><span>${esc(line)}</span></a></li>`
}

/** Two "next" links: other listed lab pages in pages.json order (the private catalog orders it by scorecard), then older sites. */
function next(p) {
  const picks = listed.filter((x) => x.slug !== p.slug).map((x) => ({ href: `/${x.slug}/`, portal: x.slug, name: x.name, line: x.description }))
  const n = [...p.slug].reduce((a, c) => a + c.charCodeAt(0), 0)
  const rest = ELSEWHERE.map((_, i) => ELSEWHERE[(i + n) % ELSEWHERE.length]).map((x) => ({ href: x.url, portal: x.portal, name: x.name, line: x.line }))
  const two = [...picks, ...rest].slice(0, 2)
  return `<ul class="cards lab-next">\n${two.map((x, i) => '          ' + card(x.href, x.portal, i + 1, x.name, x.line)).join('\n')}\n        </ul>`
}

function fill(html, marks) {
  for (const [k, v] of Object.entries(marks)) {
    if (!html.includes(k)) throw new Error(`marker ${k} missing`)
    html = html.replace(k, () => v)
  }
  return html
}

function copyDir(src, dst) {
  mkdirSync(dst, { recursive: true })
  for (const f of readdirSync(src)) {
    if (f.startsWith('.')) continue
    const s = join(src, f)
    if (statSync(s).isDirectory()) copyDir(s, join(dst, f))
    else copyFileSync(s, join(dst, f))
  }
}

mkdirSync(OUT, { recursive: true })

// hub
const hubList = listed.length
  ? `<ul class="cards">\n${listed.map((p) => '        ' + card(`/${p.slug}/`, p.slug, 0, p.name, p.description)).join('\n')}\n      </ul>`
  : `<p class="soon">Coming soon. The first pages are being made; in the meantime, try the toys below.</p>`
const hubElse = `<ul class="cards">\n${ELSEWHERE.map((x) => '        ' + card(x.url, x.portal, 0, x.name, x.line)).join('\n')}\n      </ul>`
const hub = { ...HUB, status: 'live', type: 'hub' }
writeFileSync(join(OUT, 'index.html'), fill(readFileSync(join(ROOT, 'index.html'), 'utf8'), { '<!--lab:head-->': head(hub, ROOT), '<!--lab:list-->': hubList, '<!--lab:elsewhere-->': hubElse }))

// pages
for (const p of published) {
  const src = join(ROOT, p.slug)
  const dst = join(OUT, p.slug)
  copyDir(src, dst)
  const html = readFileSync(join(src, 'index.html'), 'utf8')
  writeFileSync(join(dst, 'index.html'), fill(html, { '<!--lab:head-->': head(p, src), '<!--lab:next-->': next(p) }))
  // language versions that ask for a generated head
  for (const l of Object.keys(LANGS)) {
    const lf = join(src, l, 'index.html')
    if (!existsSync(lf)) continue
    const lh = readFileSync(lf, 'utf8')
    if (lh.includes('<!--lab:head-->')) writeFileSync(join(dst, l, 'index.html'), fill(lh, { '<!--lab:head-->': head(p, join(src, l), l) }))
  }
}

// shared files
for (const f of ['kit.js', 'integ-gtm.js', 'family-bar.js', 'favicon.svg', 'og.png', 'CNAME']) if (existsSync(join(ROOT, f))) copyFileSync(join(ROOT, f), join(OUT, f))
copyDir(join(ROOT, 'vendor', UI_DIR), join(OUT, 'vendor', UI_DIR))
writeFileSync(join(OUT, '.nojekyll'), '')
writeFileSync(join(OUT, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY)
// which commit is live (tools/indexnow.mjs waits for it before pinging)
writeFileSync(join(OUT, 'build.txt'), `${process.env.GITHUB_SHA || 'local'}\n`)

writeFileSync(
  join(OUT, '404.html'),
  `<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="robots" content="noindex" />
<title>Not found | ${SITE_NAME}</title><link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b12;color:#eceaf4;font:16px/1.5 system-ui,sans-serif}a{color:#c9bcff}</style></head>
<body><p>This page is not here. <a href="/">See what is in the lab</a>.</p></body></html>
`,
)

// language versions: <slug>/<lang>/index.html of listed pages (the page writes its own head there)
const langsOf = (p) => Object.keys(LANGS).filter((l) => existsSync(join(ROOT, p.slug, l, 'index.html')))

// sitemap, with hreflang alternates for pages that have language versions
const sm = [{ loc: `${ORIGIN}/`, alt: [] }]
for (const p of listed) {
  const ls = langsOf(p)
  const alt = ls.length ? [['en', url(p)], ...ls.map((l) => [LANGS[l], `${url(p)}${l}/`]), ['x-default', url(p)]] : []
  sm.push({ loc: url(p), alt }, ...ls.map((l) => ({ loc: `${url(p)}${l}/`, alt })))
}
const altXml = (alt) => alt.map(([h, u]) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${u}" />`).join('')
writeFileSync(
  join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sm.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${TODAY}</lastmod>${altXml(u.alt)}</url>`).join('\n')}
</urlset>
`,
)

// robots: everyone welcome, AI crawlers included (named so a stricter default elsewhere cannot catch them)
const BOTS = [
  'Googlebot', 'Bingbot', 'Baiduspider', 'YandexBot', 'DuckDuckBot', 'Applebot', 'Applebot-Extended', 'Google-Extended',
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai',
  'PerplexityBot', 'Perplexity-User', 'CCBot', 'Bytespider', 'Amazonbot', 'meta-externalagent', 'cohere-ai', 'MistralAI-User',
]
writeFileSync(
  join(OUT, 'robots.txt'),
  `# ${ORIGIN.slice(8)}: all crawlers welcome, AI crawlers included
User-agent: *
Allow: /

${BOTS.map((b) => `User-agent: ${b}`).join('\n')}
Allow: /

Sitemap: ${ORIGIN}/sitemap.xml
`,
)

// llms.txt
writeFileSync(
  join(OUT, 'llms.txt'),
  `# ${SITE_NAME}

> ${HUB.description}

${SITE_NAME} (${ORIGIN}/) is made by Integ Life (https://integ.life/). Every page is a free, static web page: no sign-up, no download, no ads. Pages work with a mouse or a touchscreen on phones, tablets and computers.

## Pages

${listed.length ? listed.map((p) => [`- [${p.name}](${url(p)}): ${p.description}`, ...langsOf(p).map((l) => `  - ${LANGS[l]}: [${p[`title_${l}`] || p.name}](${url(p)}${l}/)`)].join('\n')).join('\n') : '- No pages are live yet. The first ones are being made.'}

## Elsewhere at Integ Life

${ELSEWHERE.map((x) => `- [${x.name}](${x.url}): ${x.line}`).join('\n')}
`,
)

// "More from Integ Life": a small row of links to sister sites, added to the footer of every page (hub, pages,
// language versions; not 404). Clicks send portal_go like the other cross-links (kit.js).
const SISTER_CSS = `<style>.lab-sister{display:flex;flex-wrap:wrap;align-items:center;margin:.75rem 0 0;font-size:.85rem;opacity:.8}.lab-sister span{flex-basis:100%}.lab-sister a{display:inline-flex;align-items:center;min-height:44px;padding:0 .75rem 0 0;color:inherit}</style>`
function sister(html) {
  const zh = /<html[^>]*\slang="zh/i.test(html)
  const links = SISTERS.map((s) => `<a href="${zh && s.zh ? s.zh : s.url}" data-portal="${s.portal}" data-pos="0">${zh ? s.name_zh : s.name}</a>`).join(' ')
  const row = `<nav class="lab-sister" aria-label="${zh ? 'Integ Life 的其他网站' : 'More from Integ Life'}"><span>${zh ? 'Integ Life 的其他网站' : 'More from Integ Life'}</span>${links}</nav>`
  const at = html.lastIndexOf('</footer>') >= 0 ? html.lastIndexOf('</footer>') : html.lastIndexOf('</main>')
  if (at < 0 || html.includes('class="lab-sister"')) return html
  return (html.slice(0, at) + row + '\n      ' + html.slice(at)).replace('</head>', () => `  ${SISTER_CSS}\n  </head>`)
}

// The Integ Life family bar (@integ-life/ui, vendored in vendor/<UI_DIR>/) at the top of every page (hub, pages,
// language versions; not 404): the bar's stylesheet goes right after <meta charset> (so the page's own :root rules,
// color-scheme included, come later and win), the element is the first thing in <body>, and /family-bar.js (module)
// renders it and fills in the language versions. Until it renders, the element holds the bar's height (no jump).
function familyBar(html) {
  if (html.includes('<integ-family-bar')) return html
  const lang = (html.match(/<html[^>]*\slang="([^"]+)"/i) || [])[1] || 'en'
  const css = `<link rel="stylesheet" href="/vendor/${UI_DIR}/styles.css" />\n    <style>integ-family-bar:empty{display:block;height:var(--integ-familybar-height)}</style>`
  const el = `<integ-family-bar product="lab" locale="${esc(lang)}" home-href="/" appearance="none"></integ-family-bar>`
  const js = `<script type="module" src="/family-bar.js"></script>`
  const charset = html.match(/<meta charset[^>]*>/i)
  if (!charset || !/<body[^>]*>/i.test(html)) throw new Error('family bar: page has no <meta charset> or <body>')
  return html
    .replace(charset[0], () => `${charset[0]}\n    ${css}`)
    .replace(/<body[^>]*>/i, (b) => `${b}\n    ${el}`)
    .replace('</body>', () => `  ${js}\n  </body>`)
}

// cache-busting: every local script and stylesheet in the built HTML gets ?v=<content hash>
const htmls = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? htmls(join(d, f)) : f.endsWith('.html') ? [join(d, f)] : []))
for (const f of htmls(OUT)) {
  let html = readFileSync(f, 'utf8')
  if (f !== join(OUT, '404.html')) {
    const s = familyBar(sister(html))
    if (s !== html) writeFileSync(f, (html = s))
  }
  const v = versionAssets(html, f, OUT)
  if (v !== html) writeFileSync(f, v)
}

console.log(`built ${OUT}: hub + ${published.length} page(s) (${listed.length} listed)`)
