// acre-size: exact conversions, the spec's acceptance numbers, references for every size, shape rule, parsing,
// GA buckets, and that the prerendered HTML is current.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { render } from '../tools/prerender-acre-size.mjs'

const require = createRequire(import.meta.url)
const AR = require('../acre-size/area.js')
const pages = JSON.parse(readFileSync(new URL('../pages.json', import.meta.url), 'utf8'))
const { U } = AR

test('exact unit conversions: 1 acre is 43,560 sq ft, not 43,562', () => {
  assert.equal(AR.fmtUnit(AR.conv(1, 'acre', 'sqft'), 'sqft'), '43,560')
  assert.equal(Math.round(AR.conv(1, 'acre', 'sqft') * 1e6) / 1e6, 43560)
  assert.ok(Math.abs(U.acre - 4046.8564224) < 1e-9)
  assert.equal(AR.conv(1, 'ha', 'mu'), 15)
  assert.equal(AR.fmtUnit(AR.conv(1, 'ha', 'mu'), 'mu'), '15')
  assert.equal(AR.fmtUnit(AR.conv(0.25, 'acre', 'sqft'), 'sqft'), '10,890')
})

test('spec acceptance: 1 acre', () => {
  const A = U.acre
  assert.equal(AR.fmtUnit(A, 'm2'), '4,046.86')
  assert.equal(AR.fmtUnit(AR.conv(1, 'acre', 'ha'), 'ha'), '0.4047')
  assert.equal(AR.fmtUnit(AR.conv(1, 'acre', 'mu'), 'mu'), '6.07')
  assert.equal(AR.fmtLen(Math.sqrt(A), 'en'), '208.7 ft')
  assert.equal(AR.fmtUnit(Math.sqrt(A), 'm2'), '63.61')
  assert.equal(AR.fmtCount(AR.count(A, 'football')), '0.76')
  assert.equal(AR.fmtCount(AR.count(A, 'soccer')), '0.57')
  assert.equal(AR.fmtCount(AR.count(A, 'basketball')), '9.6')
  assert.equal(AR.fmtCount(AR.count(A, 'tennis')), '16') // spec: 15.5; one rounding rule (2 significant figures)
  assert.equal(Math.round(4 * Math.sqrt(A)), 254)
  assert.equal(AR.primary(A, 'en'), 'football')
  assert.deepEqual(AR.comparisons(A, 'en').map((c) => c.text), ['≈ 0.76 American football fields (with end zones)', '≈ 0.57 soccer fields (standard 105 × 68 m)'])
  assert.equal(AR.walkLine(A, 'football', null, 'en'), 'Walk around it at a normal pace: about 3 min 2 s')
  assert.equal(AR.bigLine(1, 'acre', 'en'), '1 acre =')
})

test('spec acceptance: 1 亩, 一亩三分地, 1 分', () => {
  const M = U.mu
  assert.equal(AR.fmtUnit(M, 'm2'), '666.67')
  assert.equal(AR.fmtUnit(AR.conv(1, 'mu', 'acre'), 'acre'), '0.1647')
  assert.equal(AR.fmtUnit(AR.conv(1, 'mu', 'sqft'), 'sqft'), '7,176')
  assert.equal(AR.fmtLen(Math.sqrt(M), 'zh'), '25.82 米')
  assert.equal(AR.fmtCount(AR.count(M, 'basketball')), '1.6')
  assert.equal(AR.primary(M, 'zh'), 'basketball')
  const d = AR.plotDims(M, 'basketball', null)
  assert.equal(d[0], 28)
  assert.equal(d[1].toFixed(1), '23.8')
  assert.equal(AR.walkLine(M, 'basketball', null, 'zh'), '普通步速走一圈：约 74 秒')
  const M13 = 1.3 * M
  assert.equal(AR.fmtUnit(M13, 'm2'), '866.67')
  assert.equal(AR.fmtLen(Math.sqrt(M13), 'zh'), '29.44 米')
  assert.equal(AR.fmtCount(AR.count(M13, 'basketball')), '2.1')
  assert.deepEqual(AR.joke(1.3, 'mu', 'zh', null), ['你的一亩三分地，真画出来是 2.1 个篮球场。', '比想象的大吧。'])
  assert.equal(AR.fmtUnit(0.1 * M, 'm2'), '66.67')
  assert.equal(AR.fmtCount(AR.count(0.1 * M, 'parkingzh')), '5.2') // JGJ 100 stall 2.4 × 5.3 m (spec assumed 2.5 m: 5)
  assert.equal(AR.bigLine(1, 'mu', 'zh'), '1 亩 =')
})

