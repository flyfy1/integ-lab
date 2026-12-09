/* Integ Lab kit: the one shared file every page on lab.integ.life loads (<script src="/kit.js" defer>).
 *
 * What it does
 *   - Google Analytics, rollup property only (G-S3SWEL5RC8). Production host only (lab.integ.life, not in a
 *     frame), consent queued first, no Google signals, no automatic page_view: exactly one explicit page_view
 *     with a fixed title "Lab · <name>" and a fixed path "/<slug>/" (of the query string only the utm tags) and the external referrer's origin.
 *   - The factory's standard events: page_view, play_start, deep, done, share_done, shared_landing, comeback,
 *     react_up / react_down, portal_go.
 *   - The 好玩 / 没意思 reaction buttons (GA events only, no backend). They appear after the first play().
 *   - share(): system share sheet, else copy link. The link carries r=<n|c><hop> so the visit it brings back
 *     can be counted (shared_landing).
 *   - Cross-link clicks: any <a data-portal="<enum>" data-pos="<n>"> sends portal_go.
 *   - Arrivals from the older sites' lab links (?from=<site>, e.g. ?from=knock): portal_arrive {from, to}, once per
 *     session; `from` is taken out of the address bar (the referrer origin is kept as usual).
 *   - Internal visits: open any page once with ?internal=1 and this device stops sending, for the whole
 *     domain (?internal=0 undoes it). Kept both as the local mark "lab:internal" and as the family cookie
 *     integ_internal=1 on .integ.life (every integ.life site honours it); either one counts, and a device that
 *     has only the old mark is given the cookie.
 *   - The family GTM container (/integ-gtm.js, shared loader): universal events (first interaction, engaged,
 *     scroll, outbound clicks, errors, web vitals), rollup only; it never sends page_view.
 *   - Per-page local storage under "lab:<slug>:"; only the internal flag ("lab:internal") is shared.
 *
 * Event params are numbers or short lowercase enums only. Anything else is dropped here, so user text can
 * never reach GA even by mistake.
 *
 * Page API (window.Lab): play(), deep(), done(), share({ text, title, query, hash }), link({ query, hash }), track(name, params),
 * react('up' | 'down'), store.get(key), store.set(key, value), slug, name, enabled.
 */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory
  else root.Lab = factory(root)
})(typeof self !== 'undefined' ? self : this, function (w) {
  'use strict'
  var HOST = 'lab.integ.life'
  var GA_ID = 'G-S3SWEL5RC8' // integ.life all-sites rollup property
  // the shared family loader; ?v= is its content hash (test/kit.test.mjs keeps it in step with the file)
  var GTM_SRC = '/integ-gtm.js?v=6192be9d3a'
  // utm tags passed on to GA in page_location (in this order); every other query parameter is dropped
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
  var ENUM = /^[a-z0-9_-]{1,40}$/
  var SHARE_SRC = { n: 'native', c: 'copy' }

  var d = w.document
  var loc = w.location

  function meta(n) {
    var el = d.querySelector('meta[name="' + n + '"]')
    return (el && el.getAttribute('content')) || ''
  }

  function tryGet(s, k) {
    try {
      return s ? s.getItem(k) : null
    } catch (e) {
      return null
    }
  }
  function trySet(s, k, v) {
    try {
      if (!s) return
      if (v === null) s.removeItem(k)
      else s.setItem(k, String(v))
    } catch (e) {
      /* storage blocked (private mode): carry on without it */
    }
  }
  // The family-wide internal switch: same cookie string and test as internalVisit() in /integ-gtm.js (the shared
  // loader, which arrives after this file and after ?internal has been taken out of the address bar).
  var INTERNAL_COOKIE = /(?:^|;\s*)integ_internal=1(?:;|$)/
  function internalCookie(on) {
    try {
      d.cookie = 'integ_internal=' + (on ? '1' : '') + '; Domain=.integ.life; Path=/; Max-Age=' + (on ? 63072000 : 0) + '; SameSite=Lax; Secure'
    } catch (e) {
      /* cookies blocked */
    }
  }
  function hasInternalCookie() {
    try {
      return INTERNAL_COOKIE.test(d.cookie || '')
    } catch (e) {
      return false
    }
  }

  var LS = null
  var SS = null
  try {
    LS = w.localStorage
    SS = w.sessionStorage
  } catch (e) {
    /* storage blocked */
  }

  // ---- which page is this ----
  var slug = meta('lab:slug') || (loc.pathname.split('/')[1] || 'home')
  if (!ENUM.test(slug)) slug = 'unknown'
  var name = meta('lab:name') || slug
  var path = meta('lab:path') || (slug === 'home' ? '/' : '/' + slug + '/')
  var P = 'lab:' + slug + ':'

  // ---- query: internal switch, share landing, utm tags; take ours out of the address bar ----
  var landing = null
  var utm = ''
  var arrived = ''
  try {
    var q = new w.URLSearchParams(loc.search)
    var strip = false
    if (q.has('internal')) {
      var off = q.get('internal') === '0'
      trySet(LS, 'lab:internal', off ? null : '1')
      internalCookie(!off)
      q.delete('internal')
      strip = true
    }
    var m = /^([nc])([1-9])$/.exec(q.get('r') || '')
    if (m) landing = { src: SHARE_SRC[m[1]], hop: Number(m[2]) }
    if (q.has('r')) {
      q.delete('r')
      strip = true
    }
    if (q.has('from')) {
      var fr = (q.get('from') || '').toLowerCase()
      if (ENUM.test(fr)) arrived = fr
      q.delete('from')
      strip = true
    }
    var kept = new w.URLSearchParams()
    for (var i = 0; i < UTM_KEYS.length; i++) if (q.get(UTM_KEYS[i])) kept.set(UTM_KEYS[i], q.get(UTM_KEYS[i]))
    utm = kept.toString()
    if (strip && w.history && w.history.replaceState) {
      var s = q.toString()
      w.history.replaceState(null, '', loc.pathname + (s ? '?' + s : '') + (loc.hash || ''))
    }
  } catch (e) {
    /* no URL API: a plain visit */
  }

  // internal: the legacy per-device mark or the family cookie; a device that only has the old mark gets the cookie
  // (the owner's devices carry the mark from before the cookie existed, so their next lab visit upgrades them)
  var legacyMark = tryGet(LS, 'lab:internal') === '1'
  if (legacyMark && !hasInternalCookie()) internalCookie(true)
  var internal = legacyMark || hasInternalCookie()
  var prod = loc.hostname === HOST && w.top === w.self && !internal

  // ---- GA ----
  var gtag = null
  if (prod) {
    w.dataLayer = w.dataLayer || []
    gtag = function () {
      // gtag expects the Arguments object, not an array
      w.dataLayer.push(arguments)
    }
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' })
    gtag('js', new Date())
    gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false })
    var ref = ''
    try {
      // the external site the visit came from (source attribution): origin only; same host is ''
      if (d.referrer) {
        var r = new w.URL(d.referrer)
        if (r.hostname !== loc.hostname) ref = r.origin + '/'
      }
    } catch (e) {
      ref = ''
    }
    var page = {
      page_location: 'https://' + HOST + path + (utm ? '?' + utm : ''),
      page_referrer: ref,
      page_title: 'Lab · ' + name,
    }
    gtag('config', GA_ID, assign({ send_page_view: false }, page))
    gtag('event', 'page_view', assign({ send_to: GA_ID }, page))
    var tag = d.createElement('script')
    tag.async = true
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID
    d.head.appendChild(tag)
    // The family GTM container and the universal events (/integ-gtm.js, shared file). It never sends page_view; it
    // gets the same page fields as the page_view above. ga_id '' = lab has no own ID, events go to the rollup once.
    var family = d.createElement('script')
    family.async = true
    family.src = GTM_SRC
    family.onload = function () {
      if (w.integGtm) w.integGtm.start(assign({ ga_id: '', kind: slug === 'home' ? 'portal' : 'toy' }, page))
    }
    d.head.appendChild(family)
  }

  function assign(a, b) {
    for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) a[k] = b[k]
    return a
  }

  /** Numbers and short lowercase enums only; everything else (user text, objects) is dropped. */
  function clean(params) {
    var out = {}
    for (var k in params || {}) {
      if (!Object.prototype.hasOwnProperty.call(params, k) || !ENUM.test(k) || k === 'send_to') continue
      var v = params[k]
      if (typeof v === 'number' && isFinite(v)) out[k] = v
      else if (typeof v === 'boolean') out[k] = v ? 1 : 0
      else if (typeof v === 'string' && ENUM.test(v)) out[k] = v
    }
    return out
  }

  /** Sends one event (production host, not internal). Returns whether it was sent. */
  function track(event, params) {
    if (!gtag || !ENUM.test(event)) return false
    gtag('event', event, assign(clean(params), { send_to: GA_ID }))
    return true
  }

  var mem = {}
  /** True the first time `key` is seen this browser session (tab), on this page. */
  function firstInSession(key) {
    var k = P + 'once:' + key
    if (mem[k] || tryGet(SS, k)) return false
    mem[k] = 1
    trySet(SS, k, '1')
    return true
  }

  // ---- comeback: this device, this page, a different local day ----
  var day = (function () {
    var t = new Date()
    return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()
  })()
  var visit = 1
  var parts = (tryGet(LS, P + 'visit') || '0,0').split(',')
  var lastDay = Number(parts[0]) || 0
  var n = Number(parts[1]) || 0
  visit = lastDay === day ? Math.max(1, n) : Math.min(99, n + 1)
  trySet(LS, P + 'visit', day + ',' + visit)
  if (visit >= 2 && lastDay !== day) track('comeback', { visit_n: visit })

  if (landing && firstInSession('landing')) track('shared_landing', { src: landing.src, hop: landing.hop })
  if (arrived && firstInSession('arrive')) track('portal_arrive', { from: arrived, to: slug })

  // ---- reactions (好玩 / 没意思) ----
  // labels follow the page's <html lang>; the browser language only when the page does not say
  var pageLang = (d.documentElement && d.documentElement.getAttribute && d.documentElement.getAttribute('lang')) || ''
  var zh = /^zh/i.test(pageLang || (w.navigator && w.navigator.language) || '')
  var reactBox = null
  function reacted() {
    return tryGet(LS, P + 'react')
  }
  function react(kind) {
    if (kind !== 'up' && kind !== 'down') return false
    if (reacted()) return false
    trySet(LS, P + 'react', kind)
    track(kind === 'up' ? 'react_up' : 'react_down')
    if (reactBox) {
      reactBox.textContent = zh ? '收到，谢谢' : 'Thanks!'
      reactBox.setAttribute('data-done', '1')
    }
    return true
  }
  function showReact() {
    if (reactBox || reacted() || !d.body) return
    var box = d.querySelector('[data-lab-react]')
    if (!box) {
      box = d.createElement('div')
      box.setAttribute('data-lab-react', '')
      d.body.appendChild(box)
    }
    box.className = (box.className ? box.className + ' ' : '') + 'lab-react'
    var label = d.createElement('span')
    label.textContent = zh ? '这个怎么样？' : 'How was it?'
    box.appendChild(label)
    ;[
      ['up', zh ? '好玩' : 'Fun'],
      ['down', zh ? '没意思' : 'Meh'],
    ].forEach(function (b) {
      var btn = d.createElement('button')
      btn.type = 'button'
      btn.setAttribute('data-react', b[0])
      btn.textContent = b[1]
      btn.addEventListener('click', function () {
        react(b[0])
      })
      box.appendChild(btn)
    })
    if (!d.getElementById('lab-kit-css')) {
      var st = d.createElement('style')
      st.id = 'lab-kit-css'
      st.textContent =
        '.lab-react{display:flex;gap:.5em;align-items:center;justify-content:center;font:14px/1.4 system-ui,sans-serif;margin:1em auto;opacity:.85}' +
        '.lab-react button{font:inherit;min-height:44px;min-width:44px;padding:.3em .9em;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer}'
      d.head.appendChild(st)
    }
    reactBox = box
  }

  // ---- standard progress events, once per session each ----
  function play() {
    showReact()
    return firstInSession('play_start') ? track('play_start') : false
  }
  function deep() {
    return firstInSession('deep') ? track('deep') : false
  }
  function done() {
    return firstInSession('done') ? track('done') : false
  }

  // ---- share ----
  /**
   * opts: { title, text, query ('k=12', the state a friend lands in), hash (state kept out of every request:
   * 'm=...' becomes #m=...), from (enum) }. Resolves 'native' | 'copy' | null.
   */
  function share(opts) {
    opts = opts || {}
    var hop = landing ? Math.min(9, landing.hop + 1) : 1
    var nav = w.navigator || {}
    var useNative = typeof nav.share === 'function'
    var query = (opts.query ? String(opts.query).replace(/^\?/, '') + '&' : '') + 'r=' + (useNative ? 'n' : 'c') + hop
    // hash: page state that must never leave the browser (a fragment is not sent to any server, nor to GA)
    var hash = opts.hash ? '#' + String(opts.hash).replace(/^#/, '') : ''
    var url = 'https://' + HOST + path + '?' + query + hash
    var from = typeof opts.from === 'string' ? opts.from : 'button'
    function sent(method) {
      track('share_done', { method: method, hop: hop, from: from })
      return method
    }
    if (useNative) {
      return Promise.resolve()
        .then(function () {
          return nav.share({ title: opts.title || d.title, text: opts.text || '', url: url })
        })
        .then(
          function () {
            return sent('native')
          },
          function () {
            return null // cancelled
          },
        )
    }
    var text = (opts.text ? opts.text + ' ' : '') + url
    if (nav.clipboard && nav.clipboard.writeText) {
      return nav.clipboard.writeText(text).then(
        function () {
          return sent('copy')
        },
        function () {
          return null
        },
      )
    }
    return Promise.resolve(null)
  }

  /** The link share() copies when there is no share sheet (r=c<hop>), for a page that also shows it in a field. */
  function link(opts) {
    opts = opts || {}
    var hop = landing ? Math.min(9, landing.hop + 1) : 1
    var query = (opts.query ? String(opts.query).replace(/^\?/, '') + '&' : '') + 'r=c' + hop
    return 'https://' + HOST + path + '?' + query + (opts.hash ? '#' + String(opts.hash).replace(/^#/, '') : '')
  }

  // ---- cross-links ----
  if (d.addEventListener) {
    d.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[data-portal]') : null
      if (a) track('portal_go', { from: slug, to: a.getAttribute('data-portal') || '', pos: Number(a.getAttribute('data-pos')) || 0 })
    })
  }

  return {
    slug: slug,
    name: name,
    enabled: !!gtag,
    internal: internal,
    track: track,
    play: play,
    deep: deep,
    done: done,
    share: share,
    link: link,
    react: react,
    store: {
      get: function (k) {
        return tryGet(LS, P + k)
      },
      set: function (k, v) {
        trySet(LS, P + k, v)
      },
    },
  }
})
