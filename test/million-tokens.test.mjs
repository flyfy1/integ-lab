// million-tokens: conversions, formatting, buckets, parsing, and that the prerendered HTML is current.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { render } from '../tools/prerender-million-tokens.mjs'

const require = createRequire(import.meta.url)
const MT = require('../million-tokens/convert.js')
const pages = JSON.parse(readFileSync(new URL('../pages.json', import.meta.url), 'utf8'))

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≈ ${b}`)

test('spec acceptance figures for the default 1M', () => {
  const e = MT.convert(1e6, 'en')
  near(e.words.mid, 750000)
  near(e.pages.mid, 1500)
  assert.equal(MT.fmt(e.kjv.mid), '0.96')
  assert.equal(MT.fmt(e.mb.mid), '4')
  const z = MT.convert(1e6, 'zh')
  near(z.chars.mid, 1e6)
  near(z.chars.lo, 500000)
  near(z.chars.hi, 2000000)
  near(z.pages.mid, 1250)
  assert.equal(MT.fmt(z.pages.mid), '1,250')
  assert.equal(MT.fmt(z.hlm.mid), '1.4')
  assert.equal(MT.fmt(z.mb.mid), '3')
  const k = MT.convert(1e6, 'code')
  near(k.lines.mid, 100000)
  const e200 = MT.convert(200000, 'en')
  near(e200.words.mid, 150000)
  near(e200.pages.mid, 300)
  assert.equal(MT.fmt(e200.novels.mid), '1.7')
})

test('ranges bracket the estimate and scale linearly', () => {
  for (const b of MT.BASES)
    for (const n of [100, 1000, 8000, 123456, 1e6, 1e8]) {
      const c = MT.convert(n, b)
      for (const k of ['words', 'chars', 'pages', 'novels', 'kjv', 'hlm', 'lines', 'mb']) {
        if (!c[k]) continue
        assert.ok(c[k].lo <= c[k].mid && c[k].mid <= c[k].hi, `${b} ${n} ${k}`)
      }
      const c2 = MT.convert(n * 2, b)
      near(c2.mb.mid, c.mb.mid * 2)
    }
})

test('cells that do not apply to a basis are greyed', () => {
  const na = (b) => MT.cells(1e6, b, 'en').filter((c) => c.na).map((c) => c.key)
  assert.deepEqual(na('en'), ['chars', 'lines'])
  assert.deepEqual(na('zh'), ['words', 'lines'])
  assert.deepEqual(na('code'), ['words', 'chars', 'pages', 'books'])
  for (const b of MT.BASES) for (const c of MT.cells(1e6, b, 'en')) if (!c.na) assert.match(c.value, /^about /)
  for (const b of MT.BASES) for (const c of MT.cells(1e6, b, 'zh')) if (!c.na) assert.match(c.value, /^约 /)
})

test('formatting: 2-3 significant figures, 万/亿 in Chinese', () => {
  assert.equal(MT.fmt(750000), '750,000')
  assert.equal(MT.fmt(750000, 'zh'), '75 万')
  assert.equal(MT.fmt(1e6, 'zh'), '100 万')
  assert.equal(MT.fmt(75e6, 'zh'), '7,500 万')
  assert.equal(MT.fmt(1.5e8, 'zh'), '1.5 亿')
  assert.equal(MT.fmt(1250), '1,250')
  assert.equal(MT.fmt(0.958), '0.96')
  assert.equal(MT.fmt(12), '12')
  assert.equal(MT.fmt(0.004), '<0.01')
  assert.equal(MT.fmtN(1000000), '1,000,000')
  assert.equal(MT.fmtRange({ lo: 600000, hi: 800000 }), '600,000–800,000')
  assert.equal(MT.zn(750000, '词'), '75 万词')
  assert.equal(MT.zn(1500, '页'), '1,500 页')
})

test('headlines and jokes come from the numbers', () => {
  assert.equal(MT.headline(1e6, 'en', 'en'), 'About one King James Bible.')
  assert.equal(MT.headline(1e6, 'zh', 'zh'), '约 1.4 部《红楼梦》。')
  assert.equal(MT.headline(200000, 'en', 'en'), 'About 1.7 novels.')
  assert.equal(MT.headline(8000, 'en', 'en'), 'About 12 pages.')
  assert.equal(MT.headline(1e8, 'en', 'en'), 'About 96 King James Bibles.')
  assert.equal(MT.headline(1e6, 'code', 'en'), 'About 100,000 lines of code.')
  assert.match(MT.headline(100, 'en', 'en'), /^Less than a page/)
  assert.equal(MT.joke(1e6, 'en', 'en'), 'The model reads it faster than you found this page.')
  assert.equal(MT.joke(1e6, 'zh', 'zh'), '搜索框里真有人问：100万token一天就用完了。')
  assert.equal(MT.joke(8000, 'en', 'en'), 'Your “quick question”, plus the file you pasted.')
  assert.equal(MT.joke(200000, 'en', 'en'), 'Around here, many chats say the context is full.')
  assert.equal(MT.joke(1e8, 'en', 'en'), "Somebody's monthly bill.")
  assert.equal(MT.joke(32000, 'en', 'en'), '')
  // the default Bible label must follow the constant, not be hand-written
  const C = MT.C
  const save = C.kjvWords
  C.kjvWords = save / 3
  try {
    assert.equal(MT.headline(1e6, 'en', 'en'), 'About 2.9 King James Bibles.')
  } finally {
    C.kjvWords = save
  }
})

test('buckets (GA enum) and slider', () => {
  const b = (n) => MT.bucket(n)
  assert.deepEqual([1, 999, 1000, 7999, 8000, 32000, 128000, 199999, 200000, 1e6, 1999999, 2e6, 1e9].map(b), [
    'lt1k', 'lt1k', '1k', '1k', '8k', '32k', '128k', '128k', '200k', '1m', '1m', 'gt1m', 'gt1m',
  ])
  for (const n of [100, 1e6, 1e8]) assert.ok(Math.abs(MT.fromSlider(MT.toSlider(n)) - n) / n < 0.03)
  assert.equal(MT.fromSlider(0), 100)
  assert.equal(MT.fromSlider(1000), 1e8)
  for (const k of MT.BUCKETS) assert.match(k, /^[a-z0-9_-]{1,40}$/)
})

test('parseN accepts digits only, 1..1e9; parseBasis takes the three bases', () => {
  assert.equal(MT.parseN('1000000'), 1e6)
  assert.equal(MT.parseN(' 200000 '), 200000)
  for (const bad of ['', '0', '-5', '1e6', '1,000', 'abc', '12.5', '10000000000', '<script>', null, undefined, {}]) assert.equal(MT.parseN(bad), null, String(bad))
  assert.equal(MT.parseBasis('code'), 'code')
  assert.equal(MT.parseBasis('fr'), null)
})

test('receipt never carries a price; cost is plain arithmetic', () => {
  const lines = MT.receiptLines(1e6, 'en', 'en')
  assert.equal(lines[0], 'TOKEN RECEIPT')
  assert.equal(lines.at(-1), 'estimates, not a tokenizer')
  assert.ok(!lines.join(' ').match(/\$|price|cost/i))
  near(MT.cost(200000, 3), 0.6)
})

test('the prerendered HTML is up to date with convert.js', () => {
  for (const [lang, r] of Object.entries(render())) assert.ok(r.now === r.want, `${lang}: run node tools/prerender-million-tokens.mjs`)
})

test('static text: answer, table, FAQ and JSON-LD are in the HTML; no model names or prices', () => {
  const { en, zh } = render()
  for (const html of [en.now, zh.now]) {
    assert.match(html, /<table class="conv">/)
    const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
    assert.ok(lds.some((o) => o['@type'] === 'FAQPage' && o.mainEntity.length === 5))
    assert.ok(!/\b(gpt|claude|gemini|llama|qwen|deepseek|kimi|openai|anthropic)\b/i.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'no model or vendor names in page text')
    assert.ok(!/\$\s?\d/.test(html), 'no prices')
  }
  assert.ok(en.now.includes(MT.esc(MT.answer('en'))))
  assert.ok(en.now.includes('hreflang="zh-CN"'))
  // the zh head (hreflang, lab:name, …) comes from the shared build: test/build.test.mjs
  assert.ok(zh.now.includes('<!--lab:head-->'))
})

test('pages.json description quotes the computed numbers', () => {
  const p = pages.find((x) => x.slug === 'million-tokens')
  const e = MT.convert(1e6, 'en')
  const z = MT.convert(1e6, 'zh')
  for (const s of [MT.fmt(e.words.mid), MT.fmtRange(e.words), MT.fmt(e.pages.mid), MT.fmt(z.chars.mid)]) assert.ok(p.description.includes(s), s)
})
