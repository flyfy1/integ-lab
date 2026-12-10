// The build (into a temp folder): versioned asset references, generated zh heads, IndexNow key and changed URLs.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, existsSync, cpSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT, assetRefs, hashFile, readPages } from '../tools/lib.mjs'
import { changedUrls, KEY } from '../tools/indexnow.mjs'
import { UI_DIR, UI_VERSION } from '../tools/site.mjs'

const build = (out) => execFileSync(process.execPath, [join(ROOT, 'tools/build-seo.mjs')], { env: { ...process.env, OUT: out }, stdio: 'pipe' })
const tmps = []
const tmp = (n) => (tmps.push(mkdtempSync(join(tmpdir(), n))), tmps.at(-1))
after(() => tmps.forEach((d) => rmSync(d, { recursive: true, force: true })))
const OUT = tmp('lab-build-')
build(OUT)
const read = (f) => readFileSync(join(OUT, f), 'utf8')

test('every local script and stylesheet is referenced with ?v=<content hash>; plain /kit.js is still there', () => {
  for (const f of ['index.html', 'million-tokens/index.html', 'million-tokens/zh/index.html', 'scratch-reveal/index.html']) {
    const refs = assetRefs(read(f), join(OUT, f), OUT)
    assert.ok(refs.some((r) => r.ref === '/kit.js'), f)
    for (const r of refs) assert.equal(r.v, hashFile(r.file), `${f}: ${r.ref}`)
  }
  assert.equal(read('kit.js'), readFileSync(join(ROOT, 'kit.js'), 'utf8'))
  assert.ok(read('index.html').includes(`/kit.js?v=${hashFile(join(ROOT, 'kit.js'))}"`))
})

test('zh head generated from pages.json (title_zh, description_zh, keywords_zh)', () => {
  const p = readPages().find((x) => x.slug === 'million-tokens')
  const h = read('million-tokens/zh/index.html')
  assert.ok(!h.includes('<!--lab:'))
  assert.ok(h.includes(`<title>${p.title_zh} | Integ Lab</title>`))
  for (const s of [
    '<link rel="canonical" href="https://lab.integ.life/million-tokens/zh/" />',
    '<link rel="alternate" hreflang="en" href="https://lab.integ.life/million-tokens/" />',
    '<link rel="alternate" hreflang="zh-CN" href="https://lab.integ.life/million-tokens/zh/" />',
    '<link rel="alternate" hreflang="x-default" href="https://lab.integ.life/million-tokens/" />',
    '<meta name="lab:name" content="Million Tokens" />',
    '<meta name="lab:path" content="/million-tokens/zh/" />',
    '<meta property="og:locale" content="zh_CN" />',
  ])
    assert.ok(h.includes(s), s)
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
  const main = ld.flatMap((o) => o['@graph'] || [o]).find((n) => n['@id'] === 'https://lab.integ.life/million-tokens/zh/#main')
  assert.equal(main.inLanguage, 'zh-CN')
  assert.equal(main.description, p.description_zh)
})

test('IndexNow: key file, and only sitemap URLs whose HTML changed', () => {
  assert.equal(read(`${KEY}.txt`), KEY)
  const prev = tmp('lab-prev-')
  cpSync(OUT, prev, { recursive: true })
  assert.deepEqual(changedUrls(prev, OUT), [])
  writeFileSync(join(prev, 'scratch-reveal/index.html'), 'old')
  assert.deepEqual(changedUrls(prev, OUT), ['https://lab.integ.life/scratch-reveal/'])
  const empty = tmp('lab-none-')
  const all = changedUrls(empty, OUT)
  assert.ok(all.includes('https://lab.integ.life/') && all.includes('https://lab.integ.life/million-tokens/zh/'))
  assert.ok(!existsSync(join(OUT, 'tools')))
})

test('every page has a large share image and the "More from Integ Life" footer row', () => {
  const pages = ['index.html', ...readPages().flatMap((p) => [`${p.slug}/index.html`, ...(existsSync(join(OUT, p.slug, 'zh/index.html')) ? [`${p.slug}/zh/index.html`] : [])])]
  for (const f of pages) {
    const h = read(f)
    const og = h.match(/<meta property="og:image" content="https:\/\/lab\.integ\.life\/([^"]*)"/)
    assert.ok(og, `${f}: og:image`)
    assert.ok(existsSync(join(OUT, og[1])), `${f}: ${og[1]} is in dist`)
    assert.ok(h.includes('<meta name="twitter:card" content="summary_large_image" />'), `${f}: twitter card`)
    const row = h.match(/<nav class="lab-sister"[\s\S]*?<\/nav>/)
    assert.ok(row, `${f}: sister row`)
    assert.equal(h.split('class="lab-sister"').length, 2, `${f}: one sister row`)
    for (const host of ['games', 'elements', 'knowledge', 'tools']) assert.ok(row[0].includes(`https://${host}.integ.life/`), `${f}: ${host}`)
    assert.ok(!/\?from=/.test(row[0]), `${f}: no ?from= on sister links`)
  }
  assert.ok(read('million-tokens/zh/index.html').includes('content="https://lab.integ.life/million-tokens/zh/og.png"'))
  assert.ok(read('index.html').includes('content="https://lab.integ.life/og.png"'))
  assert.ok(!read('404.html').includes('lab-sister'))
})

test('every page has the family bar (@integ-life/ui, vendored): element first in <body>, stylesheet, module', () => {
  const pages = ['index.html', ...readPages().flatMap((p) => [`${p.slug}/index.html`, ...(existsSync(join(OUT, p.slug, 'zh/index.html')) ? [`${p.slug}/zh/index.html`] : [])])]
  for (const f of pages) {
    const h = read(f)
    assert.equal(h.split('<integ-family-bar').length, 2, `${f}: one bar`)
    assert.match(h, /<body[^>]*>\s*<integ-family-bar product="lab" locale="[^"]+" home-href="\/" appearance="none"><\/integ-family-bar>/, `${f}: bar first in body`)
    assert.ok(h.includes(`/vendor/${UI_DIR}/styles.css?v=`), `${f}: stylesheet`)
    assert.ok(h.includes('<script type="module" src="/family-bar.js?v='), `${f}: module`)
  }
  assert.ok(read('million-tokens/zh/index.html').includes('<integ-family-bar product="lab" locale="zh-CN"'))
  assert.ok(!read('404.html').includes('integ-family-bar'))
  assert.equal(JSON.parse(read(`vendor/${UI_DIR}/package.json`)).version, UI_VERSION)
  assert.ok(read('family-bar.js').includes(`./vendor/${UI_DIR}/static.js`), 'family-bar.js imports the vendored version')
  for (const f of ['static.js', 'labels.js', 'logos.js', 'icons.js', 'styles.css']) assert.ok(existsSync(join(OUT, 'vendor', UI_DIR, f)), f)
})
