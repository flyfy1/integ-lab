// ear-age: sweep start, scoring, bands, share links, the silence check, and the page's safety rules.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const require = createRequire(import.meta.url)
const E = require('../ear-age/ear.js')
const src = (f) => readFileSync(new URL(`../ear-age/${f}`, import.meta.url), 'utf8')

test('constants from the spec', () => {
  assert.equal(E.TOP, 20000)
  assert.equal(E.LOW, 8000)
  assert.equal(E.RATE, 500)
  assert.equal(E.GAIN, 0.08)
  assert.equal(E.FADE, 0.05)
  assert.equal(E.sweepSecs(20000), 24)
})

test('sweep start follows the sample rate', () => {
  assert.equal(E.startHz(48000), 20000)
  assert.equal(E.startHz(44100), 20000)
  assert.equal(E.startHz(32000), 14000)
  assert.equal(E.startHz(22050), 9025)
  assert.equal(E.startHz(8000), 8000)
})

test('tap at 15.0 kHz scores 15.2 kHz, under 40, old TV line', () => {
  const t = (20000 - 15000) / 500
  const hz = E.freqAt(20000, t)
  assert.equal(hz, 15000)
  const s = E.score(hz, 20000)
  assert.equal(s, 152)
  assert.equal(E.band(s).band, 'k15')
  assert.equal(E.band(s).en, 'under 40')
  assert.equal(E.joke(s), 'tv')
})

test('never tapped: no age', () => {
  assert.equal(E.band(null).band, 'none')
  assert.equal(E.band(null).en, '')
})

test('bands and score cap', () => {
  const b = (k) => E.band(k).band
  assert.equal(b(200), 'k19')
  assert.equal(b(190), 'k19')
  assert.equal(b(189), 'k17')
  assert.equal(b(160), 'k16')
  assert.equal(b(149), 'k12')
  assert.equal(b(119), 'k8')
  assert.equal(b(82), 'k8')
  assert.equal(E.score(19990, 20000), 200)
  assert.equal(E.score(13950, 14000), 140)
  assert.equal(E.joke(175), 'mosquito')
  assert.equal(E.joke(166), '')
})

test('challenge links: f 80-200 integer, o hp|sp|bt; anything else ignored', () => {
  assert.deepEqual(E.parseShare('?f=152&o=hp'), { f: 152, o: 'hp' })
  assert.deepEqual(E.parseShare('?f=80'), { f: 80, o: '' })
  assert.deepEqual(E.parseShare('?f=200&o=evil'), { f: 200, o: '' })
  for (const q of ['', '?f=79', '?f=201', '?f=15.2', '?f=abc', '?f=1e2', '?f=-150', '?f=<script>'])
    assert.equal(E.parseShare(q), null, q)
  assert.equal(E.duel(160, 152), 'higher')
  assert.equal(E.duel(150, 152), 'lower')
  assert.equal(E.duel(152, 152), 'same')
})

test('silence check: one silent trial, judged as the spec says', () => {
  for (const r of [0, 0.4, 0.7, 0.999]) assert.equal(E.trials(r).filter((x) => !x).length, 1)
  const plan = [true, false, true]
  assert.equal(E.judge(plan, [true, false, true]), 'ok')
  assert.equal(E.judge(plan, [true, false, false]), 'ok')
  assert.equal(E.judge(plan, [false, false, false]), 'missed')
  assert.equal(E.judge(plan, [true, true, true]), 'caught')
})

test('page: no microphone, no audio files, no volume-up wording, not-a-hearing-test footer', () => {
  const files = ['page.js', 'ear.js', 'index.html', 'zh/index.html']
  for (const f of files) {
    const s = src(f)
    assert.ok(!/getUserMedia/.test(s), `${f}: getUserMedia`)
    assert.ok(!/\.(mp3|ogg|wav|m4a)\b/i.test(s), `${f}: audio file`)
    assert.ok(!/\bdB\b|diagnos|hearing loss|诊断|听力损失/i.test(s), `${f}: medical wording`)
    assert.ok(!/turn (it|the volume) up and|louder and try|调大再试/i.test(s), `${f}: volume up`)
  }
  assert.ok(src('index.html').includes('For fun. Not a hearing test. If you are worried about your hearing, see an audiologist.'))
  assert.ok(src('zh/index.html').includes('图个乐，不是听力检查。担心听力请去看医生。'))
  for (const f of ['index.html', 'zh/index.html']) assert.ok(/rule of thumb, for fun|经验说法，图个乐/.test(src(f)), f)
  // the gain is only ever scheduled to 0 or Ear.GAIN
  const p = src('page.js')
  for (const m of p.matchAll(/linearRampToValueAtTime\(([^,]+),/g)) if (!/E\.LOW/.test(m[1])) assert.match(m[1].trim(), /^(0|E\.GAIN)$/)
  assert.equal((p.match(/createOscillator\(/g) || []).length, 1)
})