test('spec acceptance: 1 hectare, ¼ acre, 100 acres', () => {
  const H = 1e4
  assert.equal(AR.fmtUnit(AR.conv(1, 'ha', 'acre'), 'acre'), '2.471')
  assert.equal(AR.fmtCount(AR.count(H, 'soccer')), '1.4')
  assert.equal(AR.fmtCount(AR.count(H, 'basketball')), '24')
  assert.equal(AR.walkLine(H, 'soccer', 'square', 'zh'), '普通步速走一圈：约 4 分 46 秒')
  const Q = 0.25 * U.acre
  assert.equal(AR.fmtUnit(Q, 'm2'), '1,011.71')
  assert.equal(AR.fmtLen(Math.sqrt(Q), 'en'), '104.4 ft')
  const C = 100 * U.acre
  assert.equal(AR.fmtUnit(AR.conv(100, 'acre', 'ha'), 'ha'), '40.47')
  assert.equal(AR.fmtUnit(AR.conv(100, 'acre', 'mu'), 'mu'), '607')
  assert.equal(AR.fmtLen(Math.sqrt(C), 'zh'), '636.1 米')
  assert.equal(AR.walkLine(C, 'football', null, 'en'), 'Walk around it at a normal pace: about 30 min')
  assert.equal(AR.fmtCount(AR.count(C, 'football')), '76')
  assert.equal(AR.fmtCount(AR.count(C, 'soccer')), '57')
  assert.equal(AR.parkLine(C, 'en'), 'Central Park is 843 acres. You are at 12% of one.')
  assert.equal(AR.parkLine(49 * U.acre, 'en'), '')
})

test('every preset and both slider ends have at least one reference; comparisons come from the numbers', () => {
  for (const lang of ['en', 'zh']) {
    const areas = AR.PRESETS[lang].map((p) => AR.area(p.v, p.u)).concat([AR.MIN, AR.MAX, AR.fromSlider(0), AR.fromSlider(1000)])
    for (let x = 0; x <= 1000; x += 5) areas.push(AR.fromSlider(x))
    for (const A of areas) {
      const k = AR.primary(A, lang)
      assert.ok(k, `${lang} ${A}`)
      const cs = AR.comparisons(A, lang)
      assert.ok(cs.length >= 1 && cs.length <= 2)
      for (const c of cs) assert.ok(c.text.includes(AR.fmtCount(AR.count(A, c.key))))
    }
  }
})

test('shape rule: 1+ copies that fit along the long side → same-length rectangle; else square; the toggle wins', () => {
  for (const lang of ['en', 'zh'])
    for (let x = 0; x <= 1000; x += 7) {
      const A = AR.fromSlider(x)
      const k = AR.primary(A, lang)
      const R = AR.REFS[k]
      const c = A / AR.refArea(k)
      const [w, h] = AR.plotDims(A, k, null)
      assert.ok(Math.abs(w * h - A) < 1e-6 * A)
      if (c >= 1 && A <= R.L * R.L) assert.equal(w, R.L)
      else assert.ok(Math.abs(w - h) < 1e-9 * w)
    }
  const [w, h] = AR.plotDims(U.acre, 'football', 'field')
  assert.ok(Math.abs(w / h - 2.25) < 1e-9 && Math.abs(w * h - U.acre) < 1e-6)
  const [s1, s2] = AR.plotDims(U.mu, 'basketball', 'square')
  assert.ok(Math.abs(s1 - s2) < 1e-12)
})

test('scene: pixel areas keep the true ratio; fewer than 1 copy sits beside, never inside', () => {
  for (const lang of ['en', 'zh'])
    for (const narrow of [true, false])
      for (const p of AR.PRESETS[lang]) {
        const A = AR.area(p.v, p.u)
        const sc = AR.scene(A, { lang, narrow })
        if (sc.mode === 'side') {
          assert.ok(sc.count < 1)
          const ratio = (sc.plot[0] * sc.plot[1]) / (sc.ref[0] * sc.ref[1])
          assert.ok(Math.abs(ratio / sc.count - 1) < 0.001, `${lang} ${p.label}`)
        } else assert.ok(sc.count >= 1)
        const W = narrow ? 360 : 640
        assert.ok(Math.max(sc.plot[0], sc.ref ? sc.ref[0] : 0) <= 0.8 * W + 0.01)
      }
})

