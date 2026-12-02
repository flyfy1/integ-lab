// Prerenders acre-size/index.html (en, 1 acre) and acre-size/zh/index.html (zh-CN, 1 亩): the default state
// (big line, both scene layouts, comparisons, walk, cells, joke), the one-line answer, the static table, the
// prose, the FAQ (+ FAQPage JSON-LD) and the en hreflang. Every number comes from acre-size/area.js, so the text
// without JS, the live page and the tests agree. Regions are <!--as:name-->…<!--/as:name-->. pages.json is
// written by hand; test/acre-size.test.mjs checks its numbers.
// usage: node tools/prerender-acre-size.mjs          rewrite the two pages
//        node tools/prerender-acre-size.mjs --check  exit 1 if either is out of date
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { ROOT } from './lib.mjs'
import { ORIGIN } from './site.mjs'

const require = createRequire(import.meta.url)
const SLUG = 'acre-size'
const DIR = join(ROOT, SLUG)
export const loadArea = () => require(join(DIR, 'area.js'))

const URL_EN = `${ORIGIN}/${SLUG}/`
const URL_ZH = `${ORIGIN}/${SLUG}/zh/`

function hreflang() {
  return [
    `<link rel="alternate" hreflang="en" href="${URL_EN}" />`,
    `<link rel="alternate" hreflang="zh-CN" href="${URL_ZH}" />`,
    `<link rel="alternate" hreflang="x-default" href="${URL_EN}" />`,
  ].join('\n    ')
}

export function defaultState(AR, lang) {
  const d = AR.DEFAULT[lang]
  const A = AR.area(d.v, d.u)
  return { ...d, A }
}

function regions(AR, lang) {
  const { v, u, A } = defaultState(AR, lang)
  const k = AR.primary(A, lang)
  const n = AR.scene(A, { lang, narrow: true, id: 'n', label: AR.amount(v, u, lang) })
  const w = AR.scene(A, { lang, narrow: false, id: 'w', label: AR.amount(v, u, lang) })
  const r = {
    big: AR.esc(AR.bigLine(v, u, lang)),
    scene: `<div class="sv n">${n.svg}</div><div class="sv w">${w.svg}</div>`,
    comps: AR.comparisons(A, lang).map((c) => `<li>${AR.esc(c.text)}</li>`).join(''),
    walk: AR.esc(AR.walkLine(A, k, null, lang)),
    cells: AR.cellsHTML(v, u, lang),
    joke: AR.joke(v, u, lang, null).map((t) => `<span>${AR.esc(t)}</span>`).join(' '),
    park: AR.esc(AR.parkLine(A, lang)),
    answer: AR.esc(AR.answer(lang)),
    table: AR.tableHTML(lang),
    prose: AR.proseHTML(lang),
    faq: AR.faqHTML(lang),
    faqld: AR.faqJSONLD(lang),
  }
  if (lang === 'en') r.hreflang = hreflang()
  return r
}

export function fill(html, r) {
  for (const [k, v] of Object.entries(r)) {
    const re = new RegExp(`(<!--as:${k}-->)[\\s\\S]*?(<!--/as:${k}-->)`)
    if (!re.test(html)) throw new Error(`region as:${k} missing`)
    html = html.replace(re, (_, a, b) => a + v + b)
  }
  return html
}

/** { en: { file, now, want }, zh: { … } } */
export function render() {
  const AR = loadArea()
  const out = {}
  for (const [lang, file] of [
    ['en', join(DIR, 'index.html')],
    ['zh', join(DIR, 'zh', 'index.html')],
  ]) {
    const now = readFileSync(file, 'utf8')
    out[lang] = { file, now, want: fill(now, regions(AR, lang)) }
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
    if (check) console.error(`out of date: ${file} (run node tools/prerender-acre-size.mjs)`)
    else writeFileSync(file, want)
  }
  if (check && stale) process.exit(1)
  console.log(check ? 'acre-size prerender up to date' : `acre-size prerendered (${stale} file(s) changed)`)
}
