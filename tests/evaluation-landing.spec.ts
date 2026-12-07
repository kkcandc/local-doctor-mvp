import { expect, test } from '@playwright/test'
import { evaluationFaqs, evaluationHero, evaluationLandingSlugs, notSureSection, signsSection } from '../src/landing/evaluationLandingContent'
import { servicePages } from '../src/services/servicePages'

/*
  The redesigned /dementia-evaluation and /alzheimers-evaluation pages: standard site header, a home
  style hero, a signs carousel, the Memory evaluation page's steps and fit sections, a collapsed FAQ,
  the Typeform "not sure?" section, and the dementia evaluation page's More care row.
*/

const MARYLAND_TEL = 'tel:+12403765730'
const DASHES = /[–—]/
const memory = servicePages['memory-evaluation']
const moreCareNames = ["Alzheimer's evaluation", 'Memory evaluation', "Alzheimer's blood test", 'Brain MRI', 'Visit with a neurologist doctor']

const viewports = [
  { name: 'desktop', size: { width: 1366, height: 900 } },
  { name: 'mobile', size: { width: 390, height: 844 } },
]

for (const slug of evaluationLandingSlugs) {
  for (const viewport of viewports) {
    test.describe(`/${slug} (${viewport.name})`, () => {
      test.use({ viewport: viewport.size })

      test.beforeEach(async ({ page }) => {
        await page.route('**/embed.typeform.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.__tfStub = true' }))
        await page.goto(`/${slug}`)
      })

      test('shows the standard site header with a Start evaluation button', async ({ page }) => {
        const header = page.locator('.site-header')
        await expect(header).not.toHaveClass(/site-header-minimal/)
        if (viewport.name === 'desktop') {
          const nav = header.locator('.desktop-nav')
          for (const label of ['How it works', 'Services', 'Treatments', 'About']) await expect(nav.getByRole('button', { name: label })).toBeVisible()
        } else {
          await expect(header.locator('.menu-button')).toBeVisible()
        }
        if (viewport.name === 'desktop') {
          const cta = header.locator('.header-cta')
          await expect(cta).toHaveText('Start evaluation')
          await cta.click()
        } else {
          await header.locator('.menu-button').click()
          const cta = page.locator('.mobile-nav').getByRole('button', { name: 'Start evaluation' })
          await expect(cta).toBeVisible()
          await cta.click()
        }
        await expect(page).toHaveURL(/\/evaluation$/)
      })

      test('hero has the new copy, bullets, CTAs, and pills, and no form or eyebrow', async ({ page }) => {
        const hero = page.locator('.el-hero')
        await expect(page.locator('h1')).toHaveCount(1)
        await expect(hero.locator('h1')).toHaveText('Is it just aging, or something more?')
        await expect(hero.locator('.el-subhead')).toHaveText(evaluationHero.subhead)
        await expect(hero.locator('.eyebrow')).toHaveCount(0)
        await expect(hero.locator('form, .callback-card')).toHaveCount(0)
        await expect(hero.locator('.el-bullets li')).toHaveText(evaluationHero.bullets)
        await expect(hero.locator('.el-pills li')).toHaveText(evaluationHero.pills)

        const primary = hero.locator('[data-cta-location="hero"]')
        await expect(primary).toHaveText('Get an answer now')
        await expect(primary).toHaveAttribute('href', '/evaluation')
        const phone = hero.locator('.el-phone')
        await expect(phone).toContainText('Call (240) 376-5730')
        await expect(phone).toHaveAttribute('href', MARYLAND_TEL)
        const book = hero.locator('[data-cta-location="hero_book"]')
        await expect(book).toHaveText('Or book a specialist now')
        await expect(book).toHaveAttribute('href', '/get-started#book')
      })

      test('hero buttons open the evaluation form and the booking calendar', async ({ page }) => {
        await page.locator('.el-hero [data-cta-location="hero"]').click()
        await expect(page).toHaveURL(/\/evaluation$/)
        await page.goBack()
        await expect(page.locator('.el-hero h1')).toBeVisible()
        await page.locator('.el-hero [data-cta-location="hero_book"]').click()
        await expect(page).toHaveURL(/\/get-started#book$/)
      })

      test('the pills are green outlined, and the photo sits right of the copy on a desktop', async ({ page }) => {
        const pill = page.locator('.el-pills li').first()
        const style = await pill.evaluate((el) => {
          const css = getComputedStyle(el)
          return { color: css.color, border: css.borderTopColor, width: css.borderTopWidth }
        })
        expect(style.color).toBe(style.border)
        expect(parseFloat(style.width)).toBeGreaterThan(0)
        if (viewport.name === 'desktop') {
          const image = await page.locator('.el-hero-image').boundingBox()
          const copy = await page.locator('.el-hero-copy').boundingBox()
          expect(image!.x).toBeGreaterThan(copy!.x + 100)
        }
      })

      test('signs: intro, five cards, four showing on a desktop and two per row on a phone', async ({ page }) => {
        const section = page.locator('.el-signs')
        await expect(section.locator('h2')).toHaveText('What are signs of memory & thinking issues?')
        await expect(section).toContainText(signsSection.intro)
        const real = section.locator('.el-sign:not([data-copy])')
        await expect(real).toHaveText(signsSection.cards.map((card) => card.text))

        const boxes = await real.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON()))
        const window = await section.locator('.el-carousel-window').boundingBox()
        if (viewport.name === 'desktop') {
          const inside = boxes.filter((box) => box.left >= window!.x - 2 && box.right <= window!.x + window!.width + 2)
          expect(inside).toHaveLength(4)
          await expect(section.getByRole('button', { name: 'Next signs' })).toBeVisible()
        } else {
          expect(boxes).toHaveLength(5)
          const rows = new Set(boxes.map((box) => Math.round(box.top)))
          expect(rows.size).toBe(3)
          expect(boxes[0].top).toBeCloseTo(boxes[1].top, 0)
          expect(boxes[2].top).toBeGreaterThan(boxes[0].bottom - 1)
          await expect(section.locator('.el-carousel-controls')).toBeHidden()
        }
      })

      test('what to expect and who it is for come from the memory evaluation page', async ({ page }) => {
        const steps = page.locator('#steps')
        await expect(steps.locator('h2')).toHaveText(memory.steps.title)
        await expect(steps.locator('.sp-steps li h3')).toHaveText(memory.steps.items.map((item) => item.title))
        const fit = page.locator('.sp-split')
        await expect(fit.locator('h2')).toHaveText(memory.fit.title)
        await expect(fit.locator('.sp-fit-card li')).toHaveText(memory.fit.items)
      })

      test('FAQ: shortened, collapsed, no FAQ label, and the right questions', async ({ page }) => {
        const faq = page.locator('.el-faq')
        await expect(faq.locator('.eyebrow')).toHaveCount(0)
        await expect(faq.locator('button')).toHaveText(evaluationFaqs[slug].map((entry) => entry.question))
        await expect(faq.locator('button[aria-expanded="true"]')).toHaveCount(0)
        await expect(faq.locator('article p')).toHaveCount(0)

        const treatment = faq.locator('button', { hasText: 'What treatment options' })
        await treatment.click()
        await expect(treatment).toHaveAttribute('aria-expanded', 'true')
        await expect(faq.getByRole('link', { name: 'Leqembi' })).toHaveAttribute('href', '/services/leqembi')
        await expect(faq.getByRole('link', { name: 'Kisunla' })).toHaveAttribute('href', '/services/kisunla')
      })

      test('not sure section has the phone line and loads Typeform only near the screen', async ({ page }) => {
        const requested: string[] = []
        page.on('request', (request) => {
          if (request.url().includes('embed.typeform.com')) requested.push(request.url())
        })
        await page.reload()
        await page.waitForLoadState('load')
        expect(requested).toEqual([])

        const section = page.locator('.el-not-sure')
        await expect(section.locator('h2')).toHaveText('Not sure if this care is right for you?')
        await expect(section.locator('.el-not-sure-copy')).toHaveText(
          `${notSureSection.beforePhone}(240) 376-5730${notSureSection.afterPhone}`,
        )
        await expect(section.locator('.el-not-sure-copy a')).toHaveAttribute('href', MARYLAND_TEL)
        await expect(section.locator(`[data-tf-live="${notSureSection.typeformId}"]`)).toHaveCount(1)

        await section.scrollIntoViewIfNeeded()
        await expect.poll(() => requested.length).toBeGreaterThan(0)
        expect(requested[0]).toBe('https://embed.typeform.com/next/embed.js')
      })

      test('More care row matches the dementia evaluation service page', async ({ page }) => {
        const more = page.locator('.sp-more')
        await expect(more.locator('.sp-more-name')).toHaveText(moreCareNames)
        await more.getByRole('link', { name: /Brain MRI/ }).click()
        await expect(page).toHaveURL(/\/services\/brain-mri$/)
      })

      test('has no removed sections, no dashes, and no horizontal overflow', async ({ page }) => {
        for (const selector of ['.landing-hero', '.landing-faq', '.landing-closing', '.landing-mid-cta', '.landing-facts', '.callback-card']) {
          await expect(page.locator(selector)).toHaveCount(0)
        }
        const text = await page.locator('main').innerText()
        expect(text).not.toMatch(DASHES)
        await page.evaluate(() => document.fonts.ready)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(overflow).toBeLessThanOrEqual(0)
      })
    })
  }
}

