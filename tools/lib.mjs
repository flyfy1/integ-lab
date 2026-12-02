// pages.json loading and validation, shared by build-seo.mjs, check.mjs and new-page.mjs.
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FIELDS, TYPES, STATUSES, PUBLISHED, SLUG, RESERVED, LANGS } from './site.mjs'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))

export function readPages(root = ROOT) {
  return JSON.parse(readFileSync(join(root, 'pages.json'), 'utf8'))
}

/** Returns a list of problems (empty when pages.json is fine). */
export function validatePages(pages, root = ROOT) {
  const errs = []
  if (!Array.isArray(pages)) return ['pages.json must be an array']
  const seen = new Set()
  pages.forEach((p, i) => {
    const at = `pages.json[${i}]${p && p.slug ? ` (${p.slug})` : ''}`
    if (!p || typeof p !== 'object') return errs.push(`${at}: not an object`)
    for (const k of Object.keys(p)) if (!FIELDS.includes(k)) errs.push(`${at}: field "${k}" is not allowed (public fields: ${FIELDS.join(', ')})`)
    if (!SLUG.test(p.slug || '') || p.slug.length > 40) errs.push(`${at}: slug must be lowercase words joined by "-", at most 40 characters`)
    if (RESERVED.includes(p.slug)) errs.push(`${at}: slug "${p.slug}" is reserved`)
    if (seen.has(p.slug)) errs.push(`${at}: duplicate slug`)
    seen.add(p.slug)
    if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 60) errs.push(`${at}: name must be 1-60 characters`)
    if (!TYPES.includes(p.type)) errs.push(`${at}: type must be one of ${TYPES.join(', ')}`)
    if (!STATUSES.includes(p.status)) errs.push(`${at}: status must be one of ${STATUSES.join(', ')}`)
    if (typeof p.description !== 'string' || p.description.length < 20 || p.description.length > 300)
      errs.push(`${at}: description must be a full sentence, 20-300 characters`)
    for (const k of ['title', 'title_zh'])
      if (k in p && (typeof p[k] !== 'string' || !p[k].trim() || p[k].length > 100)) errs.push(`${at}: ${k} must be 1-100 characters`)
    for (const k of ['description_zh'])
      if (k in p && (typeof p[k] !== 'string' || p[k].length < 10 || p[k].length > 300)) errs.push(`${at}: ${k} must be a full sentence, 10-300 characters`)
    for (const k of ['keywords_zh'])
      if (k in p && (!Array.isArray(p[k]) || !p[k].length || p[k].some((x) => typeof x !== 'string' || !x.trim())))
        errs.push(`${at}: ${k} must be a non-empty list of strings`)
    if (!Array.isArray(p.keywords) || !p.keywords.length || p.keywords.some((k) => typeof k !== 'string' || !k.trim()))
      errs.push(`${at}: keywords must be a non-empty list of strings`)
    if (PUBLISHED.includes(p.status) && SLUG.test(p.slug || '')) {
      const f = join(root, p.slug, 'index.html')
      if (!existsSync(f)) errs.push(`${at}: ${p.slug}/index.html is missing`)
      else {
        const html = readFileSync(f, 'utf8')
        for (const m of ['<!--lab:head-->', '<!--lab:next-->', 'src="/kit.js"']) if (!html.includes(m)) errs.push(`${at}: ${p.slug}/index.html lacks ${m}`)
      }
      // a language version with <!--lab:head--> gets its head from the build: it needs title_<lang>, description_<lang>, keywords_<lang>
      for (const l of Object.keys(LANGS)) {
        const lf = join(root, p.slug, l, 'index.html')
        if (!existsSync(lf) || !readFileSync(lf, 'utf8').includes('<!--lab:head-->')) continue
        for (const k of [`title_${l}`, `description_${l}`, `keywords_${l}`])
          if (!(k in p)) errs.push(`${at}: ${p.slug}/${l}/index.html has <!--lab:head--> but pages.json has no ${k}`)
      }
    }
  })
  return errs
}

export function loadPages(root = ROOT) {
  const pages = readPages(root)
  const errs = validatePages(pages, root)
  if (errs.length) throw new Error('pages.json:\n  ' + errs.join('\n  '))
  return pages
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// ---- cache-busting: local scripts and stylesheets are referenced as <file>?v=<hash of its content> in dist ----

/** First 10 hex digits of the SHA-256 of a file's bytes. */
export const hashFile = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10)

// src="…js" / href="…css" that point at this site (absolute path or relative), with an optional ?v= already there
const ASSET = /(\s(?:src|href)=")((?![a-z][a-z0-9+.-]*:|\/\/)[^"?#]+\.(?:js|css))(?:\?v=([0-9a-f]*))?"/gi

/** Local .js/.css references in an HTML file: [{ ref, file, v }] (file: where it resolves inside root). */
export function assetRefs(html, htmlFile, root) {
  return [...html.matchAll(ASSET)].map((m) => ({ ref: m[2], file: m[2].startsWith('/') ? join(root, m[2]) : join(dirname(htmlFile), m[2]), v: m[3] }))
}

/** The HTML with every local .js/.css reference that resolves to a file in root versioned as ?v=<hash>. */
export function versionAssets(html, htmlFile, root) {
  return html.replace(ASSET, (all, pre, ref) => {
    const f = ref.startsWith('/') ? join(root, ref) : join(dirname(htmlFile), ref)
    return existsSync(f) ? `${pre}${ref}?v=${hashFile(f)}"` : all
  })
}
