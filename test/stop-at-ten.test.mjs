// stop-at-ten: timing to centiseconds, grades, lines, challenge links, and the static page text.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const require = createRequire(import.meta.url)
const L = require('../stop-at-ten/logic.js')
const html = (f) => readFileSync(new URL(`../stop-at-ten/${f}`, import.meta.url), 'utf8')

const timer = (ms, target = 1000) => L.result({ mode: 'timer', value: L.toCs(ms), target, ms })

test('spec acceptance: 10,000 / 10,014 / 9,994 ms after the start', () => {
  const a = timer(10000)
  assert.equal(L.fmt(a.value), '10.00')
  assert.equal(a.grade, 'exact')
  assert.equal(a.side, 'exact')
  assert.equal(L.lineKey(a), 'exact')
  const b = timer(10014)
  assert.equal(L.fmt(b.value), '10.01')
  assert.equal(b.grade, 'close')
  assert.equal(b.side, 'late')
  assert.equal(L.lineKey(b), 'plus1')
  const c = timer(9994)
  assert.equal(L.fmt(c.value), '9.99')
  assert.equal(c.grade, 'close')
  assert.equal(c.side, 'early')
  assert.equal(L.lineKey(c), 'minus1')
})

test('floored, never rounded; float timestamps exactly 10 s apart still read 10.00', () => {
  assert.equal(L.toCs(9999.999), 999)
  assert.equal(L.toCs(10009.99), 1000)
  for (const t0 of [1234.567, 0.1, 98765.4321, 333.3333333])
    assert.equal(L.toCs(t0 + 10000 - t0), 1000, `t0=${t0}`)
  assert.equal(L.toCs(-5), 0)
  assert.equal(L.toCs(NaN), 0)
})

test('grade bands: exact 0, close ≤0.05, near ≤0.25, far ≤1.00, miss above', () => {
  assert.equal(L.grade(0), 'exact')
  assert.equal(L.grade(5), 'close')
  assert.equal(L.grade(-5), 'close')
  assert.equal(L.grade(6), 'near')
  assert.equal(L.grade(25), 'near')
  assert.equal(L.grade(26), 'far')
  assert.equal(L.grade(100), 'far')
  assert.equal(L.grade(101), 'miss')
})

test('lines: the moon for far, a tap for an early miss under 2 s, other targets', () => {
  assert.equal(L.lineKey(timer(10500)), 'far')
  assert.equal(L.lineKey(timer(1500)), 'tap')
  assert.equal(L.lineKey(timer(13000)), 'miss')
  assert.equal(L.lineKey(timer(5000, 500)), 'exact')
  assert.equal(L.lineKey(timer(1010, 100)), 'plus1')
  assert.equal(L.lineKey(timer(990, 100)), 'minus1')
  assert.equal(L.lineKey(timer(10030)), 'close')
  assert.equal(L.lineKey(timer(10200)), 'near')
})

test('pump: 10 s reaches $20.00 / ¥200.00; one cent over is the classic', () => {
  assert.equal(L.toCents(10000, 'usd'), 2000)
  assert.equal(L.toCents(10000, 'cny'), 20000)
  const ex = L.result({ mode: 'pump', value: 2000, target: 2000, cur: 'usd', ms: 10000 })
  assert.equal(ex.grade, 'exact')
  const one = L.result({ mode: 'pump', value: 2001, target: 2000, cur: 'usd', ms: 10005 })
  assert.equal(one.grade, 'close')
  assert.equal(one.side, 'late')
  assert.equal(L.lineKey(one), 'pump_plus1')
  const z = L.result({ mode: 'pump', value: 20001, target: 20000, cur: 'cny', ms: 10000.5 })
  assert.equal(L.lineKey(z), 'pump_plus1')
  assert.equal(L.fmt(20001), '200.01')
  // grades are in time: $0.10 is 0.05 s
  assert.equal(L.result({ mode: 'pump', value: 2010, target: 2000, cur: 'usd' }).grade, 'close')
  assert.equal(L.result({ mode: 'pump', value: 2011, target: 2000, cur: 'usd' }).grade, 'near')
  assert.equal(L.targetEnum('pump', 1000), 'pump')
  assert.equal(L.targetEnum('timer', 500), 't5')
})

test('challenge links: only t=1|5|10, s=0..2000 integer, b=0|1; anything else is the default page', () => {
  assert.deepEqual(L.parseChallenge('?t=10&s=1003&b=0'), { target: 1000, score: 1003, blind: false })
  assert.deepEqual(L.parseChallenge('?t=5&s=0&b=1'), { target: 500, score: 0, blind: true })
  assert.deepEqual(L.parseChallenge('?t=1&s=2000&b=1'), { target: 100, score: 2000, blind: false })
  assert.deepEqual(L.parseChallenge('?t=10&s=999'), { target: 1000, score: 999, blind: false })
  for (const bad of ['', '?r=c1', '?s=2001&t=10', '?t=10&s=-1', '?t=10&s=10.5', '?t=10&s=1e3', '?t=7&s=1000', '?t=10&s=%3Cscript%3E', '?t=10', '?s=1000', '?t=10&s=00001'])
    assert.equal(L.parseChallenge(bad), null, bad)
  assert.equal(L.challengeQuery(1000, 1003, false), 't=10&s=1003&b=0')
  assert.equal(L.challengeQuery(500, 2500, true), 't=5&s=2000&b=1')
  assert.equal(L.challengeQuery(100, 101, true), 't=1&s=101&b=0')
  assert.deepEqual(L.parseChallenge('?' + L.challengeQuery(1000, 1001, true)), { target: 1000, score: 1001, blind: true })
})

test('duel and the sticker leaning', () => {
  assert.equal(L.duel(1001, 1003, 1000), 'win')
  assert.equal(L.duel(997, 1003, 1000), 'tie')
  assert.equal(L.duel(1010, 995, 1000), 'lose')
  assert.equal(L.leaning([-10, -3, 5]), 'early')
  assert.equal(L.leaning([10, -3]), 'late')
})

test('static pages: no-JS text, FAQ JSON-LD (5 questions), hreflang, GA name, no outside facts', () => {
  const pages = JSON.parse(readFileSync(new URL('../pages.json', import.meta.url), 'utf8'))
  const p = pages.find((x) => x.slug === 'stop-at-ten')
  assert.equal(p.name, 'Stop at Ten')
  assert.equal(p.type, 'toy')
  for (const [f, q] of [['index.html', 'Hit the button. Stop it at exactly 10.00.'], ['zh/index.html', '拍按钮，停在 10.00 整。']]) {
    const h = html(f)
    assert.ok(h.includes(q), f)
    assert.ok(h.includes('<!--lab:head-->'), f)
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
    const faq = ld.find((o) => o['@type'] === 'FAQPage')
    assert.equal(faq.mainEntity.length, 5, f)
    // every FAQ answer is also on the page as text
    for (const qa of faq.mainEntity) assert.ok(h.includes(qa.acceptedAnswer.text), `${f}: ${qa.name}`)
    assert.doesNotMatch(h, /reaction time|反应时间|percent of people|% of people/i)
    assert.ok(/<ol>[\s\S]*<li>[\s\S]*<li>[\s\S]*<li>/.test(h), `${f}: three steps`)
  }
  assert.ok(html('index.html').includes('hreflang="zh-CN" href="https://lab.integ.life/stop-at-ten/zh/"'))
  assert.ok(html('index.html').includes('<!--lab:next-->'))
  assert.ok(html('index.html').includes('data-portal="toy_charge"'))
  assert.ok(html('zh/index.html').includes('data-portal="toy_charge"'))
})
