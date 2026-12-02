// Scratch Reveal: a gold scratch-off card with news under it. One canvas (wood, card, foil, shavings,
// confetti, coin); the maker writes the news into the link's #fragment, so it never reaches a server or GA.
// Shared things (GA, reactions, share, cross-links) come from /kit.js. Only numbers and enums are tracked.
//
// The feel is ported from scratch.integ.life (rewritten small, no framework): coin-edge brush with comb
// notches, first pass leaves gold residue and a second pass cleans it, shavings slide to the card's lower
// edge and heap on the table, scrape sound synthesised from noise and tied to finger speed, light haptics.
;(function () {
  'use strict'
  var noop = function () {}
  var lab = window.Lab || { play: noop, deep: noop, done: noop, track: noop, share: function () { return Promise.resolve(null) } }

  var ZH = /^zh/i.test(document.documentElement.lang || '')
  var MAX_CHARS = 40
  var PEEL_AT = 0.6 // share of the gold scratched when the rest peels off by itself
  var SLOW_SECS = 30 // slower than this gets "Took your time."

  // Odds lines. "About 50/50": slightly more boys are born than girls (roughly 105 to 100), so "about" does the work.
  // Twins, "roughly 3 in 100": US twin birth rate 30.1 per 1,000 live births (CDC/NCHS FastStats "Multiple Births",
  // from Births: Final Data for 2024, tables E and 12), https://www.cdc.gov/nchs/fastats/multiple.htm, checked 2026-12-02.
  var T = ZH
    ? {
        say: '刮开才知道。',
        sayGot: '有人有消息要告诉你。刮开才知道。',
        sayDemo: '……这是演示卡。下面做一张你自己的。',
        sayPreview: '这是你的卡（预览）。在这里刮不会影响对方那张。',
        sayDone: '揭晓了。',
        kicker: '宝宝消息 · 刮开卡',
        head: { d: '是……', g: '是……', b: '是……', t: '是……', c: '猜猜……' },
        big: { d: '一张演示卡。', g: '女孩！', b: '男孩！', t: '双胞胎！' },
        sub: { d: '下面做一张你自己的。', g: '', b: '', t: '一次来两个。', c: '' },
        odds: '概率：大约一半一半。',
        oddsT: '双胞胎的概率：大约百分之三。',
        oddsC: '概率：只有你知道。',
        noSmoke: '没有彩烟，没有烟花，也没有蛋糕要切。',
        void: '已经知道答案的人刮开，本卡作废。',
        stamp: '现在，请装作很惊讶。',
        stampSlow: '你可真沉得住气。',
        secs: function (n) {
          return n + ' 秒'
        },
        copied: '链接已复制。',
        shared: '已发出。',
        madeNote: '链接做好了。上面那张就是对方会看到的卡，还盖着。',
        result: '结果',
        stampLabel: '盖章',
        took: '刮了',
      }
    : {
        say: 'Scratch to find out.',
        sayGot: 'Someone has news. Scratch to find out.',
        sayDemo: '…a demo. Make yours below.',
        sayPreview: 'Your card (preview). Scratching it here does not spoil theirs.',
        sayDone: 'Revealed.',
        kicker: 'BABY NEWS · SCRATCH CARD',
        // girl, boy and twins share one header so a covered card gives nothing away
        head: { d: "IT'S A …", g: "IT'S A …", b: "IT'S A …", t: "IT'S A …", c: 'GUESS WHAT …' },
        big: { d: 'DEMO.', g: 'GIRL!', b: 'BOY!', t: 'TWINS!' },
        sub: { d: 'Make yours below.', g: '', b: '', t: 'Two at once.', c: '' },
        odds: 'Odds: about 50/50.',
        oddsT: 'Odds of twins: roughly 3 in 100.',
        oddsC: 'Odds: only you know.',
        noSmoke: 'No smoke, no fireworks, no cake to cut.',
        void: 'Void if scratched by someone who already knows.',
        stamp: 'Now act surprised.',
        stampSlow: 'Took your time.',
        secs: function (n) {
          return n + (n === 1 ? ' second' : ' seconds')
        },
        copied: 'Link copied.',
        shared: 'Sent.',
        madeNote: 'Link ready. The card above is what they will see, still covered.',
        result: 'Result',
        stampLabel: 'Stamp',
        took: 'Scratched in',
      }
  var PRESET = { g: 'girl', b: 'boy', t: 'twins', c: 'custom' }
  var INK = '#2B2340'
  var TONE = { g: '#D8577F', b: '#3E7CC0', t: '#8A5CC0', c: INK, d: '#9A7420' }
  var CONFETTI = {
    g: ['#F48FB1', '#F06292', '#FFC1D6', '#FFFFFF', '#E8C15A'],
    b: ['#64B5F6', '#90CAF9', '#1E88E5', '#FFFFFF', '#E8C15A'],
    gold: ['#E8C15A', '#F5DC8C', '#C99A2E', '#FFF3C4', '#FFFFFF'],
  }

  // ---------- the link: #m=<base64url("v1:<nonce>:<kind>:<text>")> ----------

  // control, zero-width, line-separator and bidi-override characters (built from code points so the source stays ASCII)
  var BAD = new RegExp(
    '[' +
      [[0x00, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x2028, 0x202e], [0x2060, 0x2069], [0xfeff, 0xfeff]]
        .map(function (r) {
          return '\\u' + r[0].toString(16).padStart(4, '0') + '-\\u' + r[1].toString(16).padStart(4, '0')
        })
        .join('') +
      ']',
    'g',
  )
  function cleanText(s) {
    s = String(s || '')
      // plain text only
      .replace(BAD, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return Array.from(s).slice(0, MAX_CHARS).join('').trim()
  }
  function b64url(bytes) {
    var bin = ''
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  // Link format: base64url(3 random bytes + "v1:<kind>:<text>" XOR a keystream seeded by those bytes).
  // Not encryption: it only stops a girl link and a boy link from being told apart by eye.
  function mix(seedBytes, bytes) {
    var ks = rng(((seedBytes[0] << 16) | (seedBytes[1] << 8) | seedBytes[2]) + 1)
    var out = new Uint8Array(bytes.length)
    for (var i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ ((ks() * 256) | 0)
    return out
  }
  function encodeNews(kind, text) {
    var n = new Uint8Array(3)
    ;(window.crypto || window.msCrypto).getRandomValues(n)
    var body = mix(n, new TextEncoder().encode('v1:' + kind + ':' + (kind === 'c' ? cleanText(text) : '')))
    var all = new Uint8Array(3 + body.length)
    all.set(n, 0)
    all.set(body, 3)
    return 'm=' + b64url(all)
  }
  /** The news in this page's #fragment, or null (no link, or a garbled one: the demo card then). */
  function readNews(hash) {
    try {
      var m = /^#m=([A-Za-z0-9_-]{10,400})$/.exec(hash || '')
      if (!m) return null
      var b = m[1].replace(/-/g, '+').replace(/_/g, '/')
      var bin = atob(b + '==='.slice((b.length + 3) % 4))
      var bytes = new Uint8Array(bin.length)
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      var s = new TextDecoder('utf-8', { fatal: true }).decode(mix(bytes.subarray(0, 3), bytes.subarray(3)))
      var p = /^v1:([gbtc]):([\s\S]*)$/.exec(s)
      if (!p) return null
      if (p[1] !== 'c') return { kind: p[1], text: '' }
      var text = cleanText(p[2])
      return text ? { kind: 'c', text: text } : null
    } catch (e) {
      return null
    }
  }

  // ---------- small helpers ----------

  var DEG = Math.PI / 180
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v
  }
  function rng(seed) {
    var s = seed >>> 0 || 1
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }
  }
  function rr(r, a, b) {
    return a + (b - a) * r()
  }
  function canvas(w, h) {
    var c = document.createElement('canvas')
    c.width = Math.max(1, Math.ceil(w))
    c.height = Math.max(1, Math.ceil(h))
    return c
  }
  function ctx2d(c) {
    return c.getContext('2d')
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath()
    g.moveTo(x + r, y)
    g.arcTo(x + w, y, x + w, y + h, r)
    g.arcTo(x + w, y + h, x, y + h, r)
    g.arcTo(x, y + h, x, y, r)
    g.arcTo(x, y, x + w, y, r)
    g.closePath()
  }
  var SANS = 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", "Segoe UI", sans-serif'
  var ROUND = 'ui-rounded, "SF Pro Rounded", ' + SANS
  var MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
  function fit(g, text, weight, size, family, max, min) {
    var fs = size
    g.font = weight + ' ' + fs + 'px ' + family
    while (fs > min && g.measureText(text).width > max) {
      fs = Math.max(min, fs * 0.94)
      g.font = weight + ' ' + fs + 'px ' + family
    }
    return fs
  }
  /** Word wrap (CJK by character) into at most `lines` lines. */
  function wrap(g, text, max, lines, breakWords) {
    var cjk = /[　-鿿＀-￯]/.test(text)
    var units = []
    var tooWide = false
    ;(cjk ? Array.from(text) : text.split(/(?=\s)/)).forEach(function (u) {
      // a word wider than the line: smaller type first; only at the smallest size break it between characters
      if (g.measureText(u.trim()).width > max) {
        tooWide = true
        units.push.apply(units, Array.from(u))
      } else units.push(u)
    })
    if (tooWide && !breakWords) return null
    var out = []
    var cur = ''
    units.forEach(function (u) {
      if (g.measureText(cur + u).width > max && cur.trim()) {
        out.push(cur.trim())
        cur = u.trim()
      } else cur += u
    })
    if (cur.trim()) out.push(cur.trim())
    return out.length > lines ? null : out
  }
  function haptic(p) {
    try {
      if (navigator.vibrate) navigator.vibrate(p)
    } catch (e) {
      /* unsupported */
    }
  }

  // ---------- sound: everything synthesised ----------

  var audio = (function () {
    var ctx = null
    var master = null
    var noiseBuf = null
    function unlock() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return
        try {
          ctx = new AC({ latencyHint: 'interactive' })
        } catch (e) {
          return
        }
        var comp = ctx.createDynamicsCompressor()
        comp.threshold.value = -12
        comp.ratio.value = 4
        master = ctx.createGain()
        master.gain.value = 0.9
        master.connect(comp).connect(ctx.destination)
        var len = ctx.sampleRate * 2
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
        var d = noiseBuf.getChannelData(0)
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
      }
      if (ctx.state !== 'running') ctx.resume().catch(noop)
    }
    function tone(o) {
      if (!ctx) return
      var t0 = ctx.currentTime + (o.delay || 0)
      var dur = o.dur || 0.2
      var osc = ctx.createOscillator()
      osc.type = o.type || 'sine'
      osc.frequency.setValueAtTime(o.freq, t0)
      if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t0 + dur)
      var g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(o.gain || 0.3, t0 + (o.attack || 0.004))
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(g).connect(master)
      osc.start(t0)
      osc.stop(t0 + dur + 0.02)
    }
    function noise(o) {
      if (!ctx) return
      var t0 = ctx.currentTime + (o.delay || 0)
      var dur = o.dur || 0.3
      var src = ctx.createBufferSource()
      src.buffer = noiseBuf
      src.loop = true
      var f = ctx.createBiquadFilter()
      f.type = o.filter || 'lowpass'
      f.frequency.setValueAtTime(o.freq || 2000, t0)
      if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(o.freqEnd, t0 + dur)
      f.Q.value = o.q || 0.8
      var g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(o.gain || 0.4, t0 + (o.attack || 0.003))
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      src.connect(f).connect(g).connect(master)
      src.start(t0, Math.random() * 1.5)
      src.stop(t0 + dur + 0.02)
    }
    return {
      unlock: unlock,
      /** the coin touching the card: a tiny click and ping */
      tick: function () {
        var p = 1 + (Math.random() * 2 - 1) * 0.04
        noise({ dur: 0.005, gain: 0.16, filter: 'bandpass', freq: 3000 * p, q: 2, attack: 0.0005 })
        tone({ freq: 5200 * p, dur: 0.045, gain: 0.05, attack: 0.001 })
      },
      /** one continuous scrape per finger: bright scritch on foil, duller on paper, silent off the card */
      scrape: function () {
        if (!ctx) return { set: noop, stop: noop }
        var t0 = ctx.currentTime
        var src = ctx.createBufferSource()
        src.buffer = noiseBuf
        src.loop = true
        var bpA = ctx.createBiquadFilter()
        bpA.type = 'bandpass'
        bpA.frequency.value = 3200
        bpA.Q.value = 1.2
        var amA = ctx.createGain()
        amA.gain.value = 0.5
        var mod = ctx.createBufferSource()
        mod.buffer = noiseBuf
        mod.loop = true
        var modBp = ctx.createBiquadFilter()
        modBp.type = 'bandpass'
        modBp.frequency.value = 65
        modBp.Q.value = 0.9
        var depth = ctx.createGain()
        depth.gain.value = 1.5
        mod.connect(modBp).connect(depth).connect(amA.gain)
        var bpB = ctx.createBiquadFilter()
        bpB.type = 'bandpass'
        bpB.frequency.value = 420
        bpB.Q.value = 0.8
        var gB = ctx.createGain()
        gB.gain.value = 0.25
        var out = ctx.createGain()
        out.gain.value = 0
        src.connect(bpA).connect(amA).connect(out)
        src.connect(bpB).connect(gB).connect(out)
        out.connect(master)
        src.start(t0, Math.random() * 1.5)
        mod.start(t0, Math.random() * 1.5)
        var stopped = false
        return {
          set: function (speed, foil, onCard) {
            if (stopped) return
            var t = ctx.currentTime
            var sf = clamp(speed / 1200, 0, 1)
            bpA.frequency.setTargetAtTime(1300 + (3200 + 1200 * sf - 1300) * foil, t, 0.015)
            depth.gain.setTargetAtTime((0.2 + 0.3 * foil) * 3, t, 0.015)
            out.gain.setTargetAtTime(onCard ? 0.22 * sf * (0.4 + 0.6 * foil) : 0, t, 0.015)
          },
          stop: function () {
            if (stopped) return
            stopped = true
            var t = ctx.currentTime
            out.gain.setTargetAtTime(0, t, 0.02)
            src.stop(t + 0.15)
            mod.stop(t + 0.15)
          },
        }
      },
      /** the rest of the gold lets go: a dry rip, then a soft pop and two bright notes */
      peel: function () {
        noise({ dur: 0.28, gain: 0.32, filter: 'bandpass', freq: 2600, freqEnd: 900, q: 0.9 })
        noise({ dur: 0.09, gain: 0.35, filter: 'lowpass', freq: 1400, delay: 0.24 })
        tone({ freq: 880, dur: 0.35, gain: 0.08, delay: 0.26 })
        tone({ freq: 1318.5, dur: 0.5, gain: 0.07, delay: 0.34 })
      },
      /** the rubber stamp landing */
      stamp: function () {
        noise({ dur: 0.07, gain: 0.5, filter: 'lowpass', freq: 700 })
        tone({ freq: 140, freqEnd: 70, dur: 0.12, gain: 0.35 })
      },
      suspend: function () {
        if (ctx && ctx.state === 'running') ctx.suspend().catch(noop)
      },
    }
  })()

  // ---------- the card's geometry, in U (card width = 20 U) ----------

  var CW_U = 20
  var CH_U = 26
  var FOIL = { x: 2, y: 6.7, w: 16, h: 9.6 }
  var CELL = 0.5
  var COLS = Math.ceil(FOIL.w / CELL)
  var ROWS = Math.ceil(FOIL.h / CELL)
  var STEP_U = 0.22
  var SECOND_PASS_MS = 250
  var ROT = -1.2 * DEG

  // ---------- page elements ----------

  var stageEl = document.getElementById('stage')
  var cv = document.getElementById('cv')
  var sayEl = document.getElementById('say')
  var reactEl = document.querySelector('[data-lab-react]')
  var afterEl = document.getElementById('after')
  if (!cv || !cv.getContext) return
  var g = cv.getContext('2d')

  // ---------- state ----------

  var L = null // layout
  var wood = null // baked table (shavings get pressed into it)
  var card = null
  var ptrs = new Map()
  var fading = []
  var shav = []
  var confetti = []
  var brushes = []
  var coinSp = null
  var rest = 1 // 1: coin lies on the table
  var chip = rng((Math.random() * 1e9) >>> 0)
  var strokeSeq = 0
  var news = readNews(location.hash)
  var role = news ? 'recipient' : 'demo'
  var played = false
  var running = false
  var lastT = 0
  var T0 = performance.now()

  function layout() {
    var w = stageEl.clientWidth || 360
    var dpr = Math.min(2, window.devicePixelRatio || 1)
    var cw = Math.min(w * 0.9, 430)
    var U = cw / CW_U
    var ch = CH_U * U
    // 1.1 U above the card, 5.3 U of table below it for the coin (keep in step with #cv's CSS height)
    var h = Math.round(ch + 6.4 * U)
    return { w: w, h: h, dpr: dpr, U: U, K: U * dpr, CW: cw, CH: ch, cx: w / 2, cy: 1.1 * U + ch / 2 }
  }

  /** screen css px -> card U */
  function toCard(x, y) {
    var dx = x - L.cx
    var dy = y - L.cy
    var c = Math.cos(-ROT)
    var s = Math.sin(-ROT)
    return [(dx * c - dy * s + L.CW / 2) / L.U, (dx * s + dy * c + L.CH / 2) / L.U]
  }
  function toScreen(ux, uy) {
    var dx = ux * L.U - L.CW / 2
    var dy = uy * L.U - L.CH / 2
    var c = Math.cos(ROT)
    var s = Math.sin(ROT)
    return [L.cx + dx * c - dy * s, L.cy + dx * s + dy * c]
  }
  function onCard(ux, uy) {
    return ux >= 0 && ux <= CW_U && uy >= 0 && uy <= CH_U
  }
  function restCoinPos() {
    return { x: L.cx + 0.34 * L.CW, y: L.cy + L.CH / 2 + 2.7 * L.U }
  }

  // ---------- baking: table, paper, foil, brushes, coin ----------

  function bakeWood() {
    var W = Math.round(L.w * L.dpr)
    var H = Math.round(L.h * L.dpr)
    var c = canvas(W, H)
    var w = ctx2d(c)
    var r = rng(77)
    var base = w.createLinearGradient(0, 0, W, H)
    base.addColorStop(0, '#9A6A40')
    base.addColorStop(1, '#7A4E2B')
    w.fillStyle = base
    w.fillRect(0, 0, W, H)
    // planks across, each a slightly different tone, with long wavy grain
    var plank = 5.2 * L.K
    for (var y = 0, i = 0; y < H; y += plank, i++) {
      w.fillStyle = 'rgba(' + (i % 2 ? '255,220,170,0.05' : '40,20,5,0.06') + ')'
      w.fillRect(0, y, W, plank)
      w.strokeStyle = 'rgba(40,20,5,0.35)'
      w.lineWidth = Math.max(1, L.dpr)
      w.beginPath()
      w.moveTo(0, y + 0.5)
      w.lineTo(W, y + 0.5)
      w.stroke()
      for (var k = 0; k < 16; k++) {
        var gy = y + rr(r, 0.1, 0.9) * plank
        var amp = rr(r, 0.5, 3) * L.dpr
        var f = rr(r, 0.004, 0.012) / L.dpr
        var ph = rr(r, 0, 6.28)
        w.strokeStyle = r() < 0.5 ? 'rgba(50,25,8,0.16)' : 'rgba(255,225,180,0.08)'
        w.lineWidth = rr(r, 0.5, 1.6) * L.dpr
        w.beginPath()
        for (var x = 0; x <= W; x += 12) {
          var yy = gy + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1 + ph * 2) * amp * 0.3
          if (x) w.lineTo(x, yy)
          else w.moveTo(x, yy)
        }
        w.stroke()
      }
    }
    // lamp light from the upper left, dark corners
    var lg = w.createRadialGradient(0.35 * W, 0.2 * H, 0, 0.35 * W, 0.2 * H, 0.9 * Math.max(W, H))
    lg.addColorStop(0, 'rgba(255,230,180,0.18)')
    lg.addColorStop(0.5, 'rgba(0,0,0,0)')
    lg.addColorStop(1, 'rgba(20,8,0,0.45)')
    w.fillStyle = lg
    w.fillRect(0, 0, W, H)
    return c
  }

  function bakeShadow() {
    var m = 2
    var c = canvas((CW_U + 2 * m) * L.K * 0.5, (CH_U + 2 * m) * L.K * 0.5)
    var s = ctx2d(c)
    var k = L.K * 0.5
    s.filter = 'blur(' + 0.5 * k + 'px)'
    s.fillStyle = 'rgba(20,8,0,0.55)'
    rrect(s, m * k, m * k, CW_U * k, CH_U * k, 0.5 * k)
    s.fill()
    return { c: c, m: m }
  }

  /** The paper, with the news printed in the panel the gold will cover. */
  function bakePaper(kind, text, opened) {
    var K = L.K
    var c = canvas(CW_U * K, CH_U * K)
    var p = ctx2d(c)
    p.scale(K, K)
    var r = rng(4242)
    // ticket paper with two punched notches
    p.save()
    rrect(p, 0, 0, CW_U, CH_U, 0.55)
    p.clip()
    p.fillStyle = '#FBF5E6'
    p.fillRect(0, 0, CW_U, CH_U)
    p.fillStyle = 'rgba(120,90,40,0.05)'
    for (var i = 0; i < 900; i++) p.fillRect(r() * CW_U, r() * CH_U, 0.05, 0.05)
    // header band: half pink, half blue (it really is about 50/50)
    p.fillStyle = '#F7CAD8'
    p.fillRect(0, 0, CW_U / 2, 5.6)
    p.fillStyle = '#C6DFF4'
    p.fillRect(CW_U / 2, 0, CW_U / 2, 5.6)
    p.fillStyle = 'rgba(255,255,255,0.35)'
    for (var x = -6; x < CW_U + 6; x += 1.1) {
      p.beginPath()
      p.moveTo(x, 0)
      p.lineTo(x + 0.45, 0)
      p.lineTo(x + 0.45 + 5.6 * 0.5, 5.6)
      p.lineTo(x + 5.6 * 0.5, 5.6)
      p.fill()
    }
    p.restore()
    // borders
    p.strokeStyle = '#C99A2E'
    p.lineWidth = 0.16
    rrect(p, 0.45, 0.45, CW_U - 0.9, CH_U - 0.9, 0.35)
    p.stroke()
    p.strokeStyle = 'rgba(201,154,46,0.6)'
    p.lineWidth = 0.05
    rrect(p, 0.7, 0.7, CW_U - 1.4, CH_U - 1.4, 0.25)
    p.stroke()
    // header text
    p.textAlign = 'center'
    p.textBaseline = 'alphabetic'
    p.fillStyle = 'rgba(43,35,64,0.7)'
    fit(p, T.kicker, '700', 0.62, SANS, 15, 0.4)
    p.fillText(T.kicker, CW_U / 2, 1.85)
    p.fillStyle = INK
    var head = T.head[kind]
    fit(p, head, '900', 2.5, ROUND, 15.5, 1.2)
    p.fillText(head, CW_U / 2, 4.55)
    // little stars either side of the title
    star(p, 2.3, 3.6, 0.42, '#E8C15A')
    star(p, 17.7, 3.6, 0.42, '#E8C15A')
    star(p, 3.3, 2.2, 0.22, '#FFFFFF')
    star(p, 16.8, 2.2, 0.22, '#FFFFFF')

    // the hidden panel: a sunburst in the news colour, then the news
    var f = FOIL
    var tone = TONE[kind]
    p.save()
    rrect(p, f.x, f.y, f.w, f.h, 0.3)
    p.clip()
    p.fillStyle = '#FFFDF6'
    p.fillRect(f.x, f.y, f.w, f.h)
    p.translate(f.x + f.w / 2, f.y + f.h / 2)
    p.fillStyle = kind === 'g' ? 'rgba(244,143,177,0.16)' : kind === 'b' ? 'rgba(100,181,246,0.16)' : 'rgba(232,193,90,0.18)'
    for (var a = 0; a < 24; a++) {
      p.beginPath()
      p.moveTo(0, 0)
      p.arc(0, 0, 14, (a * 15) * DEG, (a * 15 + 7.5) * DEG)
      p.fill()
    }
    p.restore()
    p.strokeStyle = 'rgba(201,154,46,0.5)'
    p.lineWidth = 0.06
    p.setLineDash([0.25, 0.2])
    rrect(p, f.x + 0.35, f.y + 0.35, f.w - 0.7, f.h - 0.7, 0.2)
    p.stroke()
    p.setLineDash([])
    var big = kind === 'c' ? text : T.big[kind]
    var sub = T.sub[kind]
    var cx = f.x + f.w / 2
    var maxW = f.w - 1.8
    p.fillStyle = tone
    var lines = null
    var fs = 3.4
    for (var pass = 0; pass < 2 && !lines; pass++)
      for (fs = 3.4; fs >= 1.05; fs *= 0.93) {
        p.font = '900 ' + fs + 'px ' + ROUND
        lines = wrap(p, big, maxW, kind === 'c' ? 3 : 1, pass === 1)
        if (lines) break
      }
    if (!lines) {
      p.font = '900 1.05px ' + ROUND
      lines = [big]
    }
    var lh = fs * 1.12
    var blockH = lines.length * lh + (sub ? 1.3 : 0)
    // a little above centre, leaving the panel's lower edge for the stamp
    var y = f.y + f.h / 2 - 0.6 - blockH / 2 + fs * 0.85
    p.textAlign = 'center'
    lines.forEach(function (ln) {
      p.fillText(ln, cx, y, maxW)
      y += lh
    })
    if (sub) {
      p.fillStyle = 'rgba(43,35,64,0.75)'
      fit(p, sub, '600', 0.85, SANS, maxW, 0.5)
      p.fillText(sub, cx, y - lh + fs * 0.3 + 1.1)
    }
    if (kind === 'g' || kind === 'b') {
      heart(p, f.x + 2.2, f.y + 2.2, 0.55, tone)
      heart(p, f.x + f.w - 2.2, f.y + f.h - 2.1, 0.55, tone)
    }
    if (kind === 't') {
      heart(p, f.x + 2.0, f.y + 2.1, 0.45, '#F06292')
      heart(p, f.x + 2.9, f.y + 2.5, 0.45, '#42A5F5')
    }

    // the small print under the panel
    // Girl, boy and twins print the same line while covered (the card must not give the twins away);
    // once a twins card is open, the 50/50 is struck out and corrected by hand in red.
    p.textAlign = 'center'
    p.fillStyle = INK
    var SERIF = 'Georgia, "Songti SC", serif'
    var odds = kind === 'c' ? T.oddsC : T.odds
    if (kind === 't' && opened) {
      var fs0 = fit(p, odds, 'italic 700', 0.8, SERIF, 16, 0.5)
      p.fillText(odds, CW_U / 2, 17.45)
      var ow = p.measureText(odds).width
      p.strokeStyle = '#C8323C'
      p.lineWidth = 0.09
      p.beginPath()
      p.moveTo(CW_U / 2 - ow / 2 - 0.2, 17.45 - fs0 * 0.3)
      p.lineTo(CW_U / 2 + ow / 2 + 0.2, 17.45 - fs0 * 0.36)
      p.stroke()
      p.fillStyle = '#C8323C'
      fit(p, T.oddsT, 'italic 700', 0.78, SERIF, 16, 0.45)
      p.fillText(T.oddsT, CW_U / 2, 18.6)
    } else {
      fit(p, odds, 'italic 700', 0.95, SERIF, 16, 0.5)
      p.fillText(odds, CW_U / 2, 18.0)
    }
    p.strokeStyle = 'rgba(43,35,64,0.3)'
    p.lineWidth = 0.05
    p.setLineDash([0.3, 0.25])
    p.beginPath()
    p.moveTo(1.6, 19.0)
    p.lineTo(CW_U - 1.6, 19.0)
    p.stroke()
    p.setLineDash([])
    p.fillStyle = 'rgba(43,35,64,0.85)'
    fit(p, T.noSmoke, '600', 0.78, SANS, 16.4, 0.45)
    p.fillText(T.noSmoke, CW_U / 2, 20.3)
    p.fillStyle = 'rgba(43,35,64,0.55)'
    fit(p, T.void, '400', 0.6, SANS, 16.4, 0.4)
    p.fillText(T.void, CW_U / 2, 21.4)
    // barcode and serial: it is a ticket
    var bx = 1.9
    var rb = rng(99)
    p.fillStyle = INK
    while (bx < 9.2) {
      var bw = rr(rb, 0.06, 0.2)
      p.fillRect(bx, 22.5, bw, 1.9)
      bx += bw + rr(rb, 0.06, 0.18)
    }
    p.textAlign = 'right'
    p.font = '500 0.6px ' + MONO
    p.fillStyle = 'rgba(43,35,64,0.7)'
    p.fillText('No. 2612-' + String(1000 + ((Math.random() * 9000) | 0)), CW_U - 1.9, 23.3)
    p.fillText('1 : 1 · 50 / 50', CW_U - 1.9, 24.25)
    return c
  }
  function star(p, x, y, r, col) {
    p.fillStyle = col
    p.beginPath()
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + (i * Math.PI) / 5
      var rad = i % 2 ? r * 0.45 : r
      p.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad)
    }
    p.closePath()
    p.fill()
  }
  function heart(p, x, y, s, col) {
    p.fillStyle = col
    p.beginPath()
    p.moveTo(x, y + s * 0.9)
    p.bezierCurveTo(x - s * 1.3, y, x - s * 0.7, y - s, x, y - s * 0.35)
    p.bezierCurveTo(x + s * 0.7, y - s, x + s * 1.3, y, x, y + s * 0.9)
    p.fill()
  }

  var grainTile = null
  function grain() {
    if (grainTile) return grainTile
    var r = rng(424242)
    grainTile = new Int8Array(128 * 128)
    for (var i = 0; i < grainTile.length; i++) grainTile[i] = Math.round((r() * 2 - 1) * 7)
    return grainTile
  }

  /** Gold foil: gradient, grain, brushed streaks, an overprinted "?" pattern, a rim. */
  function bakeFoil() {
    var K = L.K
    var W = Math.ceil(FOIL.w * K)
    var H = Math.ceil(FOIL.h * K)
    var c = canvas(W, H)
    // read back twice (grain here, residue colours in bakeResidue): keep it on the CPU
    var f = c.getContext('2d', { willReadFrequently: true })
    var r = rng(1717)
    f.save()
    rrect(f, 0, 0, W, H, 0.3 * K)
    f.clip()
    var lg = f.createLinearGradient(0, 0, W, H)
    lg.addColorStop(0, '#E9C766')
    lg.addColorStop(0.5, '#D9B04A')
    lg.addColorStop(1, '#C4972F')
    f.fillStyle = lg
    f.fillRect(0, 0, W, H)
    var img = f.getImageData(0, 0, W, H)
    var d = img.data
    var tile = grain()
    for (var y = 0; y < H; y++) {
      var ty = (y & 127) * 128
      for (var x = 0; x < W; x++) {
        var v = tile[ty + (x & 127)]
        var i = (y * W + x) * 4
        d[i] += v
        d[i + 1] += v
        d[i + 2] += v * 0.6
      }
    }
    f.putImageData(img, 0, 0)
    f.lineWidth = Math.max(1, L.dpr * 0.6)
    for (var s = 0; s < 260; s++) {
      var len = rr(r, 20, 110) * L.dpr * 0.6
      var sx = rr(r, -len, W)
      var sy = rr(r, 0, H)
      f.strokeStyle = r() < 0.5 ? 'rgba(255,248,220,0.08)' : 'rgba(120,80,10,0.07)'
      f.beginPath()
      f.moveTo(sx, sy)
      f.lineTo(sx + len, sy + rr(r, -0.6, 0.6))
      f.stroke()
    }
    f.translate(W / 2, H / 2)
    f.rotate(-16 * DEG)
    f.fillStyle = 'rgba(140,100,20,0.33)'
    f.textAlign = 'center'
    f.textBaseline = 'middle'
    var word = ZH ? '刮开' : 'SCRATCH'
    var bw = 3.6 * K
    var bh = 1.6 * K
    var R = Math.hypot(W, H) / 2 + bw
    for (var j = Math.floor(-R / bh); j <= R / bh; j++) {
      var off = (j & 1) * bw * 0.5
      for (var ii = Math.floor(-R / bw) - 1; ii <= R / bw; ii++) {
        var px = ii * bw + off
        var py = j * bh
        f.font = '800 ' + 0.62 * K + 'px ' + SANS
        f.fillText(word, px, py)
        f.font = '900 ' + 0.75 * K + 'px ' + ROUND
        f.fillText('?', px + bw / 2, py)
      }
    }
    f.restore()
    f.strokeStyle = '#A57B1E'
    f.lineWidth = Math.max(1, L.dpr * 0.6)
    rrect(f, f.lineWidth / 2, f.lineWidth / 2, W - f.lineWidth, H - f.lineWidth, 0.3 * K)
    f.stroke()
    return c
  }

  /** Leftover gold flecks for the first pass (clusters of slivers, plus specks). */
  function bakeResidue(tex) {
    var W = tex.width
    var H = tex.height
    var c = canvas(W, H)
    var q = ctx2d(c)
    var pix = ctx2d(tex).getImageData(0, 0, W, H).data
    var r = rng(2323)
    var sample = function (x, y, dark) {
      var i = ((clamp(y | 0, 0, H - 1) * W + clamp(x | 0, 0, W - 1)) * 4) | 0
      return 'rgb(' + (pix[i] - dark) + ',' + (pix[i + 1] - dark) + ',' + (pix[i + 2] - dark) + ')'
    }
    var clusters = []
    for (var i = 0; i < 50; i++) clusters.push({ x: rr(r, 0, W), y: rr(r, 0, H), sx: rr(r, 0.6, 2.2) * L.K, sy: rr(r, 0.15, 0.5) * L.K })
    for (var n = 0; n < 900; n++) {
      var x, y
      if (r() < 0.62) {
        var cl = clusters[(r() * clusters.length) | 0]
        x = cl.x + (r() + r() + r() - 1.5) * cl.sx
        y = cl.y + (r() + r() - 1) * cl.sy
      } else {
        x = rr(r, 0, W)
        y = rr(r, 0, H)
      }
      var len = rr(r, 2, 13) * L.dpr
      var wd = rr(r, 1, 2) * L.dpr * 0.8
      var ang = rr(r, -25, 25) * DEG * 0.5
      q.globalAlpha = rr(r, 0.5, 0.9)
      q.fillStyle = sample(x, y, (rr(r, -6, 26)) | 0)
      q.save()
      q.translate(x, y)
      q.rotate(ang)
      q.beginPath()
      q.moveTo(0, 0)
      q.lineTo(len * 0.4, -wd * 0.5)
      q.lineTo(len, rr(r, -0.3, 0.3) * wd)
      q.lineTo(len * 0.45, wd * 0.5)
      q.closePath()
      q.fill()
      q.restore()
    }
    for (var k = 0; k < 450; k++) {
      q.globalAlpha = rr(r, 0.5, 0.9)
      var xx = rr(r, 0, W)
      var yy = rr(r, 0, H)
      q.fillStyle = sample(xx, yy, (rr(r, 0, 30)) | 0)
      q.fillRect(xx, yy, L.dpr, L.dpr)
    }
    q.globalAlpha = 1
    return c
  }

  /** Coin-edge stamps: a squarish blob with comb notches bitten into its leading and trailing edges. */
  function makeBrushes() {
    var out = []
    for (var k = 0; k < 4; k++) {
      var r = rng(31 + k * 977)
      var b = 1.0 * L.K
      var a = 1.2 * L.K
      var c = canvas(2 * b + 6, 2 * a + 6)
      var q = ctx2d(c)
      var img = q.createImageData(c.width, c.height)
      var d = img.data
      var cx = c.width / 2
      var cy = c.height / 2
      var P = 2.7
      var harm = []
      for (var i = 0; i < 7; i++) harm.push([3 + ((r() * 14) | 0), rr(r, 0, 6.28), rr(r, 0.006, 0.03)])
      var notches = []
      var nN = 14 + ((r() * 7) | 0)
      for (i = 0; i < nN; i++) notches.push({ side: r() < 0.55 ? 1 : -1, y: rr(r, -0.9, 0.9), hw: (rr(r, 1, 3) * L.dpr * 0.5) / a, depth: rr(r, 0.25, 0.7) })
      var holes = []
      for (i = 0; i < 8; i++) holes.push({ x: rr(r, -0.75, 0.75) * b, y: rr(r, -0.8, 0.8) * a, r: rr(r, 0.6, 1.5) * L.dpr })
      for (var y = 0; y < c.height; y++) {
        for (var x = 0; x < c.width; x++) {
          var nx = (x + 0.5 - cx) / b
          var ny = (y + 0.5 - cy) / a
          var th = Math.atan2(ny, nx)
          var rad = 1
          for (var h = 0; h < harm.length; h++) rad += harm[h][2] * Math.sin(harm[h][0] * th + harm[h][1])
          var dd = Math.pow(Math.pow(Math.abs(nx), P) + Math.pow(Math.abs(ny), P), 1 / P)
          var al = clamp((rad - dd) * Math.min(a, b) + 0.5, 0, 1)
          if (al > 0) {
            var edgeX = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(ny), P)), 1 / P)
            for (var n = 0; n < notches.length; n++) {
              var no = notches[n]
              if (Math.abs(ny - no.y) < no.hw && (nx > 0 ? 1 : -1) === no.side && Math.abs(nx) > edgeX - no.depth) {
                al = 0
                break
              }
            }
            if (al > 0)
              for (var o = 0; o < holes.length; o++) {
                var hx = x + 0.5 - cx - holes[o].x
                var hy = y + 0.5 - cy - holes[o].y
                if (hx * hx + hy * hy < holes[o].r * holes[o].r) {
                  al = 0
                  break
                }
              }
          }
          d[(y * c.width + x) * 4 + 3] = Math.round(al * 255)
        }
      }
      q.putImageData(img, 0, 0)
      out.push(c)
    }
    return out
  }

  /** The coin: a brass token with a star stamped in it (not legal tender). */
  function bakeCoin() {
    var K = L.K
    var R = 1.45
    var S = Math.ceil(2 * (R + 0.12) * K)
    var face = canvas(S, S)
    var q = ctx2d(face)
    q.translate(S / 2, S / 2)
    q.scale(K, K)
    var fg = q.createRadialGradient(-0.5, -0.55, 0.1, 0, 0, R)
    fg.addColorStop(0, '#F4D98A')
    fg.addColorStop(0.6, '#D8B24A')
    fg.addColorStop(1, '#9C7A28')
    q.fillStyle = fg
    q.beginPath()
    q.arc(0, 0, R, 0, 6.2832)
    q.fill()
    q.lineWidth = 0.035
    q.strokeStyle = 'rgba(92,66,16,0.55)'
    q.beginPath()
    for (var i = 0; i < 60; i++) {
      var a = (i / 60) * 6.2832
      q.moveTo(Math.cos(a) * (R - 0.02), Math.sin(a) * (R - 0.02))
      q.lineTo(Math.cos(a) * (R - 0.13), Math.sin(a) * (R - 0.13))
    }
    q.stroke()
    q.lineWidth = 0.14
    q.lineCap = 'round'
    q.strokeStyle = '#FFF0BF'
    q.beginPath()
    q.arc(0, 0, R - 0.2, Math.PI * 0.95, Math.PI * 1.75)
    q.stroke()
    q.strokeStyle = '#7A5C18'
    q.beginPath()
    q.arc(0, 0, R - 0.2, -0.05 * Math.PI, 0.7 * Math.PI)
    q.stroke()
    var emboss = function (dx, dy, col) {
      q.save()
      q.translate(dx, dy)
      q.strokeStyle = col
      q.lineWidth = 0.08
      q.lineJoin = 'round'
      q.beginPath()
      for (var j = 0; j < 10; j++) {
        var an = -Math.PI / 2 + (j * Math.PI) / 5
        var rad = j % 2 ? 0.28 : 0.68
        q.lineTo(Math.cos(an) * rad, Math.sin(an) * rad)
      }
      q.closePath()
      q.stroke()
      q.restore()
    }
    emboss(-1.2 / K, -1.2 / K, 'rgba(255,244,205,0.85)')
    emboss(0, 0, 'rgba(110,78,18,0.85)')
    var edge = canvas(S, S)
    var e = ctx2d(edge)
    e.translate(S / 2, S / 2)
    e.scale(K, K)
    var eg = e.createLinearGradient(-R, -R, R, R)
    eg.addColorStop(0, '#C9A13E')
    eg.addColorStop(0.5, '#8E6C22')
    eg.addColorStop(1, '#5E4612')
    e.fillStyle = eg
    e.beginPath()
    e.arc(0, 0, R, 0, 6.2832)
    e.fill()
    return { face: face, edge: edge }
  }

  function drawCoin(st) {
    if (st.alpha <= 0.001) return
    var U = L.U
    var k = U / L.K
    var S = coinSp.face.width
    g.save()
    g.globalAlpha = st.alpha
    // soft contact shadow under the leading edge
    g.fillStyle = 'rgba(0,0,0,0.22)'
    g.beginPath()
    g.ellipse(st.px + 0.1 * U, st.py + 0.2 * U, 0.8 * U, 0.3 * U, st.dir + Math.PI / 2, 0, 6.2832)
    g.fill()
    var tilt = function (ox, oy) {
      g.translate(st.x + ox, st.y + oy)
      g.rotate(st.dir)
      g.scale(0.78 * st.scale, st.scale)
      g.rotate(-st.dir)
    }
    var th = 0.3 * U
    var tx = -Math.cos(st.dir) * th
    var ty = -Math.sin(st.dir) * th
    for (var i = 4; i >= 1; i--) {
      g.save()
      tilt(tx * (i / 4), ty * (i / 4) + 0.05 * U * (i / 4))
      g.drawImage(coinSp.edge, (-S / 2) * k, (-S / 2) * k, S * k, S * k)
      g.restore()
    }
    g.save()
    tilt(0, 0)
    g.drawImage(coinSp.face, (-S / 2) * k, (-S / 2) * k, S * k, S * k)
    g.restore()
    g.restore()
  }

  // ---------- one card ----------

  function newCard(kind, text, who) {
    var K = L.K
    var tex = bakeFoil()
    var W = tex.width
    var H = tex.height
    var mask = canvas(W, H)
    var m = ctx2d(mask)
    m.fillStyle = '#000'
    rrect(m, 0, 0, W, H, 0.3 * K)
    m.fill()
    var resMask = canvas(W, H)
    ctx2d(resMask).fillRect(0, 0, W, H)
    var paper = bakePaper(kind, text)
    return {
      kind: kind,
      text: text,
      role: who,
      paper: paper,
      comp: (function () {
        var c = canvas(paper.width, paper.height)
        ctx2d(c).drawImage(paper, 0, 0)
        return c
      })(),
      tex: tex,
      res: bakeResidue(tex),
      mask: mask,
      resMask: resMask,
      foil: canvas(W, H),
      buf: canvas(W, H),
      W: W,
      H: H,
      dirty: [[0, 0, W, H]],
      state: new Uint8Array(COLS * ROWS),
      sid: new Int32Array(COLS * ROWS),
      t0: new Float64Array(COLS * ROWS),
      marked: 0,
      firstStamp: null,
      peel: null,
      stampAt: null,
      stampText: '',
      revealed: false,
      shadow: bakeShadow(),
      arrive: performance.now(),
    }
  }

  /** Same card at a new size (rotation or resize): scale the masks across, keep the grid. */
  function resizeCard(old) {
    var c = newCard(old.kind, old.text, old.role)
    ;['mask', 'resMask'].forEach(function (k) {
      var q = ctx2d(c[k])
      q.globalCompositeOperation = 'copy'
      q.drawImage(old[k], 0, 0, c.W, c.H)
    })
    c.state = old.state
    c.sid = old.sid
    c.t0 = old.t0
    c.marked = old.marked
    c.firstStamp = old.firstStamp
    c.revealed = old.revealed
    c.stampAt = old.stampAt
    c.stampText = old.stampText
    c.stamped = old.stamped
    c.secs = old.secs
    c.arrive = old.arrive
    if (old.opened) openPaper(c)
    return c
  }

  /** The card is open: reprint what changes once the answer is out (the twins' odds correction). */
  function openPaper(c) {
    c.opened = true
    if (c.kind !== 't') return
    c.paper = bakePaper(c.kind, c.text, true)
    var q = ctx2d(c.comp)
    q.globalCompositeOperation = 'copy'
    q.drawImage(c.paper, 0, 0)
    q.globalCompositeOperation = 'source-over'
    c.dirty = [[0, 0, c.W, c.H]]
  }

  function cellAt(ux, uy) {
    var cx = Math.floor((ux - FOIL.x) / CELL)
    var cy = Math.floor((uy - FOIL.y) / CELL)
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return -1
    return cy * COLS + cx
  }
  function foilAt(ux, uy) {
    var i = cellAt(ux, uy)
    return i >= 0 && card.state[i] === 0 && !card.peel && !card.revealed
  }

  /** One coin-edge stamp at (ux, uy) U, rotated `ang`. Returns cells newly scratched / cleaned. */
  function stampFoil(ux, uy, ang, s, strokeId, t) {
    var c = card
    var ea = 0.8 * s
    var eb = 1.1 * s
    var ca = Math.cos(ang)
    var sa = Math.sin(ang)
    var R = eb + CELL
    var c0 = Math.max(0, Math.floor((ux - R - FOIL.x) / CELL))
    var c1 = Math.min(COLS - 1, Math.floor((ux + R - FOIL.x) / CELL))
    var r0 = Math.max(0, Math.floor((uy - R - FOIL.y) / CELL))
    var r1 = Math.min(ROWS - 1, Math.floor((uy + R - FOIL.y) / CELL))
    if (c0 > c1 || r0 > r1) return [0, 0]
    var fresh = 0
    var clean = 0
    for (var row = r0; row <= r1; row++) {
      for (var col = c0; col <= c1; col++) {
        var px = FOIL.x + (col + 0.5) * CELL - ux
        var py = FOIL.y + (row + 0.5) * CELL - uy
        var al = px * ca + py * sa
        var ac = -px * sa + py * ca
        if ((al / ea) * (al / ea) + (ac / eb) * (ac / eb) > 1) continue
        var i = row * COLS + col
        var st = c.state[i]
        if (st === 0) {
          c.state[i] = 1
          c.sid[i] = strokeId
          c.t0[i] = t
          c.marked++
          fresh++
        } else if (st === 1 && (c.sid[i] !== strokeId || t - c.t0[i] > SECOND_PASS_MS)) {
          c.state[i] = 2
          clean++
        }
      }
    }
    var K = L.K
    var lx = (ux - FOIL.x) * K
    var ly = (uy - FOIL.y) * K
    var br = brushes[(chip() * brushes.length) | 0]
    var cut = function (cvs, chips) {
      var q = ctx2d(cvs)
      q.save()
      q.globalCompositeOperation = 'destination-out'
      q.translate(lx, ly)
      q.rotate(ang)
      q.scale(s, s)
      q.drawImage(br, -br.width / 2, -br.height / 2)
      if (chips) {
        // torn bites just past the coin's sides, so the stroke edge is ragged, not ruled
        q.fillStyle = '#000'
        for (var side = -1; side <= 1; side += 2) {
          if (chip() < 0.45) {
            var y0 = side * rr(chip, 1.08, 1.24) * K
            var x0 = rr(chip, -0.5, 0.5) * K
            var len = rr(chip, 0.12, 0.42) * K
            var dep = rr(chip, 0.06, 0.2) * K
            q.beginPath()
            q.moveTo(x0 - len / 2, y0 - side * dep * 0.9)
            q.lineTo(x0 - len * 0.15, y0 + side * dep * rr(chip, 0.2, 0.6))
            q.lineTo(x0 + len * 0.1, y0 + side * dep * 0.35)
            q.lineTo(x0 + len / 2, y0 - side * dep * 0.9)
            q.closePath()
            q.fill()
          }
        }
      }
      q.restore()
    }
    if (fresh || clean) {
      var ext = (Math.max(br.width, br.height) / 2) * s + 0.4 * K
      markDirty(lx - ext, ly - ext, lx + ext, ly + ext)
      cut(c.mask, true)
      if (clean) cut(c.resMask, false)
    }
    return [fresh, clean]
  }

  function markDirty(x0, y0, x1, y1) {
    var list = card.dirty
    for (var i = 0; i < list.length; i++) {
      var d = list[i]
      if (x0 <= d[2] + 8 && x1 >= d[0] - 8 && y0 <= d[3] + 8 && y1 >= d[1] - 8) {
        d[0] = Math.min(d[0], x0)
        d[1] = Math.min(d[1], y0)
        d[2] = Math.max(d[2], x1)
        d[3] = Math.max(d[3], y1)
        return
      }
    }
    list.push([x0, y0, x1, y1])
  }

  /** Bring the card composite (paper + residue + foil lips + foil) up to date inside the dirty rects. */
  function refresh(c) {
    var rects = c.dirty
    if (!rects.length) return
    c.dirty = []
    var q = ctx2d(c.comp)
    var b = ctx2d(c.buf)
    var f = ctx2d(c.foil)
    var K = L.K
    var dpr = L.dpr
    var ox = Math.round(FOIL.x * K)
    var oy = Math.round(FOIL.y * K)
    for (var n = 0; n < rects.length; n++) {
      var dr = rects[n]
      var m = 3 * dpr
      var x0 = Math.max(0, Math.floor(dr[0] - m))
      var y0 = Math.max(0, Math.floor(dr[1] - m))
      var x1 = Math.min(c.W, Math.ceil(dr[2] + m))
      var y1 = Math.min(c.H, Math.ceil(dr[3] + m))
      if (x1 <= x0 || y1 <= y0) continue
      var w = x1 - x0
      var h = y1 - y0
      f.save()
      f.globalCompositeOperation = 'copy'
      f.drawImage(c.tex, x0, y0, w, h, x0, y0, w, h)
      f.globalCompositeOperation = 'destination-in'
      f.drawImage(c.mask, x0, y0, w, h, x0, y0, w, h)
      f.restore()
      q.save()
      q.beginPath()
      q.rect(ox + x0, oy + y0, w, h)
      q.clip()
      q.globalCompositeOperation = 'copy'
      q.drawImage(c.paper, ox + x0, oy + y0, w, h, ox + x0, oy + y0, w, h)
      q.globalCompositeOperation = 'source-over'
      if (c.marked > 0) {
        b.globalCompositeOperation = 'copy'
        b.drawImage(c.res, x0, y0, w, h, x0, y0, w, h)
        b.globalCompositeOperation = 'destination-in'
        b.drawImage(c.resMask, x0, y0, w, h, x0, y0, w, h)
        q.drawImage(c.buf, x0, y0, w, h, ox + x0, oy + y0, w, h)
      }
      // lips: a dark edge below-right and a light edge above-left of every cut
      var lx0 = Math.max(0, x0 - m)
      var ly0 = Math.max(0, y0 - m)
      var lw = Math.min(c.W, x1 + m) - lx0
      var lh = Math.min(c.H, y1 + m) - ly0
      b.globalCompositeOperation = 'copy'
      b.drawImage(c.mask, lx0, ly0, lw, lh, lx0, ly0, lw, lh)
      b.globalCompositeOperation = 'source-in'
      b.fillStyle = 'rgba(60,35,5,0.4)'
      b.fillRect(lx0, ly0, lw, lh)
      q.drawImage(c.buf, lx0, ly0, lw, lh, ox + lx0 + 1.0 * dpr, oy + ly0 + 1.5 * dpr, lw, lh)
      b.fillStyle = 'rgba(255,250,225,0.4)'
      b.fillRect(lx0, ly0, lw, lh)
      q.drawImage(c.buf, lx0, ly0, lw, lh, ox + lx0 - 0.6 * dpr, oy + ly0 - 0.8 * dpr, lw, lh)
      q.drawImage(c.foil, x0, y0, w, h, ox + x0, oy + y0, w, h)
      b.globalCompositeOperation = 'source-over'
      q.restore()
    }
  }

  // ---------- shavings: gold crumbs that slide off the card and heap on the table ----------

  function spawnShaving(x, y, pvx, pvy, small) {
    var r = chip
    var sp = Math.hypot(pvx, pvy)
    var nx = sp > 1 ? -pvy / sp : Math.cos(r() * 6.28)
    var ny = sp > 1 ? pvx / sp : Math.sin(r() * 6.28)
    var spread = rr(r, -90, 90)
    var n = 4 + ((r() * 3) | 0)
    var sz = rr(r, 1.5, 3.5) * (small ? 0.6 : 1)
    var flake = r() < 0.4 ? rr(r, 1.4, 2) : 1
    var poly = []
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.2832 + rr(r, -0.3, 0.3)
      var rad = sz * rr(r, 0.35, 0.6)
      poly.push(Math.cos(a) * rad * flake, Math.sin(a) * rad)
    }
    shav.push({ x: x + rr(r, -2, 2), y: y + rr(r, -2, 2), vx: 0.3 * pvx + nx * spread, vy: 0.3 * pvy + ny * spread + rr(r, 120, 260), a: rr(r, 0, 6.28), va: rr(r, -10, 10), poly: poly, born: performance.now(), rest: false, alpha: 1, where: 1, over: 0 })
  }
  function shavingWhere(x, y) {
    var u = toCard(x, y)
    if (!onCard(u[0], u[1])) return 0
    return foilAt(u[0], u[1]) ? 1 : 2
  }
  function updateShavings(dt, tm) {
    var dx = -Math.sin(ROT)
    var dy = Math.cos(ROT)
    var fCard = Math.pow(0.95, dt * 60)
    var fWood = Math.pow(0.8, dt * 60)
    var keep = []
    for (var i = 0; i < shav.length; i++) {
      var s = shav[i]
      var w = shavingWhere(s.x, s.y)
      s.where = w
      if (w > 0) {
        s.vx += dx * 520 * dt
        s.vy += dy * 520 * dt
        s.rest = false
      }
      if (!s.rest) {
        var f = w > 0 ? fCard : fWood
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.a += s.va * dt
        s.vx *= f
        s.vy *= f
        s.va *= f
        if (w === 0 && s.vx * s.vx + s.vy * s.vy < 16) {
          s.vx = s.vy = s.va = 0
          s.rest = true
        }
      }
      if (w > 0) {
        var age = (tm - s.born) / 1000
        s.over = w === 2 ? s.over + dt : Math.max(0, s.over - dt * 0.5)
        var al = 1 - 0.6 * clamp((age - 0.3) / 1.7, 0, 1)
        if (s.over > 0.35) al = Math.min(al, Math.max(0, 1 - (s.over - 0.35) / 0.55))
        s.alpha = al
        if (al <= 0.01) continue
      } else s.alpha = Math.min(1, s.alpha + dt * 3)
      if (s.y > L.h + 20 || s.x < -20 || s.x > L.w + 20) continue
      keep.push(s)
    }
    // the heap: the oldest resting crumbs are pressed into the table
    if (keep.length > 240) {
      var over = keep.length - 240
      var wq = ctx2d(wood)
      wq.setTransform(L.dpr, 0, 0, L.dpr, 0, 0)
      keep = keep.filter(function (s) {
        if (over > 0 && s.rest && s.where === 0) {
          drawShaving(wq, s, 1)
          over--
          return false
        }
        return true
      })
    }
    shav = keep
  }
  function shavPath(q, s, ox, oy) {
    var p = s.poly
    var c = Math.cos(s.a)
    var n = Math.sin(s.a)
    q.moveTo(s.x + ox + p[0] * c - p[1] * n, s.y + oy + p[0] * n + p[1] * c)
    for (var i = 2; i < p.length; i += 2) q.lineTo(s.x + ox + p[i] * c - p[i + 1] * n, s.y + oy + p[i] * n + p[i + 1] * c)
    q.closePath()
  }
  var SHAV_COL = [
    [1, 1.5, 'rgba(60,35,5,0.3)'],
    [-0.6, -0.7, '#FFF1C2'],
    [0, 0, '#C99A2E'],
  ]
  function drawShaving(q, s, a) {
    q.globalAlpha = a
    for (var k = 0; k < 3; k++) {
      q.fillStyle = SHAV_COL[k][2]
      q.beginPath()
      shavPath(q, s, SHAV_COL[k][0], SHAV_COL[k][1])
      q.fill()
    }
    q.globalAlpha = 1
  }
  function drawShavings() {
    if (!shav.length) return
    var bands = [0.25, 0.5, 0.75, 1]
    for (var b = 0; b < 4; b++) {
      var lo = b ? bands[b - 1] : 0.01
      var hi = bands[b]
      g.globalAlpha = hi
      for (var k = 0; k < 3; k++) {
        g.fillStyle = SHAV_COL[k][2]
        g.beginPath()
        for (var i = 0; i < shav.length; i++) {
          var s = shav[i]
          if (s.alpha > lo && s.alpha <= hi + 1e-6) shavPath(g, s, SHAV_COL[k][0], SHAV_COL[k][1])
        }
        g.fill()
      }
    }
    g.globalAlpha = 1
  }

  // ---------- confetti, fired from behind the card ----------

  // The confetti gets its own see-through canvas over the whole window (only while it flies), so it can
  // burst out from behind the card's edges, go up over the page and come down in front of everything.
  var fx = null
  var fxg = null
  var fxDpr = 1
  function fxCanvas() {
    if (!fx) {
      fx = document.createElement('canvas')
      fx.setAttribute('aria-hidden', 'true')
      fx.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:20'
      document.body.appendChild(fx)
      fxg = fx.getContext('2d')
    }
    fxDpr = Math.min(2, window.devicePixelRatio || 1)
    var w = Math.round(window.innerWidth * fxDpr)
    var h = Math.round(window.innerHeight * fxDpr)
    if (fx.width !== w || fx.height !== h) {
      fx.width = w
      fx.height = h
    }
    fx.hidden = false
  }
  function burst(kind) {
    fxCanvas()
    var cols = CONFETTI[kind === 'g' || kind === 'b' ? kind : 'gold']
    var n = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 40 : 170
    var r = cv.getBoundingClientRect()
    var vh = window.innerHeight
    for (var i = 0; i < n; i++) {
      var side = chip()
      var u, x, y, vx, vy
      var sp = rr(chip, 0.55, 1.15) * Math.max(520, vh * 0.95)
      if (side < 0.55) {
        // up past the top edge
        u = toScreen(rr(chip, 0.5, 19.5), 0)
        var a = -Math.PI / 2 + rr(chip, -0.55, 0.55)
        vx = Math.cos(a) * sp
        vy = Math.sin(a) * sp
      } else {
        // out of the sides
        var left = side < 0.775
        u = toScreen(left ? 0 : CW_U, rr(chip, 1, 15))
        var b = (left ? Math.PI : 0) + (left ? 1 : -1) * rr(chip, 0.15, 0.85)
        vx = Math.cos(b) * sp * 0.75
        vy = Math.sin(b) * sp * 0.75
      }
      x = r.left + u[0]
      y = r.top + u[1]
      confetti.push({ x: x, y: y, vx: vx, vy: vy, a: rr(chip, 0, 6.28), va: rr(chip, -12, 12), flip: rr(chip, 0, 6.28), vf: rr(chip, 6, 16), w: rr(chip, 5, 10), h: rr(chip, 3, 6), col: cols[(chip() * cols.length) | 0], t: -rr(chip, 0, 0.12) })
    }
  }
  function updateConfetti(dt) {
    if (!confetti.length) return
    var keep = []
    var drag = Math.pow(0.982, dt * 60)
    var vh = window.innerHeight
    for (var i = 0; i < confetti.length; i++) {
      var p = confetti[i]
      p.t += dt
      if (p.t < 0) {
        keep.push(p)
        continue
      }
      p.vy += 1300 * dt
      p.vx *= drag
      p.vy *= drag
      // paper flutters down at its own speed
      if (p.vy > 190) p.vy = 190 + (p.vy - 190) * 0.85
      p.x += p.vx * dt + Math.sin(p.t * 5 + p.flip) * 30 * dt
      p.y += p.vy * dt
      p.a += p.va * dt
      p.flip += p.vf * dt
      if (p.t < 3.6 && p.y < vh + 20) keep.push(p)
    }
    confetti = keep
  }
  function drawConfetti() {
    if (!fx || fx.hidden) return
    fxg.setTransform(1, 0, 0, 1, 0, 0)
    fxg.clearRect(0, 0, fx.width, fx.height)
    if (!confetti.length) {
      fx.hidden = true
      return
    }
    fxg.setTransform(fxDpr, 0, 0, fxDpr, 0, 0)
    for (var i = 0; i < confetti.length; i++) {
      var p = confetti[i]
      if (p.t < 0) continue
      var c = Math.cos(p.a)
      var s = Math.sin(p.a)
      var f = Math.cos(p.flip)
      fxg.globalAlpha = clamp(3.6 - p.t, 0, 1)
      fxg.setTransform(fxDpr * c, fxDpr * s, -fxDpr * s * f, fxDpr * c * f, fxDpr * p.x, fxDpr * p.y)
      fxg.fillStyle = p.col
      fxg.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
    }
    fxg.globalAlpha = 1
  }

  // ---------- input ----------

  function coinTarget(p) {
    var touch = p.type !== 'mouse'
    p.coin.px = p.x
    p.coin.py = p.y
    // on a phone the coin sits a little above the fingertip, so the finger does not hide the gold
    p.coin.x = p.x + (touch ? -0.5 * L.U : 0)
    p.coin.y = p.y + (touch ? -1.1 * L.U : 0)
  }

  function stampAt(p, ux, uy, ang, tm) {
    if (card.peel || card.revealed) return
    var sp = Math.hypot(p.vx, p.vy)
    var s = 1 + 0.15 * clamp(sp / 1500, 0, 1)
    var res = stampFoil(ux, uy, ang, s, p.strokeId, tm)
    if (res[0] && card.firstStamp == null) {
      card.firstStamp = tm
      if (!played) {
        played = true
        lab.play()
      }
    }
    if (res[1]) p.resid = 1
    if (res[0] || res[1]) {
      var xy = toScreen(ux, uy)
      p.carry += 0.17 * res[0]
      while (p.carry >= 1) {
        p.carry -= 1
        spawnShaving(xy[0], xy[1], p.vx, p.vy, false)
      }
      p.carryFlake += 0.05 * res[1]
      while (p.carryFlake >= 1) {
        p.carryFlake -= 1
        spawnShaving(xy[0], xy[1], p.vx, p.vy, true)
      }
    }
    if (card.marked >= PEEL_AT * COLS * ROWS) startPeel(tm)
  }

  function probe(ux, uy, dx, dy) {
    var n = 0
    var ax = ux + dx * 0.9
    var ay = uy + dy * 0.9
    if (foilAt(ax, ay)) n++
    if (foilAt(ax + dy * 0.8, ay - dx * 0.8)) n++
    if (foilAt(ax - dy * 0.8, ay + dx * 0.8)) n++
    return n / 3
  }

  function scrape(p, x0, y0, x1, y1, tm, dtMs) {
    var a = toCard(x0, y0)
    var b = toCard(x1, y1)
    var dx = b[0] - a[0]
    var dy = b[1] - a[1]
    var len = Math.hypot(dx, dy)
    if (len < 1e-4) return
    var ux = dx / len
    var uy = dy / len
    if (len > 0.12) {
      // a sharp turn starts a new stroke, so going back over the same gold counts as a second pass
      if (p.hasDir && ux * p.dx + uy * p.dy < -0.3) p.strokeId = ++strokeSeq
      p.dx = ux
      p.dy = uy
      p.hasDir = true
    }
    var dir = Math.atan2(p.dy, p.dx)
    var d = STEP_U - p.acc
    var n = Math.floor((len - d) / STEP_U) + 1
    var k = 1 - Math.exp(-dtMs / Math.max(1, n) / 30)
    while (d <= len) {
      var sx = a[0] + ux * d
      var sy = a[1] + uy * d
      p.foilAmt += (probe(sx, sy, p.dx, p.dy) - p.foilAmt) * k
      if (onCard(sx, sy)) stampAt(p, sx, sy, dir + (chip() * 2 - 1) * 8 * DEG, tm)
      d += STEP_U
    }
    p.acc = len - (d - STEP_U)
  }

  function local(e) {
    var r = cv.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  /** Touches that start on the card or the coin scratch; anywhere else on the table scrolls the page. */
  function grabs(x, y) {
    var u = toCard(x, y)
    if (u[0] > -1 && u[0] < CW_U + 1 && u[1] > -1 && u[1] < CH_U + 0.5) return true
    var rc = restCoinPos()
    return Math.hypot(x - rc.x, y - rc.y) < 2.4 * L.U
  }

  function down(e) {
    if (ptrs.size >= 3) return
    var xy = local(e)
    if (e.pointerType !== 'mouse' && !grabs(xy[0], xy[1])) return
    e.preventDefault()
    try {
      cv.setPointerCapture(e.pointerId)
    } catch (err) {
      /* fine */
    }
    audio.unlock()
    var tm = performance.now()
    var ang = chip() * 6.2832
    strokeSeq++
    var p = { id: e.pointerId, type: e.pointerType, x: xy[0], y: xy[1], vx: 0, vy: 0, dx: Math.cos(ang), dy: Math.sin(ang), hasDir: false, strokeId: strokeSeq, acc: 0, foilAmt: 0, resid: 0, carry: 0, carryFlake: 0, lastT: tm, travel: 0, lastBuzz: 0, downT: tm, up: null, coin: { x: xy[0], y: xy[1], px: xy[0], py: xy[1], dir: ang, scale: 0.9, alpha: 1 }, coinDir: ang, voice: null }
    coinTarget(p)
    ptrs.set(e.pointerId, p)
    var u = toCard(xy[0], xy[1])
    p.foilAmt = foilAt(u[0], u[1]) ? 1 : 0
    if (onCard(u[0], u[1])) {
      audio.tick()
      if (p.foilAmt) haptic(8)
      stampAt(p, u[0], u[1], ang, tm)
    }
    p.voice = audio.scrape()
    wake()
  }

  function moveTo(p, x, y, tm) {
    var dtMs = Math.max(1, tm - p.lastT)
    var kk = 1 - Math.exp(-dtMs / 40)
    p.vx += (((x - p.x) / dtMs) * 1000 - p.vx) * kk
    p.vy += (((y - p.y) / dtMs) * 1000 - p.vy) * kk
    var x0 = p.x
    var y0 = p.y
    scrape(p, x0, y0, x, y, tm, dtMs)
    // haptic: 5 ms per 45 px over gold, at most one buzz per 40 ms; nothing on paper or wood
    if (p.foilAmt > 0.05) {
      p.travel += Math.hypot(x - x0, y - y0)
      if (p.travel >= 45 && tm - p.lastBuzz >= 40) {
        p.travel = 0
        p.lastBuzz = tm
        haptic(5)
      }
    } else p.travel = 0
    p.x = x
    p.y = y
    p.lastT = tm
    coinTarget(p)
  }

  function move(e) {
    var p = ptrs.get(e.pointerId)
    if (!p) return
    e.preventDefault()
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null
    if (!list || !list.length) list = [e]
    var r = cv.getBoundingClientRect()
    for (var i = 0; i < list.length; i++) {
      var ev = list[i]
      moveTo(p, ev.clientX - r.left, ev.clientY - r.top, ev.timeStamp || performance.now())
    }
  }

  function up(e) {
    var p = ptrs.get(e.pointerId)
    if (!p) return
    ptrs.delete(e.pointerId)
    p.up = performance.now()
    if (p.voice) p.voice.stop()
    p.voice = null
    fading.push(p)
  }

  cv.addEventListener('pointerdown', down)
  cv.addEventListener('pointermove', move)
  cv.addEventListener('pointerup', up)
  cv.addEventListener('pointercancel', up)
  cv.addEventListener('lostpointercapture', up)
  // the page scrolls; a touch that begins on the card must not
  cv.addEventListener(
    'touchstart',
    function (e) {
      var t = e.touches[0]
      if (!t) return
      var r = cv.getBoundingClientRect()
      if (grabs(t.clientX - r.left, t.clientY - r.top)) e.preventDefault()
    },
    { passive: false },
  )
  cv.addEventListener('contextmenu', function (e) {
    e.preventDefault()
  })

  // ---------- reveal ----------

  function startPeel(tm) {
    var c = card
    if (c.peel || c.revealed) return
    refresh(c)
    var img = canvas(c.W, c.H)
    var q = ctx2d(img)
    q.drawImage(c.foil, 0, 0)
    c.peel = { img: img, t0: tm }
    // the rest lets go: the whole panel is clean
    ctx2d(c.mask).clearRect(0, 0, c.W, c.H)
    ctx2d(c.resMask).clearRect(0, 0, c.W, c.H)
    c.state.fill(2)
    c.dirty = [[0, 0, c.W, c.H]]
    openPaper(c)
    var secs = Math.min(120, Math.round((tm - (c.firstStamp || tm)) / 1000))
    c.secs = secs
    c.stampText = secs > SLOW_SECS ? T.stampSlow : T.stamp
    c.stampAt = tm + 750
    audio.peel()
    haptic([12, 40, 20])
    burst(c.kind)
    for (var i = 0; i < 26; i++) {
      var xy = toScreen(FOIL.x + rr(chip, 0, FOIL.w), FOIL.y + rr(chip, 0, FOIL.h))
      spawnShaving(xy[0], xy[1], rr(chip, -200, 200), rr(chip, -100, 100), chip() < 0.5)
    }
    ptrs.forEach(function (p) {
      if (p.voice) p.voice.set(0, 0, false)
    })
    lab.deep()
    lab.track('reveal', { role: c.role, secs: secs })
    setTimeout(function () {
      onRevealed(c)
    }, 900)
  }

  function drawPeel(c, tm) {
    var pl = c.peel
    var k = (tm - pl.t0) / 650
    if (k >= 1) return
    var e = k * k
    g.save()
    var xy = toScreen(FOIL.x + FOIL.w / 2, FOIL.y + FOIL.h / 2)
    g.translate(xy[0] + e * 2 * L.U, xy[1] + e * 9 * L.U - Math.sin(k * Math.PI) * 1.2 * L.U)
    g.rotate(ROT - e * 14 * DEG)
    g.scale(1 + 0.05 * Math.sin(k * Math.PI), 1 + 0.05 * Math.sin(k * Math.PI))
    g.globalAlpha = 1 - e
    g.shadowColor = 'rgba(30,15,0,0.35)'
    g.shadowBlur = 12 * k
    g.shadowOffsetY = 8 * k
    g.drawImage(pl.img, (-FOIL.w / 2) * L.U, (-FOIL.h / 2) * L.U, FOIL.w * L.U, FOIL.h * L.U)
    g.restore()
  }

  function drawStamp(c, tm) {
    if (c.stampAt == null || tm < c.stampAt) return
    var k = clamp((tm - c.stampAt) / 130, 0, 1)
    if (!c.stamped && k > 0.6) {
      c.stamped = true
      audio.stamp()
      haptic(18)
    }
    var U = L.U
    var sc = 1.6 - 0.6 * (1 - Math.pow(1 - k, 3))
    // inside the panel's lower right, clear of the odds line under it
    var xy = toScreen(CW_U * 0.6, FOIL.y + FOIL.h - 1.1)
    g.save()
    g.translate(xy[0], xy[1])
    g.rotate(ROT - 5 * DEG)
    g.scale(sc, sc)
    g.globalAlpha = 0.88 * k
    var red = '#C8323C'
    g.font = '900 ' + 1.0 * U + 'px ' + SANS
    var tw = Math.min(g.measureText(c.stampText).width, 12 * U)
    var w = tw + 1.4 * U
    var h = 2.0 * U
    g.strokeStyle = red
    g.lineWidth = 0.18 * U
    rrect(g, -w / 2, -h / 2, w, h, 0.35 * U)
    g.stroke()
    g.lineWidth = 0.06 * U
    rrect(g, -w / 2 + 0.25 * U, -h / 2 + 0.25 * U, w - 0.5 * U, h - 0.5 * U, 0.2 * U)
    g.stroke()
    g.fillStyle = red
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(c.stampText, 0, 0.05 * U, 12 * U)
    g.restore()
  }

  // ---------- frame ----------

  function wake() {
    if (running) return
    running = true
    lastT = performance.now()
    requestAnimationFrame(frame)
  }

  function frame(tm) {
    var dt = clamp((tm - lastT) / 1000, 0, 0.05)
    lastT = tm
    update(dt, tm)
    draw(tm)
    var busy = ptrs.size || fading.length || shav.some(function (s) { return !s.rest || s.where > 0 }) || confetti.length || (card.peel && tm - card.peel.t0 < 700) || (card.stampAt && tm - card.stampAt < 300)
    // the gold's sheen keeps moving while it is on screen and the card is still covered; otherwise sleep
    if (busy || (!card.revealed && !card.peel && visible)) requestAnimationFrame(frame)
    else running = false
  }

  function update(dt, tm) {
    updateShavings(dt, tm)
    updateConfetti(dt)
    var kd = 1 - Math.exp(-dt / 0.04)
    var all = Array.from(ptrs.values()).concat(fading)
    for (var i = 0; i < all.length; i++) {
      var p = all[i]
      var sp = Math.hypot(p.vx, p.vy)
      if (p.hasDir && sp > 30) {
        var dd = Math.atan2(p.dy, p.dx) + ROT - p.coinDir
        dd = Math.atan2(Math.sin(dd), Math.cos(dd))
        p.coinDir += dd * kd
      }
      p.coin.dir = p.coinDir
      p.coin.scale = Math.min(1, 0.9 + (0.1 * (tm - p.downT)) / 60)
      if (p.up != null) p.coin.alpha = clamp(1 - (tm - p.up - 120) / 160, 0, 1)
      if (tm - p.lastT > 50 && p.up == null) {
        p.vx *= 0.8
        p.vy *= 0.8
      }
      if (p.voice) {
        var u = toCard(p.x, p.y)
        p.voice.set(sp, Math.max(p.foilAmt, 0.3 * p.resid), onCard(u[0], u[1]))
      }
      p.resid = Math.max(0, p.resid - dt * 6)
    }
    for (var j = fading.length - 1; j >= 0; j--) if (fading[j].coin.alpha <= 0) fading.splice(j, 1)
    if (ptrs.size || fading.length) rest = Math.max(0, rest - dt / 0.08)
    else rest = Math.min(1, rest + dt / 0.22)
  }

  function draw(tm) {
    g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0)
    g.globalAlpha = 1
    g.drawImage(wood, 0, 0, L.w, L.h)
    drawConfetti()
    var c = card
    // shadow, then the card
    g.save()
    g.translate(L.cx, L.cy)
    g.rotate(ROT)
    var sh = c.shadow
    g.drawImage(sh.c, (-L.CW / 2 - sh.m * L.U) + 0.25 * L.U, (-L.CH / 2 - sh.m * L.U) + 0.4 * L.U, (CW_U + 2 * sh.m) * L.U, (CH_U + 2 * sh.m) * L.U)
    refresh(c)
    g.drawImage(c.comp, -L.CW / 2, -L.CH / 2, L.CW, L.CH)
    // the sheen across what is left of the gold
    if (!c.revealed && !c.peel) {
      var sx = 0.5 + 0.5 * Math.sin((tm - T0) / 1000 / 2.6)
      var bandX = (-0.15 + 1.3 * sx) * c.W
      var b = ctx2d(c.buf)
      b.globalCompositeOperation = 'copy'
      b.drawImage(c.foil, 0, 0)
      b.globalCompositeOperation = 'source-atop'
      var hw = 2.2 * L.K
      var sg = b.createLinearGradient(bandX - hw, 0, bandX + hw, c.H * 0.25)
      sg.addColorStop(0, 'rgba(255,250,225,0)')
      sg.addColorStop(0.5, 'rgba(255,250,225,0.42)')
      sg.addColorStop(1, 'rgba(255,250,225,0)')
      b.fillStyle = sg
      b.fillRect(Math.max(0, bandX - 3 * hw), 0, 6 * hw, c.H)
      b.globalCompositeOperation = 'source-over'
      var x0 = Math.max(0, Math.floor(bandX - 3 * hw))
      var w = Math.min(c.W, Math.ceil(bandX + 3 * hw)) - x0
      if (w > 0) g.drawImage(c.buf, x0, 0, w, c.H, -L.CW / 2 + FOIL.x * L.U + x0 / L.dpr, -L.CH / 2 + FOIL.y * L.U, w / L.dpr, c.H / L.dpr)
    }
    g.restore()
    if (c.peel) drawPeel(c, tm)
    drawShavings()
    drawStamp(c, tm)
    // coins: the resting one on the table, then any held ones
    if (rest > 0.01) {
      var rc = restCoinPos()
      drawCoin({ x: rc.x, y: rc.y, px: rc.x, py: rc.y + 0.2 * L.U, dir: 0.3, scale: 1.25, alpha: rest })
    }
    for (var i = 0; i < fading.length; i++) drawCoin(fading[i].coin)
    ptrs.forEach(function (p) {
      drawCoin(p.coin)
    })
  }

  // ---------- size ----------

  function resize() {
    var nl = layout()
    if (L && Math.abs(nl.w - L.w) < 1 && nl.dpr === L.dpr) return
    L = nl
    cv.width = Math.round(L.w * L.dpr)
    cv.height = Math.round(L.h * L.dpr)
    cv.style.height = L.h + 'px'
    wood = bakeWood()
    brushes = makeBrushes()
    coinSp = bakeCoin()
    shav = []
    confetti = []
    card = card ? resizeCard(card) : newCard(news ? news.kind : 'd', news ? news.text : '', role)
    draw(performance.now())
    wake()
  }

  var visible = true
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting
      if (visible) wake()
    }).observe(cv)
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) audio.suspend()
  })
  var rt = 0
  window.addEventListener('resize', function () {
    clearTimeout(rt)
    rt = setTimeout(resize, 120)
  })

  // ---------- the words around the card ----------

  function setSay(text) {
    if (sayEl) sayEl.textContent = text
  }

  function deal(kind, text, who) {
    card = newCard(kind, text, who)
    shav = shav.filter(function (s) {
      return s.where === 0
    })
    if (afterEl) afterEl.hidden = true
    setSay(who === 'recipient' ? T.sayGot : who === 'maker_preview' ? T.sayPreview : T.say)
    wake()
  }

  function onRevealed(c) {
    if (c !== card) return
    c.revealed = true
    if (reactEl) reactEl.hidden = false
    setSay(c.role === 'demo' ? T.sayDemo : T.sayDone)
    if (!afterEl) return
    afterEl.hidden = false
    var receipt = document.getElementById('receipt')
    var demoNext = document.getElementById('demo-next')
    if (receipt) receipt.hidden = c.role !== 'recipient'
    if (demoNext) demoNext.hidden = c.role === 'recipient'
    if (c.role === 'recipient' && receipt) {
      document.getElementById('r-secs').textContent = T.secs(c.secs)
      document.getElementById('r-stamp').textContent = c.stampText
      var box = document.getElementById('r-print')
      var line = document.getElementById('r-result-row')
      document.getElementById('r-result').textContent = c.kind === 'c' ? c.text : T.big[c.kind]
      box.checked = false
      line.hidden = true
    }
  }

  var printBox = document.getElementById('r-print')
  if (printBox)
    printBox.addEventListener('change', function () {
      document.getElementById('r-result-row').hidden = !printBox.checked
    })

  function goMake(from) {
    if (from) lab.track('reply_start', { from: from })
    var sec = document.getElementById('make')
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' })
    var first = document.querySelector('#make input[name="preset"]:checked') || document.querySelector('#make input[name="preset"]')
    if (first)
      setTimeout(function () {
        first.focus({ preventScroll: true })
      }, 350)
  }
  var mo = document.getElementById('make-own')
  if (mo)
    mo.addEventListener('click', function () {
      goMake('receipt')
    })
  var bn = document.getElementById('banner-make')
  if (bn)
    bn.addEventListener('click', function (e) {
      e.preventDefault()
      goMake('banner')
    })
  var dn = document.getElementById('demo-make')
  if (dn)
    dn.addEventListener('click', function () {
      goMake('')
    })
  var again = document.getElementById('again')
  if (again)
    again.addEventListener('click', function () {
      deal(card.kind, card.text, card.role)
    })

  // ---------- the maker ----------

  var form = document.getElementById('maker')
  var own = document.getElementById('own')
  var ownWrap = document.getElementById('own-wrap')
  var made = document.getElementById('made')
  var linkEl = document.getElementById('link')
  var statusEl = document.getElementById('share-status')
  var lastLink = null

  function preset() {
    var el = form && form.querySelector('input[name="preset"]:checked')
    return el ? el.value : 'g'
  }
  if (form) {
    form.addEventListener('change', function (e) {
      if (!e.target || e.target.name !== 'preset') return
      if (ownWrap) ownWrap.hidden = preset() !== 'c'
      if (preset() === 'c' && own) own.focus()
    })
    form.addEventListener('submit', function (e) {
      e.preventDefault()
      var kind = preset()
      var text = kind === 'c' ? cleanText(own.value) : ''
      if (kind === 'c' && !text) {
        own.focus()
        own.setAttribute('aria-invalid', 'true')
        return
      }
      if (own) own.removeAttribute('aria-invalid')
      var hash = encodeNews(kind, text)
      // the link stays in memory and in the read-only field; the address bar is never touched
      lastLink = { hash: hash }
      if (lab.link) linkEl.value = lab.link({ hash: hash })
      else linkEl.value = location.origin + location.pathname + '#' + hash
      made.hidden = false
      lab.track('card_made', { preset: PRESET[kind] })
      lab.done()
      openShare()
      deal(kind, text, 'maker_preview')
      // on a phone the table is above the form: bring the covered card back into view
      if (window.innerWidth < 900 && stageEl.getBoundingClientRect().top < -40)
        setTimeout(function () {
          ;(sayEl || stageEl).scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 250)
    })
  }
  function shareHere(url) {
    var nav = navigator
    var done = function (method) {
      lab.track('share_done', { method: method, hop: 1, from: 'maker' })
      return method
    }
    if (typeof nav.share === 'function')
      return nav.share({ title: document.title, text: T.sayGot, url: url }).then(
        function () {
          return done('native')
        },
        function () {
          return null
        },
      )
    if (nav.clipboard && nav.clipboard.writeText)
      return nav.clipboard.writeText(T.sayGot + ' ' + url).then(
        function () {
          return done('copy')
        },
        function () {
          return null
        },
      )
    return Promise.resolve(null)
  }
  function openShare() {
    if (!lastLink) return
    statusEl.textContent = ''
    // an older cached kit.js has no hash support in share(): then share the field's link here
    var sent = lab.link ? lab.share({ title: document.title, text: T.sayGot, hash: lastLink.hash, from: 'maker' }) : shareHere(linkEl.value)
    sent.then(function (how) {
        if (how === 'copy') statusEl.textContent = T.copied
        else if (how === 'native') statusEl.textContent = T.shared
      })
  }
  var shareBtn = document.getElementById('share')
  if (shareBtn) shareBtn.addEventListener('click', openShare)
  if (linkEl)
    linkEl.addEventListener('focus', function () {
      linkEl.select()
    })

  // a link pasted into this same tab
  window.addEventListener('hashchange', function () {
    var n = readNews(location.hash)
    if (!n) return
    news = n
    deal(n.kind, n.text, 'recipient')
    if (stageEl.scrollIntoView) stageEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })

  // ---------- go ----------

  if (news) {
    document.documentElement.classList.add('got')
    setSay(T.sayGot)
  }
  resize()
})()