test('parseV: digits, ≤4 decimals, 50 m² .. 1,000 ha; parseUnit: the five units', () => {
  assert.equal(AR.parseV('1', 'acre'), 1)
  assert.equal(AR.parseV('1.3', 'mu'), 1.3)
  assert.equal(AR.parseV('50', 'm2'), 50)
  assert.equal(AR.parseV('1000', 'ha'), 1000)
  for (const [v, u] of [['49', 'm2'], ['1001', 'ha'], ['1e3', 'acre'], ['-1', 'acre'], ['1.23456', 'acre'], ['abc', 'acre'], ['<b>', 'mu'], ['', 'acre'], ['1', 'km2'], [null, 'acre']])
    assert.equal(AR.parseV(v, u), null, `${v} ${u}`)
  assert.equal(AR.parseUnit('sqft'), 'sqft')
  assert.equal(AR.parseUnit('furlong'), null)
})

test('GA buckets and slider', () => {
  assert.deepEqual([50, 499, 500, 999, 1000, 4999, 5000, 9999, 1e4, 99999, 1e5, 1e6, 1e7].map(AR.bucket), [
    'lt500', 'lt500', 'lt1k', 'lt1k', 'lt5k', 'lt5k', 'lt1ha', 'lt1ha', 'lt10ha', 'lt10ha', 'lt100ha', 'gte100ha', 'gte100ha',
  ])
  for (const b of AR.BUCKETS) assert.match(b, /^[a-z0-9_-]{1,40}$/)
  assert.ok(Math.abs(AR.fromSlider(0) - 50) < 1e-9)
  assert.ok(Math.abs(AR.fromSlider(1000) - 1e7) < 1e-3)
  for (const u of AR.UNITS)
    for (const x of [0, 1, 500, 999, 1000]) {
      const v = AR.sliderValue(x, u)
      assert.notEqual(AR.parseV(String(v), u), null, `${u} ${x} → ${v}`)
    }
})

test('the prerendered HTML is up to date with area.js', () => {
  for (const [lang, r] of Object.entries(render())) assert.ok(r.now === r.want, `${lang}: run node tools/prerender-acre-size.mjs`)
})

test('static text without JS: answer, table, FAQ (5) and JSON-LD; no map, no external images', () => {
  const { en, zh } = render()
  for (const html of [en.now, zh.now]) {
    assert.match(html, /<table class="conv">/)
    assert.equal((html.match(/<tbody>[\s\S]*?<\/tbody>/)[0].match(/<tr>/g) || []).length, 6)
    const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
    assert.ok(lds.some((o) => o['@type'] === 'FAQPage' && o.mainEntity.length === 5))
    assert.ok(!/<img|<iframe|<canvas|maps\.google|openstreetmap/i.test(html))
  }
  assert.ok(en.now.includes(AR.esc(AR.answer('en'))))
  assert.ok(en.now.includes('1 acre =') && en.now.includes('43,560'))
  assert.ok(zh.now.includes('1 亩 =') && zh.now.includes('666.67'))
  assert.ok(en.now.includes('hreflang="zh-CN"'))
  assert.ok(zh.now.includes('<!--lab:head-->'))
})

test('pages.json entry quotes the computed numbers', () => {
  const p = pages.find((x) => x.slug === 'acre-size')
  assert.equal(p.name, 'How Big Is an Acre')
  assert.equal(p.type, 'essay')
  for (const s of ['43,560', AR.fmtUnit(U.acre, 'm2'), AR.fmtLen(Math.sqrt(U.acre), 'en'), AR.fmtCount(AR.count(U.acre, 'football'))]) assert.ok(p.description.includes(s), s)
  for (const s of [AR.fmtUnit(U.mu, 'm2'), AR.fmtCount(AR.count(U.mu, 'basketball')), AR.fmtLen(Math.sqrt(U.mu), 'zh').replace(' 米', '')]) assert.ok(p.description_zh.includes(s), s)
})
