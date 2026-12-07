import { expect, test } from '@playwright/test'

/*
  Every URL Google Ads sends clicks to (last 14 days) shows the call-back form first, with its name
  and phone fields on the first screen, on a phone and on a desktop, whatever ?h= headline the ad
  group adds. The three evaluation URLs are split by middleware.ts into /lp/a, /lp/b or /lp/c for
  ad clicks (middleware does not run in the dev server, so those are loaded at the /lp paths and the
  split itself is covered by tests-prerender/lp-split.spec.ts).
*/

const headlines = ['', 'near-me', 'tested', 'doctor', 'neurologist', 'evaluation']
const landingUrls: string[] = []
// The memory and Alzheimer's doctor pages and the six older ads pages use the main-site hero: no call-back form,
// so the primary button (Book now or Get an answer now) and the phone button take its place on the first screen.
const bookNowUrls = [
  '/alzheimers-doctor-maryland',
  '/memory-doctor-near-me',
  '/memory-specialist-maryland',
  '/alzheimers-doctor-virginia',
  '/memory-specialist-virginia',
  '/dementia-neurologist',
  '/alzheimers-second-opinion',
  '/dementia-second-opinion',
  '/dementia-test-online',
  '/alzheimers-blood-test',
  '/how-is-dementia-diagnosed',
]
const splitUrls = ['/dementia-evaluation', '/alzheimers-evaluation', '/memory-evaluation']
const targets = [
  ...landingUrls.map((path) => ({ path, label: path })),
  ...splitUrls.flatMap((url) => ['a', 'b', 'c'].map((variant) => ({ path: `/lp/${variant}`, label: `${url} as /lp/${variant}` }))),
]
const screens = [
  { name: 'phone', size: { width: 390, height: 844 } },
  { name: 'desktop', size: { width: 1440, height: 900 } },
]

for (const screen of screens) {
  test.describe(`on a ${screen.name}`, () => {
    test.use({ viewport: screen.size, isMobile: screen.name === 'phone', hasTouch: screen.name === 'phone' })

    for (const path of bookNowUrls) {
      for (const h of headlines) {
        test(`${path}${h ? ` with h=${h}` : ''} shows the primary button and the phone button on the first screen, with no form`, async ({ page }) => {
          await page.goto(`${path}?utm_campaign=24437868716&gclid=TEST_GCLID${h ? `&h=${h}` : ''}`)
          await expect(page.locator('[data-callback-form]')).toHaveCount(0)
          await expect(page.locator('h1')).toHaveCount(1)
          await expect(page.locator('h1')).not.toBeEmpty()

          const fold = screen.size.height
          for (const button of [page.locator('[data-cta-location="hero"]'), page.locator('.landing-hero-buttons .landing-phone')]) {
            await expect(button).toBeVisible()
            const box = await button.boundingBox()
            expect(box).not.toBeNull()
            expect(box!.y + box!.height, 'button is above the fold').toBeLessThanOrEqual(fold)
          }
          await expect(page.locator('.calendly-inline-widget')).toHaveCount(0)
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
        })
      }
    }

    for (const { path, label } of targets) {
      for (const h of headlines) {
        test(`${label}${h ? ` with h=${h}` : ''} shows the call-back form first`, async ({ page }) => {
          const query = `?utm_campaign=24437868716&gclid=TEST_GCLID${h ? `&h=${h}` : ''}`
          await page.goto(`${path}${query}`)
          const form = page.locator('[data-callback-form]')
          await expect(form).toHaveCount(1)
          await expect(page.locator('h1')).toHaveCount(1)
          await expect(page.locator('h1')).not.toBeEmpty()

          const fold = screen.size.height
          for (const field of ['Your name', 'Best phone number']) {
            const box = await form.getByLabel(field).boundingBox()
            expect(box, field).not.toBeNull()
            expect(box!.y, `${field} starts on screen`).toBeGreaterThanOrEqual(0)
            expect(box!.y + box!.height, `${field} is above the fold`).toBeLessThanOrEqual(fold)
          }
          await expect(page.locator('.calendly-inline-widget')).toHaveCount(0)
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
        })
      }
    }
  })
}
