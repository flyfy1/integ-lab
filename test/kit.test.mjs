// kit.js against a fake window (no browser, no network). Run: node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, hashFile } from '../tools/lib.mjs'

const require = createRequire(import.meta.url)
const factory = require('../kit.js')
const GA = 'G-S3SWEL5RC8'

class Store {
  constructor(init = {}) {
    this.m = new Map(Object.entries(init))
  }
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null
  }
  setItem(k, v) {
    this.m.set(k, String(v))
  }
  removeItem(k) {
    this.m.delete(k)
  }
}

class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase()
    this.children = []
    this.attrs = {}
    this.listeners = {}
    this.textContent = ''
    this.className = ''
    this.parent = null
  }
  appendChild(c) {
    c.parent = this
    this.children.push(c)
    return c
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v)
  }
  getAttribute(k) {
    return k in this.attrs ? this.attrs[k] : null
  }
  addEventListener(t, f) {
    ;(this.listeners[t] ||= []).push(f)
  }
  click() {
    for (const f of this.listeners.click || []) f({ target: this })
  }
  closest(sel) {
    const m = /^a\[([\w-]+)\]$/.exec(sel)
    for (let e = this; e; e = e.parent) if (m && e.tagName === 'A' && m[1] in e.attrs) return e
    return null
  }
  all() {
    return [this, ...this.children.flatMap((c) => c.all())]
  }
}

/** document.cookie for one browser: name=value pairs; Max-Age=0 deletes; the attributes written are kept for checks. */
class Jar {
  constructor(init = '') {
    this.m = new Map(init ? init.split('; ').map((p) => p.split('=')) : [])
    this.writes = []
  }
  get cookie() {
    return [...this.m].map(([k, v]) => `${k}=${v}`).join('; ')
  }
  set cookie(s) {
    this.writes.push(s)
    const [pair, ...attrs] = s.split('; ')
    const [k, v] = pair.split('=')
    if (attrs.includes('Max-Age=0')) this.m.delete(k)
    else this.m.set(k, v)
  }
}

function fakeWin({ host = 'lab.integ.life', path = '/demo/', search = '', slug = 'demo', name = 'Demo', ls = new Store(), ss = new Store(), framed = false, lang = 'en', htmlLang = '', nav = {}, referrer = '', jar = null } = {}) {
  const metas = { 'lab:slug': slug, 'lab:name': name, 'lab:path': path }
  const head = new El('head')
  const body = new El('body')
  const docListeners = {}
  const replaced = []
  const document = {
    documentElement: { getAttribute: (k) => (k === 'lang' ? htmlLang : null) },
    head,
    body,
    referrer,
    title: name,
    createElement: (t) => new El(t),
    getElementById: (id) => [...head.all(), ...body.all()].find((e) => e.id === id) || null,
    querySelector(sel) {
      const m = /^meta\[name="([^"]+)"\]$/.exec(sel)
      if (m) return metas[m[1]] ? { getAttribute: () => metas[m[1]] } : null
      if (sel === '[data-lab-react]') return body.all().find((e) => 'data-lab-react' in e.attrs) || null
      return null
    },
    addEventListener(t, f) {
      ;(docListeners[t] ||= []).push(f)
    },
  }
  if (jar) Object.defineProperty(document, 'cookie', { get: () => jar.cookie, set: (s) => (jar.cookie = s) })
  const w = {
    document,
    location: { hostname: host, pathname: path, search, hash: '' },
    history: { replaceState: (_s, _t, u) => replaced.push(u) },
    localStorage: ls,
    sessionStorage: ss,
    navigator: { language: lang, ...nav },
    URLSearchParams,
    URL,
    _replaced: replaced,
    _docListeners: docListeners,
  }
  w.self = w
  w.top = framed ? {} : w
  return w
}

const load = (opts) => {
  const w = fakeWin(opts)
  const lab = factory(w)
  return { w, lab }
}
const calls = (w) => (w.dataLayer || []).map((a) => Array.from(a))
const events = (w, name) => calls(w).filter((a) => a[0] === 'event' && (!name || a[1] === name))

