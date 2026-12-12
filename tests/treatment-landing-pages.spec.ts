import { expect, test, type Page } from '@playwright/test'
import { DEFAULT_GA_MEASUREMENT_ID } from '../src/analytics/googleAnalyticsConfig'

const gaId = DEFAULT_GA_MEASUREMENT_ID
const query = '?gclid=TEST_GCLID&utm_source=google'
const vaQuery = '?utm_campaign=24609115874&gclid=TEST_GCLID'
const mdQuery = '?utm_campaign=24609115439&gclid=TEST_GCLID'
const treatmentPaths = ['/treatments', '/services/leqembi', '/services/kisunla'] as const

type Entry = { name: string; params: Record<string, unknown> }

async function gaEvents(page: Page, name: string): Promise<Entry[]> {
  return page.evaluate(
    ([eventName, id]) => {
      const layer = (window as { dataLayer?: unknown[] }).dataLayer ?? []
      return layer
        .map((item) => (item && typeof item === 'object' && 'length' in item ? Array.from(item as ArrayLike<unknown>) : null))
        .filter((item): item is unknown[] => Array.isArray(item) && item[0] === 'event')
        .map((item) => ({ name: item[1] as string, params: (item[2] ?? {}) as Record<string, unknown> }))
        .filter((entry) => entry.name === eventName && entry.params.send_to === id)
    },
    [name, gaId],
  )
}

test.describe('treatment landing pages on desktop (1366px)', () => {
  test.use({ viewport: { width: 1366, height: 900 } })

  for (const path of treatmentPaths) {
    test(`${path} has coverage and cost wording, practice facts, no overflow, and no em dashes`, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('h1')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

      const coverage = page.locator('#coverage')
      await expect(coverage).toBeVisible()
      await expect(coverage).toContainText('Medicare')
      await expect(coverage).toContainText('verify your insurance and eligibility prior to the visit')
      await expect(coverage).toContainText('Good Faith Estimate')

      const practice = page.locator('.landing-practice')
      await expect(practice).toBeVisible()
      await expect(practice).toContainText('Who you will see, and who we are.')
      await expect(practice).toContainText('Deborah Kathleen Rose, MD')

      const text = await page.locator('main').innerText()
      expect(text).not.toMatch(/[\u2013\u2014]/)
    })
  }

  test('/treatments has body booking CTAs, drug links, and tracks GA4 cta_click', async ({ page }) => {
    await page.goto(`/treatments${query}`)
    await expect(page.getByRole('link', { name: /Explore Leqembi/ })).toHaveAttribute('href', /\/services\/leqembi\?.*gclid=TEST_GCLID/)
    await expect(page.getByRole('link', { name: /Explore Kisunla/ })).toHaveAttribute('href', /\/services\/kisunla\?.*gclid=TEST_GCLID/)

    await page.locator('.treatment-compare-actions button.primary').click()
    await expect(page).toHaveURL(/\/get-started\?.*gclid=TEST_GCLID.*#book$/)
    const compareClicks = await gaEvents(page, 'cta_click')
    expect(compareClicks).toHaveLength(1)
    expect(compareClicks[0].params).toMatchObject({
      cta_location: 'treatment_compare',
      cta_label: 'Book now',
      cta_destination: '/get-started',
      page_path: '/treatments',
    })

    await page.goto(`/treatments${query}`)
    await page.locator('#coverage button.primary').click()
    await expect(page).toHaveURL(/\/get-started\?.*gclid=TEST_GCLID.*#book$/)
    const costClicks = await gaEvents(page, 'cta_click')
    expect(costClicks).toHaveLength(1)
    expect(costClicks[0].params).toMatchObject({
      cta_location: 'treatment_cost',
      cta_label: 'Check your coverage',
      cta_destination: '/get-started',
      page_path: '/treatments',
    })
  })

  test('ad-group ?h= headlines match drug and cost intent on treatment pages', async ({ page }) => {
    await page.goto('/treatments?h=infusion&utm_campaign=24609115874')
    await expect(page.locator('h1')).toHaveText("Alzheimer's infusion treatments in Virginia")
    await expect(page.locator('.treatment-hero [data-ad-subhead]')).toContainText('a clinician licensed in Virginia')

    await page.goto('/services/leqembi?h=leqembi-cost&utm_campaign=24609115439')
    await expect(page.locator('h1')).toHaveText('Leqembi cost and insurance coverage in Maryland')

    await page.goto('/services/kisunla?h=donanemab&utm_campaign=24609115874')
    await expect(page.locator('h1')).toHaveText('Donanemab (Kisunla) infusion treatment in Virginia')
  })

  test('Virginia visitors on /treatments never see board-certified neurologist claims and get the Virginia phone number', async ({ page }) => {
    await page.goto(`/treatments${vaQuery}`)
    await expect(page.locator('.site-header a[href="tel:+15716095338"]').first()).toBeVisible()
    await expect(page.locator('.treatment-hero .sp-assurance li').nth(1)).toHaveText('Clinicians licensed in Virginia')
    await expect(page.locator('.landing-practice')).not.toContainText('Deborah Kathleen Rose')
    const text = (await page.locator('main').innerText()).toLowerCase()
    expect(text).not.toContain('board-certified neurologist')
    expect(text).not.toContain('neurology specialist')

    await page.goto(`/treatments${mdQuery}`)
    await expect(page.locator('.site-header a[href="tel:+12403765730"]').first()).toBeVisible()
    await expect(page.locator('.treatment-hero .sp-assurance li').nth(1)).toHaveText('Board certified clinicians')
  })
})

test.describe('treatment landing pages on mobile (390px)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  for (const path of treatmentPaths) {
    test(`${path} has no overflow, shows headline and hero CTA above the fold, and shows the sticky mobile bar early`, async ({ page }) => {
      await page.goto(`${path}${vaQuery}`)
      await expect(page.locator('h1')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

      const h1Box = (await page.locator('h1').boundingBox())!
      expect(h1Box.y).toBeLessThan(260)

      const heroCta = path === '/treatments' ? page.locator('.treatment-hero button.primary') : page.locator('[data-cta-location="service_hero"]')
      const ctaBox = (await heroCta.boundingBox())!
      expect(ctaBox.y + ctaBox.height, `${path} hero CTA above the fold`).toBeLessThanOrEqual(844)

      const bar = page.locator('[data-sticky-cta]')
      await expect(bar).toBeVisible()
      await expect(bar.locator('[data-sticky-book]')).toHaveText('Book now')
      await expect(bar.locator('[data-sticky-call]')).toHaveAttribute('href', 'tel:+15716095338')
    })
  }

  test('/treatments sticky mobile bar logs cta_click and hides over the closing panel', async ({ page }) => {
    await page.goto(`/treatments${query}`)
    const bar = page.locator('[data-sticky-cta]')
    await expect(bar).toBeVisible()
    await page.locator('.conversion-panel').scrollIntoViewIfNeeded()
    await expect(bar).toHaveCount(0)

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(bar).toBeVisible()
    await bar.locator('[data-sticky-book]').click()
    await expect(page).toHaveURL(/\/get-started\?.*gclid=TEST_GCLID.*#book$/)
    const clicks = await gaEvents(page, 'cta_click')
    expect(clicks).toHaveLength(1)
    expect(clicks[0].params).toMatchObject({
      cta_location: 'sticky_mobile',
      cta_label: 'Book now',
      cta_destination: '/get-started',
      page_path: '/treatments',
    })
  })
})
