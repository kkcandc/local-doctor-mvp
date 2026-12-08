import type { Page } from '@playwright/test'

/*
  The service pages embed a Typeform with Typeform's live embed script (src/services/TypeformEmbed.tsx).
  Tests do not call Typeform. This swaps its script for a stand-in that does what the real one does for
  us: when it loads, and each time window.tf.load() is called, it fills every [data-tf-live] element it
  has not filled yet. It counts the load() calls in window.__tfLoads so a test can tell that moving to
  another service page asked it to look again.
*/

// The src attribute of the script tag, as Typeform gives it out and as every page that embeds one writes it.
export const typeformScriptSrc = '//embed.typeform.com/next/embed.js'

const standIn = `
window.__tfLoads = 0
function fill() {
  document.querySelectorAll('[data-tf-live]').forEach(function (element) {
    if (element.dataset.tfLoaded === 'true') return
    element.dataset.tfLoaded = 'true'
    element.innerHTML = '<div data-testid="typeform-stand-in" style="width:100%;height:240px">Typeform stand-in</div>'
  })
}
window.tf = { load: function () { window.__tfLoads += 1; fill() } }
window.tf.load()
`

export async function stubTypeformEmbed(page: Page) {
  // The page is served over http in tests, so the protocol-relative src resolves to http: match either.
  await page.route('**/embed.typeform.com/next/embed.js', (route) => route.fulfill({ contentType: 'text/javascript', body: standIn }))
  await page.route('**/api.typeform.com/**', (route) => route.abort())
}
