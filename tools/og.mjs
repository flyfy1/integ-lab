// Share images (1200x630 og.png) for the hub and pages, made from screenshots of the built pages in their own
// colours: a crop of the page's main visual on the left, a title on the right. Commit the PNGs; the build links
// <dir>/og.png when it exists (else the page's, else the hub's /og.png).
// Not run in CI: needs Playwright with Chromium (npm i -g playwright, or any node_modules up the tree).
// usage: node tools/build-seo.mjs && node tools/og.mjs [slug[/lang] ...]     (no args: every entry in SHOTS)
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { ROOT, esc } from './lib.mjs'
import { HOST } from './site.mjs'

const DIST = join(ROOT, 'dist')

// what to crop (union of the boxes of `clip` selectors), optional `prep` run in the page first, and the words
const SHOTS = {
  'million-tokens': { width: 520, clip: ['.big', '#scene', '#headline'], title: 'How much is 1 million tokens?', line: 'About one King James Bible.' },
  'million-tokens/zh': { width: 520, clip: ['.big', '#scene', '#headline'], title: '100万token是多少字？', line: '约 100 万个汉字，1.4 部《红楼梦》。' },
  'stop-at-ten': { clip: ['#machine'], prep: 'stop', title: 'Stop the timer at 10 seconds', line: 'Exactly 10.00 wins.' },
  'stop-at-ten/zh': { clip: ['#machine'], prep: 'stop', title: '秒表挑战十秒', line: '停在 10.00 整才算赢。' },
  'acre-size': { clip: ['#big', '#scene', '#comps'], title: 'How big is an acre, visually?', line: 'Drawn to scale next to a football field.' },
  'acre-size/zh': { clip: ['#big', '#scene', '#comps'], title: '一亩地有多大？', line: '按真实比例画给你看。' },
  'ear-age': { width: 520, clip: ['#dial', '#c-start'], title: 'How old are your ears?', line: 'A 40-second hearing age test.' },
  'ear-age/zh': { width: 520, clip: ['#dial', '#c-start'], title: '你的耳朵几岁？', line: '40 秒听力年龄测试。' },
}
// the hub: a 2x2 grid of these pages' crops
const HUB = { from: ['million-tokens', 'stop-at-ten', 'acre-size', 'ear-age'], title: 'Integ Lab', line: 'Small web toys, visual essays and tools. Free, in the browser.' }

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' }
function serve() {
  const srv = createServer((req, res) => {
    let p = join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname))
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html')
    if (!p.startsWith(DIST) || !existsSync(p)) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }).end(readFileSync(p))
  })
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)))
}

const { chromium } = await import('playwright')
if (!existsSync(join(DIST, 'index.html'))) throw new Error('build first: node tools/build-seo.mjs')
const srv = await serve()
const base = `http://127.0.0.1:${srv.address().port}`
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
// no analytics from here
await ctx.route(/googletagmanager|google-analytics/, (r) => r.fulfill({ status: 204, body: '' }))

/** A crop of the page's visual as a data URL, and the page's colours. */
async function crop(key) {
  const s = SHOTS[key]
  const pg = await ctx.newPage()
  if (s.width) await pg.setViewportSize({ width: s.width, height: 900 })
  await pg.goto(`${base}/${key}/`, { waitUntil: 'networkidle' })
  await pg.waitForTimeout(600)
  if (s.prep === 'stop') {
    // start the clock and stop it close to 10.00
    await pg.click('#big')
    await pg.waitForTimeout(9990)
    await pg.click('#big')
    await pg.waitForTimeout(900)
  }
  const box = await pg.evaluate((sels) => {
    const rs = sels.map((q) => document.querySelector(q).getBoundingClientRect())
    const x = Math.min(...rs.map((r) => r.left)), y = Math.min(...rs.map((r) => r.top))
    return { x: x + scrollX, y: y + scrollY, width: Math.max(...rs.map((r) => r.right)) - x, height: Math.max(...rs.map((r) => r.bottom)) - y }
  }, s.clip)
  const pad = 4
  const png = await pg.screenshot({ fullPage: true, clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.width + 2 * pad, height: box.height + 2 * pad } })
  const look = await pg.evaluate(() => {
    const bg = (el) => getComputedStyle(el).backgroundColor
    const clear = (c) => !c || c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c)
    const h1 = document.querySelector('h1')
    const a = document.querySelector('main a')
    return {
      bg: clear(bg(document.body)) ? bg(document.documentElement) : bg(document.body),
      fg: getComputedStyle(document.body).color,
      acc: h1 && getComputedStyle(h1).color !== getComputedStyle(document.body).color ? getComputedStyle(h1).color : a ? getComputedStyle(a).color : getComputedStyle(document.body).color,
    }
  })
  await pg.close()
  return { url: `data:image/png;base64,${png.toString('base64')}`, look }
}

const FONT = `system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif`
// composed at 1x: the PNG is exactly 1200x630
const flat = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
async function compose(left, look, title, line, out) {
  const pg = await flat.newPage()
  await pg.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;width:1200px;height:630px;display:flex;background:${look.bg};color:${look.fg};font-family:${FONT}}
    .l{width:600px;height:630px;display:grid;place-items:center;padding:28px;overflow:hidden}
    .l img{max-width:544px;max-height:574px;border-radius:14px;box-shadow:0 10px 40px #0005}
    .g{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:14px;width:544px;height:574px}.g div{display:grid;place-items:center;overflow:hidden;border-radius:12px}
    .g img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;border-radius:12px;box-shadow:none}
    .r{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 56px 0 36px}
    h1{margin:0 0 22px;font-size:60px;line-height:1.08;font-weight:800;letter-spacing:-.01em}
    p{margin:0 0 34px;font-size:34px;line-height:1.2;font-weight:700;color:${look.acc}}
    small{font:600 24px ui-monospace,Menlo,monospace;opacity:.7}
  </style><div class="l">${left}</div><div class="r"><h1>${esc(title)}</h1><p>${esc(line)}</p><small>${HOST}</small></div>`)
  await pg.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
  writeFileSync(out, await pg.screenshot({ type: 'png' }))
  await pg.close()
  console.log('wrote', out)
}

const want = process.argv.slice(2)
const keys = want.length ? want : [...Object.keys(SHOTS), 'home']
const crops = {}
for (const k of keys.filter((k) => k !== 'home')) {
  crops[k] = await crop(k)
  await compose(`<img src="${crops[k].url}">`, crops[k].look, SHOTS[k].title, SHOTS[k].line, join(ROOT, k, 'og.png'))
}
if (keys.includes('home')) {
  for (const k of HUB.from) crops[k] ||= await crop(k)
  const grid = `<div class="g">${HUB.from.map((k) => `<div style="background:${crops[k].look.bg}"><img src="${crops[k].url}"></div>`).join('')}</div>`
  await compose(grid, crops[HUB.from[0]].look, HUB.title, HUB.line, join(ROOT, 'og.png'))
}
await browser.close()
srv.close()