test('the carousel moves on its own on a desktop and the buttons step through the cards', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.route('**/embed.typeform.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto('/dementia-evaluation')
  const track = page.locator('.el-track')
  const index = () => track.evaluate((el) => el.style.getPropertyValue('--el-index'))
  const section = page.locator('.el-carousel')
  await section.scrollIntoViewIfNeeded()
  await page.mouse.move(0, 0)
  await expect.poll(index, { timeout: 9000 }).not.toBe('0')

  await section.hover()
  const before = await index()
  await page.getByRole('button', { name: 'Next signs' }).click()
  await expect.poll(index).not.toBe(before)
  await page.getByRole('button', { name: 'Previous signs' }).click()
  await expect.poll(index).toBe(before)
})

test('the carousel stays still for visitors who prefer reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.route('**/embed.typeform.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto('/alzheimers-evaluation')
  await page.locator('.el-carousel').scrollIntoViewIfNeeded()
  await page.waitForTimeout(6500)
  expect(await page.locator('.el-track').evaluate((el) => el.style.getPropertyValue('--el-index'))).toBe('0')
})

test('other landing pages keep the minimal header and the old layout', async ({ page }) => {
  for (const path of ['/memory-evaluation', '/alzheimers-second-opinion']) {
    await page.goto(path)
    await expect(page.locator('.site-header-minimal')).toHaveCount(1)
    await expect(page.locator('.landing-hero')).toHaveCount(1)
    await expect(page.locator('.el-hero')).toHaveCount(0)
  }
})

