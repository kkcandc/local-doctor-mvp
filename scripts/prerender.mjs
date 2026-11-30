/*
  Runs after `vite build` (client) and `vite build --ssr` (server). Renders every public route to
  static HTML so the first response has the page content, H1, title, description, and canonical
  before any JavaScript runs. The client bundle then hydrates that HTML (src/main.tsx).

  dist/index.html becomes the prerendered home page. The original empty shell is kept as
  dist/app-shell.html, which vercel.json serves for any path that has no prerendered file.
*/
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import Beasties from 'beasties'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const serverEntry = path.join(root, 'dist-server', 'entry-server.js')
const manifestPath = path.join(dist, '.vite', 'manifest.json')

const { adCopyScript, earlyClickScript, prerenderAll, staticPageHtml } = await import(pathToFileURL(serverEntry).href)
const shell = await readFile(path.join(dist, 'index.html'), 'utf8')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))

if (!shell.includes('<div id="root"></div>')) throw new Error('dist/index.html has no empty #root to fill')

// modulepreload and stylesheet tags for a lazy route chunk, so its CSS is there on first paint
// and its JS downloads in parallel with the main bundle instead of after it.
function chunkTags(source) {
  const entry = manifest[source]
  if (!entry) throw new Error(`${source} is not in the Vite manifest`)
  const seen = new Set()
  const js = []
  const css = []
  const visit = (key) => {
    const chunk = manifest[key]
    // The entry chunk and its CSS are already in index.html.
    if (seen.has(key) || chunk.isEntry) return
    seen.add(key)
    // Shared chunks the entry already preloads from index.html are not listed twice.
    if (!shell.includes(`/${chunk.file}"`)) js.push(chunk.file)
    for (const file of chunk.css ?? []) css.push(file)
    for (const imported of chunk.imports ?? []) visit(imported)
  }
  visit(source)
  return [
    ...css.map((file) => `    <link rel="stylesheet" crossorigin href="/${file}">\n`),
    ...js.map((file) => `    <link rel="modulepreload" crossorigin href="/${file}">\n`),
  ].join('')
}

// The /get-started hero photo is hidden on phones and tablets (COMPACT_QUERY in src/App.tsx is
// max-width: 980px), so its preload only applies on wider screens. On a phone it would otherwise
// compete with the CSS and fonts for the first paint.
const desktopOnlyImages = ['/assets/hero-get-started.jpg']
function desktopOnly(tag) {
  if (!desktopOnlyImages.some((src) => tag.includes(`href="${src}"`)) || /\smedia=/.test(tag)) return tag
  return tag.replace(/<link\b/, '<link media="(min-width: 981px)"')
}

// React emits image preload hints ahead of the markup. They are moved out of #root, and only the
// fetchPriority="high" hero images keep one: the rest (logos, footer) load as they do today.
function splitHoisted(html) {
  const match = html.match(/^(?:<link\b[^>]*\/?>)+/)
  if (!match) return { hoisted: '', body: html }
  const hoisted = (match[0].match(/<link\b[^>]*?\/?>/g) ?? [])
    .filter((tag) => /fetchPriority="high"/i.test(tag))
    .map((tag) => desktopOnly(tag))
    .map((tag) => `    ${tag.replace(/\s*\/?>$/, '>')}\n`)
    .join('')
  return { hoisted, body: html.slice(match[0].length) }
}

await writeFile(path.join(dist, 'app-shell.html'), shell)

/*
  Critical CSS. Each prerendered page gets the rules its own markup uses inlined in <head>, and the
  full stylesheet loads without blocking the first paint (media="print" swapped to "all" on load,
  with a <noscript> fallback). Every rule that matches an element in the page HTML is inlined, not
  only the ones above the fold, so nothing moves when the full file arrives. @font-face rules for
  the fonts the page uses are inlined too, so the fonts preloaded in index.html apply at once.
  The SPA shell (app-shell.html) keeps the normal blocking stylesheet.
*/
const beasties = new Beasties({
  path: dist,
  publicPath: '/',
  preload: 'media',
  noscriptFallback: true,
  inlineFonts: true,
  preloadFonts: false,
  pruneSource: false,
  mergeStylesheets: true,
  compress: true,
  reduceInlineStyles: false,
  logLevel: 'warn',
})

const adScript = adCopyScript()
const pages = await prerenderAll()
for (const page of pages) {
  const { hoisted, body } = splitHoisted(page.html)
  const extraHead = hoisted + (page.lazySource ? chunkTags(page.lazySource) : '')
  const html = staticPageHtml(shell, page.head, extraHead).replace(
    '<div id="root"></div>',
    // adCopyScript puts the ?h= ad headline in place before the first paint (src/landing/adHeadlines.ts).
    () => `<div id="root">${body}</div>\n    <script>${adScript}</script>\n    <script>${earlyClickScript()}</script>`,
  )
  const file = page.path === '/' ? path.join(dist, 'index.html') : path.join(dist, page.path.slice(1), 'index.html')
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, await beasties.process(html))
}

await rm(path.join(dist, '.vite'), { recursive: true, force: true })
console.log(`Prerendered ${pages.length} routes:\n${pages.map((page) => `  ${page.path}`).join('\n')}`)
