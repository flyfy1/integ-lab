/* Stop at Ten: the rules, with no DOM, so they can be tested in Node (test/stop-at-ten.test.mjs).
 * Every time and score is an integer number of centiseconds (cs, 0.01 s); amounts are integer cents.
 * All constants live here; the page, the receipt and the lines take them from C.
 */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.StopLogic = factory()
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict'

  // Design values (none of them is a claim about the real world).
  var C = {
    TARGETS: [1000, 500, 100], // cs: 10.00, 5.00, 1.00
    DEBOUNCE_MS: 300, // a second press sooner than this after the start does not count
    AUTO_STOP_MS: 20000, // nobody pressed: the machine stops by itself
    BLIND_AT_MS: 3000, // blind mode hides the digits from here on
    PUMP_AFTER: 5, // the pump mode appears after this many valid stops
    PUMP_RATE: { usd: 2, cny: 20 }, // currency units per second: 10 s reaches the target
    PUMP_TARGET: { usd: 2000, cny: 20000 }, // cents: $20.00, ¥200.00
    GRADES: [
      ['exact', 0],
      ['close', 5],
      ['near', 25],
      ['far', 100],
    ], // [grade, max diff in cs]; above the last one: miss
    TAP_MS: 2000, // a miss that early (and early) was a tap, not an attempt
    STICKER_AT: 10, // the sticker corner lifts on this attempt if none was close yet
    MAX_SHARED: 2000, // ?s= accepts 0..2000 (cs)
  }

  /** Elapsed milliseconds to the displayed centiseconds: floored to 0.01 s (epsilon for float timestamps). */
  function toCs(ms) {
    if (!(ms > 0)) return 0
    return Math.floor(ms / 10 + 1e-6)
  }

  /** Pump: elapsed milliseconds to the displayed amount in cents. */
  function toCents(ms, cur) {
    if (!(ms > 0)) return 0
    return Math.floor((ms * C.PUMP_RATE[cur]) / 10 + 1e-6)
  }

  /** Grade a difference in cs (absolute). */
  function grade(diffCs) {
    var d = Math.abs(diffCs)
    for (var i = 0; i < C.GRADES.length; i++) if (d <= C.GRADES[i][1]) return C.GRADES[i][0]
    return 'miss'
  }

  function side(signedCs) {
    return signedCs === 0 ? 'exact' : signedCs < 0 ? 'early' : 'late'
  }

  /** "10.00" from 1000; "200.00" from 20000. */
  function fmt(n) {
    n = Math.max(0, Math.round(n))
    var whole = Math.floor(n / 100)
    var frac = n % 100
    return whole + '.' + (frac < 10 ? '0' : '') + frac
  }

  /**
   * The result of one stop. mode: 'timer' | 'pump'.
   * timer: value = shown cs, target in cs. pump: value = shown cents, target in cents, cur = 'usd' | 'cny'.
   * diff is always in cs of time, so the grades mean the same in both modes.
   */
  function result(o) {
    var signed
    if (o.mode === 'pump') signed = Math.round(((o.value - o.target) / C.PUMP_RATE[o.cur]) * 100) / 100
    else signed = o.value - o.target
    var exactHit = o.value === o.target
    var g = exactHit ? 'exact' : grade(signed)
    if (g === 'exact' && !exactHit) g = 'close' // pump: under 0.01 s off but not the exact cent
    return {
      mode: o.mode,
      value: o.value,
      target: o.target,
      cur: o.cur,
      diff: Math.abs(signed), // cs (may be fractional in pump mode)
      signed: signed,
      grade: g,
      side: exactHit ? 'exact' : side(signed),
      ms: o.ms,
      blind: !!o.blind,
    }
  }

  /**
   * Which line to show. Returns a key for the language tables in page.js:
   * exact | plus1 | minus1 | pump_plus1 | close | near | far | tap | miss | timeout
   */
  function lineKey(r) {
    if (r.grade === 'timeout') return 'timeout'
    if (r.grade === 'exact') return 'exact'
    if (r.mode === 'pump') {
      if (r.value === r.target + 1) return 'pump_plus1'
    } else {
      if (r.value === r.target + 1) return 'plus1'
      if (r.value === r.target - 1) return 'minus1'
    }
    if (r.grade === 'miss') return r.side === 'early' && r.ms < C.TAP_MS ? 'tap' : 'miss'
    return r.grade
  }

  /** Which of two scores (cs, same target) is closer: 'win' | 'lose' | 'tie' for `mine`. */
  function duel(mine, theirs, target) {
    var a = Math.abs(mine - target)
    var b = Math.abs(theirs - target)
    return a < b ? 'win' : a > b ? 'lose' : 'tie'
  }

  /**
   * A challenge link: ?t=<1|5|10>&s=<0..2000 integer cs>&b=<0|1>. Anything malformed gives null (the default page).
   * Values are used as numbers only.
   */
  function parseChallenge(search) {
    var q
    try {
      q = new URLSearchParams(search || '')
    } catch (e) {
      return null
    }
    var t = q.get('t')
    var s = q.get('s')
    var b = q.get('b')
    if (t === null && s === null) return null
    if (!/^(1|5|10)$/.test(t || '')) return null
    if (!/^\d{1,4}$/.test(s || '')) return null
    var score = Number(s)
    if (score > C.MAX_SHARED) return null
    var target = Number(t) * 100
    var blind = b === '1' && target !== 100
    return { target: target, score: score, blind: blind }
  }

  /** The query a challenge link carries. */
  function challengeQuery(target, score, blind) {
    return 't=' + target / 100 + '&s=' + Math.max(0, Math.min(C.MAX_SHARED, Math.round(score))) + '&b=' + (blind && target !== 100 ? 1 : 0)
  }

  /** "early" or "late": the average direction of a list of signed diffs (late on a tie). */
  function leaning(signeds) {
    var sum = 0
    for (var i = 0; i < signeds.length; i++) sum += signeds[i]
    return sum < 0 ? 'early' : 'late'
  }

  /** Event param for the target. */
  function targetEnum(mode, target) {
    return mode === 'pump' ? 'pump' : 't' + target / 100
  }

  return {
    C: C,
    toCs: toCs,
    toCents: toCents,
    grade: grade,
    side: side,
    fmt: fmt,
    result: result,
    lineKey: lineKey,
    duel: duel,
    parseChallenge: parseChallenge,
    challengeQuery: challengeQuery,
    leaning: leaning,
    targetEnum: targetEnum,
  }
})