const clickQuery = '?gclid=TEST123&gbraid=GB1&wbraid=WB1&utm_source=google&utm_medium=cpc&utm_campaign=test&utm_id=id9&email=jane@example.com&phone=2403765730'

for (const slug of evaluationLandingSlugs) {
  test(`/${slug} links keep allow-listed ad params, drop contact details, and ignore ?h=`, async ({ page }) => {
    await page.goto(`/${slug}${clickQuery}&h=tested`)
    await expect(page.locator('h1')).toHaveText('Is it just aging, or something more?')
    const links = await page.locator('.el-hero [data-cta-location]').evaluateAll((nodes) =>
      nodes.map((node) => ({ href: node.getAttribute('href') ?? '', location: node.getAttribute('data-cta-location') ?? '' })),
    )
    expect(links.map((link) => link.location)).toEqual(['hero', 'hero_book'])
    for (const link of links) {
      const url = new URL(link.href, 'https://trylocaldoctor.com')
      expect(url.pathname).toBe(link.location === 'hero' ? '/evaluation' : '/get-started')
      if (link.location === 'hero_book') expect(url.hash).toBe('#book')
      for (const [key, value] of [['gclid', 'TEST123'], ['gbraid', 'GB1'], ['wbraid', 'WB1'], ['utm_source', 'google'], ['utm_campaign', 'test'], ['utm_id', 'id9']]) {
        expect(url.searchParams.get(key)).toBe(value)
      }
      expect(url.searchParams.get('email')).toBeNull()
      expect(link.href).not.toContain('jane')
      expect(link.href).not.toContain('2403765730')
    }
  })

  test(`/${slug} uses the Virginia number for Virginia ads`, async ({ page }) => {
    await page.goto(`/${slug}?utm_campaign=24533466183`)
    await expect(page.locator('.el-phone')).toHaveAttribute('href', 'tel:+15716095338')
    await expect(page.locator('.header-phone')).toHaveAttribute('href', 'tel:+15716095338')
  })
}

