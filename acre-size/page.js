// How Big Is an Acre: page wiring. Numbers, text and the SVG scene come from area.js (window.AREA); GA,
// reactions and share come from /kit.js (window.Lab). Events (spec): play_start on the first size change by the
// user, deep at 4 different size buckets seen, done when the deed card is copied or saved; size_pick
// {bucket, via}, unit_set {unit}, shape_set {shape}. Only buckets and enums are sent, never the typed number.
;(function () {
  'use strict'
  var AR = window.AREA
  if (!AR) return
  var noop = function () {}
  var lab = window.Lab || { play: noop, deep: noop, done: noop, track: noop, share: function () { return Promise.resolve(null) }, store: { get: noop, set: noop } }
  var d = document
  var lang = /^zh/i.test(d.documentElement.lang) ? 'zh' : 'en'
  var zh = lang === 'zh'
  var $ = function (id) { return d.getElementById(id) }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var narrowQ = window.matchMedia ? window.matchMedia('(max-width: 600px)') : { matches: false }

  var def = AR.DEFAULT[lang]
  var state = { v: def.v, u: def.u, shape: null }
  var fromLink = false
  // shared link: ?v=<value in its unit, ≤4 decimals>&u=<acre|ha|mu|m2|sqft>; anything invalid → the default
  try {
    var q = new URLSearchParams(location.search)
    var qu = AR.parseUnit(q.get('u') || '')
    var qv = qu ? AR.parseV(q.get('v') || '', qu) : null
    if (qu && qv !== null) {
      state.v = qv
      state.u = qu
      fromLink = true
    }
  } catch (e) {
    /* old browser: default state */
  }

  var els = {
    big: $('big'), scene: $('scene'), comps: $('comps'), walk: $('walk'), cells: $('cells'), joke: $('joke'), park: $('park'),
    slider: $('slider'), num: $('num'), unit: $('unit'), hint: $('hint'), toast: $('toast'), deed: $('deed'), slip: $('slip'),
  }
  var presetBtns = [].slice.call(d.querySelectorAll('.presets button'))
  var shapeBtns = [].slice.call(d.querySelectorAll('.shape button'))

  var A = function () { return AR.area(state.v, state.u) }
  var shownA = A()
  var anim = 0

  // ---- drawing ----
  function drawScene(a, kind) {
    var narrow = narrowQ.matches
    var sc = AR.scene(a, { lang: lang, narrow: narrow, shape: state.shape, kind: kind, id: 's', label: AR.amount(state.v, state.u, lang) })
    els.scene.innerHTML = '<div class="sv">' + sc.svg + '</div>'
    var g = els.scene.querySelector('.walker')
    if (g && !reduce && g.getAttribute('data-still') !== '1') {
      // walk the edge: one lap every 9 s (a picture of the lap, not its real time)
      g.removeAttribute('transform')
      var m = d.createElementNS('http://www.w3.org/2000/svg', 'animateMotion')
      m.setAttribute('dur', '9s')
      m.setAttribute('repeatCount', 'indefinite')
      m.setAttribute('path', g.getAttribute('data-path'))
      g.appendChild(m)
    }
    return sc
  }
  function drawText() {
    var a = A()
    var k = AR.primary(a, lang)
    els.big.textContent = AR.bigLine(state.v, state.u, lang)
    els.comps.innerHTML = AR.comparisons(a, lang).map(function (c) { return '<li>' + AR.esc(c.text) + '</li>' }).join('')
    els.walk.textContent = AR.walkLine(a, k, state.shape, lang)
    els.joke.innerHTML = AR.joke(state.v, state.u, lang, state.shape).map(function (t) { return '<span>' + AR.esc(t) + '</span>' }).join(' ')
    els.park.textContent = AR.parkLine(a, lang)
  }

  /** The camera zooms (log-scale) from the old area to the new one; the numbers roll with it. */
  function zoom(from, to, instant) {
    cancelAnimationFrame(anim)
    var kind = AR.primary(to, lang)
    var DUR = instant || reduce || from === to ? 0 : 420
    var a0 = Math.log(from)
    var a1 = Math.log(to)
    var t0 = 0
    function frame(t) {
      if (!t0) t0 = t
      var k = DUR ? Math.min(1, (t - t0) / DUR) : 1
      var e = 1 - Math.pow(1 - k, 3)
      var a = k >= 1 ? to : Math.exp(a0 + (a1 - a0) * e)
      drawScene(a, kind)
      els.cells.innerHTML = k >= 1 ? AR.cellsHTML(state.v, state.u, lang) : AR.cellsHTML(a / AR.U[state.u], state.u, lang)
      shownA = a
      if (k < 1) anim = requestAnimationFrame(frame)
    }
    if (DUR) anim = requestAnimationFrame(frame)
    else frame(0)
  }

  function syncControls() {
    presetBtns.forEach(function (b) {
      if (b.hasAttribute('data-custom')) return
      var on = Number(b.getAttribute('data-v')) === state.v && b.getAttribute('data-u') === state.u
      b.setAttribute('aria-pressed', on ? 'true' : 'false')
    })
    shapeBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-shape') === (state.shape || 'auto') ? 'true' : 'false')
    })
    if (d.activeElement !== els.slider) els.slider.value = String(AR.toSlider(A()))
    if (d.activeElement !== els.num) els.num.value = String(state.v)
    els.unit.value = state.u
    if (!els.deed.hidden) drawDeed()
  }

  function set(v, u, opts) {
    opts = opts || {}
    state.v = v
    state.u = u
    zoom(shownA, A(), opts.instant)
    drawText()
    syncControls()
  }

  // ---- events ----
  var seen = {}
  var played = false
  function seeBucket(a) {
    seen[AR.bucket(a)] = 1
    if (Object.keys(seen).length >= 4) lab.deep()
  }
  function userSize(via) {
    if (!played) {
      played = true
      lab.play()
    }
    lab.track('size_pick', { bucket: AR.bucket(A()), via: via })
    seeBucket(A())
  }

  presetBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.hasAttribute('data-custom')) {
        els.num.focus()
        els.num.select()
        return
      }
      var u = b.getAttribute('data-u')
      if (u !== state.u) lab.track('unit_set', { unit: u })
      set(Number(b.getAttribute('data-v')), u)
      userSize('preset')
    })
  })

  els.slider.addEventListener('input', function () {
    set(AR.sliderValue(Number(els.slider.value), state.u), state.u, { instant: true })
  })
  els.slider.addEventListener('change', function () {
    userSize('slider')
  })

  // the number box takes digits and one point (at most 4 decimals); the area must be 50 m² .. 1,000 ha
  var typed = 0
  els.num.addEventListener('input', function () {
    var raw = els.num.value
    var clean = raw.replace(/[^\d.]/g, '').replace(/^(\d*\.?\d{0,4}).*$/, '$1')
    if (clean !== raw) els.num.value = clean
    var v = AR.parseV(clean, state.u)
    clearTimeout(typed)
    if (v === null) {
      els.hint.textContent = clean ? (zh ? '请输入 50 平方米到 1,000 公顷之间的面积' : 'Pick 50 m² to 1,000 hectares') : ''
      return
    }
    els.hint.textContent = ''
    set(v, state.u, { instant: true })
    typed = setTimeout(function () {
      userSize('input')
    }, 800)
  })
  els.num.addEventListener('blur', function () {
    els.num.value = String(state.v)
    els.hint.textContent = ''
  })
  els.num.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') els.num.blur()
  })

  els.unit.addEventListener('change', function () {
    var u = AR.parseUnit(els.unit.value)
    if (!u || u === state.u) return
    var v = AR.roundV(AR.conv(state.v, state.u, u))
    if (AR.parseV(String(v), u) === null) v = AR.roundV(AR.conv(state.v, state.u, u) * (1 + 1e-4))
    lab.track('unit_set', { unit: u })
    set(v, u, { instant: true })
  })

  shapeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var s = b.getAttribute('data-shape')
      var next = s === 'auto' ? null : s
      if (next === state.shape) return
      state.shape = next
      if (next) lab.track('shape_set', { shape: next })
      zoom(A(), A(), true)
      drawText()
      syncControls()
    })
  })

  narrowQ.addEventListener && narrowQ.addEventListener('change', function () {
    zoom(A(), A(), true)
  })

  // ---- the deed card ----
  function deedSVG() {
    var lines = AR.deedLines(state.v, state.u, lang)
    var W = 340
    var X = 26
    var y = 44
    var rows = []
    function text(t, cls, anchor) {
      rows.push('<text x="' + (anchor ? W / 2 : X) + '" y="' + y + '" class="' + cls + '"' + (anchor ? ' text-anchor="middle"' : '') + '>' + AR.esc(t) + '</text>')
    }
    text(lines[0], 'h', true)
    y += 32
    text(lines[1], 'n', true)
    y += 12
    var sc = AR.scene(A(), { lang: lang, mini: true, W: 288, H: 120, shape: state.shape, id: 'd' })
    rows.push(sc.svg.replace('<svg ', '<svg x="26" y="' + y + '" width="288" height="120" '))
    y += 120 + 24
    var last = lines.length - 1
    for (var i = 2; i < last; i++) {
      text(lines[i], lines[i].charAt(0) === '=' ? 'u' : 'c')
      y += 20
    }
    y += 8
    text(lines[last], 'f', true)
    var H = y + 26
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + AR.esc(lines[1]) + '">' +
      '<style>text{font:14px Georgia,"Songti SC","SimSun",serif;fill:#2a2118}.h{font-size:17px;font-weight:700;letter-spacing:3px;fill:#a3271c}.n{font-size:24px;font-weight:700}.u{font-variant-numeric:tabular-nums}.c{font-style:italic}.f{font-size:11px;fill:#6b5d4a}</style>' +
      '<rect width="' + W + '" height="' + H + '" fill="#fbf4e2"/>' +
      '<rect x="8" y="8" width="' + (W - 16) + '" height="' + (H - 16) + '" fill="none" stroke="#a3271c" stroke-width="3"/>' +
      '<rect x="14" y="14" width="' + (W - 28) + '" height="' + (H - 28) + '" fill="none" stroke="#a3271c" stroke-width="1"/>' +
      rows.join('') +
      '</svg>'
    )
  }
  function drawDeed() {
    els.slip.innerHTML = deedSVG()
  }
  function toast(t) {
    els.toast.textContent = t
    clearTimeout(toast.t)
    toast.t = setTimeout(function () { els.toast.textContent = '' }, 2500)
  }
  function shareQuery() {
    return 'v=' + state.v + '&u=' + state.u
  }

  $('mk').addEventListener('click', function () {
    els.deed.hidden = !els.deed.hidden
    if (!els.deed.hidden) {
      drawDeed()
      els.deed.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' })
    }
  })
  $('copy').addEventListener('click', function () {
    var text = AR.deedLines(state.v, state.u, lang).join('\n') + '\nhttps://lab.integ.life' + location.pathname + '?' + shareQuery()
    var nav = navigator
    if (nav.clipboard && nav.clipboard.writeText) {
      nav.clipboard.writeText(text).then(
        function () {
          toast(zh ? '已复制地契' : 'Deed copied')
          lab.done()
        },
        function () {
          toast(zh ? '复制没成功' : 'Could not copy')
        },
      )
    }
  })
  $('save').addEventListener('click', function () {
    var svg = deedSVG()
    var name = 'land-deed-' + String(state.v).replace('.', '_') + '-' + state.u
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
    img.onerror = function () { download(svgUrl, '.svg') }
    img.src = svgUrl
  })
  $('share').addEventListener('click', function () {
    var a = A()
    var c = AR.comparisons(a, lang)[0]
    lab
      .share({
        title: d.title,
        text: AR.amount(state.v, state.u, lang) + ' ' + (c ? AR.compare(a, c.key, lang, true) : ''),
        query: shareQuery(),
        from: 'button',
      })
      .then(function (m) {
        if (m === 'copy') toast(zh ? '链接已复制' : 'Link copied')
      })
  })

  // ---- start: the prerendered HTML shows the default; redraw for this screen (and the walker) ----
  if (fromLink) drawText()
  zoom(A(), A(), true)
  syncControls()
  seeBucket(A())
})()
