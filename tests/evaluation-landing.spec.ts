import { expect, test } from '@playwright/test'
import { evaluationFaqs, topicEvaluationNames, topicNotSureCopy, type TopicEvaluationSlug } from '../src/landing/evaluationLandingContent'
import { servicePages } from '../src/services/servicePages'

/*
  /dementia-evaluation and /alzheimers-evaluation use the same layout as /memory-evaluation
  (src/landing/MemoryEvaluationLanding.tsx, covered in memory-evaluation-landing.spec.ts). These tests cover
  what is specific to them: their FAQ, the dementia evaluation page's More care row, the "not sure" line,
  and that the shared hero, carousel, steps, and fit sections show up on each.
*/

const slugs: TopicEvaluationSlug[] = ['dementia-evaluation', 'alzheimers-evaluation']
const memory = servicePages['memory-evaluation']
const MARYLAND_TEL = 'tel:+12403765730'
const DASHES = /[–—]/
const moreCareNames = ["Alzheimer's evaluation", 'Memory evaluation', "Alzheimer's blood test", 'Brain MRI', 'Visit with a neurologist doctor']
const clickQuery = '?gclid=TEST123&gbraid=GB1&wbraid=WB1&utm_source=google&utm_medium=cpc&utm_campaign=test&utm_id=id9&email=jane@example.com&phone=2403765730'

