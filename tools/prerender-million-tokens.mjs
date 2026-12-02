// Prerenders million-tokens/index.html (en) and million-tokens/zh/index.html (zh-CN): the default 1M state,
// the static table, the FAQ (+ FAQPage JSON-LD), "How we estimate", hreflang, and the whole zh <head>
// (the shared build fills only <slug>/index.html). Every number comes from million-tokens/convert.js, so the
// text without JS, the live page and the tests agree. Regions are <!--mt:name-->…<!--/mt:name-->.
// usage: node tools/prerender-million-tokens.mjs          rewrite both files
//        node tools/prerender-million-tokens.mjs --check  exit 1 if either file is out of date
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { ROOT, readPages, esc } from './lib.mjs'
import { ORIGIN, SITE_NAME } from './site.mjs'

const require = createRequire(import.meta.url)
const SLUG = 'million-tokens'
const DIR = join(ROOT, SLUG)

export function loadMT() {
  return require(join(DIR, 'convert.js'))
}

const URL_EN = `${ORIGIN}/${SLUG}/`
const URL_ZH = `${ORIGIN}/${SLUG}/zh/`

function hreflang() {
  return [
    `<link rel="alternate" hreflang="en" href="${URL_EN}" />`,
    `<link rel="alternate" hreflang="zh-CN" href="${URL_ZH}" />`,
    `<link rel="alternate" hreflang="x-default" href="${URL_EN}" />`,
  ].join('\n    ')
}

/** The zh page's meta, numbers from convert.js. */
export function zhMeta(MT, page = {}) {
  const z = MT.convert(MT.DEFAULT_N, 'zh')
  const e = MT.convert(MT.DEFAULT_N, 'en')
  return {
    title: `${page.title_zh || page.name} | ${SITE_NAME}`,
    ogTitle: page.title_zh || page.name,
    description:
      `100万 token 约 ${MT.fmt(z.chars.mid, 'zh')}个汉字（不同模型 ${MT.fmtRange(z.chars, 'zh')}），约 ${MT.fmt(z.pages.mid, 'zh')} 页、` +
      `${MT.fmt(z.hlm.mid, 'zh')} 部《红楼梦》、${MT.fmt(z.mb.mid, 'zh')} MB；英文约 ${MT.fmt(e.words.mid, 'zh')}个词。选一个 token 数，看它是多少字、多少页、几本书、多少行代码。`,
    keywords: ['100万token是多少字', '100万token相当于多少汉字', 'token换算汉字', '一个token多少字', 'token换算器', '上下文窗口1m是多少', '100万token是多少mb'],
  }
}

function zhHead(MT, page) {
  const m = zhMeta(MT, page)
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': 'https://integ.life/#org', name: 'Integ Life', url: 'https://integ.life/' },
      { '@type': 'WebSite', '@id': `${ORIGIN}/#site`, name: SITE_NAME, url: `${ORIGIN}/` },
      {
        '@type': 'WebApplication',
        '@id': `${URL_ZH}#main`,
        name: m.ogTitle,
        url: URL_ZH,
        description: m.description,
        keywords: m.keywords.join(', '),
        isPartOf: { '@id': `${ORIGIN}/#site` },
        inLanguage: 'zh-CN',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any (web browser)',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
        publisher: { '@id': 'https://integ.life/#org' },
      },
    ],
  }
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="keywords" content="${esc(m.keywords.join(', '))}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    `<link rel="canonical" href="${URL_ZH}" />`,
    hreflang(),
    `<link rel="sitemap" type="application/xml" href="/sitemap.xml" />`,
    // GA: same page name as the en page (title "Lab · Million Tokens"), its own path
    `<meta name="lab:slug" content="${SLUG}" />`,
    `<meta name="lab:name" content="${esc(page.name)}" />`,
    `<meta name="lab:path" content="/${SLUG}/zh/" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="zh_CN" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${esc(m.ogTitle)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${URL_ZH}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${esc(m.ogTitle)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<script type="application/ld+json">\n${JSON.stringify(ld, null, 2).replace(/</g, '\\u003c')}\n</script>`,
  ].join('\n    ')
}

function regions(MT, lang, page) {
  const basis = lang === 'zh' ? 'zh' : 'en'
  const n = MT.DEFAULT_N
  const r = {
    big: MT.fmtN(n),
    scene: MT.shelfHTML(n, basis, lang).html,
    headline: MT.esc(MT.headline(n, basis, lang)),
    joke: MT.esc(MT.joke(n, basis, lang)),
    cells: MT.cellsHTML(n, basis, lang),
    answer: MT.esc(MT.answer(lang)),
    table: MT.tableHTML(lang),
    prose: MT.proseHTML(lang),
    faq: MT.faqHTML(lang),
    faqld: MT.faqJSONLD(lang),
    method: MT.methodHTML(lang),
  }
  if (lang === 'zh') r.head = zhHead(MT, page)
  else r.hreflang = hreflang()
  return r
}

export function fill(html, r) {
  for (const [k, v] of Object.entries(r)) {
    const re = new RegExp(`(<!--mt:${k}-->)[\\s\\S]*?(<!--/mt:${k}-->)`)
    if (!re.test(html)) throw new Error(`region mt:${k} missing`)
    html = html.replace(re, (_, a, b) => a + v + b)
  }
  return html
}

/** { en: { file, now, want }, zh: { … } } */
export function render() {
  const MT = loadMT()
  const page = readPages().find((p) => p.slug === SLUG)
  if (!page) throw new Error(`${SLUG} is not in pages.json`)
  const out = {}
  for (const [lang, file] of [
    ['en', join(DIR, 'index.html')],
    ['zh', join(DIR, 'zh', 'index.html')],
  ]) {
    const now = readFileSync(file, 'utf8')
    out[lang] = { file, now, want: fill(now, regions(MT, lang, page)) }
  }
  return out
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = render()
  const check = process.argv.includes('--check')
  let stale = 0
  for (const { file, now, want } of Object.values(out)) {
    if (now === want) continue
    stale++
    if (check) console.error(`out of date: ${file} (run node tools/prerender-million-tokens.mjs)`)
    else writeFileSync(file, want)
  }
  if (check && stale) process.exit(1)
  console.log(check ? 'million-tokens prerender up to date' : `million-tokens prerendered (${stale} file(s) changed)`)
}
