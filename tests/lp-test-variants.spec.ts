import { expect, test } from './fixtures'
import type { Page } from '@playwright/test'
import { DEFAULT_GA_MEASUREMENT_ID } from '../src/analytics/googleAnalyticsConfig'
import { publicSitemapPaths, siteSitemapXml } from '../src/siteMap'
import { lpVariants } from '../src/lp/lpVariants'

const gaId = DEFAULT_GA_MEASUREMENT_ID
const clickQuery = '?gclid=test_gclid_123&utm_source=google&utm_medium=cpc'

async function gaEvents(page: Page, name: string): Promise<Record<string, unknown>[]> {
  return page.evaluate(
    ({ name, gaId }) => {
      const layer = (window as { dataLayer?: unknown[] }).dataLayer ?? []
      return layer
        .map((item) => (item && typeof item === 'object' && 'length' in item ? Array.from(item as ArrayLike<unknown>) : null))
        .filter((entry): entry is unknown[] => Array.isArray(entry) && entry[0] === 'event' && entry[1] === name)
        .map((entry) => entry[2] as Record<string, unknown>)
        .filter((params) => params?.send_to === gaId)
    },
    { name, gaId },
  )
}

test('test variants stay out of the sitemap', () => {
  expect(publicSitemapPaths.some((path) => path.startsWith('/lp'))).toBe(false)
  expect(siteSitemapXml()).not.toContain('/lp/')
})

for (const variant of lpVariants) {
  test(`/lp/${variant} is noindex with no canonical, no site nav, and no drug names`, async ({ page }) => {
    await page.goto(`/lp/${variant}`)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
    await expect(page.locator('.site-header')).toHaveCount(0)
    await expect(page.locator('.lp-header a[href="tel:+12403765730"]')).toHaveCount(1)
    const text = (await page.locator('body').innerText()).toLowerCase()
    for (const banned of ['leqembi', 'kisunla', 'lecanemab', 'donanemab', '\u2014', 'free', 'low cost', 'today', 'within days', 'this week']) {
      expect(text, `${banned} on /lp/${variant}`).not.toContain(banned)
    }
  })
}

for (const variant of ['a', 'c'] as const) {
  test(`/lp/${variant} books straight to the scheduler and tags the variant`, async ({ page }) => {
    await page.goto(`/lp/${variant}${clickQuery}`)
    await page.waitForFunction(() => typeof (window as { gtag?: unknown }).gtag === 'function')
    const button = variant === 'a' ? page.locator('.landing-hero [data-cta-location="hero"]').first() : page.locator('.lp-c-hero .lp-c-book')
    await button.click()
    await expect(page).toHaveURL(/\/get-started\?gclid=test_gclid_123/)
    const clicks = await gaEvents(page, 'cta_click')
    expect(clicks.some((params) => params.lp_variant === variant && params.page_path === `/lp/${variant}` && params.cta_destination === '/get-started')).toBe(true)
  })
}

test('/lp/c call button fires phone_tap with the variant', async ({ page }) => {
  await page.goto('/lp/c')
  await page.waitForFunction(() => typeof (window as { gtag?: unknown }).gtag === 'function')
  await page.locator('.lp-c-hero .lp-c-call').evaluate((link) => {
    link.addEventListener('click', (event) => event.preventDefault())
    ;(link as HTMLAnchorElement).click()
  })
  const taps = await gaEvents(page, 'phone_tap')
  expect(taps.some((params) => params.lp_variant === 'c')).toBe(true)
})

test('/lp/b leads with the call-back form and keeps Calendly as a second option', async ({ page }) => {
  await page.goto('/lp/b')
  await expect(page.locator('.lp-b-callback .callback-card h2')).toHaveText('Talk with our care team')
  const h1Box = await page.locator('h1').boundingBox()
  const formBox = await page.locator('.lp-b-callback .callback-card').boundingBox()
  expect(formBox!.y - (h1Box!.y + h1Box!.height)).toBeLessThan(120)
  // The scheduler no longer loads by itself.
  await expect(page.locator('.calendly-inline-widget')).toHaveCount(0)
  await page.getByRole('button', { name: 'Pick a time for a video visit' }).click()
  await expect(page.locator('.lp-b-booking .calendly-inline-widget')).toHaveAttribute('data-url', /calendly\.com\/local-doctor\/virtualvisit/)
})

test.describe('test variants on phones', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  for (const [variant, query, tel] of [
    ['a', '', 'tel:+12403765730'],
    ['b', '', 'tel:+12403765730'],
    ['c', '', 'tel:+12403765730'],
    ['b', '?utm_campaign=24533466183', 'tel:+15716095338'],
    ['c', '?utm_campaign=24533466183', 'tel:+15716095338'],
  ] as const) {
    test(`/lp/${variant}${query} shows the sticky Call + Book bar with ${tel}, and Call fires phone_tap`, async ({ page }) => {
      await page.goto(`/lp/${variant}${query}`)
      await page.waitForFunction(() => typeof (window as { gtag?: unknown }).gtag === 'function')
      const call = page.locator('[data-sticky-cta] [data-sticky-call]')
      await expect(page.locator('h1')).toBeVisible()
      // Each variant has other CTAs that hide the bar; these offsets sit between them.
      // Scroll again until the page has hydrated: the first render resets the scroll position.
      await expect(async () => {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), variant === 'a' ? 2200 : variant === 'b' ? 1500 : 2400)
        await expect(call).toBeVisible({ timeout: 1000 })
      }).toPass()
      await expect(call).toHaveAttribute('href', tel)
      await expect(page.locator('[data-sticky-cta] [data-sticky-book]')).toBeVisible()
      for (const href of await page.locator('a[href^="tel:"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')))) {
        expect(href).toBe(tel)
      }
      await call.evaluate((link) => {
        link.addEventListener('click', (event) => event.preventDefault())
        ;(link as HTMLAnchorElement).click()
      })
      const taps = await gaEvents(page, 'phone_tap')
      expect(taps.some((params) => params.lp_variant === variant)).toBe(true)
    })
  }
})
