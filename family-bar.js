// The Integ Life family bar (@integ-life/ui 0.8.2, vendored in /vendor/integ-ui-0.8.2/) on every lab page:
// [logo ▾ (switch to another Integ Life app) | Integ Lab (the hub)] … [language].
// The build (tools/build-seo.mjs) puts <integ-family-bar product="lab" appearance="none"> first in <body>
// and loads this module. Lab has no accounts (no Sign in) and no appearance setting (each page has its own look).
// - Language: this page's language versions, from its <link rel="alternate" hreflang> tags; choosing one
//   opens that version. Pages with one language (the hub) get no language control.
// - Colours: dark pages (color-scheme: dark) get the bar's dark palette, light pages its light one.
import './vendor/integ-ui-0.8.2/static.js'

const LABELS = { en: 'English', zh: '中文' }
const short = (tag) => String(tag || '').toLowerCase().split('-')[0]

const bar = document.querySelector('integ-family-bar')
if (bar) {
  const html = document.documentElement
  if (/dark/.test(getComputedStyle(html).colorScheme || '')) html.dataset.integTheme = 'dark'
  const current = short(html.lang) || 'en'
  const options = [...document.querySelectorAll('link[rel="alternate"][hreflang]')]
    .filter((l) => l.hreflang !== 'x-default' && LABELS[short(l.hreflang)])
    .map((l) => ({ value: short(l.hreflang), label: LABELS[short(l.hreflang)], href: new URL(l.href).pathname }))
    .filter((o, i, all) => all.findIndex((x) => x.value === o.value) === i)
  if (options.length > 1 && options.some((o) => o.value === current)) bar.language = { value: current, options }
}
