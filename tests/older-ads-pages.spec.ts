import { mkdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { landingPages } from '../src/landing/landingContent'
import { compactHeroSlugs, landingMeta, type LandingSlug } from '../src/landing/landingMeta'
import { heroCtaLabel } from '../src/landing/redesignHero'

/*
  The six older Google Ads landing pages that moved to the main-site layout: a compact hero with no form,
  the site menu, and the same Typeform and Calendly path lower down as the redesigned pages.
*/

const PHONE = { width: 390, height: 844 }
const DESKTOP = { width: 1440, height: 900 }
const DASHES = /[\u2013\u2014]/
const MENU_ITEMS = ['How it works', 'Services', 'Treatments', 'About', 'Blog', 'FAQs']

const bookNow: LandingSlug[] = ['dementia-neurologist', 'alzheimers-second-opinion', 'dementia-second-opinion']

function expectedPath(slug: LandingSlug) {
  return landingPages[slug].funnel === 'evaluationForm' ? '/evaluation' : '/get-started'
}

async function gtagEvents(page: Page) {
  return page.evaluate(() => {
    const layer = (window as { dataLayer?: unknown[] }).dataLayer ?? []
    return layer
      .map((item) => (item && typeof item === 'object' && 'length' in item ? Array.from(item as ArrayLike<unknown>) : null))
      .filter((item): item is unknown[] => Array.isArray(item) && item[0] === 'event')
      .map((item) => ({ name: item[1] as string, params: (item[2] ?? {}) as Record<string, unknown> }))
  })
}

test.describe('the six older ads pages on the main-site layout', () => {
  test('are the six pages from the brief', () => {
    expect([...compactHeroSlugs].sort()).toEqual(
      ['alzheimers-blood-test', 'alzheimers-second-opinion', 'dementia-neurologist', 'dementia-second-opinion', 'dementia-test-online', 'how-is-dementia-diagnosed'].sort(),
    )
  })

  for (const slug of compactHeroSlugs) {
    const label = heroCtaLabel(landingPages[slug])
    const path = expectedPath(slug)

    test.describe(`/${slug}`, () => {
      test('phone: 200, no form, one screen, menu, and the primary button works', async ({ browser }) => {
        const context = await browser.newContext({ viewport: PHONE, isMobile: true, hasTouch: true })
        const tab = await context.newPage()
        await tab.addInitScript(() => {
          window.dataLayer = window.dataLayer || []
          window.gtag = function gtag(...args: unknown[]) {
            window.dataLayer?.push(args)
          }
        })
        const response = await tab.goto(`/${slug}?gclid=test_gclid_123&utm_source=google`)
        expect(response?.status()).toBe(200)
        await expect(tab).toHaveTitle(landingMeta[slug].title)
        await expect(tab.locator('h1')).toHaveCount(1)

        const hero = tab.locator('.landing-hero-redesign')
        await expect(hero).toBeVisible()
        await expect(hero.locator('form, input, textarea, select, .callback-card, [data-callback-form]')).toHaveCount(0)
        await expect(hero.locator('.landing-hero-bullets li')).not.toHaveCount(0)
        expect(await hero.locator('.landing-hero-bullets li').count()).toBeLessThanOrEqual(4)
        await expect(hero.locator('.landing-subhead')).toHaveCount(1)

        // The whole hero, with the header above it, fits one 390x844 screen.
        const heroBox = await hero.boundingBox()
        expect(heroBox).not.toBeNull()
        expect(heroBox!.y + heroBox!.height, 'hero bottom is inside the first screen').toBeLessThanOrEqual(PHONE.height)
        const primary = hero.locator('[data-cta-location="hero"]')
        const call = hero.locator('.landing-phone')
        await expect(primary).toHaveText(label)
        for (const button of [primary, call]) {
          const box = await button.boundingBox()
          expect(box).not.toBeNull()
          expect(box!.y + box!.height, 'button is above the fold').toBeLessThanOrEqual(PHONE.height)
        }
        expect(await tab.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

        // The main-site menu is behind the phone menu button.
        await expect(tab.locator('.site-header-minimal')).toHaveCount(0)
        await tab.getByRole('button', { name: 'Open menu' }).click()
        const mobileNav = tab.getByRole('navigation', { name: 'Mobile navigation' })
        for (const item of MENU_ITEMS) {
          await expect(mobileNav.getByText(item, { exact: true }).first(), item).toBeVisible()
        }
        await tab.getByRole('button', { name: 'Close menu' }).click()

        // The primary button opens its destination and logs the click.
        await primary.click()
        await expect(tab).toHaveURL(new RegExp(`${path}\\?`))
        expect(tab.url()).toContain('gclid=test_gclid_123')
        const events = await gtagEvents(tab)
        expect(
          events.some(
            (event) =>
              event.name === 'cta_click' &&
              event.params.cta_location === 'hero' &&
              event.params.cta_label === label &&
              event.params.cta_destination === path,
          ),
        ).toBe(true)
        await context.close()
      })

      test('desktop: 200, no form, the site menu, and the call button', async ({ browser }) => {
        const context = await browser.newContext({ viewport: DESKTOP })
        const tab = await context.newPage()
        const response = await tab.goto(`/${slug}`)
        expect(response?.status()).toBe(200)

        const hero = tab.locator('.landing-hero-redesign')
        await expect(hero.locator('form, input, textarea, select, .callback-card, [data-callback-form]')).toHaveCount(0)
        const nav = tab.getByRole('navigation', { name: 'Main navigation' })
        await expect(nav).toBeVisible()
        for (const item of ['How it works', 'Services', 'Treatments', 'About']) {
          await expect(nav.getByRole('button', { name: item, exact: true })).toBeVisible()
        }
        await nav.getByRole('button', { name: 'About', exact: true }).hover()
        for (const item of ['Blog', 'FAQs']) {
          await expect(nav.getByRole('button', { name: item, exact: true })).toBeVisible()
        }
        await expect(hero.locator('[data-cta-location="hero"]')).toHaveText(label)
        await expect(hero.locator('.landing-phone')).toHaveAttribute('href', /^tel:/)
        await context.close()
      })

      test('keeps its copy rules and the lower-page Typeform path', async ({ page: tab }) => {
        await tab.goto(`/${slug}`)
        const text = await tab.locator('.landing-page').innerText()
        expect(text).not.toMatch(DASHES)
        expect(text).not.toMatch(/leqembi|kisunla|lecanemab|donanemab/i)
        const form = tab.locator('.me-form-section')
        await expect(form).toHaveCount(1)
        await form.scrollIntoViewIfNeeded()
        await expect(form.locator('.me-form-widget[data-tf-live]')).toBeAttached()
        expect(JSON.stringify(landingPages[slug])).not.toMatch(DASHES)
      })
    })
  }

  test('the book-now pages say Book now and the evaluation pages say Get an answer now', () => {
    for (const slug of compactHeroSlugs) {
      expect(heroCtaLabel(landingPages[slug]), slug).toBe(bookNow.includes(slug) ? 'Book now' : 'Get an answer now')
    }
  })
})

test.describe('screenshots of the six older ads pages', () => {
  test.skip(!process.env.SCREENSHOT_DIR, 'Set SCREENSHOT_DIR to capture screenshots.')

  for (const slug of compactHeroSlugs) {
    test(`capture /${slug}`, async ({ browser }) => {
      const dir = process.env.SCREENSHOT_DIR as string
      mkdirSync(dir, { recursive: true })
      for (const [name, viewport, mobile] of [
        ['mobile', PHONE, true],
        ['desktop', DESKTOP, false],
      ] as const) {
        const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 })
        const tab = await context.newPage()
        await tab.goto(`/${slug}`)
        await tab.waitForLoadState('load')
        await tab.evaluate(() => document.fonts.ready)
        await tab.screenshot({ path: `${dir}/${slug}-${name}-first-screen.png` })
        await tab.screenshot({ path: `${dir}/${slug}-${name}-full-page.png`, fullPage: true })
        await context.close()
      }
    })
  }
})