for (const slug of slugs) {
  test.describe(`/${slug} on a desktop screen`, () => {
    test.use({ viewport: { width: 1366, height: 900 } })

    test('shows the full site menu and a Start evaluation header button', async ({ page }) => {
      await page.goto(`/${slug}`)
      await expect(page.locator('.site-header')).not.toHaveClass(/site-header-minimal/)
      const nav = page.getByRole('navigation', { name: 'Main navigation' })
      for (const label of ['How it works', 'Services', 'Treatments', 'About']) await expect(nav.getByRole('button', { name: label })).toBeVisible()
      const cta = page.locator('.header-cta')
      await expect(cta).toHaveText('Start evaluation')
      await cta.click()
      await expect(page).toHaveURL(/\/evaluation$/)
    })

    test('hero: new copy, four points, buttons, booking link, and trust pills, with no form', async ({ page }) => {
      await page.goto(`/${slug}`)
      const hero = page.locator('.me-hero')
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(hero.locator('h1')).toHaveText('Is it just aging, or something more?')
      await expect(hero.locator('.eyebrow')).toHaveCount(0)
      await expect(hero.locator('form, .callback-card')).toHaveCount(0)
      await expect(hero.locator('.me-hero-points li')).toHaveCount(4)
      await expect(hero.locator('[data-cta-location="hero"]')).toHaveText('Get an answer now')
      await expect(hero.locator('[data-cta-location="hero"]')).toHaveAttribute('href', '/evaluation')
      await expect(hero.locator('a[href^="tel:"]')).toHaveAttribute('href', MARYLAND_TEL)
      await expect(hero.getByRole('link', { name: 'Or book a specialist now' })).toHaveAttribute('href', '/get-started#book')
      await expect(hero.locator('.sp-assurance-list li')).toHaveText(['Board-certified clinicians', 'No surprise bills', 'Virtual care from your home'])
      const image = await page.locator('.me-hero .hero-image').boundingBox()
      expect(image!.x).toBeGreaterThan(1366 * 0.3)
    })

    test('signs carousel, steps, and fit are the shared ones', async ({ page }) => {
      await page.goto(`/${slug}`)
      await expect(page.locator('.me-signs-section h2')).toHaveText('What are signs of memory & thinking issues?')
      await expect(page.locator('.me-sign:not(.me-sign-repeat)')).toHaveCount(5)
      // The two section headers name this page's evaluation instead of "memory evaluation".
      const rename = (title: string) => title.replace(/memory evaluation/gi, topicEvaluationNames[slug])
      await expect(page.locator('#steps h2')).toHaveText(rename(memory.steps.title))
      await expect(page.locator('#steps h3')).toHaveText(memory.steps.items.map((item) => item.title))
      await expect(page.locator('.sp-split h2')).toHaveText(rename(memory.fit.title))
      await expect(page.locator('.sp-fit-card li')).toHaveText(memory.fit.items)
    })

    test('FAQ: this page\'s questions, all closed, no FAQ label, and Leqembi and Kisunla link out', async ({ page }) => {
      await page.goto(`/${slug}`)
      const faq = page.locator('.me-faq')
      await expect(faq.locator('.eyebrow')).toHaveCount(0)
      await expect(faq.locator('button')).toHaveText(evaluationFaqs[slug].map((entry) => entry.question))
      await expect(faq.locator('button[aria-expanded="true"]')).toHaveCount(0)
      await expect(faq.locator('article p')).toHaveCount(0)

      await faq.locator('button', { hasText: 'What treatment options' }).click()
      await expect(faq.getByRole('link', { name: 'Leqembi' })).toHaveAttribute('href', '/services/leqembi')
      await expect(faq.getByRole('link', { name: 'Kisunla' })).toHaveAttribute('href', '/services/kisunla')
    })

    test('"not sure" section has this page\'s line and the Typeform, and More care is the dementia page\'s row', async ({ page }) => {
      await page.goto(`/${slug}`)
      const section = page.locator('.me-form-section')
      await section.scrollIntoViewIfNeeded()
      await expect(section.getByRole('heading', { level: 2 })).toHaveText('Not sure if this care is right for you?')
      await expect(section).toContainText(`${topicNotSureCopy.beforePhone}(240) 376-5730${topicNotSureCopy.afterPhone}`)
      await expect(section.locator('a[href^="tel:"]')).toHaveAttribute('href', MARYLAND_TEL)
      await expect(section.locator('[data-tf-live="01M9HKRXEMPD5KNSDPED990FQY"]')).toHaveCount(1)
      await expect(page.locator('.sp-more .sp-more-name')).toHaveText(moreCareNames)
    })

    test('has none of the old sections, no dashes, and no horizontal overflow', async ({ page }) => {
      await page.goto(`/${slug}`)
      for (const selector of ['.landing-hero', '.landing-faq', '.landing-closing', '.landing-mid-cta', '.landing-facts', '.callback-card']) {
        await expect(page.locator(selector)).toHaveCount(0)
      }
      expect(await page.locator('main').innerText()).not.toMatch(DASHES)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    })

    test('links keep allow-listed ad params and drop contact details, and ?h= does not change the headline', async ({ page }) => {
      await page.goto(`/${slug}${clickQuery}&h=tested`)
      await expect(page.locator('h1')).toHaveText('Is it just aging, or something more?')
      const links = await page.locator('.me-hero [data-cta-location]').evaluateAll((nodes) =>
        nodes.map((node) => ({ href: node.getAttribute('href') ?? '', location: node.getAttribute('data-cta-location') ?? '' })),
      )
      expect(links.map((link) => link.location)).toEqual(['hero', 'hero_book'])
      for (const link of links) {
        const url = new URL(link.href, 'https://trylocaldoctor.com')
        expect(url.pathname).toBe(link.location === 'hero' ? '/evaluation' : '/get-started')
        for (const [key, value] of [['gclid', 'TEST123'], ['gbraid', 'GB1'], ['wbraid', 'WB1'], ['utm_source', 'google'], ['utm_campaign', 'test'], ['utm_id', 'id9']]) {
          expect(url.searchParams.get(key)).toBe(value)
        }
        expect(link.href).not.toContain('jane')
        expect(link.href).not.toContain('2403765730')
      }
    })

    test('uses the Virginia number for Virginia ads', async ({ page }) => {
      await page.goto(`/${slug}?utm_campaign=24533466183`)
      await expect(page.locator('.me-hero a[href^="tel:"]')).toHaveAttribute('href', 'tel:+15716095338')
      await expect(page.locator('.header-phone')).toHaveAttribute('href', 'tel:+15716095338')
    })
  })

  test.describe(`/${slug} on a phone`, () => {
    test.use({ viewport: { width: 375, height: 812 } })

    test('signs are two to a row, the menu and call bar are there, and nothing overflows', async ({ page }) => {
      await page.goto(`/${slug}`)
      await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
      const lefts = await page.locator('.me-sign:not(.me-sign-repeat)').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))
      expect(new Set(lefts).size).toBe(2)
      await page.locator('#steps').scrollIntoViewIfNeeded()
      await expect(page.locator('[data-sticky-cta]')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    })
  })
}

test('the older ads pages use the main-site layout, not the evaluation layout', async ({ page }) => {
  for (const path of ['/dementia-test-online', '/alzheimers-second-opinion']) {
    await page.goto(path)
    await expect(page.locator('.site-header-minimal')).toHaveCount(0)
    await expect(page.locator('.landing-hero-redesign')).toHaveCount(1)
    await expect(page.locator('.landing-hero')).toHaveCount(0)
    await expect(page.locator('.memory-eval')).toHaveCount(0)
  }
})
