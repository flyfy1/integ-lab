/* How Big Is an Acre: the constants table, unit conversions, the scene (SVG) and every piece of text that
 * carries a number. One file for the browser (window.AREA) and for node (require), so the prerendered HTML,
 * the live page and the tests all use the same numbers. Nothing on the page is typed in by hand.
 *
 * CONSTANTS AND SOURCES (checked 2026-12-02)
 *
 * Units (definitions, exact):
 *   - 1 international acre = 43,560 sq ft (exactly) = 4,046.856 422 4 m². NIST Handbook 44 (2026), Appendix C,
 *     "1 acre (ac) 43 560 square feet (exactly)" and "1 acre (ac) = 4 046.856 422 4" m² (international foot);
 *     also "If an acre is a square, then the length of one side is approximately equal to √43560 ft2 = 208.710 ft"
 *     and "1 acre (ac) = 43 560 160 10 1" (sq ft, sq rods, sq chains, acres): 10 square chains = 1 furlong × 1 chain.
 *     https://www.nist.gov/document/2026-nist-handbook-44-appendix-c
 *   - 1 sq ft = 0.092 903 04 m² (international foot = 0.3048 m exactly; same appendix).
 *   - 1 hectare = 10,000 m². NIST SP 811, ch. 5: "1 ha = 1 hm2 = 10^4 m2".
 *     https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-5-units-outside-si
 *   - 1 市亩 = 6000 平方市尺, 1 市尺 = 1/3 m, so 1 亩 = 2000/3 m² = 666.67 m² and 1 公顷 = 15 亩; 1 分 = 1/10 亩.
 *     度量衡法 (1929) 第五条: "市用制長度以公尺三分之一為市尺 … 六千平方尺定為一畝，其餘均以十進"
 *     (立法院法律系統, http://lis.ly.gov.tw/lghtml/lawstat/version2/01926/0192618020200.htm , archived); the PRC kept
 *     亩、分、厘 as permitted 市制 area units in 《中华人民共和国计量单位名称与符号方案（试行）》(1981) 表10
 *     (国务院公报 1981 年第十八号, http://www.gov.cn/gongbao/shuju/1981/gwyb198118.pdf). Summary table with
 *     "1畝 = 6000平方尺 = 666 2/3 平方米", "1公顷 = 15亩": https://zh.wikipedia.org/wiki/市用制 .
 *
 * Reference things (rule-book or typical sizes; the page always says "about"):
 *   - American football field with end zones, 360 × 160 ft. NFL Rulebook, Rule 1 Section 1 Article 1: "The game
 *     shall be played upon a rectangular field, 360 feet in length and 160 feet in width."
 *     https://operations.nfl.com/the-rules/nfl-rulebook/ (end zones 10 yards deep each, same article)
 *   - Soccer pitch 105 × 68 m. FIFA Football Stadiums Guidelines 5.3.1: "FIFA's recommended field of play dimensions
 *     are 105 metres x 68 metres." (the Laws of the Game allow a range; the page says "standard size")
 *     https://publications.fifa.com/de/football-stadiums-guidelines/technical-guideline/stadium-guidelines/pitch-dimensions-and-surrounding-areas
 *   - Basketball court 28 × 15 m. FIBA Official Basketball Rules 2026, Art. 2.1: "dimensions of 28 m in length by
 *     15 m in width". https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-0.pdf
 *   - Tennis court (doubles) 78 × 36 ft. ITF Rules of Tennis, Rule 1: "The court shall be a rectangle, 78 feet
 *     (23.77 m) long … For doubles matches, the court shall be 36 feet (10.97 m) wide."
 *     https://www.itftennis.com/media/7221/2026-rules-of-tennis-english.pdf (text checked in an older ITF edition)
 *   - Parking space, US (en): 9 × 18 ft, a common city standard, not a national rule. Saint Paul, MN, Sec. 63.305:
 *     75°–90° spaces 9 ft wide, 18 ft long (https://stpaul.gov/departments/planning-and-economic-development/planning/current-activities/1-6-unit-housing/parking);
 *     West University Place, TX, Sec. 10-102(a): "All parking spaces must be at least nine feet wide and 18 feet long".
 *   - Parking space, China (zh): 2.4 × 5.3 m. 《车库建筑设计规范》JGJ 100-2015 表 4.3.4, 垂直式停车: 垂直通车道方向
 *     最小停车位宽度 5.3 m, 平行通车道方向最小停车位宽度 2.4 m. (The spec's 2.5 m could not be found there.)
 *   - Classroom (zh, GB 50099): deleted. The per-seat figure could not be checked against the standard's table.
 *   - Walking speed 1.4 m/s ("a normal pace"). Bohannon 1997, Age Ageing 26(1):15-9: mean comfortable gait speed
 *     127.2–146.2 cm/s for adults 20–79 (https://pubmed.ncbi.nlm.nih.gov/9143432/); Wikipedia "Preferred walking
 *     speed": "The typical walking speed of 1.4 metres per second … is recommended by design guides".
 *   - Central Park, New York: 843 acres. Central Park Conservancy, https://www.centralparknyc.org/about : "across
 *     all 843 acres".
 *   - "An acre started as the land one ox team could plough in a day": Wikipedia "Acre" ("an acre was roughly the
 *     amount of land tillable by a yoke of oxen in one day"), citing the OED entry "acre, n.".
 *   - "A Hundred Acre Wood" line (words only, no pictures): A. A. Milne's Winnie-the-Pooh (1926) "entered the public
 *     domain in the United States on 1 January 2022" (Wikipedia, "Winnie-the-Pooh (book)"). UK copyright in the text
 *     runs to 1 January 2027 (same article); the page quotes no text from the book, only the place name.
 */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.AREA = factory()
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict'

  var FT = 0.3048
  var SQFT = FT * FT // 0.09290304
  // m² per unit; the acre is built from sq ft so 1 acre → 43,560 sq ft stays exact
  var U = { acre: 43560 * SQFT, ha: 10000, mu: 2000 / 3, m2: 1, sqft: SQFT }
  var UNITS = ['acre', 'ha', 'mu', 'm2', 'sqft']
  var MIN = 50 // m², the slider's left end
  var MAX = 1e7 // m², 1,000 hectares
  var WALK = 1.4 // m/s
  var CENTRAL_PARK = 843 // acres

  // reference things: L × W in metres (long side first); lo..hi: the areas (m²) where they appear; max: the most
  // copies we like to tile before a bigger thing takes over
  var REFS = {
    football: { L: 360 * FT, W: 160 * FT, lo: 0.2 * U.acre, hi: 300 * U.acre, max: 300 },
    soccer: { L: 105, W: 68, lo: 3000, hi: MAX, max: 300 },
    basketball: { L: 28, W: 15, lo: 200, hi: 12000, max: 20 },
    tennis: { L: 78 * FT, W: 36 * FT, lo: 200, hi: 5000, max: 20 },
    parking: { L: 18 * FT, W: 9 * FT, lo: MIN, hi: 2000, max: 20 },
    parkingzh: { L: 5.3, W: 2.4, lo: MIN, hi: 2000, max: 20 },
  }
  // which thing gets drawn first, then which one gets the second sentence
  var ORDER = {
    en: { primary: ['football', 'tennis', 'parking', 'soccer', 'basketball'], second: ['soccer', 'basketball', 'tennis', 'football', 'parking'] },
    zh: { primary: ['basketball', 'parkingzh', 'soccer'], second: ['soccer', 'basketball', 'parkingzh'] },
  }
  var FIELD_RATIO = 360 / 160 // the "football-field shape" toggle

  var PRESETS = {
    en: [
      { v: 0.25, u: 'acre', label: '¼ acre' },
      { v: 0.5, u: 'acre', label: '½ acre' },
      { v: 1, u: 'acre', label: '1 acre' },
      { v: 1, u: 'ha', label: '1 hectare' },
      { v: 10, u: 'acre', label: '10 acres' },
      { v: 100, u: 'acre', label: '100 acres' },
    ],
    zh: [
      { v: 0.1, u: 'mu', label: '1 分' },
      { v: 1, u: 'mu', label: '1 亩' },
      { v: 1.3, u: 'mu', label: '一亩三分地' },
      { v: 10, u: 'mu', label: '10 亩' },
      { v: 1, u: 'ha', label: '1 公顷' },
      { v: 100, u: 'mu', label: '100 亩' },
    ],
  }
  var DEFAULT = { en: { v: 1, u: 'acre' }, zh: { v: 1, u: 'mu' } }

  // ---------- numbers ----------
  function area(v, u) {
    return v * U[u]
  }
  function conv(v, from, to) {
    return (v * U[from]) / U[to]
  }
  function commas(s) {
    var p = String(s).split('.')
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    return p.join('.')
  }
  function sig(x, n) {
    if (!x) return 0
    return Number(x.toPrecision(n))
  }
  function plain(x) {
    // no exponent notation, no float noise
    var s = String(x)
    if (/e/i.test(s)) s = x.toFixed(10).replace(/\.?0+$/, '')
    return s
  }
  /** A converted unit value: exact conversion, shown to 4 significant figures (m²: 2 decimals); big ones whole. */
  function fmtUnit(x, unit) {
    if (unit === 'm2') return x >= 100000 ? commas(Math.round(x)) : commas(plain(Math.round(x * 100) / 100))
    if (x >= 10000) return commas(Math.round(x))
    return commas(plain(sig(x, 4)))
  }
  /** A count of things: 2 significant figures, whole numbers from 10 up (3 figures from 100 up). */
  function fmtCount(c) {
    if (c >= 100) return commas(Math.round(sig(c, 3)))
    if (c >= 10) return commas(Math.round(c))
    return plain(sig(c, 2))
  }
  /** A length in the page's unit: en feet (4 significant figures), zh metres. */
  function fmtLen(m, lang) {
    if (lang === 'zh') return (m >= 10000 ? commas(Math.round(m)) : commas(plain(sig(m, 4)))) + ' 米'
    var ft = m / FT
    return (ft >= 10000 ? commas(Math.round(ft)) : commas(plain(sig(ft, 4)))) + ' ft'
  }
  function fmtTime(s, lang) {
    var zh = lang === 'zh'
    s = Math.round(s)
    if (s < 100) return s + (zh ? ' 秒' : ' s')
    if (s < 600) {
      var m = Math.floor(s / 60)
      var r = s % 60
      if (zh) return m + ' 分' + (r ? ' ' + r + ' 秒' : '钟')
      return m + ' min' + (r ? ' ' + r + ' s' : '')
    }
    var min = Math.round(s / 60)
    if (min < 60) return min + (zh ? ' 分钟' : ' min')
    var h = Math.floor(min / 60)
    var mm = min % 60
    return zh ? h + ' 小时' + (mm ? ' ' + mm + ' 分钟' : '') : h + ' h' + (mm ? ' ' + mm + ' min' : '')
  }

  var UNIT_NAME = {
    en: { acre: ['acre', 'acres'], ha: ['hectare', 'hectares'], mu: ['mu (亩)', 'mu (亩)'], m2: ['m²', 'm²'], sqft: ['sq ft', 'sq ft'] },
    zh: { acre: ['英亩', '英亩'], ha: ['公顷', '公顷'], mu: ['亩', '亩'], m2: ['平方米', '平方米'], sqft: ['平方英尺', '平方英尺'] },
  }
  function unitName(u, v, lang) {
    var n = UNIT_NAME[lang === 'zh' ? 'zh' : 'en'][u]
    return v === 1 ? n[0] : n[1]
  }
  /** "1 acre", "0.25 acres", "1.3 亩". */
  function amount(v, u, lang) {
    return fmtUnit(v, u) + ' ' + unitName(u, v, lang)
  }
  var CELL_ORDER = { en: ['sqft', 'm2', 'ha', 'mu', 'acre'], zh: ['m2', 'ha', 'acre', 'sqft', 'mu'] }
  function cells(v, u, lang) {
    var L = lang === 'zh' ? 'zh' : 'en'
    return CELL_ORDER[L]
      .filter(function (k) {
        return k !== u
      })
      .map(function (k) {
        var x = conv(v, u, k)
        return { key: k, value: fmtUnit(x, k), unit: unitName(k, Number(fmtUnit(x, k).replace(/,/g, '')), L) }
      })
  }
  function cellsHTML(v, u, lang) {
    return cells(v, u, lang)
      .map(function (c) {
        return '<div class="cell" data-k="' + c.key + '"><b class="v">' + c.value + '</b><span class="k">' + esc(c.unit) + '</span></div>'
      })
      .join('')
  }

  // ---------- reference things ----------
  function refArea(k) {
    return REFS[k].L * REFS[k].W
  }
  function inRange(k, A) {
    return A >= REFS[k].lo * (1 - 1e-9) && A <= REFS[k].hi * (1 + 1e-9)
  }
  /** The thing to draw: the first in this language's order that fits 0.5..max copies; else the nearest one in range. */
  function primary(A, lang) {
    var o = ORDER[lang === 'zh' ? 'zh' : 'en'].primary
    var best = null
    var bestD = Infinity
    for (var i = 0; i < o.length; i++) {
      var k = o[i]
      if (!inRange(k, A)) continue
      var c = A / refArea(k)
      if (c >= 0.5 && c <= REFS[k].max) return k
      var d = c < 0.5 ? Math.log(0.5 / c) : Math.log(c / REFS[k].max)
      if (d < bestD) {
        bestD = d
        best = k
      }
    }
    return best
  }
  function second(A, lang, p) {
    var o = ORDER[lang === 'zh' ? 'zh' : 'en'].second
    for (var i = 0; i < o.length; i++) if (o[i] !== p && inRange(o[i], A)) return o[i]
    return null
  }
  var REF_TEXT = {
    en: {
      football: ['American football field', 'American football fields', ' (with end zones)'],
      soccer: ['soccer field', 'soccer fields', ' (standard 105 × 68 m)'],
      basketball: ['basketball court', 'basketball courts', ''],
      tennis: ['tennis court', 'tennis courts', ' (doubles)'],
      parking: ['parking space', 'parking spaces', ' (9 × 18 ft)'],
    },
    zh: {
      basketball: ['个篮球场', '（28 × 15 米）'],
      soccer: ['个足球场', '（标准 105 × 68 米）'],
      parkingzh: ['个停车位', '（2.4 × 5.3 米）'],
    },
  }
  function count(A, k) {
    return A / refArea(k)
  }
  /** "≈ 0.76 American football fields (with end zones)" / "约 1.6 个篮球场". */
  function compare(A, k, lang, short) {
    var c = fmtCount(count(A, k))
    if (lang === 'zh') {
      var z = REF_TEXT.zh[k]
      return '约 ' + c + ' ' + z[0] + (short ? '' : z[1])
    }
    var t = REF_TEXT.en[k]
    return '≈ ' + c + ' ' + (c === '1' ? t[0] : t[1]) + (short ? '' : t[2])
  }
  function refName(k, lang) {
    if (lang === 'zh') return { basketball: '篮球场', soccer: '足球场（标准尺寸）', parkingzh: '停车位' }[k]
    return { football: 'American football field', soccer: 'Soccer field (standard)', basketball: 'Basketball court', tennis: 'Tennis court', parking: 'Parking space' }[k]
  }
  function comparisons(A, lang) {
    var p = primary(A, lang)
    var s = second(A, lang, p)
    return [p, s].filter(Boolean).map(function (k) {
      return { key: k, text: compare(A, k, lang) }
    })
  }

  // ---------- the plot's shape ----------
  /** [width, height] in metres. Auto: 1 to 4 copies → a rectangle as wide as the thing is long (copies stack), else a square. */
  function plotDims(A, k, shape) {
    if (shape === 'square') return [Math.sqrt(A), Math.sqrt(A)]
    if (shape === 'field') {
      var l = Math.sqrt(A * FIELD_RATIO)
      return [l, l / FIELD_RATIO]
    }
    var R = REFS[k]
    var c = A / refArea(k)
    if (c >= 1 && c <= 4) return [R.L, A / R.L]
    return [Math.sqrt(A), Math.sqrt(A)]
  }
  function walkSeconds(A, k, shape) {
    var d = plotDims(A, k, shape)
    return (2 * (d[0] + d[1])) / WALK
  }
  function walkLine(A, k, shape, lang) {
    var t = fmtTime(walkSeconds(A, k, shape), lang)
    return lang === 'zh' ? '普通步速走一圈：约 ' + t : 'Walk around it at a normal pace: about ' + t
  }

  // ---------- jokes (from the real subject; numbers from the table) ----------
  function same(a, b) {
    return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b))
  }
  function joke(v, u, lang, shape) {
    var A = area(v, u)
    var zh = lang === 'zh'
    if (shape === 'field') {
      if (!zh && u === 'acre' && v === 1) return ['Same acre. Still an acre. Land is funny like that.']
      return zh ? ['面积一点没变，形状变了。地就是这么有意思。'] : ['Same area, new shape. Land is funny like that.']
    }
    if (A <= MIN + 1e-9) return zh ? ['站在这儿，一眼就能看全。'] : ['You can see all of it from here.']
    if (zh) {
      if (u === 'mu' && same(v, 1.3)) return ['你的一亩三分地，真画出来是 ' + fmtCount(count(A, 'basketball')) + ' 个篮球场。', '比想象的大吧。']
      if (u === 'mu' && same(v, 0.1)) return ['一分地，约 ' + fmtCount(count(A, 'parkingzh')) + ' 个停车位。种菜够了。']
      return []
    }
    if (u === 'acre' && v === 1) return ['An acre started as the land one ox team could plough in a day.', 'The oxen did not get football fields.']
    if (u === 'acre' && v === 0.25) return ['The quarter-acre lot. Big enough to mow, small enough to hear the neighbours.']
    if (u === 'acre' && v === 100) return ['A Hundred Acre Wood. Room for one bear and all of his friends.']
    return []
  }
  /** en, 50 acres and up: one line about Central Park. */
  function parkLine(A, lang) {
    if (lang === 'zh' || A < 50 * U.acre - 1e-6) return ''
    var p = (A / (CENTRAL_PARK * U.acre)) * 100
    return 'Central Park is ' + CENTRAL_PARK + ' acres. You are at ' + fmtCount(p) + '% of one.'
  }

  // ---------- GA bucket (m²), slider, parsing ----------
  var BUCKETS = ['lt500', 'lt1k', 'lt5k', 'lt1ha', 'lt10ha', 'lt100ha', 'gte100ha']
  function bucket(A) {
    if (A < 500) return 'lt500'
    if (A < 1000) return 'lt1k'
    if (A < 5000) return 'lt5k'
    if (A < 1e4) return 'lt1ha'
    if (A < 1e5) return 'lt10ha'
    if (A < 1e6) return 'lt100ha'
    return 'gte100ha'
  }
  var LMIN = Math.log(MIN)
  var LMAX = Math.log(MAX)
  function toSlider(A) {
    return Math.round(((Math.log(A) - LMIN) / (LMAX - LMIN)) * 1000)
  }
  function fromSlider(x) {
    return Math.exp(LMIN + (Math.max(0, Math.min(1000, x)) / 1000) * (LMAX - LMIN))
  }
  /** A value in unit u, rounded the way a link stores it (at most 4 decimals). */
  function roundV(x) {
    return Math.round(x * 1e4) / 1e4
  }
  /** The slider's area as a tidy value in the user's unit (3 significant figures). */
  function sliderValue(x, u) {
    var A = fromSlider(x)
    var v = roundV(sig(A / U[u], 3))
    if (area(v, u) < MIN) v = roundV(sig(MIN / U[u], 3) + Math.pow(10, Math.floor(Math.log10(MIN / U[u])) - 2))
    return Math.min(v, roundV(MAX / U[u]))
  }
  function parseUnit(s) {
    return UNITS.indexOf(s) >= 0 ? s : null
  }
  /** Digits with at most 4 decimals, inside 50 m² .. 1,000 ha in that unit; else null. */
  function parseV(s, u) {
    if (typeof s !== 'string' || !parseUnit(u)) return null
    s = s.trim()
    if (!/^\d{1,9}(\.\d{1,4})?$/.test(s)) return null
    var v = Number(s)
    var A = area(v, u)
    if (!(A >= MIN - 1e-6 && A <= MAX + 1e-6)) return null
    return v
  }

  // ---------- drawing (SVG) ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }
  function r1(x) {
    return Math.round(x * 100) / 100
  }
  /** The markings of one reference thing, drawn in a w × h box at (x, y), s px per metre. */
  function thing(k, x, y, s, detail) {
    var R = REFS[k]
    var w = R.L * s
    var h = R.W * s
    var o = []
    var lw = Math.max(0.6, Math.min(2, s * 0.12))
    function rect(rx, ry, rw, rh, fill, extra) {
      o.push('<rect x="' + r1(x + rx * s) + '" y="' + r1(y + ry * s) + '" width="' + r1(rw * s) + '" height="' + r1(rh * s) + '" fill="' + fill + '"' + (extra || '') + '/>')
    }
    function line(x1, y1, x2, y2) {
      o.push('<line x1="' + r1(x + x1 * s) + '" y1="' + r1(y + y1 * s) + '" x2="' + r1(x + x2 * s) + '" y2="' + r1(y + y2 * s) + '"/>')
    }
    function circ(cx, cy, rr) {
      o.push('<circle cx="' + r1(x + cx * s) + '" cy="' + r1(y + cy * s) + '" r="' + r1(rr * s) + '" fill="none"/>')
    }
    var L = R.L
    var W = R.W
    if (k === 'football') {
      rect(0, 0, L, W, '#2f7d3b')
      var ez = 30 * FT
      rect(0, 0, ez, W, '#24652f')
      rect(L - ez, 0, ez, W, '#24652f')
    } else if (k === 'soccer') {
      rect(0, 0, L, W, '#3c8f45')
    } else if (k === 'basketball') {
      rect(0, 0, L, W, '#d6a062')
    } else if (k === 'tennis') {
      rect(0, 0, L, W, '#3f7fb8')
    } else {
      rect(0, 0, L, W, '#6b6f78')
    }
    o.push('<g fill="none" stroke="#fff" stroke-width="' + r1(lw) + '" stroke-opacity=".92">')
    o.push('<rect x="' + r1(x + lw / 2) + '" y="' + r1(y + lw / 2) + '" width="' + r1(Math.max(0, w - lw)) + '" height="' + r1(Math.max(0, h - lw)) + '"/>')
    if (detail) {
      if (k === 'football') {
        for (var yd = 10; yd <= 110; yd += 10) line(yd * 3 * FT, 0, yd * 3 * FT, W)
      } else if (k === 'soccer') {
        line(L / 2, 0, L / 2, W)
        circ(L / 2, W / 2, 9.15)
        o.push('<rect x="' + r1(x) + '" y="' + r1(y + (W / 2 - 20.16) * s) + '" width="' + r1(16.5 * s) + '" height="' + r1(40.32 * s) + '"/>')
        o.push('<rect x="' + r1(x + (L - 16.5) * s) + '" y="' + r1(y + (W / 2 - 20.16) * s) + '" width="' + r1(16.5 * s) + '" height="' + r1(40.32 * s) + '"/>')
        o.push('<rect x="' + r1(x) + '" y="' + r1(y + (W / 2 - 9.16) * s) + '" width="' + r1(5.5 * s) + '" height="' + r1(18.32 * s) + '"/>')
        o.push('<rect x="' + r1(x + (L - 5.5) * s) + '" y="' + r1(y + (W / 2 - 9.16) * s) + '" width="' + r1(5.5 * s) + '" height="' + r1(18.32 * s) + '"/>')
      } else if (k === 'basketball') {
        line(L / 2, 0, L / 2, W)
        circ(L / 2, W / 2, 1.8)
        o.push('<rect x="' + r1(x) + '" y="' + r1(y + (W / 2 - 2.45) * s) + '" width="' + r1(5.8 * s) + '" height="' + r1(4.9 * s) + '"/>')
        o.push('<rect x="' + r1(x + (L - 5.8) * s) + '" y="' + r1(y + (W / 2 - 2.45) * s) + '" width="' + r1(5.8 * s) + '" height="' + r1(4.9 * s) + '"/>')
        // three-point arcs, 6.75 m from the basket (1.575 m in from the end line)
        var bx = 1.575
        var ra = 6.75
        var dy = 6.6
        var dx = Math.sqrt(ra * ra - dy * dy)
        o.push('<path d="M' + r1(x) + ' ' + r1(y + (W / 2 - dy) * s) + 'H' + r1(x + (bx + dx) * s) + 'A' + r1(ra * s) + ' ' + r1(ra * s) + ' 0 0 1 ' + r1(x + (bx + dx) * s) + ' ' + r1(y + (W / 2 + dy) * s) + 'H' + r1(x) + '"/>')
        o.push('<path d="M' + r1(x + w) + ' ' + r1(y + (W / 2 - dy) * s) + 'H' + r1(x + (L - bx - dx) * s) + 'A' + r1(ra * s) + ' ' + r1(ra * s) + ' 0 0 0 ' + r1(x + (L - bx - dx) * s) + ' ' + r1(y + (W / 2 + dy) * s) + 'H' + r1(x + w) + '"/>')
      } else if (k === 'tennis') {
        var al = 4.5 * FT
        line(0, al, L, al)
        line(0, W - al, L, W - al)
        line(L / 2, 0, L / 2, W)
        var sv = 21 * FT
        line(L / 2 - sv, al, L / 2 - sv, W - al)
        line(L / 2 + sv, al, L / 2 + sv, W - al)
        line(L / 2 - sv, W / 2, L / 2 + sv, W / 2)
      } else {
        // a parked car seen from above
        o.push('</g><rect x="' + r1(x + L * 0.12 * s) + '" y="' + r1(y + W * 0.16 * s) + '" width="' + r1(L * 0.76 * s) + '" height="' + r1(W * 0.68 * s) + '" rx="' + r1(W * 0.18 * s) + '" fill="#c9433a"/><rect x="' + r1(x + L * 0.42 * s) + '" y="' + r1(y + W * 0.24 * s) + '" width="' + r1(L * 0.22 * s) + '" height="' + r1(W * 0.52 * s) + '" rx="' + r1(W * 0.08 * s) + '" fill="#2b2f36" fill-opacity=".55"/><g>')
      }
    }
    o.push('</g>')
    return o.join('')
  }

  function niceLen(target) {
    var p = Math.pow(10, Math.floor(Math.log10(target)))
    var m = target / p
    return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p
  }

  /**
   * The scene for an area A (m²). opts: { lang, shape (null|'square'|'field'), narrow, W, H, mini }.
   * Returns { svg, kind, count, mode ('side'|'tile'), s (px per metre), plot [w,h] px, ref [w,h] px or null }.
   */
  function scene(A, opts) {
    opts = opts || {}
    var lang = opts.lang === 'zh' ? 'zh' : 'en'
    var k = opts.kind || primary(A, lang)
    var R = REFS[k]
    var narrow = !!opts.narrow
    var VW = opts.W || (narrow ? 360 : 640)
    var VH = opts.H || (narrow ? 340 : 300)
    var mini = !!opts.mini
    var c = A / refArea(k)
    var d = plotDims(A, k, opts.shape)
    var pw = d[0]
    var ph = d[1]
    var tile = c >= 1
    var top = mini ? 6 : 24
    var bot = mini ? 6 : 30
    var avH = VH - top - bot
    var s, px, py, rx, ry
    var gap = mini ? 8 : 26
    if (tile) {
      s = Math.min((0.8 * VW) / pw, avH / ph)
      px = (VW - pw * s) / 2
      py = top + (avH - ph * s) / 2
    } else if (narrow) {
      s = Math.min((0.8 * VW) / Math.max(pw, R.L), (avH - gap) / (ph + R.W))
      var th = (ph + R.W) * s + gap
      py = top + (avH - th) / 2
      px = (VW - pw * s) / 2
      rx = (VW - R.L * s) / 2
      ry = py + ph * s + gap
    } else {
      s = Math.min((0.8 * VW) / Math.max(pw, R.L), (VW * 0.94 - gap) / (pw + R.L), avH / Math.max(ph, R.W))
      var tw = (pw + R.L) * s + gap
      px = (VW - tw) / 2
      rx = px + pw * s + gap
      var cy = top + avH / 2
      py = cy - (ph * s) / 2
      ry = cy - (R.W * s) / 2
    }
    var o = []
    var id = opts.id || 'a'
    var W2 = pw * s
    var H2 = ph * s
    o.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + VW + ' ' + VH + '" class="field-svg" data-mode="' + (tile ? 'tile' : 'side') + '" data-kind="' + k + '">')
    o.push('<defs><pattern id="mow-' + id + '" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(90)"><rect width="7" height="14" fill="#7cbf5a"/><rect x="7" width="7" height="14" fill="#73b552"/></pattern>')
    if (tile) {
      var tw2 = R.L * s
      var detail = tw2 >= 34
      o.push('<pattern id="tile-' + id + '" x="' + r1(px) + '" y="' + r1(py) + '" width="' + (R.L * s) + '" height="' + (R.W * s) + '" patternUnits="userSpaceOnUse">' + thing(k, 0, 0, s, detail) + '</pattern>')
      o.push('<clipPath id="clip-' + id + '"><rect x="' + r1(px) + '" y="' + r1(py) + '" width="' + r1(W2) + '" height="' + r1(H2) + '"/></clipPath>')
    }
    o.push('</defs>')
    // the plot (grass), and the tiled things clipped to it
    o.push('<rect class="plot" x="' + r1(px) + '" y="' + r1(py) + '" width="' + r1(W2) + '" height="' + r1(H2) + '" fill="url(#mow-' + id + ')" data-m2="' + A + '"/>')
    if (tile) o.push('<rect class="tiles" x="' + r1(px) + '" y="' + r1(py) + '" width="' + r1(W2) + '" height="' + r1(H2) + '" fill="url(#tile-' + id + ')" clip-path="url(#clip-' + id + ')" opacity=".93"/>')
    o.push('<rect x="' + r1(px) + '" y="' + r1(py) + '" width="' + r1(W2) + '" height="' + r1(H2) + '" fill="none" stroke="#3d6b2a" stroke-width="1.5" stroke-dasharray="5 3"/>')
    if (!tile) {
      o.push('<g class="ref" data-m2="' + refArea(k) + '">' + thing(k, rx, ry, s, R.L * s >= 34) + '</g>')
      o.push('<rect class="refbox" x="' + r1(rx) + '" y="' + r1(ry) + '" width="' + r1(R.L * s) + '" height="' + r1(R.W * s) + '" fill="none"/>')
    }
    if (!mini) {
      // labels: plot sides, the thing's name, a scale bar
      var lab = []
      var t = 'font-size="12" fill="#2e3a24"'
      lab.push('<text x="' + r1(px + W2 / 2) + '" y="' + r1(py - 7) + '" text-anchor="middle" ' + t + '>' + esc(fmtLen(pw, lang)) + '</text>')
      if (Math.abs(pw - ph) > 1e-6 * pw) lab.push('<text transform="translate(' + r1(px - 6) + ' ' + r1(py + H2 / 2) + ') rotate(-90)" text-anchor="middle" ' + t + '>' + esc(fmtLen(ph, lang)) + '</text>')
      if (!tile && opts.label) lab.push('<text x="' + r1(px + W2 / 2) + '" y="' + r1(py + H2 + 15) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#2e3a24">' + esc(opts.label) + '</text>')
      var name = tile
        ? lang === 'zh'
          ? '每格一个' + refName(k, lang).replace('（标准尺寸）', '') + '，铺不满的被地边切掉'
          : 'Each tile: one ' + refName(k, lang).toLowerCase() + '; edge tiles are cut off'
        : refName(k, lang)
      var ny = tile ? py + H2 + 16 : narrow ? ry + R.W * s + 15 : ry + R.W * s + 15
      var nx = tile ? px + W2 / 2 : rx + (R.L * s) / 2
      lab.push('<text x="' + r1(nx) + '" y="' + r1(Math.min(VH - 18, ny)) + '" text-anchor="middle" font-size="11" fill="#4a5340">' + esc(name) + '</text>')
      // scale bar (metres for zh, feet for en)
      var unitM = lang === 'zh' ? 1 : FT
      var len = niceLen((VW * 0.22) / s / unitM)
      var bl = len * unitM * s
      var by = VH - 6
      lab.push('<g stroke="#2e3a24" stroke-width="1.5"><line x1="8" y1="' + by + '" x2="' + r1(8 + bl) + '" y2="' + by + '"/><line x1="8" y1="' + (by - 4) + '" x2="8" y2="' + by + '"/><line x1="' + r1(8 + bl) + '" y1="' + (by - 4) + '" x2="' + r1(8 + bl) + '" y2="' + by + '"/></g>')
      lab.push('<text x="' + r1(12 + bl) + '" y="' + (by - 1) + '" font-size="10" fill="#2e3a24">' + commas(plain(len)) + (lang === 'zh' ? ' 米' : ' ft') + '</text>')
      o.push(lab.join(''))
      // the walker: true size (1.7 m tall) until it gets too small to see, then a dot
      var hp = 1.7 * s
      var still = A <= MIN + 1e-9
      var path = 'M' + r1(px) + ' ' + r1(py) + 'H' + r1(px + W2) + 'V' + r1(py + H2) + 'H' + r1(px) + 'Z'
      var who
      if (hp < 5) who = '<circle r="3" fill="#d23c2f" stroke="#fff" stroke-width="1"/>'
      else {
        var z = Math.min(hp, 60) / 17 // the figure is drawn 17 units tall
        who = '<g transform="scale(' + r1(z) + ') translate(0 -8.5)"><circle cx="0" cy="2" r="2" fill="#2b2f36"/><path d="M0 4.3V11M0 6l-3 3M0 6l3 3M0 11l-2.5 5.5M0 11l2.5 5.5" stroke="#2b2f36" stroke-width="1.6" stroke-linecap="round" fill="none"/></g>'
      }
      o.push('<g class="walker" data-path="' + path + '" data-still="' + (still ? 1 : 0) + '" transform="translate(' + r1(still ? px + W2 / 2 : px) + ' ' + r1(still ? py + H2 / 2 : py) + ')">' + who + '</g>')
    }
    o.push('</svg>')
    return { svg: o.join(''), kind: k, count: c, mode: tile ? 'tile' : 'side', s: s, plot: [W2, H2], ref: tile ? null : [R.L * s, R.W * s] }
  }

  // ---------- text that carries numbers ----------
  function bigLine(v, u, lang) {
    return amount(v, u, lang) + ' ='
  }
  function answer(lang) {
    var A = U.acre
    if (lang === 'zh') {
      var M = U.mu
      return (
        '1 亩 = ' + fmtUnit(M, 'm2') + ' 平方米（1 公顷 = ' + fmtUnit(conv(1, 'ha', 'mu'), 'mu') + ' 亩），= ' + fmtUnit(conv(1, 'mu', 'sqft'), 'sqft') + ' 平方英尺 = ' + fmtUnit(conv(1, 'mu', 'acre'), 'acre') + ' 英亩。' +
        '画成正方形，边长 ' + fmtLen(Math.sqrt(M), 'zh') + '；大小约等于 ' + fmtCount(count(M, 'basketball')) + ' 个篮球场。'
      )
    }
    return (
      '1 acre = 43,560 square feet (exactly) = ' + fmtUnit(A, 'm2') + ' m² = ' + fmtUnit(conv(1, 'acre', 'ha'), 'ha') + ' hectares. As a square it is ' + fmtLen(Math.sqrt(A), 'en') + ' (' + fmtUnit(Math.sqrt(A), 'm2') + ' m) on each side. ' +
      'That is about three quarters (' + fmtCount(count(A, 'football')) + ') of an American football field with its end zones, ' + fmtCount(count(A, 'soccer')) + ' of a standard soccer field, ' + fmtCount(count(A, 'basketball')) + ' basketball courts or ' + fmtCount(count(A, 'tennis')) + ' tennis courts.'
    )
  }
  function presetRows(lang) {
    var L = lang === 'zh' ? 'zh' : 'en'
    return PRESETS[L].map(function (p) {
      var A = area(p.v, p.u)
      var k = primary(A, L)
      return { label: p.label, v: p.v, u: p.u, A: A, m2: fmtUnit(A, 'm2'), sqft: fmtUnit(conv(p.v, p.u, 'sqft'), 'sqft'), acre: fmtUnit(conv(p.v, p.u, 'acre'), 'acre'), ha: fmtUnit(conv(p.v, p.u, 'ha'), 'ha'), mu: fmtUnit(conv(p.v, p.u, 'mu'), 'mu'), side: fmtLen(Math.sqrt(A), L), cmp: compare(A, k, L, true) }
    })
  }
  function tableHTML(lang) {
    var zh = lang === 'zh'
    var head = zh ? ['面积', '平方米', '平方英尺', '英亩', '公顷', '亩', '正方形边长', '大约有多大'] : ['Area', 'm²', 'sq ft', 'acres', 'hectares', 'mu (亩)', 'Side as a square', 'About the size of']
    var rows = presetRows(lang).map(function (r) {
      return '<tr><th scope="row">' + esc(r.label) + '</th><td>' + r.m2 + '</td><td>' + r.sqft + '</td><td>' + r.acre + '</td><td>' + r.ha + '</td><td>' + r.mu + '</td><td>' + esc(r.side) + '</td><td>' + esc(r.cmp) + '</td></tr>'
    })
    return '<table class="conv"><thead><tr>' + head.map(function (h) {
      return '<th scope="col">' + esc(h) + '</th>'
    }).join('') + '</tr></thead><tbody>\n' + rows.join('\n') + '\n</tbody></table>'
  }
  function prose(lang) {
    var A1 = U.acre
    if (lang === 'zh') {
      var H = U.ha
      var M = U.mu
      var M13 = 1.3 * M
      return [
        ['一公顷有多大？', '1 公顷 = 10,000 平方米 = ' + fmtUnit(conv(1, 'ha', 'mu'), 'mu') + ' 亩 = ' + fmtUnit(conv(1, 'ha', 'acre'), 'acre') + ' 英亩，就是一块 100 × 100 米的正方形。拿实物比，约 ' + fmtCount(count(H, 'soccer')) + ' 个标准足球场（105 × 68 米），或约 ' + fmtCount(count(H, 'basketball')) + ' 个篮球场。'],
        ['一亩地相当于几个篮球场？', '1 亩约等于 ' + fmtCount(count(M, 'basketball')) + ' 个篮球场（国际篮联标准 28 × 15 米，' + fmtUnit(refArea('basketball'), 'm2') + ' 平方米），或约 ' + fmtCount(count(M, 'parkingzh')) + ' 个停车位（2.4 × 5.3 米）。和足球场比，要约 ' + fmtCount(refArea('soccer') / M) + ' 亩才有一个标准足球场那么大。'],
        ['一亩三分地是多大？', '按市亩算，一亩三分地是 1.3 亩 = ' + fmtUnit(M13, 'm2') + ' 平方米，画成正方形边长 ' + fmtLen(Math.sqrt(M13), 'zh') + '，约 ' + fmtCount(count(M13, 'basketball')) + ' 个篮球场。'],
      ]
    }
    var q = 0.25 * A1
    var h = 0.5 * A1
    return [
      ['How big is half an acre, and a quarter acre?', 'Half an acre is 21,780 sq ft (' + fmtUnit(h, 'm2') + ' m²), a square ' + fmtLen(Math.sqrt(h), 'en') + ' on each side, about ' + fmtCount(count(h, 'tennis')) + ' tennis courts. A quarter acre is 10,890 sq ft (' + fmtUnit(q, 'm2') + ' m²), a square ' + fmtLen(Math.sqrt(q), 'en') + ' on each side, about ' + fmtCount(count(q, 'tennis')) + ' tennis courts or ' + fmtCount(count(q, 'basketball')) + ' basketball courts.'],
      ['How big is an acre compared to a football field?', 'An American football field is 360 × 160 ft with both end zones, 57,600 sq ft. An acre is 43,560 sq ft, so it is about ' + fmtCount(count(A1, 'football')) + ' of a football field, or about ' + fmtCount(43560 / (300 * 160)) + ' of the field between the goal lines (300 × 160 ft). A standard soccer field (105 × 68 m) is about ' + fmtCount(refArea('soccer') / A1) + ' acres.'],
      ['Hectare vs acre', '1 hectare is 10,000 m², a square 100 m on each side: ' + fmtUnit(conv(1, 'ha', 'acre'), 'acre') + ' acres or ' + fmtUnit(conv(1, 'ha', 'sqft'), 'sqft') + ' sq ft. 1 acre is ' + fmtUnit(conv(1, 'acre', 'ha'), 'ha') + ' hectares. A hectare is about ' + fmtCount(count(1e4, 'football')) + ' American football fields or ' + fmtCount(count(1e4, 'soccer')) + ' soccer fields.'],
    ]
  }
  function proseHTML(lang) {
    return prose(lang)
      .map(function (x) {
        return '<h2>' + esc(x[0]) + '</h2>\n<p>' + esc(x[1]) + '</p>'
      })
      .join('\n')
  }
  function faq(lang) {
    var A = U.acre
    var M = U.mu
    if (lang === 'zh') {
      return [
        { q: '一亩是多少平方米？', a: '1 亩（市亩）= 6000 平方市尺，1 市尺 = 1/3 米，所以 1 亩 = 2000/3 ≈ ' + fmtUnit(M, 'm2') + ' 平方米，1 分 = 1/10 亩 = ' + fmtUnit(M / 10, 'm2') + ' 平方米。' },
        { q: '一亩地相当于几个篮球场、几个足球场？', a: '约 ' + fmtCount(count(M, 'basketball')) + ' 个篮球场（28 × 15 米）。足球场大得多：一个标准足球场（105 × 68 米）约 ' + fmtCount(refArea('soccer') / M) + ' 亩，1 亩只有它的约 ' + fmtCount(count(M, 'soccer')) + '。' },
        { q: '一公顷是多少亩？', a: '1 公顷 = 10,000 平方米 = 15 亩（准确值），= ' + fmtUnit(conv(1, 'ha', 'acre'), 'acre') + ' 英亩。' },
        { q: '一亩三分地到底多大？', a: '1.3 亩 = ' + fmtUnit(1.3 * M, 'm2') + ' 平方米，正方形边长 ' + fmtLen(Math.sqrt(1.3 * M), 'zh') + '，约 ' + fmtCount(count(1.3 * M, 'basketball')) + ' 个篮球场，普通步速走一圈约 ' + fmtTime((4 * Math.sqrt(1.3 * M)) / WALK, 'zh') + '。' },
        { q: '为什么参照物都写“约”？', a: '单位之间的换算是准确的，参照物不是：足球场在规则里允许一个尺寸范围，这里用国际足联推荐的 105 × 68 米；停车位各地规定不同，这里用《车库建筑设计规范》JGJ 100 的小型车垂直停车位 2.4 × 5.3 米。所以“几个篮球场”都是约数。' },
      ]
    }
    return [
      { q: 'How many square feet are in an acre?', a: 'Exactly 43,560. In metric that is ' + fmtUnit(A, 'm2') + ' m² (4,046.8564224 exactly) or ' + fmtUnit(conv(1, 'acre', 'ha'), 'ha') + ' hectares.' },
      { q: 'How big is an acre compared to a football field?', a: 'About ' + fmtCount(count(A, 'football')) + ' of an American football field with its end zones (360 × 160 ft), or about three quarters. Without the end zones it is about ' + fmtCount(43560 / (300 * 160)) + ' of the field. Against a standard soccer field (105 × 68 m) it is about ' + fmtCount(count(A, 'soccer')) + '.' },
      { q: 'How many acres are in a hectare?', a: fmtUnit(conv(1, 'ha', 'acre'), 'acre') + ' acres. A hectare is 10,000 m², a square 100 m on each side; an acre is ' + fmtUnit(conv(1, 'acre', 'ha'), 'ha') + ' hectares.' },
      { q: 'Why is an acre not a square?', a: 'An acre is an amount of land, not a shape. The old measure was a strip one furlong long and one chain wide (660 × 66 ft), roughly what a team of oxen could plough in a day. Any shape with 43,560 sq ft is an acre; as a square it is ' + fmtLen(Math.sqrt(A), 'en') + ' on each side.' },
      { q: 'Why do the comparisons say “about”?', a: 'Conversions between units are exact; the things are not. Soccer fields are allowed a range of sizes, so we use FIFA’s recommended 105 × 68 m. Parking spaces differ from city to city; 9 × 18 ft is a common standard. So every “how many courts” number says about.' },
    ]
  }
  function faqHTML(lang) {
    return faq(lang)
      .map(function (x) {
        return '<h3>' + esc(x.q) + '</h3>\n<p>' + esc(x.a) + '</p>'
      })
      .join('\n')
  }
  function faqJSONLD(lang) {
    var o = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: lang === 'zh' ? 'zh-CN' : 'en',
      mainEntity: faq(lang).map(function (x) {
        return { '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } }
      }),
    }
    return '<script type="application/ld+json">\n' + JSON.stringify(o, null, 2).replace(/</g, '\\u003c') + '\n</script>'
  }
  /** The deed card's text lines (also what "Copy" puts on the clipboard). */
  function deedLines(v, u, lang) {
    var zh = lang === 'zh'
    var A = area(v, u)
    var out = [zh ? '地 契' : 'DEED OF LAND', amount(v, u, lang)]
    cells(v, u, lang).forEach(function (c) {
      out.push('= ' + c.value + ' ' + c.unit)
    })
    comparisons(A, lang).forEach(function (c) {
      out.push(compare(A, c.key, lang, true))
    })
    out.push(zh ? '比较均为约数' : 'comparisons are approximate')
    return out
  }

  return {
    U: U,
    UNITS: UNITS,
    REFS: REFS,
    PRESETS: PRESETS,
    DEFAULT: DEFAULT,
    MIN: MIN,
    MAX: MAX,
    WALK: WALK,
    CENTRAL_PARK: CENTRAL_PARK,
    BUCKETS: BUCKETS,
    area: area,
    conv: conv,
    fmtUnit: fmtUnit,
    fmtCount: fmtCount,
    fmtLen: fmtLen,
    fmtTime: fmtTime,
    unitName: unitName,
    amount: amount,
    cells: cells,
    cellsHTML: cellsHTML,
    refArea: refArea,
    primary: primary,
    second: second,
    count: count,
    compare: compare,
    comparisons: comparisons,
    plotDims: plotDims,
    walkSeconds: walkSeconds,
    walkLine: walkLine,
    joke: joke,
    parkLine: parkLine,
    bucket: bucket,
    toSlider: toSlider,
    fromSlider: fromSlider,
    sliderValue: sliderValue,
    roundV: roundV,
    parseUnit: parseUnit,
    parseV: parseV,
    esc: esc,
    scene: scene,
    bigLine: bigLine,
    answer: answer,
    presetRows: presetRows,
    tableHTML: tableHTML,
    proseHTML: proseHTML,
    faq: faq,
    faqHTML: faqHTML,
    faqJSONLD: faqJSONLD,
    deedLines: deedLines,
  }
})
