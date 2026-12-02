// Stop at Ten: a 10-second challenge machine. Press once to start, once to stop; stop on 10.00 to win.
// Times are taken from the press event's own timeStamp (same clock as performance.now()), never from the next
// frame, so a busy main thread does not make anyone late. Rules and constants: logic.js.
// Shared things (GA, reactions, share, cross-links) come from /kit.js. Only numbers and enums are tracked.
;(function () {
  'use strict'
  var noop = function () {}
  var lab = window.Lab || { play: noop, deep: noop, done: noop, track: noop, share: function () { return Promise.resolve(null) }, store: { get: function () { return null }, set: noop } }
  var L = window.StopLogic
  var C = L.C
  var ZH = /^zh/i.test(document.documentElement.lang || '')
  var CUR = ZH ? 'cny' : 'usd'
  var CUR_SIGN = ZH ? '¥' : '$'
  var DONE_LOCK_MS = 250 // after a stop, presses this soon do not start the next round (a double tap on stop)

  var T = ZH
    ? {
        idle: '拍一下开始。',
        run: function (t) { return '在 ' + t + ' 再拍！' },
        runBlind: '数字灭了。心里数。',
        pumpIdle: '按住加油，松手停。',
        pumpRun: '松手停在 ' + CUR_SIGN + L.fmt(C.PUMP_TARGET.cny) + '！',
        voided: '这一局作废了（你走开了）。',
        lines: {
          exact: '{v}。快截图，不然没人信。',
          plus1: '{v}。世界上最气人的数字。',
          minus1: '{v}。像个促销价。',
          pump_plus1: '{v}。老传统了。',
          close: '{v}。近到可以吵一架。',
          near: '{v}。还行，但不是 {t}。',
          far: '接近了。跟月亮差不多近。',
          tap: '这叫手滑，不叫挑战。',
          miss: '{v}。差得有点远。',
          timeout: '机器等不下去了。',
        },
        off: function (d, s) { return d === null ? '分毫不差' : '差 ' + d + ' · ' + s },
        sec: function (v) { return v + ' 秒' },
        side: { early: '早了', late: '晚了', exact: '正好' },
        yes: '是',
        no: '否',
        nth: function (n) { return '第 ' + n + ' 次' },
        sticker: function (t) { return '停在 ' + t + ' · 赢大奖*' },
        stickerPump: function () { return '停住油枪 · 赢大奖*' },
        head: function (t) { return '停在 ' + t + ' · 成绩小票' },
        headPump: '加油枪 · 成绩小票',
        stopped: '你停在',
        stoppedPump: '你加到',
        under: function (side) { return '机器没作弊。你只是' + (side === 'early' ? '太早' : '太晚') + '了。' },
        note1: '听说有人能把手机秒表掐在 1.00。',
        notePump: '加油机的金额屏：按住往上跳，松手停。',
        best: function (v, n) { return (v ? '最好 ' + v + ' · ' : '') + '共 ' + n + ' 次' },
        clip: function (s) { return '有人停在了 <b>' + s + '</b>。来赢他。' },
        duel: { win: '你赢了', lose: '他赢了', tie: '平手' },
        duelLine: function (res, mine, theirs) { return T.duel[res] + '：你 <b>' + mine + '</b> · 他 ' + theirs },
        shareText: function (v, t) { return '我停在了 ' + v + '。你能更接近 ' + t + ' 吗？' },
        shareTextPump: function (v, t) { return '我加油加到了 ' + v + '。你能正好停在 ' + t + ' 吗？' },
        copied: '链接已复制。',
        sent: '已发出。',
        unit: '秒',
        unitPump: '元',
        cap: '拍',
        capPump: '按住',
      }
    : {
        idle: 'Press to start.',
        run: function (t) { return 'Again at ' + t + '!' },
        runBlind: 'Lights out. Count it in your head.',
        pumpIdle: 'Hold to pump, let go to stop.',
        pumpRun: 'Let go at ' + CUR_SIGN + L.fmt(C.PUMP_TARGET.usd) + '!',
        voided: 'Round cancelled: you left.',
        lines: {
          exact: '{v}. Screenshot it. Nobody will believe you.',
          plus1: '{v}. The most annoying number there is.',
          minus1: '{v}. Looks like a price tag.',
          pump_plus1: '{v}. Every single time.',
          close: '{v}. Close enough to argue about.',
          near: '{v}. Respectable. Not {t}, though.',
          far: 'Close. In the way that the Moon is close.',
          tap: 'That was a tap, not an attempt.',
          miss: '{v}. Wrong neighbourhood.',
          timeout: 'The machine got tired of waiting.',
        },
        off: function (d, s) { return d === null ? 'dead on' : 'off by ' + d + ' · ' + s },
        sec: function (v) { return v + ' s' },
        side: { early: 'early', late: 'late', exact: 'exact' },
        yes: 'yes',
        no: 'no',
        nth: function (n) { return '#' + n },
        sticker: function (t) { return 'STOP AT ' + t + ' · WIN A PRIZE*' },
        stickerPump: function () { return 'STOP THE PUMP · WIN A PRIZE*' },
        head: function (t) { return 'STOP AT ' + t + ' · RECEIPT' },
        headPump: 'GAS PUMP · RECEIPT',
        stopped: 'YOU STOPPED AT',
        stoppedPump: 'YOU PUMPED',
        under: function (side) { return 'The machine is not rigged. You are just ' + side + '.' },
        note1: "Yes, like you do with your phone's stopwatch.",
        notePump: 'The pump display: hold and it counts up, let go to stop.',
        best: function (v, n) { return (v ? 'Best ' + v + ' · ' : '') + n + (n === 1 ? ' try' : ' tries') },
        clip: function (s) { return 'Someone stopped at <b>' + s + '</b>. Beat it.' },
        duel: { win: 'You win', lose: 'They win', tie: 'A tie' },
        duelLine: function (res, mine, theirs) { return T.duel[res] + ': you <b>' + mine + '</b> · them ' + theirs },
        shareText: function (v, t) { return 'I stopped the timer at ' + v + '. Can you get closer to ' + t + '?' },
        shareTextPump: function (v, t) { return 'I stopped the pump at ' + v + '. Can you hit ' + t + '?' },
        copied: 'Link copied.',
        sent: 'Sent.',
        unit: 'SEC',
        unitPump: 'USD',
        cap: 'PUSH',
        capPump: 'HOLD',
      }

  var $ = function (id) { return document.getElementById(id) }
  var machine = $('machine')
  var screen = $('screen')
  var big = $('big')
  var cap = $('cap')
  var lineEl = $('line')
  var subEl = $('sub')
  var blindBtn = $('blind')
  var pumpBtn = $('pump')
  var soundBtn = $('sound')
  var noteEl = $('note')
  var bestEl = $('best')
  var clipEl = $('clip')
  var ticket = $('ticket')
  var after = $('after')
  var shareStatus = $('share-status')
  var stickerWrap = $('sticker-wrap')
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // ---- state ----
  var target = 1000 // cs
  var blind = false
  var pump = false
  var sound = true
  var state = 'idle' // idle | run | done
  var t0 = 0 // start time (event timeStamp clock)
  var doneAt = 0 // performance.now() at the last stop
  var raf = 0
  var shown = ''
  var last = null // the last result
  var session = { n: 0, signed: [], close: false, lifted: false }
  var total = Number(lab.store.get('n')) || 0
  var challenge = L.parseChallenge(location.search)
  var dueled = false

  // ---- seven-segment display (SVG) ----
  var SEG = {
    a: '10,8 15,3 45,3 50,8 45,13 15,13',
    b: '52,10 57,15 57,50 52,55 47,50 47,15',
    c: '52,57 57,62 57,97 52,102 47,97 47,62',
    d: '10,104 15,99 45,99 50,104 45,109 15,109',
    e: '8,57 13,62 13,97 8,102 3,97 3,62',
    f: '8,10 13,15 13,50 8,55 3,50 3,15',
    g: '10,56 15,51 45,51 50,56 45,61 15,61',
  }
  var MAP = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' }
  var NS = 'http://www.w3.org/2000/svg'
  var digits = [] // [{ segs: {a: el...}, dp: el }]
  function buildScreen(n) {
    screen.textContent = ''
    digits = []
    for (var i = 0; i < n; i++) {
      var svg = document.createElementNS(NS, 'svg')
      svg.setAttribute('viewBox', '0 0 72 112')
      svg.setAttribute('class', 'dg')
      svg.setAttribute('aria-hidden', 'true')
      var g = document.createElementNS(NS, 'g')
      g.setAttribute('transform', 'skewX(-6) translate(6 0)')
      var segs = {}
      for (var k in SEG) {
        var p = document.createElementNS(NS, 'polygon')
        p.setAttribute('points', SEG[k])
        p.setAttribute('class', 's')
        g.appendChild(p)
        segs[k] = p
      }
      var dp = document.createElementNS(NS, 'circle')
      dp.setAttribute('cx', '62')
      dp.setAttribute('cy', '104')
      dp.setAttribute('r', '5')
      dp.setAttribute('class', 's')
      g.appendChild(dp)
      svg.appendChild(g)
      screen.appendChild(svg)
      digits.push({ segs: segs, dp: dp })
    }
    shown = ''
  }
  /** str like "10.00", "--.--", "200.00": right-aligned on the digit cells, the point after the 3rd-last. */
  function show(str) {
    if (str === shown) return
    shown = str
    var chars = str.replace('.', '')
    var pad = digits.length - chars.length
    for (var i = 0; i < digits.length; i++) {
      var ch = i < pad ? ' ' : chars[i - pad]
      var on = MAP[ch] || ''
      var d = digits[i]
      for (var k in d.segs) d.segs[k].setAttribute('class', on.indexOf(k) >= 0 ? 's on' : 's')
      d.dp.setAttribute('class', i === digits.length - 3 ? 's on' : 's')
    }
    screen.setAttribute('aria-label', str)
  }
  function cells() {
    return pump ? (ZH ? 5 : 4) : 4
  }

  // ---- sound: synthesised, nothing before the first press ----
  var ac = null
  function audio() {
    if (!sound) return null
    try {
      if (!ac) {
        var AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return null
        ac = new AC()
      }
      if (ac.state === 'suspended') ac.resume()
    } catch (e) {
      ac = null
    }
    return ac
  }
  function relay() {
    var a = audio()
    if (!a) return
    var t = a.currentTime
    var len = Math.floor(a.sampleRate * 0.03)
    var buf = a.createBuffer(1, len, a.sampleRate)
    var ch = buf.getChannelData(0)
    for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6)
    var src = a.createBufferSource()
    src.buffer = buf
    var bp = a.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2400
    bp.Q.value = 1.2
    var gn = a.createGain()
    gn.gain.value = 0.9
    src.connect(bp).connect(gn).connect(a.destination)
    src.start(t)
    var o = a.createOscillator()
    var og = a.createGain()
    o.frequency.setValueAtTime(140, t)
    o.frequency.exponentialRampToValueAtTime(60, t + 0.05)
    og.gain.setValueAtTime(0.35, t)
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.06)
    o.connect(og).connect(a.destination)
    o.start(t)
    o.stop(t + 0.07)
  }
  function tone(freqs, dur, type, vol) {
    var a = audio()
    if (!a) return
    var t = a.currentTime + 0.02
    freqs.forEach(function (f, i) {
      var o = a.createOscillator()
      var g = a.createGain()
      o.type = type
      o.frequency.value = f
      var s = t + i * dur
      g.gain.setValueAtTime(0.0001, s)
      g.gain.exponentialRampToValueAtTime(vol, s + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur * 0.95)
      o.connect(g).connect(a.destination)
      o.start(s)
      o.stop(s + dur)
    })
  }

  // ---- time ----
  function now() {
    return performance.now()
  }
  /** The event's own time stamp when it is on the performance.now() clock, else now. */
  function stamp(e) {
    var n = now()
    var ts = e && e.timeStamp
    return typeof ts === 'number' && ts > 0 && Math.abs(ts - n) < 60000 ? ts : n
  }

  // ---- labels ----
  function tStr() {
    return pump ? CUR_SIGN + L.fmt(C.PUMP_TARGET[CUR]) : L.fmt(target)
  }
  function refreshLabels() {
    $('sticker-big').textContent = pump ? T.stickerPump() : T.sticker(tStr())
    big.classList.toggle('hold', pump) // pump: touch-action none, so a drifting finger does not become a scroll
    $('unit').textContent = pump ? T.unitPump : T.unit
    var cur = $('cur')
    cur.textContent = CUR_SIGN
    cur.hidden = !pump
    cap.textContent = pump ? T.capPump : T.cap
    var targetBtns = document.querySelectorAll('#targets .sw')
    for (var i = 0; i < targetBtns.length; i++) {
      targetBtns[i].setAttribute('aria-checked', String(Number(targetBtns[i].getAttribute('data-t')) === target))
      targetBtns[i].disabled = pump
    }
    blindBtn.setAttribute('aria-pressed', String(blind))
    blindBtn.disabled = pump || target === 100
    pumpBtn.setAttribute('aria-pressed', String(pump))
    pumpBtn.hidden = total < C.PUMP_AFTER && !pump
    $('toggles').className = 'row2' + (pumpBtn.hidden ? '' : ' three')
    soundBtn.setAttribute('aria-pressed', String(sound))
    noteEl.textContent = pump ? T.notePump : target === 100 ? T.note1 : ''
    refreshBest()
  }
  function bestKey() {
    return pump ? 'best:pump' : 'best:t' + target / 100
  }
  function fmtValue(v, mode) {
    return mode === 'pump' ? CUR_SIGN + L.fmt(v) : L.fmt(v)
  }
  function refreshBest() {
    var b = lab.store.get(bestKey())
    var v = b ? Number(b.split(',')[1]) : NaN
    bestEl.textContent = T.best(isFinite(v) ? fmtValue(v, pump ? 'pump' : 'timer') : '', total)
  }

  // ---- rounds ----
  function reset(msg) {
    state = 'idle'
    cancelAnimationFrame(raf)
    machine.classList.remove('win', 'flash')
    show('0.00')
    lineEl.textContent = msg || (pump ? T.pumpIdle : T.idle)
    subEl.textContent = ''
  }
  function start(ts) {
    state = 'run'
    t0 = ts
    machine.classList.remove('win', 'flash')
    show('0.00')
    lineEl.textContent = pump ? T.pumpRun : T.run(tStr())
    subEl.textContent = ''
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(tick)
  }
  function tick() {
    if (state !== 'run') return
    var ms = now() - t0
    if (ms >= C.AUTO_STOP_MS) return finish(C.AUTO_STOP_MS, true)
    if (blind && !pump && ms >= C.BLIND_AT_MS) {
      if (shown !== '--.--') lineEl.textContent = T.runBlind
      show('--.--')
    } else show(L.fmt(pump ? L.toCents(ms, CUR) : L.toCs(ms)))
    raf = requestAnimationFrame(tick)
  }
  function press(e) {
    var ts = stamp(e)
    relay()
    pressAnim()
    if (state === 'run') {
      var ms = ts - t0
      if (ms < C.DEBOUNCE_MS) return // too soon after the start: not a stop, not an attempt
      finish(ms, false)
    } else {
      if (state === 'done' && now() - doneAt < DONE_LOCK_MS) return
      start(ts)
    }
  }
  function release(e) {
    // pump mode: letting go stops
    if (!pump || state !== 'run') return
    var ms = stamp(e) - t0
    relay()
    if (ms < C.DEBOUNCE_MS) return reset()
    finish(ms, false)
  }
  function pressAnim() {
    big.classList.add('down')
    if (!pump) setTimeout(function () { big.classList.remove('down') }, 110)
    if (navigator.vibrate) try { navigator.vibrate(12) } catch (x) { /* not allowed */ }
  }

  function finish(ms, timedOut) {
    cancelAnimationFrame(raf)
    state = 'done'
    doneAt = now()
    big.classList.remove('down')
    var mode = pump ? 'pump' : 'timer'
    var value = pump ? L.toCents(ms, CUR) : L.toCs(ms)
    var r = L.result({ mode: mode, value: value, target: pump ? C.PUMP_TARGET[CUR] : target, cur: CUR, ms: ms, blind: blind && !pump })
    if (timedOut) {
      r.grade = 'timeout'
      r.side = 'late'
    }
    last = r
    show(L.fmt(value))
    var key = L.lineKey(r)
    var v = mode === 'pump' && ZH && key === 'pump_plus1' ? L.fmt(value) : fmtValue(value, mode)
    lineEl.textContent = T.lines[key].replace('{v}', v).replace('{t}', tStr())
    subEl.textContent = offText(r)

    lab.track('stop', { target: L.targetEnum(mode, target), grade: r.grade, side: r.side, blind: r.blind ? 1 : 0 })
    if (r.grade === 'exact') win()
    else if (r.grade === 'miss' || timedOut) tone([196], 0.16, 'square', 0.05)
    if (!timedOut) counted(r)
    printTicket(r)
  }
  function offText(r) {
    if (r.grade === 'exact') return T.off(null)
    var d = r.mode === 'pump' ? CUR_SIGN + L.fmt(Math.abs(r.value - r.target)) : T.sec(L.fmt(r.diff))
    return T.off(d, T.side[r.side])
  }
  function win() {
    machine.classList.add('win', 'flash')
    tone([880, 1175, 1568], 0.12, 'triangle', 0.12)
    setTimeout(function () { machine.classList.remove('flash') }, 1500)
    setTimeout(function () { machine.classList.remove('win') }, 4000)
    lab.done()
  }
  function counted(r) {
    total = Math.min(99999, total + 1)
    lab.store.set('n', total)
    session.n++
    session.signed.push(r.signed)
    if (r.grade === 'exact' || r.grade === 'close') session.close = true
    if (session.n === 1) lab.play()
    if (session.n === 5) lab.deep()
    // best: smallest diff for this target (timer) or the pump
    var b = lab.store.get(bestKey())
    var bd = b ? Number(b.split(',')[0]) : Infinity
    if (!(r.diff >= bd)) lab.store.set(bestKey(), Math.round(r.diff * 100) / 100 + ',' + r.value)
    if (challenge && !dueled && r.mode === 'timer' && target === challenge.target) {
      dueled = true
      var res = L.duel(r.value, challenge.score, challenge.target)
      clipEl.innerHTML = T.duelLine(res, L.fmt(r.value), L.fmt(challenge.score))
      lab.track('duel', { res: res })
    }
    if (session.n === C.STICKER_AT && !session.close && !session.lifted) {
      session.lifted = true
      $('under').textContent = T.under(L.leaning(session.signed))
      stickerWrap.classList.add('lifted')
    }
    refreshLabels()
  }

  function printTicket(r) {
    var pumpR = r.mode === 'pump'
    ticket.querySelector('.t-head').textContent = pumpR ? T.headPump : T.head(L.fmt(r.target))
    $('k-target').textContent = fmtValue(r.target, r.mode)
    $('k-label').textContent = pumpR ? T.stoppedPump : T.stopped
    $('k-big').textContent = fmtValue(r.value, r.mode)
    $('k-off').textContent = r.grade === 'exact' ? '0' : pumpR ? CUR_SIGN + L.fmt(Math.abs(r.value - r.target)) : T.sec(L.fmt(r.diff))
    $('k-side').textContent = T.side[r.side]
    $('k-n').textContent = T.nth(total)
    $('k-blind').textContent = r.blind ? T.yes : T.no
    $('k-line').textContent = lineEl.textContent
    ticket.hidden = false
    after.hidden = false
    shareStatus.textContent = ''
    if (!reduced) {
      ticket.classList.remove('print')
      void ticket.offsetWidth
      ticket.classList.add('print')
    }
  }

  // ---- input ----
  var keyHeld = false
  var lastKey = 0
  big.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return
    e.preventDefault()
    try { big.setPointerCapture(e.pointerId) } catch (x) { /* fine */ }
    press(e)
  })
  function up(e) {
    big.classList.remove('down')
    release(e)
  }
  big.addEventListener('pointerup', up)
  // the browser took the pointer (a scroll, a system gesture): not a release, the round is void
  big.addEventListener('pointercancel', function () {
    big.classList.remove('down')
    if (pump && state === 'run') reset()
  })
  // a mouse click leaves focus on a panel switch; give Space back to the machine
  document.querySelector('.switches').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button')
    if (b && e.detail > 0) b.blur()
  })
  big.addEventListener('contextmenu', function (e) { e.preventDefault() })
  // a click with no pointer and no key before it (a screen reader's activate): a press at this moment
  big.addEventListener('click', function (e) {
    if (e.detail !== 0 || keyHeld || now() - lastKey < 600) return
    if (pump) return
    press(null)
  })
  function isKey(e) {
    return e.key === ' ' || e.key === 'Enter' || e.code === 'Space'
  }
  function forMachine(e) {
    var el = e.target
    if (!el || el === document.body || el === document.documentElement || el === big) return true
    return !(el.closest && el.closest('button, a, input, select, textarea, [contenteditable], .switches'))
  }
  document.addEventListener('keydown', function (e) {
    if (!isKey(e) || e.altKey || e.ctrlKey || e.metaKey || !forMachine(e)) return
    e.preventDefault()
    lastKey = now()
    if (e.repeat || keyHeld) return
    keyHeld = true
    press(e)
  })
  document.addEventListener('keyup', function (e) {
    if (!isKey(e)) return
    if (keyHeld) {
      e.preventDefault()
      keyHeld = false
      lastKey = now()
      big.classList.remove('down')
      release(e)
    }
  })

  // leaving the page voids the round
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === 'run') reset(T.voided)
    keyHeld = false
  })
  window.addEventListener('pagehide', function () {
    if (state === 'run') reset(T.voided)
  })

  // ---- switches ----
  document.getElementById('targets').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-t]')
    if (!b || pump) return
    var t = Number(b.getAttribute('data-t'))
    if (t === target) return
    target = t
    if (target === 100) blind = false
    lab.track('mode_set', { what: 'target', to: 't' + t / 100 })
    refreshLabels()
    reset()
  })
  blindBtn.addEventListener('click', function () {
    if (pump || target === 100) return
    blind = !blind
    lab.track('mode_set', { what: 'blind', to: blind ? 'on' : 'off' })
    refreshLabels()
    if (state === 'run') reset()
  })
  pumpBtn.addEventListener('click', function () {
    pump = !pump
    lab.track('mode_set', { what: 'pump', to: pump ? 'on' : 'off' })
    buildScreen(cells())
    refreshLabels()
    reset()
  })
  soundBtn.addEventListener('click', function () {
    sound = !sound
    refreshLabels()
  })

  // ---- share ----
  $('share').addEventListener('click', function () {
    if (!last) return
    var pumpR = last.mode === 'pump'
    var v = fmtValue(last.value, last.mode)
    var t = fmtValue(last.target, last.mode)
    lab
      .share({
        text: pumpR ? T.shareTextPump(v, t) : T.shareText(v, t),
        query: pumpR ? '' : L.challengeQuery(last.target, last.value, last.blind),
        from: pumpR ? 'pump' : 'receipt',
      })
      .then(function (m) {
        if (m) shareStatus.textContent = m === 'copy' ? T.copied : T.sent
      })
  })

  // ---- start ----
  if (challenge) {
    target = challenge.target
    blind = challenge.blind
    clipEl.innerHTML = T.clip(L.fmt(challenge.score))
    clipEl.hidden = false
  }
  buildScreen(cells())
  refreshLabels()
  reset()
})()