test('consent is queued first, then js, set, config, one page_view', () => {
  const { w } = load()
  const c = calls(w)
  assert.deepEqual(c.map((a) => a[0] + (a[0] === 'event' ? ':' + a[1] : '')), ['consent', 'js', 'set', 'config', 'event:page_view'])
  assert.equal(c[0][1], 'default')
  assert.deepEqual(c[0][2], { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' })
  assert.equal(c[2][1].allow_google_signals, false)
  assert.equal(c[3][1], GA)
  assert.equal(c[3][2].send_page_view, false)
})

test('exactly one page_view, to the rollup only, fixed title and path', () => {
  const { w, lab } = load({ search: '?w=SOMETHING' })
  const pv = events(w, 'page_view')
  assert.equal(pv.length, 1)
  assert.equal(pv[0][2].send_to, GA)
  assert.equal(pv[0][2].page_title, 'Lab · Demo')
  assert.equal(pv[0][2].page_location, 'https://lab.integ.life/demo/')
  lab.play()
  lab.deep()
  assert.equal(events(w, 'page_view').length, 1)
  const ids = new Set(JSON.stringify(calls(w)).match(/G-[A-Z0-9]+/g))
  assert.deepEqual([...ids], [GA])
  const tag = w.document.head.children.find((e) => e.tagName === 'SCRIPT')
  assert.equal(tag.src, `https://www.googletagmanager.com/gtag/js?id=${GA}`)
  assert.equal(lab.enabled, true)
})

test('hub page uses "/" and "Lab · Home"', () => {
  const { w } = load({ path: '/', slug: 'home', name: 'Home' })
  const pv = events(w, 'page_view')[0][2]
  assert.equal(pv.page_location, 'https://lab.integ.life/')
  assert.equal(pv.page_title, 'Lab · Home')
})

test('referrer keeps the external origin only; same host is empty', () => {
  const { w } = load({ referrer: 'https://news.ycombinator.com/item?id=123' })
  assert.equal(events(w, 'page_view')[0][2].page_referrer, 'https://news.ycombinator.com/')
  const google = load({ referrer: 'https://www.google.com/search?q=x' })
  assert.equal(events(google.w, 'page_view')[0][2].page_referrer, 'https://www.google.com/')
  const same = load({ referrer: 'https://lab.integ.life/other/' })
  assert.equal(events(same.w, 'page_view')[0][2].page_referrer, '')
})

test('nothing is sent off the production host or inside a frame', () => {
  for (const opts of [{ host: 'localhost' }, { host: 'integ-lab.github.io' }, { host: 'lab.integ.life.evil.test' }, { framed: true }]) {
    const { w, lab } = load(opts)
    assert.equal(w.dataLayer, undefined, JSON.stringify(opts))
    assert.equal(lab.enabled, false)
    assert.equal(lab.track('play_start'), false)
    lab.play()
    assert.equal(w.document.head.children.filter((e) => e.tagName === 'SCRIPT').length, 0)
  }
})

test('?internal=1 marks the device for the whole domain and suppresses every send', () => {
  const ls = new Store()
  const a = load({ search: '?internal=1', ls })
  assert.equal(ls.getItem('lab:internal'), '1')
  assert.equal(a.w.dataLayer, undefined)
  assert.equal(a.lab.internal, true)
  assert.deepEqual(a.w._replaced, ['/demo/'])
  // later visits, any page, no parameter
  const b = load({ ls, path: '/other/', slug: 'other', name: 'Other' })
  b.lab.play()
  b.lab.react('up')
  assert.equal(b.w.dataLayer, undefined)
  // ?internal=0 undoes it
  const c = load({ ls, search: '?internal=0' })
  assert.equal(ls.getItem('lab:internal'), null)
  assert.equal(events(c.w, 'page_view').length, 1)
})

test('play_start, deep and done fire once per session', () => {
  const ss = new Store()
  const { w, lab } = load({ ss })
  assert.equal(lab.play(), true)
  assert.equal(lab.play(), false)
  lab.deep()
  lab.deep()
  lab.done()
  lab.done()
  assert.equal(events(w, 'play_start').length, 1)
  assert.equal(events(w, 'deep').length, 1)
  assert.equal(events(w, 'done').length, 1)
  // a reload in the same tab session does not repeat them
  const again = load({ ss })
  again.lab.play()
  assert.equal(events(again.w, 'play_start').length, 0)
})

test('reaction buttons appear after play and send react_up/react_down once per device per page', () => {
  const ls = new Store()
  const { w, lab } = load({ ls })
  const box = () => w.document.body.all().find((e) => 'data-lab-react' in e.attrs)
  assert.equal(box(), undefined, 'hidden before the first core action')
  lab.play()
  const btns = box().all().filter((e) => e.tagName === 'BUTTON')
  assert.deepEqual(btns.map((b) => b.getAttribute('data-react')), ['up', 'down'])
  assert.deepEqual(btns.map((b) => b.textContent), ['Fun', 'Meh'])
  btns[0].click()
  btns[0].click()
  btns[1].click()
  assert.equal(events(w, 'react_up').length, 1)
  assert.equal(events(w, 'react_down').length, 0)
  assert.equal(events(w, 'react_up')[0][2].send_to, GA)
  assert.equal(ls.getItem('lab:demo:react'), 'up')
  // same device, next visit: no buttons, no second reaction
  const next = load({ ls })
  next.lab.play()
  assert.equal(next.w.document.body.all().find((e) => 'data-lab-react' in e.attrs), undefined)
  assert.equal(next.lab.react('down'), false)
  assert.equal(events(next.w, 'react_down').length, 0)
  // another page on the same domain keeps its own record
  const other = load({ ls, path: '/other/', slug: 'other' })
  assert.equal(other.lab.react('down'), true)
  assert.equal(events(other.w, 'react_down').length, 1)
})

test('Chinese browsers get 好玩 / 没意思', () => {
  const { w, lab } = load({ lang: 'zh-CN' })
  lab.play()
  const btns = w.document.body.all().filter((e) => e.tagName === 'BUTTON')
  assert.deepEqual(btns.map((b) => b.textContent), ['好玩', '没意思'])
})

test("reaction labels follow the page's <html lang> over the browser language", () => {
  const labels = (opts) => {
    const { w, lab } = load(opts)
    lab.play()
    return w.document.body.all().filter((e) => e.tagName === 'BUTTON').map((b) => b.textContent)
  }
  assert.deepEqual(labels({ htmlLang: 'zh-CN', lang: 'en-US' }), ['好玩', '没意思'])
  assert.deepEqual(labels({ htmlLang: 'en', lang: 'zh-CN' }), ['Fun', 'Meh'])
})

test('params are numbers and enums only: user text never reaches the dataLayer', async () => {
  const { w, lab } = load({ nav: { clipboard: { writeText: async () => {} } } })
  lab.track('custom_event', { words: 'ZZMARKERZZ', text: 'hello world', cn: '加班', n: 3, ok: true, kind: 'peel_done', obj: { a: 1 }, send_to: 'G-OTHER' })
  assert.deepEqual(events(w, 'custom_event')[0][2], { n: 3, ok: 1, kind: 'peel_done', send_to: GA })
  assert.equal(lab.track('Bad Name'), false)
  await lab.share({ text: 'ZZMARKERZZ my boss', query: 'w=ZZMARKERZZ' })
  assert.doesNotMatch(JSON.stringify(calls(w)), /ZZMARKERZZ|hello|加班/)
})

test('comeback fires on a later day for this page only, with a slug-prefixed key', () => {
  const ls = new Store({ 'lab:demo:visit': '20000101,1' })
  const { w } = load({ ls })
  assert.deepEqual(events(w, 'comeback').map((e) => e[2].visit_n), [2])
  assert.match(ls.getItem('lab:demo:visit'), /,2$/)
  const sameDay = load({ ls })
  assert.equal(events(sameDay.w, 'comeback').length, 0)
  const first = load({ ls, path: '/other/', slug: 'other' })
  assert.equal(events(first.w, 'comeback').length, 0)
  assert.match(ls.getItem('lab:other:visit'), /,1$/)
})

test('share: native sheet, share_done with hop; landing from a share link sends shared_landing', async () => {
  let shared
  const { w, lab } = load({ search: '?r=n2&k=5', nav: { share: async (d) => (shared = d) } })
  assert.deepEqual(events(w, 'shared_landing')[0][2], { src: 'native', hop: 2, send_to: GA })
  assert.deepEqual(w._replaced, ['/demo/?k=5'])
  assert.equal(await lab.share({ text: 'I got 5', query: 'k=5' }), 'native')
  assert.equal(shared.url, 'https://lab.integ.life/demo/?k=5&r=n3')
  assert.deepEqual(events(w, 'share_done')[0][2], { method: 'native', hop: 3, from: 'button', send_to: GA })
})

test('share: copy link when there is no share sheet; cancelled shares send nothing', async () => {
  let copied
  const { w, lab } = load({ nav: { clipboard: { writeText: async (t) => (copied = t) } } })
  assert.equal(await lab.share({ text: 'hi' }), 'copy')
  assert.equal(copied, 'hi https://lab.integ.life/demo/?r=c1')
  assert.equal(events(w, 'share_done')[0][2].method, 'copy')
  const c = load({ nav: { share: async () => Promise.reject(new Error('AbortError')) } })
  assert.equal(await c.lab.share({}), null)
  assert.equal(events(c.w, 'share_done').length, 0)
})

test('share: hash rides after the query and never reaches the dataLayer', async () => {
  let shared
  const { w, lab } = load({ nav: { share: async (d) => (shared = d) } })
  assert.equal(await lab.share({ text: 'news', hash: 'm=WlpNQVJLRVJaWg' }), 'native')
  assert.equal(shared.url, 'https://lab.integ.life/demo/?r=n1#m=WlpNQVJLRVJaWg')
  assert.doesNotMatch(JSON.stringify(calls(w)), /WlpNQVJLRVJaWg|#m=/)
  assert.equal(lab.link({ hash: 'm=x' }), 'https://lab.integ.life/demo/?r=c1#m=x')
  assert.equal(load({ search: '?r=n2' }).lab.link({ query: 'k=1' }), 'https://lab.integ.life/demo/?k=1&r=c3')
})

test('utm tags pass through in a fixed order; other query parameters are dropped', () => {
  const hit = load({ search: '?foo=bar&utm_medium=test&utm_source=sitecheck' })
  assert.equal(events(hit.w, 'page_view')[0][2].page_location, 'https://lab.integ.life/demo/?utm_source=sitecheck&utm_medium=test')
  const all = load({ search: '?utm_content=c&utm_term=t&utm_campaign=k&utm_medium=m&utm_source=s' })
  assert.equal(events(all.w, 'page_view')[0][2].page_location, 'https://lab.integ.life/demo/?utm_source=s&utm_medium=m&utm_campaign=k&utm_term=t&utm_content=c')
  const other = load({ search: '?foo=bar' })
  assert.equal(events(other.w, 'page_view')[0][2].page_location, 'https://lab.integ.life/demo/')
})

test('?from=<site> from an older site: portal_arrive once, from taken out of the address bar', () => {
  const { w } = load({ search: '?from=knock&utm_source=hn' })
  assert.deepEqual(events(w, 'portal_arrive').map((e) => e[2]), [{ from: 'knock', to: 'demo', send_to: GA }])
  assert.deepEqual(w._replaced, ['/demo/?utm_source=hn'])
  assert.equal(events(w, 'page_view')[0][2].page_location, 'https://lab.integ.life/demo/?utm_source=hn')
  const bad = load({ search: '?from=Some%20Text%20%3Cx%3E' })
  assert.equal(events(bad.w, 'portal_arrive').length, 0)
  assert.deepEqual(bad.w._replaced, ['/demo/'])
})

test('cross-link clicks send portal_go', () => {
  const { w } = load()
  const a = new El('a')
  a.setAttribute('data-portal', 'toy_smash')
  a.setAttribute('data-pos', '2')
  const b = a.appendChild(new El('b'))
  for (const f of w._docListeners.click) f({ target: b })
  assert.deepEqual(events(w, 'portal_go')[0][2], { from: 'demo', to: 'toy_smash', pos: 2, send_to: GA })
})

const COOKIE_ON = 'integ_internal=1; Domain=.integ.life; Path=/; Max-Age=63072000; SameSite=Lax; Secure'
const COOKIE_OFF = 'integ_internal=; Domain=.integ.life; Path=/; Max-Age=0; SameSite=Lax; Secure'

test('?internal=1 also writes the family cookie (same string as the shared loader); ?internal=0 clears mark and cookie', () => {
  const ls = new Store()
  const jar = new Jar()
  const a = load({ search: '?internal=1', ls, jar })
  assert.deepEqual(jar.writes, [COOKIE_ON])
  assert.equal(jar.cookie, 'integ_internal=1')
  assert.equal(ls.getItem('lab:internal'), '1')
  assert.equal(a.w.dataLayer, undefined)
  const c = load({ search: '?internal=0', ls, jar })
  assert.equal(jar.writes.at(-1), COOKIE_OFF)
  assert.equal(jar.cookie, '')
  assert.equal(ls.getItem('lab:internal'), null)
  assert.equal(c.lab.internal, false)
  assert.equal(events(c.w, 'page_view').length, 1)
})

test('the cookie alone (set on another integ.life site) makes lab internal', () => {
  const ls = new Store()
  const jar = new Jar('integ_internal=1')
  const { w, lab } = load({ ls, jar })
  assert.equal(lab.internal, true)
  assert.equal(w.dataLayer, undefined)
  assert.equal(w.document.head.children.filter((e) => e.tagName === 'SCRIPT').length, 0)
  assert.equal(ls.getItem('lab:internal'), null, 'the cookie is not copied back into the local mark')
  assert.deepEqual(jar.writes, [])
})

test('a device with only the legacy mark gets the cookie on its next visit (and stays silent)', () => {
  const ls = new Store({ 'lab:internal': '1' })
  const jar = new Jar('other=x')
  const { w, lab } = load({ ls, jar })
  assert.deepEqual(jar.writes, [COOKIE_ON])
  assert.match(jar.cookie, /integ_internal=1/)
  assert.equal(lab.internal, true)
  assert.equal(w.dataLayer, undefined)
  // already upgraded: nothing written again
  load({ ls, jar })
  assert.equal(jar.writes.length, 1)
})

test('production visit loads the shared family loader after gtag.js and starts it with the page_view fields', () => {
  const { w } = load({ search: '?utm_source=a&w=PRIVATE', referrer: 'https://www.google.com/search?q=x', jar: new Jar() })
  const scripts = w.document.head.children.filter((e) => e.tagName === 'SCRIPT')
  assert.deepEqual(scripts.map((s) => s.src), [`https://www.googletagmanager.com/gtag/js?id=${GA}`, `/integ-gtm.js?v=${hashFile(join(ROOT, 'integ-gtm.js'))}`])
  let started = null
  w.integGtm = { start: (s) => (started = s) }
  scripts[1].onload()
  const pv = events(w, 'page_view')[0][2]
  assert.deepEqual(started, { ga_id: '', kind: 'toy', page_location: pv.page_location, page_referrer: pv.page_referrer, page_title: pv.page_title })
  assert.equal(started.page_location, 'https://lab.integ.life/demo/?utm_source=a')
  const hub = load({ path: '/', slug: 'home', name: 'Home' })
  hub.w.integGtm = { start: (s) => (started = s) }
  hub.w.document.head.children.filter((e) => e.tagName === 'SCRIPT')[1].onload()
  assert.equal(started.kind, 'portal')
})

test('the shared loader file is the canonical copy: integ-gtm.js exposes the same internal switch', () => {
  const src = readFileSync(join(ROOT, 'integ-gtm.js'), 'utf8')
  assert.ok(src.includes('integ_internal=${value}; Domain=.integ.life; Path=/; Max-Age=${age}; SameSite=Lax; Secure'))
  assert.ok(src.includes('/(?:^|;\\s*)integ_internal=1(?:;|$)/'))
})

test('per-page store is prefixed with the slug', () => {
  const ls = new Store()
  const { lab } = load({ ls })
  lab.store.set('best', 12)
  assert.equal(ls.getItem('lab:demo:best'), '12')
  assert.equal(lab.store.get('best'), '12')
})
