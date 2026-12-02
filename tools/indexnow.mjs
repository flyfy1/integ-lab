// IndexNow after a deploy: tells search engines (Bing, Yandex, Seznam, Naver…; api.indexnow.org shares a ping with
// all of them) which pages changed. Changed = a sitemap URL whose built HTML differs from the previous deploy.
// The key is public by design: dist/<key>.txt holds it, so the engines can check the ping came from this site.
// usage: node tools/indexnow.mjs <previous-dist> <new-dist> [--wait <sha>] [--dry]
//   --wait <sha>  first wait (up to 10 minutes) until the live /build.txt says <sha> and the key file is served
//   --dry         print the URLs, do not ping
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT } from './lib.mjs'
import { HOST, ORIGIN } from './site.mjs'

export const KEY = readFileSync(join(ROOT, 'indexnow.key'), 'utf8').trim()

/** Sitemap URLs of newDir whose HTML is new or different from prevDir's. */
export function changedUrls(prevDir, newDir) {
  const sm = readFileSync(join(newDir, 'sitemap.xml'), 'utf8')
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  return locs.filter((u) => {
    const rel = new URL(u).pathname.replace(/^\//, '') + 'index.html'
    const a = join(prevDir, rel)
    return !existsSync(a) || readFileSync(a, 'utf8') !== readFileSync(join(newDir, rel), 'utf8')
  })
}

async function waitLive(sha) {
  const until = Date.now() + 10 * 60e3
  for (;;) {
    try {
      const b = await fetch(`${ORIGIN}/build.txt?t=${Date.now()}`, { cache: 'no-store' })
      const k = await fetch(`${ORIGIN}/${KEY}.txt?t=${Date.now()}`, { cache: 'no-store' })
      const live = b.ok ? (await b.text()).trim() : `HTTP ${b.status}`
      if (live === sha && k.ok && (await k.text()).trim() === KEY) return console.log(`live: ${sha}`)
      console.log(`waiting: live build ${live.slice(0, 12)}, key file HTTP ${k.status}`)
    } catch (e) {
      console.log(`waiting: ${e.message}`)
    }
    if (Date.now() > until) throw new Error(`${sha} not live after 10 minutes`)
    await new Promise((r) => setTimeout(r, 15e3))
  }
}

async function main() {
  const args = process.argv.slice(2)
  const [prevDir, newDir] = args
  if (!prevDir || !newDir) throw new Error('usage: node tools/indexnow.mjs <previous-dist> <new-dist> [--wait <sha>] [--dry]')
  const urls = changedUrls(prevDir, newDir)
  console.log(`${urls.length} changed URL(s)${urls.length ? ':\n  ' + urls.join('\n  ') : ''}`)
  if (!urls.length || args.includes('--dry')) return
  const w = args.indexOf('--wait')
  if (w >= 0) await waitLive(args[w + 1])
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${ORIGIN}/${KEY}.txt`, urlList: urls }),
  })
  console.log(`IndexNow: HTTP ${res.status} ${res.statusText} ${(await res.text()).slice(0, 200)}`)
  if (res.status !== 200 && res.status !== 202) process.exit(1)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => (console.error(e.message), process.exit(1)))
