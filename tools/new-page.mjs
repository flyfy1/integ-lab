// Starts a new page from _template/: copies it to <slug>/ and adds a draft entry to pages.json.
// usage: node tools/new-page.mjs <slug> [--name "Page Name"] [--type toy|puzzle|essay|tool]
// Drafts are not published; set "status": "live" in pages.json (after review) to put the page online.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, readPages, validatePages } from './lib.mjs'
import { SLUG, RESERVED, TYPES } from './site.mjs'

const args = process.argv.slice(2)
const slug = args[0]
const opt = (k) => {
  const i = args.indexOf(k)
  return i > 0 ? args[i + 1] : undefined
}
const fail = (m) => {
  console.error(m)
  process.exit(1)
}

if (!slug || !SLUG.test(slug) || slug.length > 40) fail('usage: node tools/new-page.mjs <slug> (lowercase words joined by "-")')
if (RESERVED.includes(slug)) fail(`"${slug}" is reserved`)
const type = opt('--type') || 'toy'
if (!TYPES.includes(type)) fail(`--type must be one of ${TYPES.join(', ')}`)
const name = opt('--name') || slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
const dir = join(ROOT, slug)
if (existsSync(dir)) fail(`${slug}/ already exists`)
const pages = readPages()
if (pages.some((p) => p.slug === slug)) fail(`${slug} is already in pages.json`)

mkdirSync(dir)
const tpl = join(ROOT, '_template')
for (const f of readdirSync(tpl)) {
  const text = readFileSync(join(tpl, f), 'utf8').replaceAll('__SLUG__', slug).replaceAll('__NAME__', name)
  writeFileSync(join(dir, f), text)
}

pages.push({
  slug,
  name,
  type,
  status: 'draft',
  description: `${name}: one full sentence that says what you do on this page, written to be quoted.`,
  keywords: ['target search term'],
})
const errs = validatePages(pages)
if (errs.length) fail(errs.join('\n'))
writeFileSync(join(ROOT, 'pages.json'), JSON.stringify(pages, null, 2) + '\n')
console.log(`created ${slug}/ and a draft entry in pages.json; edit both, then set status to "live"`)