test('hero and header buttons each send one GA4 cta_click with their own location', async ({ page }) => {
  await page.addInitScript(() => {
    window.dataLayer = window.dataLayer || []
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args)
    }
  })
  const clicks = () =>
    page.evaluate(() =>
      (window.dataLayer ?? [])
        .map((item) => Array.from(item as ArrayLike<unknown>))
        .filter((item) => item[0] === 'event' && item[1] === 'cta_click')
        .map((item) => item[2] as Record<string, string>),
    )

  await page.setViewportSize({ width: 1366, height: 900 })
  await page.goto('/dementia-evaluation')
  await page.locator('.el-hero [data-cta-location="hero"]').click()
  await expect(page).toHaveURL(/\/evaluation$/)
  const hero = (await clicks()).filter((entry) => entry.cta_location === 'hero')
  expect(hero).toHaveLength(1)
  expect(hero[0]).toMatchObject({ cta_label: 'Get an answer now', cta_destination: '/evaluation', page_path: '/dementia-evaluation' })

  await page.goto('/alzheimers-evaluation')
  await page.locator('.header-cta').click()
  const header = (await clicks()).filter((entry) => entry.cta_location === 'header')
  expect(header).toHaveLength(1)
  expect(header[0]).toMatchObject({ cta_label: 'Start evaluation', cta_destination: '/evaluation', page_path: '/alzheimers-evaluation' })

  await page.goto('/dementia-evaluation')
  await page.locator('.el-hero [data-cta-location="hero_book"]').click()
  await expect(page).toHaveURL(/\/get-started#book$/)
  const book = (await clicks()).filter((entry) => entry.cta_location === 'hero_book')
  expect(book).toHaveLength(1)
  expect(book[0]).toMatchObject({ cta_label: 'Or book a specialist now', cta_destination: '/get-started' })
})

test.describe('mobile sticky bar', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  for (const slug of evaluationLandingSlugs) {
    test(`/${slug} shows Call and Start once the hero buttons scroll away, and hides near the form and footer`, async ({ page }) => {
      await page.route('**/embed.typeform.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
      await page.goto(`/${slug}`)
      const sticky = page.locator('[data-sticky-cta]')
      await expect(sticky).toHaveCount(0)

      await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }))
      await expect(sticky).toBeVisible()
      await expect(sticky.locator('[data-sticky-call]')).toHaveAttribute('href', MARYLAND_TEL)
      const start = sticky.locator('[data-sticky-book]')
      await expect(start).toHaveText('Start')
      await expect(start).toHaveAttribute('data-cta-label', 'Get an answer now')
      await expect(start).toHaveAttribute('href', '/evaluation')

      await page.locator('.el-not-sure').scrollIntoViewIfNeeded()
      await expect(sticky).toHaveCount(0)

      await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }))
      await expect(start).toBeVisible()
      await start.click()
      await expect(page).toHaveURL(/\/evaluation$/)
    })
  }
})
