/* Million Tokens: the constants table, the conversions and every piece of text that carries a number.
 * One file for the browser (window.MT) and for node (require), so the prerendered HTML, the live page and
 * the tests all use the same numbers. Nothing here tokenizes anything; these are rules of thumb.
 *
 * CONSTANTS AND SOURCES (checked 2026-12-02; GET requests to public pages). Visible page text stays generic
 * ("providers' documentation"); the names live only here.
 *
 * English words per token: 0.75, range 0.6-0.8
 *   - OpenAI Help Center, "What are tokens and how to count them": "1 token is approximately 4 characters",
 *     "approximately three-quarters of a word", "100 tokens are approximately 75 words".
 *     https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them
 *   - Google AI Studio docs (ai.google.dev/gemini-api/docs/tokens redirects here): "For Gemini models, a token is
 *     equivalent to about 4 characters. 100 tokens is equal to about 60-80 English words."
 *     https://aistudio.google.com/docs/tokens
 *   - Our own count: Project Gutenberg plain texts (#10 KJV Bible, #1342 Pride and Prejudice, #64317 The Great
 *     Gatsby, #2701 Moby Dick, #1260 Jane Eyre; licence header and footer cut off), whitespace words containing a
 *     letter, tokenized with the open tiktoken encodings cl100k_base and o200k_base: 0.686-0.747 words per token.
 *     Same run, UTF-8 bytes per token: 3.76-4.33.
 *
 * English bytes per token: 4, range 3-4.5. Same OpenAI and Google pages (~4 characters per token; plain
 *   English text is one byte per character in UTF-8). The Qwen docs (below) say 3-4 characters per token for
 *   English. Our count above: 3.76-4.33.
 *
 * Chinese characters per token: 1.0, range 0.5-2.0. Providers disagree by a factor of three, so the default is
 *   a middle value and the range is wide on purpose.
 *   - DeepSeek API docs: "1 Chinese character ≈ 0.6 token" (≈ 1.7 characters per token).
 *     https://api-docs.deepseek.com/quick_start/token_usage
 *   - Qwen docs (concepts page): "一般而言，对于英语文本，1个token大约是3~4个字符；而对于中文文本，则大约是1.5~1.8个汉字。"
 *     https://qwen.readthedocs.io/zh-cn/latest/getting_started/concepts.html
 *   - Kimi help center, "Kimi API 介绍": "大致来说，对于一段通常的中文文本，1 个 Token 大约相当于 1.5-2 个汉字。"
 *     https://www.kimi.com/zh-cn/help/kimi-api/api-overview
 *   - Our own count on 红楼梦 (Project Gutenberg #24264, converted to simplified with OpenCC, a 200,000-character
 *     slice): cl100k_base 0.60, o200k_base 0.84 characters per token; the traditional original with cl100k_base:
 *     0.55. Older general-purpose tokenizers sit near the bottom of the range, Chinese-tuned ones near the top.
 *
 * Bytes per Chinese character: 3. UTF-8 encodes U+0800-U+FFFF (all common CJK ideographs and full-width
 *   punctuation) in 3 bytes: RFC 3629 §3 table, "0000 0800-0000 FFFF | 1110xxxx 10xxxxxx 10xxxxxx".
 *   https://www.rfc-editor.org/rfc/rfc3629.txt . Our 红楼梦 count: 3.0 exactly.
 *
 * Code: 10 tokens per non-blank line, range 7-14 (lines per token 0.1, 0.071-0.143).
 *   - Our own count, no published rule of thumb found: eight real source files fetched from GitHub at fixed
 *     tags (CPython 3.12 argparse.py and json/decoder.py, Go 1.21 net/http/server.go, Express 4.18.2 router,
 *     React 18.2 ReactFiberHooks.new.js, Rust 1.70 alloc/vec/mod.rs, Redis 7.0 t_string.c, OpenJDK 21
 *     ArrayList.java), 16,937 lines, cl100k_base and o200k_base: 7.0-11.2 tokens per non-blank line, 9.1 pooled
 *     (8.1 per line if blank lines count). We use 10 as the round figure. One more file we tried (VS Code 1.80
 *     src/vs/base/common/strings.ts) gave 30 per line and was left out as untypical: four lines of it are Unicode
 *     data tables (a regex of code-point ranges and three JSON.parse arrays) holding 61% of its characters.
 *     Eight files from seven projects (CPython twice), six languages.
 *   - Bytes per token for code: 4, range 3.5-5 (same run: 4.15 pooled, 3.6-5.1 per file).
 *
 * Words per page: 500 (single-spaced, 12 pt). wordcounter.net "Words per Page": "one page is 500 words (single
 *   spaced) or 250 words (double spaced)", a ballpark; ~450 in 12 pt Arial. https://wordcounter.net/words-per-page
 *
 * Chinese characters per page: 800. A layout assumption, the weakest constant here. For scale: the national
 *   standard for official documents (GB/T 9704-2012) sets 22 lines × 28 characters = 616 per A4 page at a large
 *   size (三号); denser A4 layouts in smaller type hold well over 1,000. Quoted via The Paper:
 *   "一般每面排22行，每行排28个字，并撑满版心。" https://m.thepaper.cn/newsDetail_forward_4171758
 *
 * A novel: 90,000 words. wordcounter.net, "How Many Words in a Novel?": "Novels should be between 80,000 to
 *   90,000 words"; "Novels over 100,000 words are getting to be on the long side."
 *   https://wordcounter.net/blog/2016/03/18/101160_how-many-words-in-a-novel.html
 *   (Our counts of public-domain novels for scale: The Great Gatsby ~48,000, Pride and Prejudice ~127,000.)
 *
 * King James Bible: 783,137 words. thekingsbible.com, "Bible Statistics": "783,137 words", "3,116,480 letters".
 *   https://thekingsbible.com/Library/BibleStatistics . Our count of Project Gutenberg #10: 790,393 (includes
 *   book titles). Measured with the two tokenizers, the KJV itself is ~1.15 million tokens (verse numbers
 *   and archaic spelling cost extra), which is why the page says "about one".
 *
 * 红楼梦 (Dream of the Red Chamber, 120 chapters): 724,619 Han characters, punctuation not counted. Our own
 *   count of Project Gutenberg #24264 (traditional characters, 第一回 to 第一百二十回), header and footer cut off.
 *   https://www.gutenberg.org/ebooks/24264 (fetched via the PG mirror aleph.pglaf.org while the main site was down).
 *
 * Megabytes are decimal (1 MB = 1,000,000 bytes), plain text, no formatting.
 */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.MT = factory()
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict'

  var C = {
    en: { perToken: 0.75, lo: 0.6, hi: 0.8, bytes: 4, bytesLo: 3, bytesHi: 4.5, perPage: 500 },
    zh: { perToken: 1.0, lo: 0.5, hi: 2.0, bytesPerChar: 3, perPage: 800 },
    code: { tokensPerLine: 10, tokLo: 7, tokHi: 14, bytes: 4, bytesLo: 3.5, bytesHi: 5 },
    novelWords: 90000,
    kjvWords: 783137,
    hlmChars: 724619,
    // what the sources say, quoted in "How we estimate" (see the header comment for which source says what)
    quoted: { enWordsPer100Lo: 60, enWordsPer100Hi: 80, enWordsPer100: 75, zhTokPerChar: 0.6, zhCharsPerTokLo: 1.5, zhCharsPerTokHi: 2, gbPageChars: 616, novelLo: 80000, novelHi: 90000 },
    // our own measurements, shown in "How we estimate"
    measured: { enLo: 0.686, enHi: 0.747, enBooks: 5, zhLo: 0.6, zhHi: 0.84, codeLo: 7.0, codeHi: 11.2, codePooled: 9.1, codeFiles: 8, codeProjects: 7, codeLangs: 6, tokenizers: 2 },
    MB: 1e6,
  }

  var MIN = 1
  var MAX = 1e9
  var SLIDER_MIN = 100
  var SLIDER_MAX = 1e8
  var DEFAULT_N = 1e6
  var PRESETS = [1000, 8000, 32000, 128000, 200000, 1000000]
  var BASES = ['en', 'zh', 'code']
  // size_pick buckets (GA enum): the largest preset at or below n; lt1k below 1K; gt1m from 2M up
  var BUCKETS = ['lt1k', '1k', '8k', '32k', '128k', '200k', '1m', 'gt1m']

  function bucket(n) {
    if (n < 1000) return 'lt1k'
    if (n >= 2e6) return 'gt1m'
    var b = 'lt1k'
    for (var i = 0; i < PRESETS.length; i++) if (n >= PRESETS[i]) b = BUCKETS[i + 1]
    return b
  }

  /** Digits only, 1..1e9; anything else is null. */
  function parseN(s) {
    if (typeof s === 'number') s = String(s)
    if (typeof s !== 'string') return null
    s = s.trim()
    if (!/^\d{1,10}$/.test(s)) return null
    var n = Number(s)
    return n >= MIN && n <= MAX ? n : null
  }
  function parseBasis(s) {
    return BASES.indexOf(s) >= 0 ? s : null
  }

  // ---- log slider (0..1000 <-> 100..1e8) ----
  var STEPS = 1000
  function toSlider(n) {
    var v = Math.log10(Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, n)))
    var a = Math.log10(SLIDER_MIN)
    var b = Math.log10(SLIDER_MAX)
    return Math.round(((v - a) / (b - a)) * STEPS)
  }
  function fromSlider(x) {
    var a = Math.log10(SLIDER_MIN)
    var b = Math.log10(SLIDER_MAX)
    var n = Math.pow(10, a + (x / STEPS) * (b - a))
    // round to 2 significant figures so slider values read like real sizes
    return Math.max(SLIDER_MIN, Math.min(SLIDER_MAX, sig(n, 2)))
  }

  // ---- conversions: each value is { mid, lo, hi } or null when the basis does not apply ----
  function R(mid, lo, hi) {
    return { mid: mid, lo: Math.min(lo, hi), hi: Math.max(lo, hi) }
  }
  function scale(r, k) {
    return R(r.mid * k, r.lo * k, r.hi * k)
  }

  function convert(n, basis) {
    var out = { n: n, basis: basis, words: null, chars: null, pages: null, novels: null, kjv: null, hlm: null, lines: null, mb: null }
    if (basis === 'en') {
      out.words = R(n * C.en.perToken, n * C.en.lo, n * C.en.hi)
      out.pages = scale(out.words, 1 / C.en.perPage)
      out.novels = scale(out.words, 1 / C.novelWords)
      out.kjv = scale(out.words, 1 / C.kjvWords)
      out.mb = R((n * C.en.bytes) / C.MB, (n * C.en.bytesLo) / C.MB, (n * C.en.bytesHi) / C.MB)
    } else if (basis === 'zh') {
      out.chars = R(n * C.zh.perToken, n * C.zh.lo, n * C.zh.hi)
      out.pages = scale(out.chars, 1 / C.zh.perPage)
      out.hlm = scale(out.chars, 1 / C.hlmChars)
      out.mb = scale(out.chars, C.zh.bytesPerChar / C.MB)
    } else {
      out.lines = R(n / C.code.tokensPerLine, n / C.code.tokHi, n / C.code.tokLo)
      out.mb = R((n * C.code.bytes) / C.MB, (n * C.code.bytesLo) / C.MB, (n * C.code.bytesHi) / C.MB)
    }
    return out
  }

  // ---- number formatting ----
  /** Rounds to `d` significant figures. */
  function sig(x, d) {
    if (!x || !isFinite(x)) return 0
    var p = Math.pow(10, d - Math.ceil(Math.log10(Math.abs(x))))
    var r = Math.round(x * p) / p
    // float noise (0.96000000001)
    return Number(r.toPrecision(12))
  }
  function commas(x) {
    var s = String(x)
    var i = s.indexOf('.')
    var a = i < 0 ? s : s.slice(0, i)
    var b = i < 0 ? '' : s.slice(i)
    return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + b
  }
  /** A readable approximate number: 750,000 / 1,250 / 0.96 / 1.4 (en) or 75 万 / 1.5 亿 (zh).
   *  3 significant figures from 1,000 up (so 1,250 pages stays 1,250), 2 below; under 0.01 reads "<0.01". */
  function fmt(x, lang) {
    if (x > 0 && x < 0.01) return '<0.01'
    var v = sig(x, Math.abs(x) >= 999.5 ? 3 : 2)
    if (lang === 'zh') {
      if (v >= 1e8) return commas(Number((v / 1e8).toPrecision(12))) + ' 亿'
      if (v >= 1e4) return commas(Number((v / 1e4).toPrecision(12))) + ' 万'
    }
    return commas(v)
  }
  /** Exact token count: 1,000,000. */
  function fmtN(n) {
    return commas(Math.round(n))
  }
  function fmtRange(r, lang) {
    return fmt(r.lo, lang) + '–' + fmt(r.hi, lang)
  }
  /** zh: a number and its unit, "1,500 页" but "75 万词" (no space after 万 / 亿). */
  function zn(x, unit) {
    var s = fmt(x, 'zh')
    return s + (/[万亿]$/.test(s) ? '' : ' ') + unit
  }
  /** Plain-text size as { div, unit }: MB from 1 MB up, then KB, then bytes (decimal units). */
  function sizeUnit(mb) {
    if (mb >= 1) return { div: 1, unit: ' MB' }
    if (mb * 1000 >= 1) return { div: 1e-3, unit: ' KB' }
    return { div: 1e-6, unit: ' bytes' }
  }

  // ---- text ----
  var T = {
    en: {
      about: 'about',
      tokens: 'tokens',
      words: 'English words',
      chars: 'Chinese characters',
      pages: 'Pages',
      books: 'Books',
      lines: 'Lines of code',
      size: 'Plain-text size',
      na: '—',
      novels: function (x) {
        return x === 1 ? 'novel' : 'novels'
      },
      kjv: function (x) {
        return x === 1 ? 'King James Bible' : 'King James Bibles'
      },
      hlm: function (x) {
        return x === 1 ? 'copy of Dream of the Red Chamber' : 'copies of Dream of the Red Chamber'
      },
      pageWord: function (x) {
        return x === 1 ? 'page' : 'pages'
      },
      line: function (x) {
        return x === 1 ? 'line of code' : 'lines of code'
      },
      jokes: {
        '8k': 'Your “quick question”, plus the file you pasted.',
        '200k': 'Around here, many chats say the context is full.',
        '1m_en': 'The model reads it faster than you found this page.',
        '1m_zh': 'Someone really typed into a search box: “1M tokens, gone in a day.”',
        '1m_code': 'The model reads it faster than you found this page.',
        huge: "Somebody's monthly bill.",
      },
    },
    zh: {
      about: '约',
      tokens: 'token',
      words: '英文词',
      chars: '汉字',
      pages: '页数',
      books: '书',
      lines: '代码行',
      size: '纯文本大小',
      na: '—',
      jokes: {
        '8k': '你的“随便问一句”，加上你贴进去的那个文件。',
        '200k': '很多聊天到这附近，就提示上下文满了。',
        '1m_en': '模型读完它，比你找到这个页面还快。',
        '1m_zh': '搜索框里真有人问：100万token一天就用完了。',
        '1m_code': '模型读完它，比你找到这个页面还快。',
        huge: '某人一个月的账单。',
      },
    },
  }

  /** Is x "about one"? (2 significant figures round to 1, or it sits between 0.75 and 1.5) */
  function aboutOne(x) {
    return x >= 0.75 && x < 1.5
  }

  /** What the shelf shows, and the headline that goes with it. Thresholds are in units of the reference object. */
  function scene(n, basis) {
    var c = convert(n, basis)
    if (basis === 'code') {
      var lines = c.lines.mid
      // each block stands for 10^k lines; at most 100 blocks
      var k = Math.max(0, Math.ceil(Math.log10(lines / 100)))
      var per = Math.pow(10, k)
      return { kind: 'blocks', count: lines / per, per: per, c: c }
    }
    if (basis === 'en') {
      if (c.kjv.mid >= 0.75) return { kind: 'bibles', count: c.kjv.mid, c: c }
      if (c.novels.mid >= 0.5) return { kind: 'novels', count: c.novels.mid, c: c }
    } else if (c.hlm.mid >= 0.25) return { kind: 'hlm', count: c.hlm.mid, c: c }
    if (c.pages.mid >= 1) return { kind: 'pages', count: c.pages.mid, c: c }
    return { kind: 'sheet', count: c.pages.mid, c: c }
  }

  /** Headline under the shelf: "About one King James Bible." / "约 1.4 部《红楼梦》。" */
  function headline(n, basis, lang) {
    var s = scene(n, basis)
    var x = sig(s.count, 2)
    var c = s.c
    if (lang === 'zh') {
      if (s.kind === 'bibles') return aboutOne(s.count) ? '约一本钦定版《圣经》（KJV）。' : '约 ' + zn(s.count, '本钦定版《圣经》（KJV）。')
      if (s.kind === 'novels') return x === 1 ? '约一本长篇小说。' : '约 ' + zn(s.count, '本长篇小说。')
      if (s.kind === 'hlm') return x === 1 ? '约一部《红楼梦》。' : '约 ' + zn(s.count, '部《红楼梦》。')
      if (s.kind === 'pages') return '约 ' + zn(s.count, '页纸。')
      if (s.kind === 'blocks') return '约 ' + zn(c.lines.mid, '行代码。')
      return '不到一页纸，约 ' + zn((basis === 'en' ? c.words : c.chars).mid, basis === 'en' ? '个英文词。' : '个汉字。')
    }
    var t = T.en
    if (s.kind === 'bibles') return aboutOne(s.count) ? 'About one King James Bible.' : 'About ' + fmt(s.count) + ' ' + t.kjv(x) + '.'
    if (s.kind === 'novels') return x === 1 ? 'About one novel.' : 'About ' + fmt(s.count) + ' ' + t.novels(x) + '.'
    if (s.kind === 'hlm') return x === 1 ? 'About one copy of Dream of the Red Chamber.' : 'About ' + fmt(s.count) + ' ' + t.hlm(x) + '.'
    if (s.kind === 'pages') return 'About ' + fmt(s.count) + ' ' + t.pageWord(x) + '.'
    if (s.kind === 'blocks') return 'About ' + fmt(c.lines.mid) + ' ' + t.line(sig(c.lines.mid, 2)) + '.'
    return 'Less than a page: about ' + fmt((basis === 'en' ? c.words : c.chars).mid) + (basis === 'en' ? ' words.' : ' Chinese characters.')
  }

  /** The joke line for this size, or '' (keyed by size bucket, never hand-written numbers). */
  function joke(n, basis, lang) {
    var j = T[lang === 'zh' ? 'zh' : 'en'].jokes
    if (n >= 5e7) return j.huge
    var b = bucket(n)
    if (b === '8k') return j['8k']
    if (b === '200k') return j['200k']
    if (b === '1m') return j['1m_' + basis]
    return ''
  }

  /** The six number cells: [{ key, label, value, range, na }] */
  function cells(n, basis, lang) {
    var L = lang === 'zh' ? 'zh' : 'en'
    var t = T[L]
    var c = convert(n, basis)
    function cell(key, label, r, unit, sub) {
      if (!r) return { key: key, label: label, na: true, value: t.na, range: '', sub: '' }
      // too small to read as a number: say so instead of "<0.01–<0.01"
      if (r.hi < 0.01) return { key: key, label: label, na: false, value: (L === 'zh' ? '不到 0.01' : 'under 0.01') + (unit || ''), range: '', sub: sub || '' }
      return { key: key, label: label, na: false, value: t.about + ' ' + fmt(r.mid, L) + (unit || ''), range: fmtRange(r, L) + (unit || ''), sub: sub || '' }
    }
    var books = null
    var bookUnit = ''
    var bookSub = ''
    if (c.kjv && c.kjv.mid >= 0.75) {
      // big enough to count in Bibles; novels as the second line
      books = c.kjv
      bookUnit = L === 'zh' ? ' 本 KJV 圣经' : ' KJV ' + (sig(c.kjv.mid, 2) === 1 ? 'Bible' : 'Bibles')
      bookSub = L === 'zh' ? '或约 ' + zn(c.novels.mid, '本小说') + '（每本 ' + zn(C.novelWords, '词') + '）' : 'or about ' + fmt(c.novels.mid) + ' ' + t.novels(sig(c.novels.mid, 2)) + ' (' + fmt(C.novelWords) + ' words each)'
    } else if (c.novels) {
      books = c.novels
      bookUnit = L === 'zh' ? ' 本小说' : ' ' + t.novels(sig(c.novels.mid, 2))
      bookSub = L === 'zh' ? '每本按 ' + zn(C.novelWords, '词') : fmt(C.novelWords) + ' words each'
    } else if (c.hlm) {
      books = c.hlm
      bookUnit = L === 'zh' ? ' 部《红楼梦》' : ' × Dream of the Red Chamber'
      bookSub = L === 'zh' ? '每部约 ' + zn(C.hlmChars, '字') : 'about ' + fmt(C.hlmChars) + ' characters each'
    }
    var su = sizeUnit(c.mb.mid)
    var size = scale(c.mb, 1 / su.div)
    if (L === 'zh' && su.unit === ' bytes') su.unit = ' 字节'
    var pageSub = ''
    if (c.pages) pageSub = basis === 'en' ? (L === 'zh' ? '每页 ' + C.en.perPage + ' 词（单倍行距）' : C.en.perPage + ' words a page, single-spaced') : L === 'zh' ? '每页 ' + C.zh.perPage + ' 字' : C.zh.perPage + ' characters a page'
    return [
      cell('words', t.words, c.words, ''),
      cell('chars', t.chars, c.chars, ''),
      cell('pages', t.pages, c.pages, '', pageSub),
      cell('books', t.books, books, bookUnit, bookSub),
      cell('lines', t.lines, c.lines, ''),
      cell('mb', t.size, size, su.unit),
    ]
  }

  // ---- HTML renderers (strings; used for the prerender and by the page) ----
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    })
  }

  function cellsHTML(n, basis, lang) {
    return cells(n, basis, lang)
      .map(function (x) {
        return (
          '<div class="cell' + (x.na ? ' na' : '') + '" data-k="' + x.key + '">' +
          '<span class="k">' + esc(x.label) + '</span>' +
          '<b class="v">' + esc(x.value) + '</b>' +
          '<span class="r">' + esc(x.range) + '</span>' +
          (x.sub ? '<span class="s">' + esc(x.sub) + '</span>' : '') +
          '</div>'
        )
      })
      .join('')
  }

  /** The shelf: DOM boxes, no images. Returns { html, kind, items }. */
  /** 1, 2, 5, 10, 20, 50 … : the smallest such step that keeps `x / step` at or under `max`. */
  function niceStep(x, max) {
    var p = 1
    for (;;) {
      for (var i = 0; i < 3; i++) {
        var st = [1, 2, 5][i] * p
        if (x / st <= max) return st
      }
      p *= 10
    }
  }

  function shelfHTML(n, basis, lang) {
    var s = scene(n, basis)
    var zh = lang === 'zh'
    var items = []
    var i
    if (s.kind === 'sheet') {
      // one sheet, filled to the share of a page this text takes
      var rows = 14
      var filled = Math.max(1, Math.round(Math.min(1, s.count) * rows))
      var ln = ''
      for (i = 0; i < rows; i++) ln += '<i class="ln' + (i < filled ? ' on' : '') + '"></i>'
      return { kind: 'sheet', items: 1, html: '<div class="pile sheet"><div class="sheet one">' + ln + '</div></div>' }
    }
    // pages and code blocks: one box stands for `per` units, at most 60 / 100 boxes
    var per = s.kind === 'blocks' ? s.per : s.kind === 'pages' ? niceStep(s.count, 60) : 1
    var count = s.kind === 'blocks' ? s.count : s.count / per
    var cap = { bibles: 120, novels: 60, hlm: 60, pages: 60, blocks: 100 }[s.kind]
    var whole = Math.floor(count + 1e-9)
    var part = count - whole
    var shown = Math.min(cap, whole)
    var frac = shown < cap && part > 0.04 ? part : 0
    // few things are drawn big (one thick Bible fills a shelf), many are drawn at size 1
    var zMax = { bibles: 2.5, novels: 2.6, hlm: 2.5, pages: 3, blocks: 1 }[s.kind]
    var zK = s.kind === 'pages' ? 5 : zMax
    var z = sig(Math.max(1, Math.min(zMax, zK / Math.sqrt(Math.max(1, count)))), 2)
    var cls = { bibles: 'book kjv', novels: 'book nov', hlm: 'book hlm', pages: 'leaf', blocks: 'blk' }[s.kind]
    var spine = { bibles: 'KJV', novels: '', hlm: zh ? '红楼梦' : '紅樓夢', pages: '', blocks: '' }[s.kind]
    for (i = 0; i < shown; i++) items.push('<i class="' + cls + '" style="--i:' + i + '">' + (spine ? '<em>' + spine + '</em>' : '') + '</i>')
    // the partial one looks like the first full one of its kind (same colour), just thinner
    if (frac) items.push('<i class="' + cls + ' part" style="--i:0;--f:' + sig(frac, 2) + '">' + (spine && frac > 0.6 ? '<em>' + spine + '</em>' : '') + '</i>')
    var more = count > cap ? '<span class="more">+' + fmt(count - cap, lang) + '</span>' : ''
    var unit = ''
    if (s.kind === 'blocks') unit = zh ? '每格 = ' + zn(per, '行代码') : 'each block = ' + fmt(per) + ' ' + T.en.line(per)
    else if (s.kind === 'pages') unit = zh ? '每张 = ' + zn(per, '页') : 'each sheet = ' + fmt(per) + ' ' + T.en.pageWord(per)
    else if (s.kind === 'bibles' && count >= 25) unit = zh ? '↑ 一共约 ' + zn(count, '本，书架装不下') : '↑ about ' + fmt(count) + ' in all; the shelf ran out'
    return {
      kind: s.kind,
      items: items.length,
      html: '<div class="pile ' + s.kind + '" style="--z:' + z + '">' + items.join('') + more + '</div>' + (unit ? '<span class="unit">' + esc(unit) + '</span>' : ''),
    }
  }

  // ---- static content: table and FAQ (same text with and without JS) ----
  function tableRows() {
    return PRESETS.map(function (n) {
      var e = convert(n, 'en')
      var z = convert(n, 'zh')
      var k = convert(n, 'code')
      return { n: n, words: e.words, pages: e.pages, chars: z.chars, zhPages: z.pages, lines: k.lines, mb: e.mb }
    })
  }
  function tableHTML(lang) {
    var zh = lang === 'zh'
    var L = zh ? 'zh' : 'en'
    var head = zh ? ['Token 数', '英文词', '页（英文）', '汉字', '页（中文）', '代码行'] : ['Tokens', 'English words', 'Pages (English)', 'Chinese characters', 'Pages (Chinese)', 'Lines of code']
    var body = tableRows()
      .map(function (r) {
        function c(x) {
          return '<td>' + esc(fmt(x.mid, L)) + '<small>' + esc(fmtRange(x, L)) + '</small></td>'
        }
        var label = zh ? fmt(r.n, 'zh').replace(' ', '') : r.n >= 1e6 ? '1M' : r.n / 1000 + 'K'
        return '<tr><th scope="row">' + esc(label) + '<small>' + esc(fmtN(r.n)) + '</small></th>' + c(r.words) + c(r.pages) + c(r.chars) + c(r.zhPages) + c(r.lines) + '</tr>'
      })
      .join('\n')
    return '<table class="conv"><thead><tr>' + head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>' }).join('') + '</tr></thead><tbody>\n' + body + '\n</tbody></table>'
  }

  /** One-sentence answer for the top of the page (and the meta description). */
  function answer(lang) {
    var e = convert(DEFAULT_N, 'en')
    var z = convert(DEFAULT_N, 'zh')
    if (lang === 'zh') {
      return (
        '100万 token 约等于 ' + fmt(z.chars.mid, 'zh') + '个汉字（不同模型 ' + fmt(z.chars.lo, 'zh') + '–' + fmt(z.chars.hi, 'zh') + '），约 ' +
        fmt(z.pages.mid, 'zh') + ' 页、' + fmt(z.hlm.mid, 'zh') + ' 部《红楼梦》、' + fmt(z.mb.mid, 'zh') + ' MB；换成英文约 ' +
        fmt(e.words.mid, 'zh') + '个词，约一本钦定版《圣经》。'
      )
    }
    return (
      '1 million tokens is about ' + fmt(e.words.mid) + ' English words (' + fmtRange(e.words) + '), about ' + fmt(e.pages.mid) +
      ' single-spaced pages, ' + fmt(e.novels.mid) + ' novels or about one King James Bible, and about ' + fmt(e.mb.mid) +
      ' MB of plain text. In Chinese it is roughly ' + fmt(z.chars.mid) + ' characters (' + fmtRange(z.chars) + ').'
    )
  }

  function faq(lang) {
    var e1 = convert(DEFAULT_N, 'en')
    var z1 = convert(DEFAULT_N, 'zh')
    var k1 = convert(DEFAULT_N, 'code')
    var e200 = convert(200000, 'en')
    var e128 = convert(128000, 'en')
    var z200 = convert(200000, 'zh')
    var M = C.measured
    var Q = C.quoted
    if (lang === 'zh') {
      return [
        {
          q: '一个 token 是多少字？',
          a: '中文：不同模型差别很大，1 个 token 约 ' + C.zh.lo + ' 到 ' + C.zh.hi + ' 个汉字，本页取中间值 1 个 token ≈ ' + C.zh.perToken + ' 个汉字，所以 100万 token 约 ' + fmt(z1.chars.mid, 'zh') + '字（' + fmtRange(z1.chars, 'zh') + '）。英文：1 个 token 约 ' + C.en.perToken + ' 个词（' + C.en.lo + '–' + C.en.hi + '），100万 token 约 ' + fmt(e1.words.mid, 'zh') + '词。',
        },
        {
          q: '为什么中文的换算和英文不一样？',
          a: '分词器是按文本片段切的。专门照顾中文的分词器，常见汉字和词组常常一个 token 就装下 ' + Q.zhCharsPerTokLo + ' 到 ' + Q.zhCharsPerTokHi + ' 个字；通用的老分词器一个汉字可能要 1 到 2 个 token。我们用 ' + M.tokenizers + ' 个公开分词器数过《红楼梦》，每个 token 分别是 ' + M.zhLo + ' 和 ' + M.zhHi + ' 个汉字。所以中文只能给一个宽范围。',
        },
        {
          q: '200K（20万）上下文窗口是多少页？',
          a: '按中文算约 ' + fmt(z200.chars.mid, 'zh') + '字、约 ' + fmt(z200.pages.mid, 'zh') + ' 页（每页 ' + C.zh.perPage + ' 字）；按英文算约 ' + fmt(e200.words.mid, 'zh') + '词、约 ' + fmt(e200.pages.mid, 'zh') + ' 页，约 ' + fmt(e200.novels.mid, 'zh') + ' 本小说。128K 约 ' + fmt(e128.pages.mid, 'zh') + ' 页英文。',
        },
        {
          q: '为什么只是估算？',
          a: '本页不做真正的分词，也不调用任何模型。同一段文字，换一个模型 token 数就不一样；页数还取决于字号和排版。这里的系数来自几家模型服务商文档里的经验值，加上我们用 ' + M.tokenizers + ' 个公开分词器数公版书的结果，所以每个数都写“约”并给出范围。要精确数字，请用你所用模型的计数接口。',
        },
        {
          q: '代码怎么算？',
          a: '按每行非空代码约 ' + C.code.tokensPerLine + ' 个 token（' + C.code.tokLo + '–' + C.code.tokHi + '）算，100万 token 约 ' + fmt(k1.lines.mid, 'zh') + '行代码（' + fmtRange(k1.lines, 'zh') + '），约 ' + fmt(k1.mb.mid, 'zh') + ' MB。我们数了 ' + M.codeProjects + ' 个常见开源项目的 ' + M.codeFiles + ' 个源文件（' + M.codeLangs + ' 种语言），每个非空行 ' + M.codeLo + ' 到 ' + M.codeHi + ' 个 token。',
        },
      ]
    }
    return [
      {
        q: 'How many words is one token?',
        a: 'In English, one token is about ' + C.en.perToken + ' words (' + C.en.lo + '–' + C.en.hi + '), so 1,000,000 tokens is about ' + fmt(e1.words.mid) + ' words (' + fmtRange(e1.words) + ') and 1,000 tokens is about ' + fmt(1000 * C.en.perToken) + ' words. A token is also about ' + C.en.bytes + ' characters of English text.',
      },
      {
        q: 'Why is Chinese different?',
        a: 'Tokenizers cut text into pieces they have seen often. Tokenizers tuned for Chinese fit ' + Q.zhCharsPerTokLo + ' to ' + Q.zhCharsPerTokHi + ' characters into one token; older general-purpose ones can spend one or two tokens on a single character. Counting Dream of the Red Chamber with ' + M.tokenizers + ' open tokenizers, we got ' + M.zhLo + ' and ' + M.zhHi + ' characters per token. This page uses ' + C.zh.perToken + ' character per token as a middle value, so 1,000,000 tokens is about ' + fmt(z1.chars.mid) + ' characters (' + fmtRange(z1.chars) + ').',
      },
      {
        q: 'How many pages is a 200K context window?',
        a: 'About ' + fmt(e200.words.mid) + ' English words, so about ' + fmt(e200.pages.mid) + ' single-spaced pages (' + fmtRange(e200.pages) + ') or ' + fmt(e200.novels.mid) + ' novels. A 128K window is about ' + fmt(e128.words.mid) + ' words or ' + fmt(e128.pages.mid) + ' pages.',
      },
      {
        q: 'Why is this only an estimate?',
        a: 'This page does not tokenize anything and calls no model. The same text gives different token counts on different models, and a page depends on font and layout. The ratios come from rules of thumb in several providers’ documentation and from our own counts of public-domain books with ' + M.tokenizers + ' open tokenizers, so every number says “about” and comes with a range. For an exact count, use the token counter of the model you use.',
      },
      {
        q: 'How do you count code?',
        a: 'At about ' + C.code.tokensPerLine + ' tokens per non-blank line (' + C.code.tokLo + '–' + C.code.tokHi + '), 1,000,000 tokens is about ' + fmt(k1.lines.mid) + ' lines of code (' + fmtRange(k1.lines) + '), about ' + fmt(k1.mb.mid) + ' MB. We counted ' + M.codeFiles + ' source files from ' + M.codeProjects + ' well-known open-source projects in ' + M.codeLangs + ' languages: ' + M.codeLo + ' to ' + M.codeHi + ' tokens per non-blank line.',
      },
    ]
  }

  /** Two short reading sections: lines of code and MB; 128K and 200K windows. */
  function proseHTML(lang) {
    var e1 = convert(DEFAULT_N, 'en')
    var z1 = convert(DEFAULT_N, 'zh')
    var k1 = convert(DEFAULT_N, 'code')
    var e128 = convert(128000, 'en')
    var e200 = convert(200000, 'en')
    var z128 = convert(128000, 'zh')
    var z200 = convert(200000, 'zh')
    var p
    if (lang === 'zh') {
      p = [
        ['100万 token 是多少行代码、多少 MB？',
          '按每行约 ' + C.code.tokensPerLine + ' 个 token 算，100万 token 约 ' + zn(k1.lines.mid, '行代码') + '（' + fmtRange(k1.lines, 'zh') + '）。存成纯文本：中文约 ' + fmt(z1.mb.mid, 'zh') + ' MB（每个汉字 ' + C.zh.bytesPerChar + ' 个字节，范围 ' + fmtRange(z1.mb, 'zh') + ' MB），英文约 ' + fmt(e1.mb.mid, 'zh') + ' MB，代码约 ' + fmt(k1.mb.mid, 'zh') + ' MB。'],
        ['128K、200K 上下文窗口能放多少？',
          '128K 约 ' + zn(z128.chars.mid, '汉字') + '（' + zn(z128.pages.mid, '页') + '）或 ' + zn(e128.words.mid, '英文词') + '（' + zn(e128.pages.mid, '页') + '）；200K 约 ' + zn(z200.chars.mid, '汉字') + '（' + zn(z200.pages.mid, '页') + '）或 ' + zn(e200.words.mid, '英文词') + '（' + zn(e200.pages.mid, '页') + '，约 ' + fmt(e200.novels.mid, 'zh') + ' 本小说）。'],
      ]
    } else {
      p = [
        ['How many lines of code and MB is 1 million tokens?',
          'At about ' + C.code.tokensPerLine + ' tokens a line, 1 million tokens is about ' + fmt(k1.lines.mid) + ' lines of code (' + fmtRange(k1.lines) + '). Saved as plain text it is about ' + fmt(e1.mb.mid) + ' MB of English (' + fmtRange(e1.mb) + ' MB), about ' + fmt(k1.mb.mid) + ' MB of code, or about ' + fmt(z1.mb.mid) + ' MB of Chinese, because each Chinese character takes ' + C.zh.bytesPerChar + ' bytes.'],
        ['How big is a 128K or 200K context window?',
          'A 128K window holds about ' + fmt(e128.words.mid) + ' English words, about ' + fmt(e128.pages.mid) + ' pages or ' + fmt(e128.novels.mid) + ' ' + T.en.novels(sig(e128.novels.mid, 2)) + '. A 200K window holds about ' + fmt(e200.words.mid) + ' words, about ' + fmt(e200.pages.mid) + ' pages or ' + fmt(e200.novels.mid) + ' novels. In Chinese, 200K tokens is roughly ' + fmt(z200.chars.mid) + ' characters (' + fmtRange(z200.chars) + ').'],
      ]
    }
    return p
      .map(function (x) {
        return '<h2>' + esc(x[0]) + '</h2>\n<p>' + esc(x[1]) + '</p>'
      })
      .join('\n')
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

  /** "How we estimate": the constants table, from C. */
  function methodHTML(lang) {
    var zh = lang === 'zh'
    var L = zh ? 'zh' : 'en'
    var M = C.measured
    var Q = C.quoted
    var rows = zh
      ? [
          ['英文', '1 token ≈ ' + C.en.perToken + ' 词', C.en.lo + '–' + C.en.hi, '每页 ' + C.en.perPage + ' 词', C.en.bytes + ' 字节/token（' + C.en.bytesLo + '–' + C.en.bytesHi + '）', '小说 ' + fmtN(C.novelWords) + ' 词；KJV《圣经》' + fmtN(C.kjvWords) + ' 词'],
          ['中文', '1 token ≈ ' + C.zh.perToken + ' 个汉字', C.zh.lo + '–' + C.zh.hi, '每页 ' + C.zh.perPage + ' 字', C.zh.bytesPerChar + ' 字节/汉字', '《红楼梦》' + fmtN(C.hlmChars) + ' 字'],
          ['代码', '每行约 ' + C.code.tokensPerLine + ' token', C.code.tokLo + '–' + C.code.tokHi + ' token/行', '不算页', C.code.bytes + ' 字节/token（' + C.code.bytesLo + '–' + C.code.bytesHi + '）', '—'],
        ]
      : [
          ['English', '1 token ≈ ' + C.en.perToken + ' words', C.en.lo + '–' + C.en.hi, C.en.perPage + ' words a page', C.en.bytes + ' bytes a token (' + C.en.bytesLo + '–' + C.en.bytesHi + ')', 'novel ' + fmtN(C.novelWords) + ' words; KJV Bible ' + fmtN(C.kjvWords) + ' words'],
          ['Chinese', '1 token ≈ ' + C.zh.perToken + ' character', C.zh.lo + '–' + C.zh.hi, C.zh.perPage + ' characters a page', C.zh.bytesPerChar + ' bytes a character', 'Dream of the Red Chamber ' + fmtN(C.hlmChars) + ' characters'],
          ['Code', 'about ' + C.code.tokensPerLine + ' tokens a line', C.code.tokLo + '–' + C.code.tokHi + ' tokens a line', 'no pages', C.code.bytes + ' bytes a token (' + C.code.bytesLo + '–' + C.code.bytesHi + ')', '—'],
        ]
    var head = zh ? ['基准', '每 token', '范围', '页', '字节', '参照'] : ['Basis', 'Per token', 'Range', 'Page', 'Bytes', 'Reference']
    var notes = zh
      ? [
          '英文：几家模型服务商文档的经验值是 100 个 token 约 ' + Q.enWordsPer100Lo + '–' + Q.enWordsPer100Hi + ' 个词，常说的是 ' + Q.enWordsPer100 + ' 个。我们用 ' + M.tokenizers + ' 个公开分词器数了' + M.enBooks + ' 本公版英文书（含 KJV《圣经》），每个 token ' + M.enLo + '–' + M.enHi + ' 个词。',
          '中文：服务商文档的说法从“1 个汉字约 ' + Q.zhTokPerChar + ' 个 token”到“1 个 token 约 ' + Q.zhCharsPerTokLo + '–' + Q.zhCharsPerTokHi + ' 个汉字”；我们数《红楼梦》得到 ' + M.zhLo + ' 和 ' + M.zhHi + ' 个汉字/token。默认的 ' + C.zh.perToken.toFixed(1) + ' 是中间值，范围放宽到 ' + C.zh.lo + '–' + C.zh.hi + '。',
          '代码：没有找到可靠的公开经验值，是我们自己数的：' + M.codeProjects + ' 个开源项目的 ' + M.codeFiles + ' 个源文件，每个非空行 ' + M.codeLo + '–' + M.codeHi + ' 个 token，合计 ' + M.codePooled + '，取整用 ' + C.code.tokensPerLine + '。',
          '页：英文按单倍行距 12 磅一页约 ' + C.en.perPage + ' 词；中文每页 ' + C.zh.perPage + ' 字是排版假设（公文格式一页 ' + Q.gbPageChars + ' 字，小字号 A4 能排得更多），是这里最弱的一个数。',
          '书：KJV《圣经》' + fmtN(C.kjvWords) + ' 词是常引用的统计；小说按 ' + fmtN(C.novelWords) + ' 词（出版界常说 ' + zn(Q.novelLo, '') + '到 ' + zn(Q.novelHi, '') + '）；《红楼梦》是我们数的公版 120 回本汉字数，不含标点。',
          'MB 按 1 MB = 1,000,000 字节，纯文本 UTF-8。',
        ]
      : [
          'English: providers’ documentation gives 100 tokens ≈ ' + Q.enWordsPer100Lo + '–' + Q.enWordsPer100Hi + ' words, most often ' + Q.enWordsPer100 + '. Counting ' + M.enBooks + ' public-domain English books (the KJV Bible among them) with ' + M.tokenizers + ' open tokenizers, we got ' + M.enLo + '–' + M.enHi + ' words per token.',
          'Chinese: providers’ documentation ranges from “one character ≈ ' + Q.zhTokPerChar + ' tokens” to “one token ≈ ' + Q.zhCharsPerTokLo + '–' + Q.zhCharsPerTokHi + ' characters”; our count of Dream of the Red Chamber gave ' + M.zhLo + ' and ' + M.zhHi + ' characters per token. The default of ' + C.zh.perToken.toFixed(1) + ' is a middle value, and the range is a wide ' + C.zh.lo + '–' + C.zh.hi + '.',
          'Code: we found no reliable published rule of thumb, so we counted: ' + M.codeFiles + ' source files from ' + M.codeProjects + ' open-source projects gave ' + M.codeLo + '–' + M.codeHi + ' tokens per non-blank line, ' + M.codePooled + ' overall, rounded to ' + C.code.tokensPerLine + '.',
          'Pages: about ' + C.en.perPage + ' English words on a single-spaced 12-point page. ' + C.zh.perPage + ' Chinese characters a page is a layout assumption (the official-document format fits ' + Q.gbPageChars + '; small type on A4 fits well over that), the weakest number here.',
          'Books: ' + fmtN(C.kjvWords) + ' words is the often-quoted count for the King James Bible; a novel is taken as ' + fmtN(C.novelWords) + ' words (publishers’ usual ' + fmtN(Q.novelLo) + '–' + fmtN(Q.novelHi) + '); Dream of the Red Chamber is our count of the Han characters in the public-domain 120-chapter text, punctuation not counted.',
          'MB means 1,000,000 bytes of plain UTF-8 text.',
        ]
    // sources named on the page (providers' token docs stay generic here; they are cited in the header comment)
    var src = [
      ['https://wordcounter.net/words-per-page', zh ? 'wordcounter.net：每页字数' : 'wordcounter.net: Words per Page'],
      ['https://wordcounter.net/blog/2016/03/18/101160_how-many-words-in-a-novel.html', zh ? 'wordcounter.net：一本小说多少词' : 'wordcounter.net: How Many Words in a Novel?'],
      ['https://thekingsbible.com/Library/BibleStatistics', zh ? 'thekingsbible.com：KJV《圣经》统计' : 'thekingsbible.com: Bible Statistics (KJV)'],
      ['https://www.gutenberg.org/ebooks/24264', zh ? 'Project Gutenberg #24264《红楼梦》（我们数字数用的文本）' : 'Project Gutenberg #24264, 紅樓夢 (the text we counted)'],
      ['https://www.gutenberg.org/ebooks/10', zh ? 'Project Gutenberg #10、#1342、#64317、#2701、#1260（KJV《圣经》和四本英文小说，我们数 token 用的文本）' : 'Project Gutenberg #10, #1342, #64317, #2701, #1260 (the KJV Bible and four novels we tokenized)'],
      ['https://m.thepaper.cn/newsDetail_forward_4171758', zh ? 'GB/T 9704-2012《党政机关公文格式》：每面 22 行、每行 28 字' : 'GB/T 9704-2012 official-document format: 22 lines × 28 characters a page'],
      ['https://www.rfc-editor.org/rfc/rfc3629', zh ? 'RFC 3629：UTF-8 里一个汉字占 3 字节' : 'RFC 3629: a Chinese character takes 3 bytes in UTF-8'],
    ]
    var srcHTML = '<p class="notes">' + (zh ? '出处：' : 'Sources: ') + src.map(function (x) { return '<a href="' + esc(x[0]) + '" rel="noopener">' + esc(x[1]) + '</a>' }).join(zh ? '；' : '; ') + (zh ? '；以及几家模型服务商关于 token 的帮助文档。' : '; and several AI providers’ help pages on tokens.') + '</p>'
    return (
      '<table class="conv method"><thead><tr>' + head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>' }).join('') + '</tr></thead><tbody>\n' +
      rows.map(function (r) { return '<tr>' + r.map(function (x, i) { return i ? '<td>' + esc(x) + '</td>' : '<th scope="row">' + esc(x) + '</th>' }).join('') + '</tr>' }).join('\n') +
      '\n</tbody></table>\n<ul class="notes">\n' + notes.map(function (x) { return '<li>' + esc(x) + '</li>' }).join('\n') + '\n</ul>\n' + srcHTML
    )
  }

  /** Plain-text "Token receipt" (no price, ever). */
  function receiptLines(n, basis, lang) {
    var zh = lang === 'zh'
    var out = [zh ? 'Token 换算单' : 'TOKEN RECEIPT', fmtN(n) + (zh ? ' token ≈' : ' tokens ≈')]
    cells(n, basis, lang).forEach(function (x) {
      if (!x.na) out.push(x.label + ': ' + x.value + ' (' + x.range + ')')
    })
    out.push(headline(n, basis, lang))
    var j = joke(n, basis, lang)
    if (j) out.push(j)
    out.push(zh ? '估算值，不是分词器' : 'estimates, not a tokenizer')
    return out
  }

  /** Cost for a user-entered price per 1M tokens (never stored, never sent). */
  function cost(n, pricePerM) {
    return (n / 1e6) * pricePerM
  }

  return {
    C: C,
    MIN: MIN,
    MAX: MAX,
    SLIDER_MIN: SLIDER_MIN,
    SLIDER_MAX: SLIDER_MAX,
    DEFAULT_N: DEFAULT_N,
    PRESETS: PRESETS,
    BASES: BASES,
    BUCKETS: BUCKETS,
    bucket: bucket,
    parseN: parseN,
    parseBasis: parseBasis,
    toSlider: toSlider,
    fromSlider: fromSlider,
    convert: convert,
    sig: sig,
    fmt: fmt,
    fmtN: fmtN,
    fmtRange: fmtRange,
    scene: scene,
    headline: headline,
    joke: joke,
    cells: cells,
    cellsHTML: cellsHTML,
    shelfHTML: shelfHTML,
    tableHTML: tableHTML,
    answer: answer,
    faq: faq,
    faqHTML: faqHTML,
    proseHTML: proseHTML,
    faqJSONLD: faqJSONLD,
    methodHTML: methodHTML,
    receiptLines: receiptLines,
    cost: cost,
    esc: esc,
    zn: zn,
  }
})
