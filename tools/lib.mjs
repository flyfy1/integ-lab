// pages.json loading and validation, shared by build-seo.mjs, check.mjs and new-page.mjs.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FIELDS, TYPES, STATUSES, PUBLISHED, SLUG, RESERVED } from './site.mjs'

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
    if (!Array.isArray(p.keywords) || !p.keywords.length || p.keywords.some((k) => typeof k !== 'string' || !k.trim()))
      errs.push(`${at}: keywords must be a non-empty list of strings`)
    if (PUBLISHED.includes(p.status) && SLUG.test(p.slug || '')) {
      const f = join(root, p.slug, 'index.html')
      if (!existsSync(f)) errs.push(`${at}: ${p.slug}/index.html is missing`)
      else {
        const html = readFileSync(f, 'utf8')
        for (const m of ['<!--lab:head-->', '<!--lab:next-->', 'src="/kit.js"']) if (!html.includes(m)) errs.push(`${at}: ${p.slug}/index.html lacks ${m}`)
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
