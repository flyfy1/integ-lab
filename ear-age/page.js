/* Ear Age page: the dial, the sweep, the silence check and the ear certificate. Numbers live in ear.js.
 *
 * Hearing safety
 *   - One AudioContext, one sine OscillatorNode, one GainNode, created on the first Start press (never on load,
 *     never from a shared link). The gain is only ever scheduled between 0 and Ear.GAIN (0.08), so taps cannot
 *     stack tones.
 *   - Every tone fades in and out over Ear.FADE (50 ms); every fade starts from the gain's value at that moment.
 *     The frequency only jumps while the gain is 0.
 *   - The page stops the sound when it is hidden. It never asks anyone to turn the volume up.
 *   - No audio files, no microphone.
 */
;(function () {
  'use strict'
  var E = window.Ear
  var Lab = window.Lab || { play: function () {}, deep: function () {}, done: function () {}, track: function () {}, share: function () { return Promise.resolve(null) } }
  var ZH = /^zh/i.test(document.documentElement.lang)

  var T = ZH
    ? {
        start: '按开始。一听到声音就点。',
        check: '先放一下低音……',
        hear: '听到了吗？',
        calibNo: '没听到也没关系，按下面做一下再放一次。',
        sweep: '一听到就点刻度盘。',
        tapnow: '听到就点这里',
        trial: function (i) { return '确认 ' + i + '/3：听…' },
        trialQ: function (i) { return '确认 ' + i + '/3：这次听到了吗？' },
        caught: '刚才那下什么都没放。再来。',
        missed: '两下都没听到。接着往下扫。',
        rescan: '从高一点的地方再扫一次。',
        none: '要么是没开声音，要么咱们得聊聊。',
        stopped: '页面切走了，声音已停。按开始重来。',
        noAudio: '这个浏览器放不了声音。',
        done: '这是你的耳朵证。',
        title: '耳朵证',
        top: '最高音',
        ears: '耳朵',
        rule: '网上流传的经验说法，图个乐',
        foot: '图个乐，不是听力检查',
        unconfirmed: '未确认。静音你也说听到了。',
        out: { hp: '用耳机测的。', sp: '用手机外放测的。所以这其实是手机的年龄。', bt: '蓝牙吃掉了一些高音。你可能比这更年轻。' },
        jokes: {
          tv: '差不多是老电视开机的那声“滋——”。记得那个声音的人，多半已经听不到了。',
          mosquito: '你还听得到当年学生上课偷用的“蚊音”铃声。请谨慎使用这项能力。',
          low: '最高的那些音先走了。这很常见。',
        },
        clip: function (k) { return '有人听到了 ' + k + ' kHz。你能更高吗？' },
        duel: { higher: '你比 TA 高。', lower: 'TA 比你高。', same: '一模一样。' },
        duelLine: function (m, t, r) { return '你 ' + m + ' kHz · TA ' + t + ' kHz。' + r },
        shareText: function (k, b) { return '我最高能听到 ' + k + ' kHz，耳朵' + b + '。你的呢？' },
        copied: '链接已复制。',
        saved: '图片已保存。',
        kHz: 'kHz',
      }
    : {
        start: 'Press start. Tap the moment you hear the tone.',
        check: 'Check tone first…',
        hear: 'Hear that?',
        calibNo: 'No problem. Try the steps below, then play it again.',
        sweep: 'Tap the dial the moment you hear it.',
        tapnow: 'Heard it? Tap here',
        trial: function (i) { return 'Check ' + i + ' of 3: listen…' },
        trialQ: function (i) { return 'Check ' + i + ' of 3: did you hear a tone?' },
        caught: 'That one was silence. Nice try.',
        missed: 'You heard neither tone. Carrying on down.',
        rescan: 'Once more, from a little higher.',
        none: 'Either the sound is off, or we need to talk.',
        stopped: 'The page was hidden, so the sound stopped. Press Start to go again.',
        noAudio: 'This browser cannot play the tone.',
        done: 'Here is your ear certificate.',
        title: 'Ear certificate',
        top: 'Top note',
        ears: 'Ears',
        rule: 'Popular rule of thumb, for fun',
        foot: 'For fun, not a hearing test',
        unconfirmed: 'Unconfirmed. You also heard the silence.',
        out: { hp: 'Tested with headphones.', sp: 'Tested on a phone speaker. So this is really your phone’s age.', bt: 'Bluetooth ate some of the high notes. You may be younger than this.' },
        jokes: {
          tv: 'Right around the whine of an old tube TV. If you remember that sound, you probably can’t hear it any more.',
          mosquito: 'You can still hear the “mosquito” ringtone teenagers used so teachers wouldn’t notice. Use this power wisely.',
          low: 'The highest notes left first. They usually do.',
        },
        clip: function (k) { return 'Someone heard up to ' + k + ' kHz. Can you beat that?' },
        duel: { higher: 'You beat them.', lower: 'They win this one.', same: 'Dead even.' },
        duelLine: function (m, t, r) { return 'You ' + m + ' kHz · them ' + t + ' kHz. ' + r },
        shareText: function (k, b) { return 'My ears top out at ' + k + ' kHz (' + b + ', apparently). How old are yours?' },
        copied: 'Link copied.',
        saved: 'Image saved.',
        kHz: 'kHz',
      }

  var $ = function (id) { return document.getElementById(id) }
  var dial = $('dial')
  var needle = $('needle')
  var readout = $('readout')
  var say = $('say')
  var tapnow = $('tapnow')
  var dogs = $('dogs')
  var panes = ['c-start', 'c-yn', 'c-calib-no', 'c-none', 'c-result']
  function show(ids) {
    panes.forEach(function (p) { $(p).hidden = ids.indexOf(p) < 0 })
    $('out').hidden = ids.indexOf('c-start') < 0
  }
  var k1 = function (tenths) { return (tenths / 10).toFixed(1) }

  // ---- state ----
  var ctx = null
  var osc = null
  var gain = null
  var from = E.TOP // where sweeps start on this device
  var run = 0 // bumps on every reset, so stale timers and answers are ignored
  var sweep = null // { t0, from, raf, end }
  var retried = false
  var answer = null
  var result = null // { tenths, band, ok, out }
  var reported = false
  var busy = false // a test is running (tone, sweep or a question)

  var shared = E.parseShare(location.search)
  if (shared) {
    $('clip').hidden = false
    $('clip').style.left = E.pct(shared.f * 100) + '%'
    $('clip').textContent = k1(shared.f)
    $('banner').hidden = false
    $('banner').textContent = T.clip(k1(shared.f))
  }

  function setNeedle(hz) {
    needle.style.left = E.pct(hz) + '%'
    dial.setAttribute('data-hz', String(Math.round(hz)))
  }
  setNeedle(E.TOP)

  function outChoice() {
    var el = document.querySelector('input[name="out"]:checked')
    return el ? el.value : 'hp'
  }

  // ---- audio ----
  function ensureAudio() {
    if (ctx) return true
    var AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return false
    try {
      ctx = new AC()
    } catch (e) {
      return false
    }
    gain = ctx.createGain()
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.connect(ctx.destination)
    osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(E.CHECK_HZ, ctx.currentTime)
    osc.connect(gain)
    osc.start()
    from = E.startHz(ctx.sampleRate)
    if (from < E.TOP) {
      $('capped').hidden = false
      $('capped').style.width = 100 - E.pct(from) + '%'
    }
    return true
  }

  // What is scheduled right now, kept here rather than read back from AudioParam.value (some browsers report
  // the last value set directly, not the automated one): { t, secs, hz0, hz1, audible, prevHz } for a tone or
  // sweep, { fade: true, t, g0, hz } for a fade-out, or null.
  var env = null
  function gainNow(now, e) {
    if (arguments.length < 2) e = env
    if (!e) return 0
    if (e.fade) return now >= e.t + E.FADE ? 0 : e.g0 * (1 - (now - e.t) / E.FADE)
    if (now <= e.t) return gainNow(now, e.before) // a fade-out may still be running before this starts
    if (!e.audible || now >= e.t + e.secs) return 0
    if (now < e.t + E.FADE) return (E.GAIN * (now - e.t)) / E.FADE
    if (now > e.t + e.secs - E.FADE) return (E.GAIN * (e.t + e.secs - now)) / E.FADE
    return E.GAIN
  }
  function freqNow(now) {
    var e = env
    if (!e) return E.CHECK_HZ
    if (e.fade) return e.hz
    if (now < e.t) return e.prevHz
    if (e.hz0 === e.hz1) return e.hz0
    return Math.max(e.hz1, e.hz0 - E.RATE * (now - e.t))
  }

  /** Fade to silence now, from wherever the gain is; hold the frequency where it is. */
  function fadeOut() {
    if (!ctx) return
    var now = ctx.currentTime
    var g = gain.gain
    var f = osc.frequency
    var gv = Math.min(E.GAIN, Math.max(0, gainNow(now)))
    var fv = freqNow(now)
    g.cancelScheduledValues(now)
    g.setValueAtTime(gv, now)
    g.linearRampToValueAtTime(0, now + E.FADE)
    f.cancelScheduledValues(now)
    f.setValueAtTime(fv, now)
    env = { fade: true, t: now, g0: gv, hz: fv }
  }

  /** One fixed tone (or the same length of silence) starting shortly; resolves when it is over. */
  function tone(hz, secs, audible) {
    var id = run
    var t = ctx.currentTime + E.FADE + 0.03 // after any fade-out in progress
    var g = gain.gain
    osc.frequency.cancelScheduledValues(t)
    osc.frequency.setValueAtTime(hz, t) // gain is 0 here
    g.cancelScheduledValues(t)
    g.setValueAtTime(0, t)
    if (audible) {
      g.linearRampToValueAtTime(E.GAIN, t + E.FADE)
      g.setValueAtTime(E.GAIN, t + secs - E.FADE)
      g.linearRampToValueAtTime(0, t + secs)
    }
    env = { t: t, secs: secs, hz0: hz, hz1: hz, audible: audible, prevHz: freqNow(ctx.currentTime), before: env && env.fade ? env : null }
    return wait((t - ctx.currentTime + secs) * 1000 + 60).then(function () {
      if (id !== run) throw 'stale'
    })
  }

  function wait(ms) {
    return new Promise(function (res) { setTimeout(res, ms) })
  }

  function ask() {
    var id = run
    show(['c-yn'])
    $('yes').focus({ preventScroll: true })
    return new Promise(function (res) { answer = res }).then(function (v) {
      if (id !== run) throw 'stale'
      return v
    })
  }
  $('yes').addEventListener('click', function () { if (answer) { var a = answer; answer = null; a(true) } })
  $('no').addEventListener('click', function () { if (answer) { var a = answer; answer = null; a(false) } })

  // ---- the flow ----
  var calibSent = false
  function start() {
    reset()
    if (!ensureAudio()) {
      say.textContent = T.noAudio
      return
    }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume()
    retried = false
    busy = true
    result = null
    reported = false
    setNeedle(from)
    calibrate()
  }

  function calibrate() {
    show([])
    say.textContent = T.check
    tone(E.CHECK_HZ, 1, true)
      .then(function () {
        say.textContent = T.hear
        return ask()
      })
      .then(function (yes) {
        if (!calibSent) {
          calibSent = true
          Lab.track('calib', { heard: yes ? 'yes' : 'no' })
        }
        if (yes) {
          Lab.play()
          sweepFrom(from)
        } else {
          busy = false
          say.textContent = T.calibNo
          show(['c-calib-no'])
        }
      })
      .catch(function () {})
  }

  function sweepFrom(hz) {
    show([])
    var id = run
    var dur = E.sweepSecs(hz)
    if (dur <= 0) return finish(null, 1)
    var t0 = ctx.currentTime + E.FADE + 0.03
    var g = gain.gain
    var f = osc.frequency
    f.cancelScheduledValues(t0)
    f.setValueAtTime(hz, t0)
    f.linearRampToValueAtTime(E.LOW, t0 + dur)
    g.cancelScheduledValues(t0)
    g.setValueAtTime(0, t0)
    g.linearRampToValueAtTime(E.GAIN, t0 + E.FADE)
    g.setValueAtTime(E.GAIN, t0 + dur - E.FADE)
    g.linearRampToValueAtTime(0, t0 + dur)
    env = { t: t0, secs: dur, hz0: hz, hz1: E.LOW, audible: true, prevHz: freqNow(ctx.currentTime), before: env && env.fade ? env : null }
    sweep = { t0: t0, from: hz }
    say.textContent = T.sweep
    tapnow.textContent = T.tapnow
    dial.disabled = false
    dial.classList.add('lit')
    dial.focus({ preventScroll: true })
    function frame() {
      if (id !== run || !sweep) return
      var t = ctx.currentTime - t0
      var now = E.freqAt(hz, t)
      setNeedle(now)
      readout.textContent = (now / 1000).toFixed(1) + ' ' + T.kHz
      dogs.hidden = !(hz >= 19000 && now > 18500)
      if (t >= dur) {
        endSweep()
        finish(null, 1)
        return
      }
      sweep.raf = requestAnimationFrame(frame)
    }
    sweep.raf = requestAnimationFrame(frame)
  }

  function endSweep() {
    if (sweep && sweep.raf) cancelAnimationFrame(sweep.raf)
    sweep = null
    dial.disabled = true
    dial.classList.remove('lit')
    tapnow.textContent = ''
    dogs.hidden = true
  }

  dial.addEventListener('click', function () {
    if (!sweep) return
    var t = ctx.currentTime - sweep.t0
    if (t < 0) return // the tone has not started yet
    var hz = E.freqAt(sweep.from, t)
    fadeOut()
    endSweep()
    setNeedle(hz)
    readout.textContent = (hz / 1000).toFixed(1) + ' ' + T.kHz
    confirmAt(hz)
  })

  function confirmAt(hz) {
    var plan = E.trials()
    var answers = []
    var i = 0
    function next() {
      if (i >= 3) return Promise.resolve()
      show([])
      say.textContent = T.trial(i + 1)
      return tone(hz, 1, plan[i])
        .then(function () {
          say.textContent = T.trialQ(i + 1)
          return ask()
        })
        .then(function (yes) {
          answers.push(yes)
          i++
          return next()
        })
    }
    var id = run
    next()
      .then(function () {
        var v = E.judge(plan, answers)
        if (v === 'ok') return finish(hz, 1)
        if (v === 'caught') {
          Lab.track('catch_fail')
          show([])
          if (retried) return finish(hz, 0)
          retried = true
          say.textContent = T.caught + ' ' + T.rescan
          return wait(1800).then(function () {
            if (id === run) sweepFrom(Math.min(from, hz + 1000))
          })
        }
        say.textContent = T.missed
        return wait(1200).then(function () {
          if (id === run) sweepFrom(hz)
        })
      })
      .catch(function () {})
  }

  function finish(hz, ok) {
    busy = false
    var out = outChoice()
    var tenths = hz == null ? null : E.score(hz, from)
    var b = E.band(tenths)
    result = { tenths: tenths, band: b, ok: ok, out: out }
    if (!reported) {
      reported = true
      Lab.track('result', { band: b.band, out: out, cap: from < E.TOP ? 'limited' : 'full', ok: ok ? 1 : 0 })
    }
    if (tenths != null && ok) Lab.deep()
    var react = document.querySelector('[data-lab-react]')
    if (react) react.hidden = false
    if (tenths == null) {
      setNeedle(E.LOW)
      readout.textContent = ''
      say.textContent = T.none
      show(['c-none', 'c-result'])
      $('cert').hidden = true
      $('share').hidden = true
      $('save').hidden = true
      $('duel').hidden = true
      return
    }
    setNeedle(tenths * 100)
    readout.textContent = k1(tenths) + ' ' + T.kHz
    say.textContent = T.done
    $('cert').hidden = false
    $('share').hidden = false
    $('save').hidden = false
    renderCert()
    if (shared) {
      var r = E.duel(tenths, shared.f)
      $('duel').hidden = false
      $('duel').textContent = T.duelLine(k1(tenths), k1(shared.f), T.duel[r])
      Lab.track('duel', { res: r })
    } else $('duel').hidden = true
    show(['c-result'])
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }

  function renderCert() {
    var c = $('cert')
    c.textContent = ''
    var r = result
    c.appendChild(el('div', 'c-title', T.title))
    var mini = el('div', 'mini')
    ;[8, 12, 16, 20].forEach(function (k) {
      var s = el('span', null, String(k))
      s.style.left = Math.min(96, Math.max(4, E.pct(k * 1000))) + '%'
      mini.appendChild(s)
    })
    var i = el('i')
    i.style.left = E.pct(r.tenths * 100) + '%'
    mini.appendChild(i)
    c.appendChild(mini)
    var dl = el('dl')
    ;[[T.top, k1(r.tenths) + ' ' + T.kHz], [T.ears, ZH ? r.band.zh : r.band.en]].forEach(function (row) {
      var d = el('div')
      d.appendChild(el('dt', null, row[0]))
      d.appendChild(el('dd', null, row[1]))
      dl.appendChild(d)
    })
    c.appendChild(dl)
    c.appendChild(el('p', 'rule', '* ' + T.rule))
    var j = T.jokes[E.joke(r.tenths)]
    if (j) c.appendChild(el('p', 'line', j))
    c.appendChild(el('div', 'stamp' + (r.out === 'hp' ? ' blue' : ''), T.out[r.out]))
    if (!r.ok) {
      c.appendChild(el('br'))
      c.appendChild(el('div', 'stamp', T.unconfirmed))
    }
    c.appendChild(el('div', 'foot', T.foot))
  }

  // ---- certificate as an image (drawn again on a canvas, no libraries) ----
  function wrap(g, text, x, y, w, lh) {
    var words = ZH ? Array.from(text) : text.split(' ')
    var line = ''
    for (var n = 0; n < words.length; n++) {
      var test = line + (line && !ZH ? ' ' : '') + words[n]
      if (g.measureText(test).width > w && line) {
        g.fillText(line, x, y)
        y += lh
        line = words[n]
      } else line = test
    }
    if (line) g.fillText(line, x, y)
    return y + lh
  }

  function drawCert() {
    var r = result
    var W = 720
    var H = 500
    var cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    var g = cv.getContext('2d')
    var font = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif'
    g.fillStyle = '#f6edd8'
    g.fillRect(0, 0, W, H)
    g.strokeStyle = '#c9b48a'
    g.lineWidth = 4
    g.strokeRect(10, 10, W - 20, H - 20)
    g.fillStyle = '#2d2216'
    g.textAlign = 'center'
    g.font = '800 26px ' + font
    g.fillText(T.title.toUpperCase(), W / 2, 60)
    // dial strip
    var x0 = 60
    var x1 = W - 60
    var grd = g.createLinearGradient(0, 85, 0, 135)
    grd.addColorStop(0, '#ffe3a1')
    grd.addColorStop(1, '#e0ab4f')
    g.fillStyle = grd
    g.fillRect(x0 - 20, 85, x1 - x0 + 40, 50)
    g.fillStyle = '#3a2310'
    g.font = '700 16px ui-monospace, Menlo, monospace'
    for (var k = 8; k <= 20; k += 2) {
      var x = x0 + ((k - 8) / 12) * (x1 - x0)
      g.fillRect(x - 1, 112, 2, 10)
      g.fillText(String(k), x, 104)
    }
    var nx = x0 + (E.pct(r.tenths * 100) / 100) * (x1 - x0)
    g.fillStyle = '#d8321f'
    g.fillRect(nx - 2, 88, 4, 44)
    g.fillStyle = '#2d2216'
    g.textAlign = 'left'
    g.font = '500 24px ' + font
    g.fillText(T.top, 60, 190)
    g.fillText(T.ears, 60, 232)
    g.textAlign = 'right'
    g.font = '800 30px ' + font
    g.fillText(k1(r.tenths) + ' kHz', W - 60, 190)
    g.fillText(ZH ? r.band.zh : r.band.en, W - 60, 232)
    g.textAlign = 'left'
    g.font = '400 17px ' + font
    g.fillStyle = '#6b5a45'
    g.fillText('* ' + T.rule, 60, 262)
    g.fillStyle = '#2d2216'
    g.font = '400 19px ' + font
    var y = 300
    var j = T.jokes[E.joke(r.tenths)]
    if (j) y = wrap(g, j, 60, y, W - 120, 26)
    g.font = '800 18px ' + font
    g.fillStyle = r.out === 'hp' ? '#2f5d8a' : '#9b2a1a'
    y = wrap(g, T.out[r.out], 60, y + 8, W - 120, 24)
    if (!r.ok) {
      g.fillStyle = '#9b2a1a'
      y = wrap(g, T.unconfirmed, 60, y + 4, W - 120, 24)
    }
    g.fillStyle = '#6b5a45'
    g.textAlign = 'center'
    g.font = '400 16px ' + font
    g.fillText(T.foot + ' · lab.integ.life/ear-age', W / 2, H - 30)
    return cv
  }

  $('save').addEventListener('click', function () {
    if (!result || result.tenths == null) return
    var cv = drawCert()
    cv.toBlob(function (blob) {
      if (!blob) return
      var a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'ear-age-' + k1(result.tenths) + 'khz.png'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(function () { URL.revokeObjectURL(a.href) }, 4000)
      $('share-status').textContent = T.saved
      Lab.done()
    }, 'image/png')
  })

  $('share').addEventListener('click', function () {
    if (!result || result.tenths == null) return
    var b = ZH ? result.band.zh : result.band.en
    Lab.share({ text: T.shareText(k1(result.tenths), b), query: 'f=' + result.tenths + '&o=' + result.out }).then(function (m) {
      if (!m) return
      if (m === 'copy') $('share-status').textContent = T.copied
      Lab.done()
    })
  })

  // ---- reset / stop ----
  function reset() {
    run++
    answer = null
    if (sweep) endSweep()
    fadeOut()
    show(['c-start'])
  }

  function stopHidden() {
    if (!ctx) return
    if (busy) {
      busy = false
      reset()
      say.textContent = T.stopped
    } else fadeOut()
    if (ctx.state === 'running' && ctx.suspend) setTimeout(function () { if (document.hidden && ctx.state === 'running') ctx.suspend() }, 200)
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopHidden() })
  window.addEventListener('pagehide', stopHidden)

  $('start').addEventListener('click', start)
  $('replay').addEventListener('click', function () {
    run++
    answer = null
    busy = true
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume()
    calibrate()
  })
  $('again').addEventListener('click', start)
  show(['c-start'])
})()
