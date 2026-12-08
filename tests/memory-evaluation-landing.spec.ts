import { expect, test } from '@playwright/test'
import { servicePages } from '../src/services/servicePages'

/*
  /memory-evaluation has its own layout (src/landing/MemoryEvaluationLanding.tsx): the full site menu, a hero
  without a form, a signs carousel, the steps, fit, FAQ, and more care sections from the memory evaluation
  service page, and a "not sure" Typeform. The other landing pages keep the shared layout, and
  landing-pages.spec.ts covers them.
*/

const content = servicePages['memory-evaluation']
const page = '/memory-evaluation'

test.describe('on a desktop screen', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('shows the full site menu, and the header button starts the evaluation', async ({ page: p }) => {
    await p.goto(page)
    const nav = p.getByRole('navigation', { name: 'Main navigation' })
    await expect(nav.getByRole('button', { name: 'How it works' })).toBeVisible()
    await expect(nav.getByRole('button', { name: 'Services' })).toBeVisible()
    await expect(nav.getByRole('button', { name: 'Treatments' })).toBeVisible()

    const cta = p.locator('.header-cta')
    await expect(cta).toHaveText('Start evaluation')
    await cta.click()
    await expect(p).toHaveURL(/\/evaluation$/)
  })

  test('hero: headline, subhead, four points, two buttons, a booking link, and three trust pills', async ({ page: p }) => {
    await p.goto(`${page}?gclid=TEST_GCLID`)
    const hero = p.locator('.me-hero')
    await expect(hero.locator('h1')).toHaveText('Is it just aging, or something more?')
    await expect(hero.locator('.eyebrow')).toHaveCount(0)
    await expect(hero.locator('.hero-copy > p').first()).toHaveCSS('color', 'rgb(0, 0, 0)')
    await expect(hero.locator('form')).toHaveCount(0)
    await expect(hero).toContainText(
      "Occasional forgetfulness is a normal part of life, but ongoing or worsening memory changes are worth talking through with a specialist. If you're thinking about it, it's time to talk about it.",
    )
    await expect(hero.locator('.me-hero-points li')).toHaveText([
      'Free full evaluation by a cognitive specialist, no frills or obligations',
      'Our doctors and specialists are hand selected and top in the country for treating cognitive changes',
      'No insurance or referral needed',
      'Trusted by over 3,000 people just like you',
    ])

    const primary = hero.locator('[data-cta-location="hero"]')
    await expect(primary).toHaveText('Get an answer now')
    await expect(primary).toHaveAttribute('href', /^\/evaluation\?.*gclid=TEST_GCLID/)
    await expect(hero.locator('a[href^="tel:"]')).toContainText('Call (240) 376-5730')

    const book = hero.getByRole('link', { name: 'Or book a specialist now' })
    await expect(book).toHaveAttribute('href', /^\/get-started\?.*gclid=TEST_GCLID#book$/)

    const pills = hero.locator('.sp-assurance-list li')
    await expect(pills).toHaveText(['Board-certified clinicians', 'No surprise bills', 'Virtual care from your home'])
    await expect(pills.locator('svg')).toHaveCount(3)
  })

  test('hero: the picture sits on the right half, the buttons go where they say', async ({ page: p }) => {
    await p.goto(page)
    const box = await p.locator('.me-hero .hero-image').boundingBox()
    const viewport = p.viewportSize()!
    expect(box!.x).toBeGreaterThan(viewport.width * 0.3)

    await p.locator('.me-hero [data-cta-location="hero"]').click()
    await expect(p).toHaveURL(/\/evaluation$/)

    await p.goto(page)
    await p.locator('.me-hero').getByRole('link', { name: 'Or book a specialist now' }).click()
    await expect(p).toHaveURL(/\/get-started#book$/)
    await expect(p.locator('#book')).toBeVisible()
  })

  test('the ?h= ad headline does not change the headline', async ({ page: p }) => {
    await p.goto(`${page}?h=tested`)
    await expect(p.locator('h1')).toHaveText('Is it just aging, or something more?')
  })

  test('signs: four cards in view, and the row moves on its own and with the arrows', async ({ page: p }) => {
    await p.goto(page)
    await expect(p.getByRole('heading', { level: 2, name: 'What are signs of memory & thinking issues?' })).toBeVisible()
    await expect(p.locator('.me-signs-section')).toContainText('You may dismiss minor memory and thinking issues at first.')
    await expect(p.locator('.me-sign:not(.me-sign-repeat) .me-sign-title')).toHaveText([
      'Trouble finding the right words',
      'Occasional mistakes with managing finances or household bills',
      'Forgetting appointments for upcoming events',
      'Trouble recalling the day of the week or place',
      'Misplacing important items like keys or phone',
    ])

    const inView = () =>
      p.locator('.me-sign').evaluateAll((cards) => {
        const frame = document.querySelector('.me-signs-viewport')!.getBoundingClientRect()
        return cards.filter((card) => {
          const box = card.getBoundingClientRect()
          return box.left >= frame.left - 2 && box.right <= frame.right + 2
        }).length
      })
    expect(await inView()).toBe(4)

    const firstLeft = () => p.locator('.me-sign').first().evaluate((el) => el.getBoundingClientRect().left)
    const before = await firstLeft()
    await p.getByRole('button', { name: 'Next signs' }).click()
    await expect.poll(firstLeft).toBeLessThan(before - 100)
    await p.getByRole('button', { name: 'Previous signs' }).click()
    await expect.poll(firstLeft).toBeGreaterThan(before - 5)
  })

  test('shares the steps, fit, and more care sections with the service page, and the FAQ starts closed', async ({ page: p }) => {
    await p.goto(page)
    await expect(p.locator('#steps h2')).toHaveText(content.steps.title)
    await expect(p.locator('#steps')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await expect(p.locator('#steps h3')).toHaveText(content.steps.items.map((item) => item.title))
    await expect(p.locator('.sp-split h2')).toHaveText(content.fit.title)
    await expect(p.locator('.sp-fit-card li')).toHaveCount(content.fit.items.length)
    await expect(p.locator('.sp-more h2')).toHaveText('More care')
    expect(await p.locator('.sp-more-card').count()).toBeGreaterThan(0)

    const faq = p.locator('.me-faq')
    await expect(faq.locator('.eyebrow')).toHaveCount(0)
    await expect(faq.locator('button')).toHaveCount(content.faqs.length)
    await expect(faq.locator('button[aria-expanded="true"]')).toHaveCount(0)
    await faq.locator('button').first().click()
    await expect(faq.locator('button[aria-expanded="true"]')).toHaveCount(1)
    await expect(faq.locator('article.open p')).toContainText('Occasionally misplacing keys')
  })

  test('the "not sure" section has its heading, a phone link, and the Typeform', async ({ page: p }) => {
    await p.goto(page)
    const section = p.locator('.me-form-section')
    // The form loads when the section is about to scroll into view, not with the page.
    await expect(section.locator('[data-tf-live]')).toHaveCount(0)
    await section.scrollIntoViewIfNeeded()
    await expect(section.getByRole('heading', { level: 2 })).toHaveText('Not sure if this care is right for you?')
    await expect(section).toContainText('Call/text us at (240) 376-5730 or fill out the form below and we can reach out to you to help you find out.')
    await expect(section.locator('a[href^="tel:"]')).toHaveText('(240) 376-5730')
    // Typeform's own embed: the div it scans for, and its embed.js (it is not loaded in these tests, so no iframe).
    await expect(section.locator('[data-tf-live="01M64J1XGXT19BH7GGWPKJ243K"]')).toHaveCount(1)
    await expect(p.locator('script[src="//embed.typeform.com/next/embed.js"]')).toHaveCount(1)
  })
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('signs are small cards in rows of two, with no arrows and no overflow', async ({ page: p }) => {
    await p.goto(page)
    const cards = p.locator('.me-sign:not(.me-sign-repeat)')
    await expect(cards).toHaveCount(5)
    const lefts = await cards.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))
    expect(new Set(lefts).size).toBe(2)
    await expect(p.locator('.me-sign-repeat').first()).toBeHidden()
    await expect(p.locator('.me-signs-controls')).toBeHidden()
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })

  test('the mobile menu and the call bar are there', async ({ page: p }) => {
    await p.goto(page)
    await expect(p.getByRole('button', { name: 'Open menu' })).toBeVisible()
    await p.locator('#steps').scrollIntoViewIfNeeded()
    await expect(p.locator('[data-sticky-cta]')).toBeVisible()
  })
})
