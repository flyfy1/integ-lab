/* Ear Age: the numbers, no DOM, no audio (also loaded by test/ear-age.test.mjs).
 *
 * Constants and where they come from
 *   - Sweep 20 kHz -> 8 kHz at 500 Hz/s (24 s): design value.
 *   - GAIN 0.08 (sweep and the 1 kHz check tone alike): design value, fixed. The page never schedules the gain
 *     above it and never asks anyone to turn the volume up. Still to confirm on real phones and headphones.
 *   - FADE 50 ms in and out on every tone: design value (no clicks, and no onset noise to cheat by).
 *   - React compensation +0.2 kHz (about 0.4 s of reaction time at 500 Hz/s): design value.
 *   - Frequency -> "ears under N" table: a popular rule of thumb, no authoritative source. ISO 7029:2017
 *     (age-related hearing thresholds) covers 125 Hz - 8 kHz, with informative values only up to 12.5 kHz
 *     (https://www.iso.org/standard/42916.html), so it says nothing about a 15-20 kHz top note. Hence the page,
 *     the result card and the static table all say "popular rule of thumb, for fun", and only ranges are given.
 *   - Old TV whine = the horizontal line rate: NTSC 525 lines x 29.97 frames/s = 15,734 Hz (15.7 kHz);
 *     PAL 625 x 25 = 15,625 Hz (15.6 kHz). Computed.
 *   - "Mosquito" ringtone about 17 kHz: Washington Post, 14 June 2006, p. D01, "Teens Find a Ring Tone in a
 *     High-Pitched Repellent" (Yuki Noguchi and Kim Hart): the Mosquito device "emits pulsating sounds at a
 *     frequency around 17 kilohertz", and teens were "downloading the sound, or another ring tone in that same
 *     high-frequency range". (Wikipedia's "The Mosquito" gives about 17.4 kHz for the device's youth setting;
 *     the spec's 17.4 is not given for the ringtone, so the dial marks 17.)
 *   - iPhone silent switch also silences Web Audio (it plays as "ambient" audio): WebKit bug 237322,
 *     https://bugs.webkit.org/show_bug.cgi?id=237322 . Still to confirm on a real iPhone.
 */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.Ear = factory()
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict'
  var TOP = 20000
  var LOW = 8000
  var RATE = 500 // Hz per second
  var GAIN = 0.08
  var FADE = 0.05 // s
  var COMP = 200 // Hz added for reaction time
  var CHECK_HZ = 1000

  /** Where the sweep starts on this device: min(20 kHz, Nyquist - 2 kHz). */
  function startHz(sampleRate) {
    var sr = Number(sampleRate) || 0
    return Math.max(LOW, Math.min(TOP, Math.floor(sr / 2) - 2000))
  }

  /** Frequency t seconds into a sweep that started at `from`. */
  function freqAt(from, t) {
    return Math.max(LOW, from - RATE * Math.max(0, t))
  }

  /** Seconds a sweep from `from` down to 8 kHz takes. */
  function sweepSecs(from) {
    return Math.max(0, (from - LOW) / RATE)
  }

  /** The score in tenths of a kHz (152 = 15.2 kHz): tapped Hz + 0.2 kHz, never above where the sweep started. */
  function score(tappedHz, from) {
    var hz = Math.min(from || TOP, tappedHz + COMP)
    return Math.round(hz / 100)
  }

  // [min tenths of kHz, band enum, en, zh]
  var BANDS = [
    [190, 'k19', 'under 20', '不到 20 岁'],
    [170, 'k17', 'under 25', '不到 25 岁'],
    [160, 'k16', 'under 30', '不到 30 岁'],
    [150, 'k15', 'under 40', '不到 40 岁'],
    [120, 'k12', 'under 50', '不到 50 岁'],
    [80, 'k8', '50 or older', '50 岁或以上'],
  ]

  /** { band, en, zh } for a score in tenths of a kHz; null score (never tapped) is band "none". */
  function band(tenths) {
    if (tenths == null) return { band: 'none', en: '', zh: '' }
    for (var i = 0; i < BANDS.length; i++) if (tenths >= BANDS[i][0]) return { band: BANDS[i][1], en: BANDS[i][2], zh: BANDS[i][3] }
    return { band: 'none', en: '', zh: '' }
  }

  /** Which joke line fits a score: 'tv' (15-16.5 kHz), 'mosquito' (17+), 'low' (under 15), or ''. */
  function joke(tenths) {
    if (tenths == null) return 'none'
    if (tenths >= 170) return 'mosquito'
    if (tenths >= 150 && tenths <= 165) return 'tv'
    if (tenths < 150) return 'low'
    return ''
  }

  var OUTS = ['hp', 'sp', 'bt']

  /** Challenge link ?f=<tenths 80-200>&o=<hp|sp|bt>: { f, o } or null for anything else. */
  function parseShare(search) {
    var q
    try {
      q = new URLSearchParams(search || '')
    } catch (e) {
      return null
    }
    var fs = q.get('f') || ''
    if (!/^\d{2,3}$/.test(fs)) return null
    var f = Number(fs)
    if (f < 80 || f > 200) return null
    var o = q.get('o') || ''
    return { f: f, o: OUTS.indexOf(o) >= 0 ? o : '' }
  }

  function duel(mine, theirs) {
    return mine > theirs ? 'higher' : mine < theirs ? 'lower' : 'same'
  }

  /** Position on the dial (0-100 %, 8 kHz left, 20 kHz right). */
  function pct(hz) {
    return Math.max(0, Math.min(100, ((hz - LOW) / (TOP - LOW)) * 100))
  }

  /** The three confirmation trials: two tones and one silence at a random position. */
  function trials(rand) {
    var s = Math.floor((rand == null ? Math.random() : rand) * 3) % 3
    return [0, 1, 2].map(function (i) {
      return i !== s
    })
  }

  /**
   * After the three answers: 'ok' (silence answered No, at least one tone Yes), 'caught' (Yes to the silence),
   * 'missed' (No to both tones). plan: [true tone, ...], answers: [true = Yes, ...].
   */
  function judge(plan, answers) {
    var yesTone = 0
    for (var i = 0; i < plan.length; i++) {
      if (!plan[i] && answers[i]) return 'caught'
      if (plan[i] && answers[i]) yesTone++
    }
    return yesTone >= 1 ? 'ok' : 'missed'
  }

  return {
    TOP: TOP,
    LOW: LOW,
    RATE: RATE,
    GAIN: GAIN,
    FADE: FADE,
    COMP: COMP,
    CHECK_HZ: CHECK_HZ,
    startHz: startHz,
    freqAt: freqAt,
    sweepSecs: sweepSecs,
    score: score,
    band: band,
    joke: joke,
    parseShare: parseShare,
    duel: duel,
    pct: pct,
    trials: trials,
    judge: judge,
  }
})
