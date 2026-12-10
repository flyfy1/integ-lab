// Site constants shared by the build and the checks. Public facts only.
export const HOST = 'lab.integ.life'
export const ORIGIN = `https://${HOST}`
export const SITE_NAME = 'Integ Lab'

export const HUB = {
  slug: 'home',
  name: 'Home',
  title: 'Integ Lab: small web toys, puzzles, visual essays and tools',
  description:
    'Integ Lab is where Integ Life tries out small web pages: toys, puzzles, visual essays and little tools. Each one opens in the browser, with no sign-up and no download.',
  keywords: ['web toys', 'browser games', 'interactive essays', 'online tools', 'Integ Life'],
}

export const TYPES = ['toy', 'puzzle', 'essay', 'tool']
// listed: on the hub, in the sitemap, llms.txt and cross-links. published: built into dist (URL kept alive).
export const STATUSES = ['draft', 'live', 'iterate', 'merged', 'retired', 'graduated']
export const LISTED = ['live', 'iterate']
export const PUBLISHED = ['live', 'iterate', 'merged', 'retired', 'graduated']
// title / title_zh (optional): the search title, used for <title> and og:title; falls back to name.
// The GA page title is always "Lab · <name>".
// description_zh / keywords_zh (optional): with title_zh, the head of <slug>/zh/index.html when that file has
// <!--lab:head--> (the build writes it; otherwise the zh page writes its own head).
export const FIELDS = ['slug', 'name', 'type', 'status', 'description', 'keywords', 'title', 'title_zh', 'description_zh', 'keywords_zh']
// Language versions a page may have at <slug>/<lang>/index.html (with its own head), listed in the sitemap
// with hreflang alternates and in llms.txt. hreflang code per folder name.
export const LANGS = { zh: 'zh-CN' }
// og:locale per language folder
export const OG_LOCALE = { zh: 'zh_CN' }
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const RESERVED = ['home', 'kit', 'tools', 'test', 'dist', 'node_modules', '_template', 'unknown']

// @integ-life/ui, vendored as-is from its release tarball (vendor/<UI_DIR>/): the family bar on every page.
export const UI_VERSION = '0.8.2'
export const UI_DIR = `integ-ui-${UI_VERSION}`

// The "More from Integ Life" footer row on every page (`portal` is the portal_go enum; `zh`: the link on zh pages).
export const SISTERS = [
  { portal: 'games', name: 'Games', name_zh: '小游戏', url: 'https://games.integ.life/' },
  { portal: 'elements', name: 'Elements', name_zh: '元素周期表', url: 'https://elements.integ.life/', zh: 'https://elements.integ.life/zh/' },
  { portal: 'visual', name: 'Knowledge Graph', name_zh: '知识图谱', url: 'https://knowledge.integ.life/' },
  { portal: 'tools', name: 'Tools', name_zh: '在线工具', url: 'https://tools.integ.life/', zh: 'https://tools.integ.life/zh/' },
]

// Existing Integ Life sites, linked from the hub and as cross-link fallbacks (`portal` is the portal_go enum).
export const ELSEWHERE = [
  { portal: 'toy_charge', name: 'Charge Burst', url: 'https://charge.integ.life/', line: 'Hold to annoy a pufferfish until it blows its spines off.' },
  { portal: 'toy_void', name: 'Void Harvest', url: 'https://void.integ.life/', line: 'Your cursor is a black hole: sweep in the socks, receipts and Monday.' },
  { portal: 'toy_smash', name: 'Glass Smash', url: 'https://smash.integ.life/', line: 'Smash a pane of glass with the word you hate on it.' },
  { portal: 'toy_pop', name: 'Chain Pop', url: 'https://pop.integ.life/', line: 'A sheet of bubble wrap. One bubble refuses to pop.' },
  { portal: 'toy_knock', name: 'Knock on Wood', url: 'https://knock.integ.life/', line: 'A wooden fish and a mallet: tok, +1 merit.' },
  { portal: 'toy_purr', name: 'Lap Cat', url: 'https://purr.integ.life/', line: 'Stroke a sleepy cat until it purrs. The belly is a trap.' },
  { portal: 'toy_scratch', name: 'Scratch That', url: 'https://scratch.integ.life/', line: 'A paper scratch card and a coin. No money involved.' },
  { portal: 'toy_squish', name: 'Squishy Bun', url: 'https://squish.integ.life/', line: 'Press a squishy bun flat and watch it slowly rise back.' },
  { portal: 'toy_peel', name: 'Peel Off', url: 'https://peel.integ.life/', line: 'Peel the factory film off a brand-new screen.' },
  { portal: 'toy_twirl', name: 'Give It a Twirl', url: 'https://twirl.integ.life/', line: 'Spin a skirt on a dress form and watch the hem fly out.' },
  { portal: 'toy_yoink', name: 'Tablecloth Trick', url: 'https://yoink.integ.life/', line: 'Pull the cloth from under a laid family table.' },
  { portal: 'toy_silk', name: 'Smooth as Silk', url: 'https://silk.integ.life/', line: 'A sheer silk curtain at an open window. There is a cat behind it.' },
  { portal: 'games', name: 'Integ Games', url: 'https://games.integ.life/', line: 'Small browser games.' },
  { portal: 'elements', name: 'Say the Elements', url: 'https://elements.integ.life/', line: 'Hear every element of the periodic table, US and UK.' },
  { portal: 'visual', name: 'Knowledge Graph', url: 'https://knowledge.integ.life/', line: 'Hard ideas turned into pages you can play with.' },
]
