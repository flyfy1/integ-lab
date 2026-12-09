// Repo checks, run in CI before and after the build.
//   node tools/check.mjs          syntax of kit.js and tools, pages.json, privacy/secret scan of the source
//   node tools/check.mjs --dist   the same, plus the built dist/: JSON-LD parses, SEO files present, no draft pages,
//                                 every local script/stylesheet referenced as <file>?v=<its content hash>, IndexNow key file
// Extra private patterns (one regex per line) can be given in a file outside the repo: LAB_PRIVATE_PATTERNS=/path/to/file
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ROOT, readPages, validatePages, assetRefs, hashFile } from './lib.mjs'
import { LISTED, PUBLISHED, LANGS } from './site.mjs'

const errs = []
const SKIP = new Set(['.git', 'node_modules', 'dist'])

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    if (SKIP.has(f)) continue
    const p = join(dir, f)
    if (statSync(p).isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

// 1. syntax
const files = walk(ROOT)
for (const f of files.filter((f) => /\.(m?js)$/.test(f))) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' })
  } catch (e) {
    errs.push(`syntax: ${relative(ROOT, f)}: ${String(e.stderr).split('\n').slice(0, 4).join(' ')}`)
  }
}

// 2. pages.json
let pages = []
try {
  pages = readPages()
  errs.push(...validatePages(pages))
} catch (e) {
  errs.push(`pages.json: ${e.message}`)
}

// IndexNow key (public by design): 8-128 hex characters
const KEY = existsSync(join(ROOT, 'indexnow.key')) ? readFileSync(join(ROOT, 'indexnow.key'), 'utf8').trim() : ''
if (!/^[0-9a-f]{8,128}$/.test(KEY)) errs.push('indexnow.key: missing or not 8-128 lowercase hex characters')

// 3. privacy and secrets: no personal or internal details in a public repo
const PATTERNS = [
  [/[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com)[A-Za-z0-9.-]+\.[a-z]{2,}/, 'email address'],
  [/\/(Users|home)\/[a-z]/, 'home directory path'],
  [/\.ts\.net\b|tailscale|\btailnet\b/i, 'private network name'],
  [/\b(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.\d+)\b/, 'private IP address'],
  [/github_pat_|ghp_[A-Za-z0-9]{20}|\bsk-[A-Za-z0-9_-]{20}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY/, 'secret'],
]
if (process.env.LAB_PRIVATE_PATTERNS) {
  for (const line of readFileSync(process.env.LAB_PRIVATE_PATTERNS, 'utf8').split('\n')) if (line.trim()) PATTERNS.push([new RegExp(line.trim(), 'i'), 'private pattern'])
}
const scanned = process.argv.includes('--dist') && existsSync(join(ROOT, 'dist')) ? [...files, ...walk(join(ROOT, 'dist'))] : files
for (const f of scanned) {
  if (/\.(png|jpe?g|webp|gif|ico|woff2?|mp3|ogg|wav)$/i.test(f) || f.endsWith('tools/check.mjs')) continue
  const text = readFileSync(f, 'utf8')
  for (const [re, what] of PATTERNS) {
    const m = re.exec(text)
    if (m) errs.push(`privacy: ${relative(ROOT, f)} has a ${what} ("${m[0].slice(0, 12)}…")`)
  }
}

// 4. the built site
if (process.argv.includes('--dist')) {
  const D = join(ROOT, 'dist')
  // kit.js stays at its plain path too, for pages cached before versioned references
  for (const f of ['index.html', 'kit.js', 'integ-gtm.js', 'sitemap.xml', 'robots.txt', 'llms.txt', 'CNAME', '404.html', '.nojekyll', 'build.txt', `${KEY}.txt`])
    if (!existsSync(join(D, f))) errs.push(`dist: ${f} missing`)
  if (KEY && existsSync(join(D, `${KEY}.txt`)) && readFileSync(join(D, `${KEY}.txt`), 'utf8').trim() !== KEY) errs.push('dist: IndexNow key file does not hold the key')
  for (const f of walk(D).filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(f, 'utf8')
    if (html.includes('<!--lab:')) errs.push(`dist: ${relative(D, f)} still has a lab marker`)
    // cache-busting: a new page must never run with a cached old kit.js (or page.js, style.css)
    for (const a of assetRefs(html, f, D)) {
      if (!existsSync(a.file)) errs.push(`dist: ${relative(D, f)} references ${a.ref}, which is not in dist`)
      else if (a.v !== hashFile(a.file)) errs.push(`dist: ${relative(D, f)} references ${a.ref}${a.v === undefined ? ' without ?v=<hash>' : `?v=${a.v}, but its hash is ${hashFile(a.file)}`}`)
    }
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try {
        JSON.parse(m[1])
      } catch (e) {
        errs.push(`dist: ${relative(D, f)} JSON-LD does not parse: ${e.message}`)
      }
    }
  }
  for (const p of pages) {
    const built = existsSync(join(D, p.slug, 'index.html'))
    if (PUBLISHED.includes(p.status) && !built) errs.push(`dist: ${p.slug} not built`)
    if (!PUBLISHED.includes(p.status) && built) errs.push(`dist: draft ${p.slug} was published`)
  }
  for (const d of ['_template', 'tools', 'test']) if (existsSync(join(D, d))) errs.push(`dist: ${d}/ must not be published`)
  const sm = existsSync(join(D, 'sitemap.xml')) ? readFileSync(join(D, 'sitemap.xml'), 'utf8') : ''
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const want = pages
    .filter((p) => LISTED.includes(p.status))
    .reduce((n, p) => n + 1 + Object.keys(LANGS).filter((l) => existsSync(join(ROOT, p.slug, l, 'index.html'))).length, 1)
  if (locs.length !== want) errs.push(`dist: sitemap has ${locs.length} URLs, expected ${want}`)
  const robots = existsSync(join(D, 'robots.txt')) ? readFileSync(join(D, 'robots.txt'), 'utf8') : ''
  if (/^Disallow:\s*\/\s*$/m.test(robots)) errs.push('dist: robots.txt disallows something')
}

if (errs.length) {
  console.error(errs.join('\n'))
  process.exit(1)
}
console.log(`check ok (${files.length} files${process.argv.includes('--dist') ? ', dist' : ''})`)
