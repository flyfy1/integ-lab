// Million Tokens: page wiring. Numbers and text come from convert.js (window.MT); GA, reactions and share
// come from /kit.js (window.Lab). Events (spec): play_start on the first size change by the user, deep at
// 4 different size buckets seen, done when the receipt is copied or saved; size_pick {bucket, via},
// basis_set {basis}, price_used, method_open. Only buckets and enums are sent, never the typed number.
;(function () {
  'use strict'
  var MT = window.MT
  if (!MT) return
  var noop = function () {}
  var lab = window.Lab || { play: noop, deep: noop, done: noop, track: noop, share: function () { return Promise.resolve(null) }, store: { get: noop, set: noop } }
  var d = document
  var lang = /^zh/i.test(d.documentElement.lang) ? 'zh' : 'en'
  var zh = lang === 'zh'
  var $ = function (id) { return d.getElementById(id) }

  var state = { n: MT.DEFAULT_N, basis: zh ? 'zh' : 'en' }
  var seen = {}
  var played = false
  var priced = false

  // shared link: ?n=<tokens>&b=<en|zh|code>; anything invalid falls back to the default
  try {
    var q = new URLSearchParams(location.search)
    var qn = MT.parseN(q.get('n') || '')
    var qb = MT.parseBasis(q.get('b') || '')
    if (qn) state.n = qn
    if (qb) state.basis = qb
  } catch (e) {
    /* old browser: default state */
  }

  var els = {
    big: $('nbig'),
    scene: $('scene'),
    headline: $('headline'),
    joke: $('joke'),
    cells: $('cells'),
    slider: $('slider'),
    num: $('num'),
    price: $('price'),
    cost: $('cost'),
    toast: $('toast'),
    receipt: $('receipt'),
    slip: $('slip'),
  }
  var presetBtns = [].slice.call(d.querySelectorAll('.presets button'))
  var basisBtns = [].slice.call(d.querySelectorAll('.basis button'))

  // ---- drawing ----
  // what the prerendered HTML shows (the default state), so the first redraw knows what is new
  var defBasis = zh ? 'zh' : 'en'
  var shown = { n: MT.DEFAULT_N, kind: MT.scene(MT.DEFAULT_N, defBasis).kind, items: -1, basis: defBasis }
  var anim = 0

  function drawShelf(n, basis) {
    var s = MT.shelfHTML(n, basis, lang)
    var sameKind = s.kind === shown.kind && basis === shown.basis
    var from = sameKind && shown.items >= 0 ? shown.items : 0
    if (sameKind && s.items === shown.items && n === shown.n) return
    els.scene.innerHTML = s.html
    var pile = els.scene.firstChild
    var kids = pile ? pile.querySelectorAll('i') : []
    if (!sameKind) from = 0
    // things that are new drop in, one after another (fast when there are many)
    var step = Math.max(4, Math.min(40, 600 / Math.max(1, kids.length - from)))
    for (var i = from; i < kids.length; i++) {
      kids[i].classList.add('in')
      kids[i].style.setProperty('--d', String(Math.round((i - from) * step)))
    }
    if (sameKind && s.items < shown.items && pile) pile.classList.add('shrink')
    shown.kind = s.kind
    shown.items = s.items
    shown.basis = basis
    shown.n = n
  }

  function drawText(n, basis) {
    els.headline.textContent = MT.headline(n, basis, lang)
    els.joke.textContent = MT.joke(n, basis, lang)
  }

  /** Numbers roll from the old value to the new one (log-scale), starting right away. */
  function roll(from, to, basis) {
    cancelAnimationFrame(anim)
    var t0 = 0
    var a = Math.log(Math.max(1, from))
    var b = Math.log(Math.max(1, to))
    var DUR = from === to ? 0 : 380
    function frame(t) {
      if (!t0) t0 = t
      var k = DUR ? Math.min(1, (t - t0) / DUR) : 1
      var e = 1 - Math.pow(1 - k, 3)
      var n = k >= 1 ? to : Math.exp(a + (b - a) * e)
      els.big.textContent = MT.fmtN(n)
      els.cells.innerHTML = MT.cellsHTML(n, basis, lang)
      if (k < 1) anim = requestAnimationFrame(frame)
    }
    anim = requestAnimationFrame(frame)
  }

  function syncControls() {
    presetBtns.forEach(function (b) {
      var v = Number(b.getAttribute('data-n'))
      b.setAttribute('aria-pressed', v === state.n ? 'true' : 'false')
    })
    basisBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-b') === state.basis ? 'true' : 'false')
    })
    if (d.activeElement !== els.slider) els.slider.value = String(MT.toSlider(state.n))
    if (d.activeElement !== els.num) els.num.value = MT.fmtN(state.n)
    showCost()
    if (!els.receipt.hidden) drawReceipt()
  }

  function set(n, basis, opts) {
    opts = opts || {}
    var prev = state.n
    var prevBasis = state.basis
    state.n = n
    state.basis = basis
    if (opts.instant) {
      cancelAnimationFrame(anim)
      els.big.textContent = MT.fmtN(n)
      els.cells.innerHTML = MT.cellsHTML(n, basis, lang)
    } else roll(basis === prevBasis ? prev : n, n, basis)
    drawShelf(n, basis)
    drawText(n, basis)
    syncControls()
  }

  // ---- events ----
  function seeBucket(n) {
    seen[MT.bucket(n)] = 1
    if (Object.keys(seen).length >= 4) lab.deep()
  }
  function userSize(n, via) {
    if (!played) {
      played = true
      lab.play()
    }
    lab.track('size_pick', { bucket: MT.bucket(n), via: via })
    // buckets count only for committed picks (preset, slider release, settled typing), not mid-drag
    seeBucket(n)
  }

  presetBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.hasAttribute('data-custom')) {
        els.num.focus()
        els.num.select()
        return
      }
      var n = Number(b.getAttribute('data-n'))
      userSize(n, 'preset')
      set(n, state.basis)
    })
  })

  els.slider.addEventListener('input', function () {
    set(MT.fromSlider(Number(els.slider.value)), state.basis, { instant: true })
  })
  els.slider.addEventListener('change', function () {
    userSize(state.n, 'slider')
  })

  // the number box takes digits only; commas are for show
  var typed = 0
  els.num.addEventListener('input', function () {
    var raw = els.num.value
    var digits = raw.replace(/[^\d]/g, '').slice(0, 10)
    if (digits !== raw.replace(/,/g, '')) els.num.value = digits
    var n = MT.parseN(digits)
    if (n) {
      set(n, state.basis, { instant: true })
      clearTimeout(typed)
      typed = setTimeout(function () {
        userSize(n, 'input')
        typed = 0
      }, 800)
    }
  })
  els.num.addEventListener('blur', function () {
    els.num.value = MT.fmtN(state.n)
  })
  els.num.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') els.num.blur()
  })

  basisBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-b')
      if (v === state.basis) return
      set(state.n, v)
      lab.track('basis_set', { basis: v })
    })
  })

  // price: the user's own number, never stored, never sent, never in a link or on the receipt
  function showCost() {
    var p = Number((els.price.value || '').replace(/[^\d.]/g, ''))
    if (!els.price.value || !isFinite(p) || p <= 0) {
      els.cost.textContent = '—'
      return
    }
    var c = MT.cost(state.n, p)
    els.cost.textContent = c >= 100 ? MT.fmtN(c) : String(Number(c.toPrecision(3)))
    if (!priced) {
      priced = true
      lab.track('price_used')
    }
  }
  els.price.addEventListener('input', function () {
    var v = els.price.value.replace(/[^\d.]/g, '')
    if (v !== els.price.value) els.price.value = v
    showCost()
  })

  var method = $('method')
  if (method) {
    var opened = false
    method.addEventListener('toggle', function () {
      if (method.open && !opened) {
        opened = true
        lab.track('method_open')
      }
    })
  }

  // ---- receipt ----
  function receiptSVG() {
    var lines = MT.receiptLines(state.n, state.basis, lang)
    var W = 340
    var X = 20
    var MAXW = 36 // monospace 13px: about 36 Latin characters (a CJK character counts as two)
    var y = 34
    var rows = []
    function text(t, cls, x, anchor) {
      rows.push('<text x="' + x + '" y="' + y + '" class="' + cls + '"' + (anchor ? ' text-anchor="middle"' : '') + '>' + MT.esc(t) + '</text>')
    }
    function rule() {
      rows.push('<line x1="' + X + '" x2="' + (W - X) + '" y1="' + (y - 8) + '" y2="' + (y - 8) + '" stroke="#999" stroke-dasharray="4 4"/>')
      y += 10
    }
    var last = lines.length - 1
    var hl = MT.headline(state.n, state.basis, lang)
    var jk = MT.joke(state.n, state.basis, lang)
    lines.forEach(function (t, i) {
      if (i === 0) {
        text(t, 'h', W / 2, true)
        y += 34
      } else if (i === 1) {
        text(t, 'n', X)
        y += 26
        rule()
      } else if (i === last) {
        rule()
        text(t, 'f', W / 2, true)
        y += 20
      } else {
        var c = t.indexOf(': ')
        if (t !== hl && t !== jk && c > 0) {
          // a number cell: small label, then the value
          text(t.slice(0, c), 'k', X)
          y += 17
          wrap(t.slice(c + 2), MAXW).forEach(function (w) {
            text(w, '', X)
            y += 19
          })
          y += 4
        } else {
          wrap(t, MAXW).forEach(function (w) {
            text(w, t === jk ? 'j' : 'b', X)
            y += 19
          })
        }
      }
    })
    var H = y + 14
    // torn bottom edge, right to left
    var teeth = ''
    for (var x = W, k = 0; x >= 0; x -= 10, k++) teeth += 'L' + x + ' ' + (k % 2 ? H : H - 6)
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + MT.esc(lines[0]) + '">' +
      '<style>text{font:13px ui-monospace,Menlo,Consolas,"PingFang SC",monospace;fill:#222}.h{font-weight:700;font-size:15px;letter-spacing:2px}.n{font-weight:700;font-size:20px}.k{font-size:11px;fill:#777}.b{font-weight:700}.j{fill:#555;font-style:italic}.f{font-size:11px;fill:#777}</style>' +
      '<path d="M0 0H' + W + 'V' + (H - 6) + teeth + 'Z" fill="#fbf8f0"/>' +
      rows.join('') +
      '</svg>'
    )
  }
  /** Word wrap for the receipt: breaks at spaces, or between CJK characters. */
  function wrap(s, max) {
    var parts = s.match(/[\u2e80-\uffff]|[^\s\u2e80-\uffff]+|\s+/g) || []
    var out = []
    var cur = ''
    var w = 0
    function width(t) {
      var n = 0
      for (var i = 0; i < t.length; i++) n += /[\u2e80-\uffff]/.test(t[i]) ? 2 : 1
      return n
    }
    parts.forEach(function (p) {
      var pw = width(p)
      if (/^\s+$/.test(p)) {
        if (cur) {
          cur += ' '
          w += 1
        }
        return
      }
      if (w + pw > max && cur.trim()) {
        out.push(cur.trim())
        cur = ''
        w = 0
      }
      cur += p
      w += pw
    })
    if (cur.trim()) out.push(cur.trim())
    return out
  }
  function drawReceipt() {
    els.slip.innerHTML = receiptSVG()
  }
  function toast(t) {
    els.toast.textContent = t
    clearTimeout(toast.t)
    toast.t = setTimeout(function () {
      els.toast.textContent = ''
    }, 2500)
  }
  function shareQuery() {
    return 'n=' + state.n + '&b=' + state.basis
  }

  $('mk').addEventListener('click', function () {
    els.receipt.hidden = !els.receipt.hidden
    if (!els.receipt.hidden) {
      drawReceipt()
      els.receipt.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  })

  $('copy').addEventListener('click', function () {
    var text = MT.receiptLines(state.n, state.basis, lang).join('\n') + '\nhttps://lab.integ.life' + location.pathname + '?' + shareQuery()
    var nav = navigator
    if (nav.clipboard && nav.clipboard.writeText) {
      nav.clipboard.writeText(text).then(
        function () {
          toast(zh ? '已复制换算单' : 'Receipt copied')
          lab.done()
        },
        function () {
          toast(zh ? '复制没成功' : 'Could not copy')
        },
      )
    }
  })

  $('save').addEventListener('click', function () {
    var svg = receiptSVG()
    var name = 'token-receipt-' + state.n + '-' + state.basis
    function download(href, ext) {
      var a = d.createElement('a')
      a.href = href
      a.download = name + ext
      d.body.appendChild(a)
      a.click()
      a.remove()
      toast(zh ? '已保存' : 'Saved')
      lab.done()
    }
    var svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    // PNG through an off-screen canvas used only for the file export; the page itself draws no canvas
    var img = new Image()
    img.onload = function () {
      try {
        var k = 2
        var c = d.createElement('canvas')
        c.width = img.width * k
        c.height = img.height * k
        var g = c.getContext('2d')
        g.scale(k, k)
        g.drawImage(img, 0, 0)
        download(c.toDataURL('image/png'), '.png')
      } catch (e) {
        download(svgUrl, '.svg')
      }
    }
    img.onerror = function () {
      download(svgUrl, '.svg')
    }
    img.src = svgUrl
  })

  $('share').addEventListener('click', function () {
    var h = MT.headline(state.n, state.basis, lang)
    lab
      .share({
        title: d.title,
        text: MT.fmtN(state.n) + (zh ? ' token ≈ ' : ' tokens ≈ ') + h,
        query: shareQuery(),
        from: 'button',
      })
      .then(function (m) {
        if (m === 'copy') toast(zh ? '链接已复制' : 'Link copied')
      })
  })

  // ---- start: the prerendered HTML already shows 1M; redraw only if a link asked for something else ----
  shown.items = (els.scene.querySelectorAll('.pile i') || []).length
  var isDefault = state.n === MT.DEFAULT_N && state.basis === defBasis
  if (isDefault) {
    syncControls()
    seeBucket(state.n)
  } else {
    set(state.n, state.basis, { instant: true })
    seeBucket(state.n)
  }
})()
