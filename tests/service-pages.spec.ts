import { expect, test, type Page } from '@playwright/test'
import { DEFAULT_GA_MEASUREMENT_ID } from '../src/analytics/googleAnalyticsConfig'
import { publicPhone } from '../src/compliancePages'
import { landingSlugs } from '../src/landing/landingMeta'
import { publicSitemapPaths } from '../src/siteMap'
import { serviceBySlug } from '../src/services/servicesData'
import { availabilityLine, bookingHash, eligibilityFormId, priceNote, servicePageSlugs, servicePages, type ServicePageSlug } from '../src/services/servicePages'
import { stubTypeformEmbed, typeformScriptSrc } from './typeformStub'

/*
  The twelve individual service pages (/services/<slug>): six visits, three tests, two treatments,
  and Memory evaluation. They share one layout, so most checks run once per page. The drug pages must
  also agree with /treatments, which is checked against the live comparison table rather than a copy
  of its numbers. The test pages carry an "At a glance" table of their own.
*/

const gaId = DEFAULT_GA_MEASUREMENT_ID
const query = '?gclid=TEST_GCLID&utm_source=google&email=jane@example.com'
const drugSlugs: ServicePageSlug[] = ['leqembi', 'kisunla']
const testSlugs: ServicePageSlug[] = ['alzheimers-blood-test', 'alzheimers-genetic-testing', 'brain-mri']

type Entry = { name: string; params: Record<string, unknown> }

async function events(page: Page): Promise<Entry[]> {
  return page.evaluate(() => {
    const layer = (window as { dataLayer?: unknown[] }).dataLayer ?? []
    return layer
      .map((item) => (item && typeof item === 'object' && 'length' in item ? Array.from(item as ArrayLike<unknown>) : null))
      .filter((item): item is unknown[] => Array.isArray(item) && item[0] === 'event')
      .map((item) => ({ name: item[1] as string, params: (item[2] ?? {}) as Record<string, unknown> }))
  })
}

const ga = (list: Entry[], name: string) => list.filter((entry) => entry.name === name && entry.params.send_to === gaId)

const root = (slug: ServicePageSlug) => `.service-page[data-service="${slug}"]`

// No test calls Typeform: its embed script is swapped for a stand-in (see typeformStub.ts).
test.beforeEach(async ({ page }) => {
  await stubTypeformEmbed(page)
})

test.describe('on a desktop screen', () => {
  for (const slug of servicePageSlugs) {
    const content = servicePages[slug]
    const service = serviceBySlug(slug)

    test.describe(`/services/${slug}`, () => {
      test('renders its H1, title, canonical, and the same picture and price as its Services card', async ({ page }) => {
        await page.goto('/services')
        const card = page.locator('.services-card').filter({ hasText: service.name })
        const cardImage = await card.locator('img').getAttribute('src')
        const cardPrice = await card.locator('.services-card-price strong').textContent()

        await page.goto(`/services/${slug}`)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(content.title)
        await expect(page).toHaveTitle(content.meta.title)
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', content.meta.description)
        // A page whose search a landing page owns is noindex and has no canonical (see the test below).
        if (!content.meta.noindex) {
          await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://trylocaldoctor.com/services/${slug}`)
        }

        const hero = page.locator(`${root(slug)} .sp-media img`)
        expect(await hero.getAttribute('src')).toBe(cardImage)
        await expect(hero).toHaveJSProperty('complete', true)
        expect(await hero.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
        await expect(page.locator(`${root(slug)} .sp-price`)).toContainText(`${cardPrice} ${priceNote}`.replace(/^f/, 'F'))
        await expect(page.locator(`${root(slug)} .sp-availability`)).toHaveText(availabilityLine)
        // The hero no longer has a region line.
        await expect(page.locator(`${root(slug)} .sp-region`)).toHaveCount(0)
        await expect(page.locator(`${root(slug)} .sp-hero`)).not.toContainText('Video visits for patients located in Maryland')
      })

      test('keeps Services highlighted in the header and links back to all services', async ({ page }) => {
        await page.goto(`/services/${slug}${query}`)
        await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Services' })).toHaveClass(/active/)
        await page.getByRole('link', { name: 'All services' }).click()
        await expect(page).toHaveURL(/\/services\?.*gclid=TEST_GCLID/)
        expect(page.url()).not.toContain('jane')
        await expect(page.getByRole('heading', { level: 1, name: 'Find the care you need' })).toBeVisible()
      })

      test('every booking button opens /get-started with the ad params and logs its own location', async ({ page }) => {
        const buttons = [
          { location: 'service_hero', label: 'Book now' },
          { location: 'service_band', label: 'Book a visit' },
          { location: 'service_help', label: 'Get started' },
        ]
        for (const { location, label } of buttons) {
          await page.goto(`/services/${slug}${query}`)
          const button = page.locator(`${root(slug)} [data-cta-location="${location}"]`)
          await expect(button).toHaveText(label)
          const href = (await button.getAttribute('href')) ?? ''
          // Every booking button goes to the calendar section of /get-started (the shared bookingHash).
          const hash = bookingHash ? `#${bookingHash}` : ''
          expect(new URL(href, 'https://trylocaldoctor.com').pathname).toBe('/get-started')
          expect(new URL(href, 'https://trylocaldoctor.com').hash).toBe(hash)
          expect(href).toContain('gclid=TEST_GCLID')
          expect(href).not.toContain('jane')

          await button.click()
          await expect(page).toHaveURL(/\/get-started\?.*gclid=TEST_GCLID/)
          expect(new URL(page.url()).hash).toBe(hash)
          expect(page.url()).not.toContain('jane')
          const click = ga(await events(page), 'cta_click')
          expect(click, location).toHaveLength(1)
          expect(click[0].params).toMatchObject({
            cta_label: label,
            cta_location: location,
            cta_destination: '/get-started',
            page_path: `/services/${slug}`,
          })
        }
      })

      test('the hero sits right under the header with the back link and category on one line, and sections have half the usual padding', async ({ page }) => {
        await page.goto(`/services/${slug}`)
        const header = (await page.locator('header.site-header').boundingBox())!
        const hero = (await page.locator(`${root(slug)} .sp-hero`).boundingBox())!
        const back = (await page.locator(`${root(slug)} .sp-back`).boundingBox())!
        const category = (await page.locator(`${root(slug)} .sp-eyebrow`).boundingBox())!
        const heading = (await page.locator(`${root(slug)} h1`).boundingBox())!
        const image = (await page.locator(`${root(slug)} .sp-media`).boundingBox())!

        // Flush under the header: no gap above the top row.
        expect(Math.abs(hero.y - (header.y + header.height))).toBeLessThanOrEqual(1)
        expect(Math.abs(back.y - (hero.y + 8))).toBeLessThanOrEqual(1)
        await expect(page.locator(`${root(slug)} .sp-hero`)).toHaveCSS('padding-top', '8px')
        // One line: the link and the category are centered on the same height, link first.
        expect(Math.abs(back.y + back.height / 2 - (category.y + category.height / 2))).toBeLessThanOrEqual(2)
        expect(back.x).toBeLessThan(category.x)
        // On a wide screen the link sits over the image and the category over the heading.
        expect(Math.abs(back.x - image.x)).toBeLessThanOrEqual(1)
        expect(Math.abs(category.x - heading.x)).toBeLessThanOrEqual(1)
        expect(heading.y).toBeGreaterThan(category.y + category.height)
        expect(image.y).toBeGreaterThan(back.y + back.height)

        // Every section under the hero has half the shared section padding above and below (20% more for steps and fit).
        const { full, sections } = await page.evaluate((selector) => {
          const probe = document.createElement('div')
          probe.style.cssText = 'position:absolute;visibility:hidden;padding-top:var(--section-pad)'
          document.body.append(probe)
          const full = parseFloat(getComputedStyle(probe).paddingTop)
          probe.remove()
          const sections = Array.from(document.querySelectorAll(selector)).map((node) => {
            const style = getComputedStyle(node)
            return { top: parseFloat(style.paddingTop), bottom: parseFloat(style.paddingBottom), more: (node as HTMLElement).id === 'steps' || node.classList.contains('sp-fit') }
          })
          return { full, sections }
        }, `${root(slug)} .section`)
        expect(sections.length).toBeGreaterThanOrEqual(6)
        for (const { top, bottom, more } of sections) {
          // "What to expect" and "Who it is for" have 20% more than the half the others have.
          const expected = (full / 2) * (more ? 1.2 : 1)
          expect(Math.abs(top - expected)).toBeLessThanOrEqual(1)
          expect(Math.abs(bottom - expected)).toBeLessThanOrEqual(1)
        }
      })

      test('has no options or care team section, and no booking buttons beyond hero, band, and help', async ({ page }) => {
        await page.goto(`/services/${slug}`)
        const text = await page.locator(root(slug)).innerText()
        expect(text).not.toMatch(/visit options|test options|getting started|your care team|choose how you start/i)
        await expect(page.locator(`${root(slug)} .sp-option, ${root(slug)} .sp-trust, ${root(slug)} .sp-care-team`)).toHaveCount(0)
        const locations = await page.locator(`${root(slug)} > section [data-cta-location]`).evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-cta-location')))
        expect(locations).toEqual(['service_hero', 'service_band', 'service_help'])
        // A treatment page keeps its honest card right under the hero; the others have none.
        const honest = page.getByRole('heading', { name: 'What to expect, honestly' })
        await expect(honest).toHaveCount(drugSlugs.includes(slug) ? 1 : 0)
      })

      test('the help card also offers the clinic phone number', async ({ page }) => {
        await page.goto(`/services/${slug}`)
        await expect(page.locator(`${root(slug)} .sp-help`).getByRole('link', { name: `Call ${publicPhone}` })).toHaveAttribute('href', 'tel:+12403765730')
      })

      test('the FAQ comes before the "Not sure" section, and the green trust pills end the hero', async ({ page }) => {
        await page.goto(`/services/${slug}`)
        const order = await page.evaluate((selector) => {
          const after = (first: string, second: string) =>
            Boolean(document.querySelector(`${selector} ${first}`)!.compareDocumentPosition(document.querySelector(`${selector} ${second}`)!) & Node.DOCUMENT_POSITION_FOLLOWING)
          return { faqBeforeHelp: after('.sp-faq', '.sp-help'), helpBeforeMore: after('.sp-help', '.sp-more') }
        }, root(slug))
        expect(order).toEqual({ faqBeforeHelp: true, helpBeforeMore: true })

        // The pills sit inside the hero, below its photo-and-copy grid, and nowhere else on the page.
        await expect(page.locator(`${root(slug)} .sp-assurance`)).toHaveCount(1)
        await expect(page.locator(`${root(slug)} .sp-hero .sp-assurance`)).toHaveCount(1)
        const hero = (await page.locator(`${root(slug)} .sp-hero`).boundingBox())!
        const grid = (await page.locator(`${root(slug)} .sp-hero-grid`).boundingBox())!
        const banner = (await page.locator(`${root(slug)} .sp-assurance`).boundingBox())!
        expect(banner.y).toBeGreaterThanOrEqual(grid.y + grid.height)
        expect(banner.y + banner.height).toBeLessThanOrEqual(hero.y + hero.height)
        // Directly after the hero comes the next section (steps or the honest card), not a banner.
        await expect(page.locator(`${root(slug)} > section`).first()).toHaveClass(/sp-hero/)
        await expect(page.locator(`${root(slug)} > section`).last()).not.toHaveClass(/sp-assurance/)

        const pills = page.locator(`${root(slug)} .sp-assurance li`)
        await expect(pills).toHaveText(['Low, transparent cost', 'Board certified clinicians', 'No hidden fees', 'Care from your home'])
        for (const pill of await pills.all()) {
          await expect(pill).toHaveCSS('background-color', 'rgb(22, 101, 52)')
          await expect(pill).toHaveCSS('color', 'rgb(255, 255, 255)')
          await expect(pill.locator('svg')).toHaveCount(1)
          await expect(pill.locator('svg')).toHaveCSS('color', 'rgb(255, 255, 255)')
        }
      })

      test('the FAQ opens one answer at a time', async ({ page }) => {
        await page.goto(`/services/${slug}`)
        const questions = page.locator(`${root(slug)} .faq-accordion button`)
        await expect(questions).toHaveCount(content.faqs.length)
        await expect(questions.first()).toHaveAttribute('aria-expanded', 'true')
        await questions.nth(1).click()
        await expect(questions.nth(1)).toHaveAttribute('aria-expanded', 'true')
        await expect(questions.first()).toHaveAttribute('aria-expanded', 'false')
        await expect(page.locator(`${root(slug)} .faq-accordion article p`)).toHaveCount(1)
        await questions.nth(1).click()
        await expect(page.locator(`${root(slug)} .faq-accordion article p`)).toHaveCount(0)
      })

      test('has no dashes, sample reviews, or placeholder people', async ({ page }) => {
        await page.goto(`/services/${slug}`)
        const text = await page.locator('main').innerText()
        expect(text).not.toMatch(/[–—]/)
        expect(text).not.toMatch(/sample review|replace with verified|clinician name|patient stories/i)
        // The mockups quoted a slowing percentage; only the ARIA rates from /treatments are allowed.
        expect(text).not.toMatch(/\d+\s*%\s*(slowing|slower|reduction)/i)
        // The site makes no claims about attention disorders or their medicines.
        expect(text).not.toMatch(/adhd|attention deficit|stimulant/i)
      })

      test('the More care row links to a page when one exists and to /get-started otherwise', async ({ page }) => {
        await page.goto(`/services/${slug}${query}`)
        // Each name has to match a card in servicesData.ts (a name that does not is dropped, so the
        // count below would come up short), and a page never lists itself.
        expect(content.moreCare).not.toContain(service.name)
        expect(content.moreCare.length).toBeGreaterThanOrEqual(3)
        const cards = page.locator(`${root(slug)} .sp-more-card`)
        await expect(cards).toHaveCount(content.moreCare.length)
        for (const card of await cards.all()) {
          const name = (await card.locator('.sp-more-name').textContent()) ?? ''
          const href = (await card.getAttribute('href')) ?? ''
          const pathname = new URL(href, 'https://trylocaldoctor.com').pathname
          const sibling = servicePageSlugs.find((other) => other !== slug && serviceNameFor(other) === name)
          expect(pathname, name).toBe(sibling ? `/services/${sibling}` : '/get-started')
          expect(href).toContain('gclid=TEST_GCLID')
        }
      })
    })
  }

  // Every page's buttons carry the same hash (checked per page above); this follows one all the way.
  test('Book now opens the calendar section of /get-started and scrolls to it', async ({ page }) => {
    await page.goto(`/services/memory-evaluation${query}`)
    await page.locator('.service-page [data-cta-location="service_hero"]').click()
    await expect(page).toHaveURL(/\/get-started\?.*gclid=TEST_GCLID.*#book$/)
    expect(page.url()).not.toContain('jane')
    // The page scrolls (smoothly) to the section. In the live site it settles just under the sticky
    // header; here the calendar widget is blocked, so the page is short and stops a little lower. Either
    // way the section ends up in the top part of the screen, where opening /get-started plain leaves it
    // below the first screen (about 680px down).
    await expect.poll(() => page.locator('#book').evaluate((section) => Math.round(section.getBoundingClientRect().top))).toBeLessThan(300)
    await expect(page.locator('#book')).toBeInViewport()
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    // It is still counted as a booking click on /get-started.
    expect(ga(await events(page), 'cta_click')[0].params).toMatchObject({ cta_location: 'service_hero', cta_destination: '/get-started' })
  })

  test('the Memory evaluation FAQ links to the Leqembi page', async ({ page }) => {
    await page.goto('/services/memory-evaluation')
    await page.locator('.service-page .faq-accordion button').nth(4).click()
    await page.locator('.faq-accordion').getByRole('link', { name: 'Leqembi' }).click()
    await expect(page).toHaveURL(/\/services\/leqembi$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Leqembi' })).toBeVisible()
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('the Leqembi and Kisunla pages link to each other', async ({ page }) => {
    await page.goto('/services/leqembi')
    await page.getByRole('link', { name: 'Compare with Kisunla' }).click()
    await expect(page).toHaveURL(/\/services\/kisunla$/)
    await expect(page).toHaveTitle(servicePages.kisunla.meta.title)
    await page.getByRole('link', { name: 'Compare with Leqembi' }).click()
    await expect(page).toHaveURL(/\/services\/leqembi$/)
  })

  test('moving to another service page inside the app fills its Typeform too, without loading the script again', async ({ page }) => {
    await page.goto('/services/memory-evaluation')
    await page.locator('section.sp-help').scrollIntoViewIfNeeded()
    await expect(page.locator('section.sp-help').getByTestId('typeform-stand-in')).toBeVisible()
    expect(await page.evaluate(() => (window as { __tfLoads?: number }).__tfLoads)).toBe(1)

    // The script is already on the page, so the new page has to ask it to look again.
    await page.locator('.sp-more-card').first().click()
    await expect(page).toHaveURL(/\/services\/(?!memory-evaluation$)[a-z-]+$/)
    await page.locator('section.sp-help').scrollIntoViewIfNeeded()
    await expect(page.locator('section.sp-help').getByTestId('typeform-stand-in')).toBeVisible()
    expect(await page.evaluate(() => (window as { __tfLoads?: number }).__tfLoads)).toBeGreaterThanOrEqual(2)
    await expect(page.locator(`script[src="${typeformScriptSrc}"]`)).toHaveCount(1)
    await expect(page.locator('[data-tf-live]')).toHaveCount(1)
  })

  test('the Memory evaluation landing page keeps its own spacing and form, untouched by the service page changes', async ({ page }) => {
    await page.goto('/memory-evaluation')
    await expect(page.locator('.service-page[data-service]')).toHaveCount(0)
    await expect(page.locator('[data-tf-live]')).toHaveCount(0)
    const paddings = await page.evaluate(() => {
      const probe = document.createElement('div')
      probe.style.cssText = 'position:absolute;visibility:hidden;padding-top:var(--section-pad)'
      document.body.append(probe)
      const full = parseFloat(getComputedStyle(probe).paddingTop)
      probe.remove()
      const tops = Array.from(document.querySelectorAll('.service-page .section')).map((node) => parseFloat(getComputedStyle(node).paddingTop))
      return { full, tops }
    })
    // At least one of its sections still has the full, shared padding (none were halved).
    expect(paddings.tops.some((top) => Math.abs(top - paddings.full) <= 1)).toBe(true)
  })

  test('a visit page has no facts table or safety section', async ({ page }) => {
    for (const slug of servicePageSlugs.filter((other) => !drugSlugs.includes(other) && !testSlugs.includes(other))) {
      await page.goto(`/services/${slug}`)
      await expect(page.locator('.sp-facts'), slug).toHaveCount(0)
      await expect(page.getByRole('heading', { name: 'How we monitor for side effects' }), slug).toHaveCount(0)
    }
  })

  for (const slug of testSlugs) {
    test(`the ${slug} page has an "At a glance" table, and none of the drug-only links or safety section`, async ({ page }) => {
      const details = servicePages[slug].details!
      await page.goto(`/services/${slug}`)
      const rows = await page.locator('.sp-facts > div').evaluateAll((nodes) =>
        nodes.map((node) => ({ label: node.querySelector('dt')?.textContent ?? '', value: node.querySelector('dd')?.textContent ?? '' })),
      )
      expect(rows).toEqual(details.rows.map(([label, value]) => ({ label, value })))
      await expect(page.locator(`${root(slug)} .sp-links`)).toHaveCount(0)
      await expect(page.getByRole('link', { name: /Important Safety Information/ })).toHaveCount(0)
      await expect(page.getByRole('heading', { name: 'How we monitor for side effects' })).toHaveCount(0)
      await expect(page.locator(root(slug))).not.toContainText('24/7 triage line')
    })
  }

  test('the test pages stay within what the site and its sources say', async ({ page }) => {
    for (const slug of testSlugs) {
      await page.goto(`/services/${slug}`)
      const text = await page.locator(`${root(slug)}`).innerText()
      // Nothing about how fast results come back, or what the price covers, or which lab runs the test.
      expect(text, slug).not.toMatch(/within \d+|same[- ]day|next[- ]day|results in \d+|business days?|\bquest\b|labcorp|fda[- ]cleared|lumipulse/i)
    }
  })

  for (const slug of drugSlugs) {
    test(`the ${slug} facts match the comparison table on /treatments`, async ({ page }) => {
      await page.goto('/treatments')
      const table = await page.locator('.compare-row').evaluateAll((rows) =>
        rows.map((row) => ({
          label: row.querySelector('span')?.textContent ?? '',
          leqembi: (row.querySelectorAll('p')[0]?.textContent ?? '').replace(/^Leqembi/, ''),
          kisunla: (row.querySelectorAll('p')[1]?.textContent ?? '').replace(/^Kisunla/, ''),
        })),
      )
      expect(table.length).toBeGreaterThan(0)

      await page.goto(`/services/${slug}`)
      const facts = await page.locator('.sp-facts > div').evaluateAll((rows) =>
        rows.map((row) => ({ label: row.querySelector('dt')?.textContent ?? '', value: row.querySelector('dd')?.textContent ?? '' })),
      )
      expect(facts.map((fact) => fact.label)).toEqual(table.map((row) => row.label))
      for (const [index, fact] of facts.entries()) expect(fact.value, fact.label).toBe(table[index][slug === 'leqembi' ? 'leqembi' : 'kisunla'])
    })

    test(`the ${slug} page keeps the 24/7 line, the safety screen, and the 911 reminder`, async ({ page }) => {
      await page.goto(`/services/${slug}`)
      await expect(page.locator(root(slug))).toContainText('24/7 triage line')
      await expect(page.locator(root(slug))).toContainText('call 911')
      for (const item of servicePages[slug].safety?.screen ?? []) await expect(page.locator('.sp-screen')).toContainText(item)
    })

    test(`the ${slug} page links to the manufacturer's safety information in a new tab`, async ({ page }) => {
      await page.goto(`/services/${slug}`)
      const link = page.getByRole('link', { name: /Important Safety Information/ })
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', /noopener/)
      expect(await link.getAttribute('href')).toMatch(/^https:\/\/www\.(leqembihcp|lilly)\.com\//)
    })
  }

  const treatmentAlt = 'An older woman and her adult daughter holding hands at home'

  for (const slug of drugSlugs) {
    test(`the ${slug} card and page show the mother and daughter photo filling the frame`, async ({ page }) => {
      await page.goto('/services')
      const card = page.locator('.services-card').filter({ hasText: serviceBySlug(slug).name })
      await expect(card.locator('.services-card-media')).toHaveAttribute('data-fit', 'cover')
      await expect(card.locator('.services-card-media img')).toHaveAttribute('src', '/assets/services/treatments.webp')
      await expect(card.locator('.services-card-media img')).toHaveCSS('object-fit', 'cover')

      await page.goto(`/services/${slug}`)
      const media = page.locator(`${root(slug)} .sp-media`)
      const hero = media.locator('img')
      await expect(media).toHaveAttribute('data-fit', 'cover')
      await expect(hero).toHaveAttribute('src', '/assets/services/treatments.webp')
      await expect(hero).toHaveAttribute('alt', treatmentAlt)
      await expect(hero).toHaveCSS('object-fit', 'cover')
    })
  }

  test('the /treatments hero shows the mother and daughter photo filling the frame', async ({ page }) => {
    await page.goto('/treatments')
    const hero = page.locator('.treatment-hero img')
    await expect(hero).toHaveAttribute('src', '/assets/services/treatments.webp')
    await expect(hero).toHaveAttribute('alt', treatmentAlt)
    await expect(hero).toHaveCSS('object-fit', 'cover')
  })

  // A service page that shares its slug with a landing page (/dementia-evaluation and so on) would
  // compete with it in search, so it is noindex, has no canonical, and is left out of the sitemap.
  // Every other service page is indexed and listed.
  test('a service page is noindex exactly when a landing page has the same name', () => {
    for (const slug of servicePageSlugs) {
      expect(Boolean(servicePages[slug].meta.noindex), slug).toBe((landingSlugs as readonly string[]).includes(slug))
    }
  })

  test('indexed service pages are in the sitemap and noindex ones are not', () => {
    for (const slug of servicePageSlugs) {
      const path = `/services/${slug}`
      if (servicePages[slug].meta.noindex) expect(publicSitemapPaths, slug).not.toContain(path)
      else expect(publicSitemapPaths, slug).toContain(path)
    }
  })

  test('a noindex service page tells search engines to skip it and has no canonical', async ({ page }) => {
    for (const slug of servicePageSlugs) {
      await page.goto(`/services/${slug}`)
      if (servicePages[slug].meta.noindex) {
        await expect(page.locator('meta[name="robots"]'), slug).toHaveAttribute('content', /noindex/)
        await expect(page.locator('link[rel="canonical"]'), slug).toHaveCount(0)
      } else {
        await expect(page.locator('meta[name="robots"]'), slug).toHaveCount(0)
        await expect(page.locator('link[rel="canonical"]'), slug).toHaveAttribute('href', `https://trylocaldoctor.com/services/${slug}`)
      }
    }
  })

  test('a path under /services that is not a service goes home', async ({ page }) => {
    await page.goto('/services/not-a-service')
    await expect(page.locator('.service-page')).toHaveCount(0)
  })
})

function serviceNameFor(slug: ServicePageSlug) {
  return serviceBySlug(slug).name
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true })

  for (const slug of servicePageSlugs) {
    test(`/services/${slug} fits the screen and has easy-to-tap buttons`, async ({ page }) => {
      await page.goto(`/services/${slug}`)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      const hero = page.locator(`${root(slug)} [data-cta-location="service_hero"]`)
      const box = await hero.boundingBox()
      expect(box!.height).toBeGreaterThanOrEqual(44)
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(375)
      for (const button of await page.locator(`${root(slug)} .faq-accordion button`).all()) {
        expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      }
    })

    test(`/services/${slug} keeps the back link and category on one line, flush under the header`, async ({ page }) => {
      await page.goto(`/services/${slug}`)
      const header = (await page.locator('header.site-header').boundingBox())!
      const back = (await page.locator(`${root(slug)} .sp-back`).boundingBox())!
      const category = (await page.locator(`${root(slug)} .sp-eyebrow`).boundingBox())!
      const image = (await page.locator(`${root(slug)} .sp-media`).boundingBox())!
      expect(Math.abs(back.y - (header.y + header.height + 8))).toBeLessThanOrEqual(1)
      expect(Math.abs(back.y + back.height / 2 - (category.y + category.height / 2))).toBeLessThanOrEqual(2)
      expect(back.x + back.width).toBeLessThanOrEqual(category.x)
      expect(category.x + category.width).toBeLessThanOrEqual(375)
      // The photo comes right after that row, full width.
      expect(image.y).toBeGreaterThanOrEqual(back.y + back.height)
      expect(image.y - (back.y + back.height)).toBeLessThanOrEqual(24)
    })

    test(`/services/${slug} has the call-back bar from the first screen and hides it while the form is on screen`, async ({ page }) => {
      await page.goto(`/services/${slug}${query}`)
      const bar = page.locator('[data-sticky-cta]')
      await expect(bar).toBeVisible()
      await expect(bar.locator('[data-sticky-call]')).toHaveAttribute('href', 'tel:+12403765730')
      const callBack = bar.locator('[data-sticky-book]')
      await expect(callBack).toHaveText('Call back')
      await expect(callBack).toHaveAttribute('href', '#callback')

      // Present at every scroll position until the form, then back after it.
      for (const y of [600, 1400, 2200]) {
        await page.evaluate((top) => window.scrollTo(0, top), y)
        await expect(bar, `bar at ${y}`).toBeVisible()
      }
      await page.locator(`${root(slug)} .sp-help`).evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await expect(bar).toHaveCount(0)
      await page.locator(`${root(slug)} .sp-band`).evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
      await expect(bar).toBeVisible()

      await page.evaluate(() => window.scrollTo(0, 0))
      await callBack.click()
      await expect(page.locator(`${root(slug)} [data-tf-live]`)).toBeInViewport()
    })

    test(`/services/${slug} has the Typeform directly in the "Not sure" section, with the tap-to-call and booking options kept`, async ({ page }) => {
      await page.goto(`/services/${slug}`)
      // The call-back form is gone from the page, and so is the card that held it.
      await expect(page.locator(`${root(slug)} .callback-card, ${root(slug)} [data-callback-form], ${root(slug)} .sp-callback`)).toHaveCount(0)
      const section = page.locator(`${root(slug)} section.sp-help`)
      await expect(section).toHaveCount(1)
      await expect(section).toHaveCSS('background-image', 'none')
      // The form is far down the page, so it is not asked for with the page: no embed marker, no script yet.
      await expect(page.locator('[data-tf-live]')).toHaveCount(0)
      await expect(page.locator(`script[src="${typeformScriptSrc}"]`)).toHaveCount(0)
      await section.scrollIntoViewIfNeeded()
      // One embed div, a direct child of the section: no wrapper element between them.
      const embed = section.locator(`> [data-tf-live="${eligibilityFormId}"]`)
      await expect(embed).toHaveCount(1)
      await expect(page.locator(`${root(slug)} [data-tf-live]`)).toHaveCount(1)
      // The div has no card styling of its own: no background, border, shadow, radius, or width limit.
      await expect(embed).toHaveCSS('box-shadow', 'none')
      await expect(embed).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(embed).toHaveCSS('max-width', 'none')
      await expect(embed).toHaveCSS('border-top-width', '0px')
      await expect(embed).toHaveCSS('border-top-left-radius', '0px')
      // Neither does the section: it is not a card (no shadow, rounded corners, or width limit).
      await expect(section).toHaveCSS('box-shadow', 'none')
      await expect(section).toHaveCSS('border-top-left-radius', '0px')
      await expect(section).toHaveCSS('max-width', 'none')
      // Typeform's script fills it in (here, the stand-in), and is on the page once.
      await expect(embed.getByTestId('typeform-stand-in')).toBeVisible()
      await expect(page.locator(`script[src="${typeformScriptSrc}"]`)).toHaveCount(1)
      // This is an inline form, not a full-page one: the site header and footer stay while it shows.
      await expect(page.locator('header.site-header')).toBeVisible()
      await expect(page.locator('footer.footer')).not.toHaveCSS('display', 'none')
      // The booking and phone options are still there, below the form.
      await expect(section.locator('[data-cta-location="service_help"]')).toHaveCount(1)
      await expect(section.locator('a[href^="tel:"]').last()).toHaveAttribute('href', 'tel:+12403765730')
    })

  }

  test('the menu keeps Services between How it works and Treatments and the page opens from it', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: 'Services' }).click()
    await page.locator('.services-card').filter({ hasText: 'Kisunla' }).click()
    await expect(page).toHaveURL(/\/services\/kisunla$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Kisunla' })).toBeVisible()
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })
})

test.describe('for a Virginia visitor', () => {
  const virginiaQuery = '?utm_campaign=24533466183'

  for (const slug of servicePageSlugs) {
    test(`/services/${slug} never says board-certified and keeps the Virginia number`, async ({ page }) => {
      await page.goto(`/services/${slug}${virginiaQuery}`)
      await expect(page.locator(`${root(slug)} .sp-assurance li`).nth(1)).toHaveText('Clinicians licensed in Virginia')
      await expect(page.locator('[data-sticky-cta] [data-sticky-call]')).toHaveAttribute('href', 'tel:+15716095338')
      const text = (await page.locator(root(slug)).innerText()).toLowerCase()
      expect(text).not.toContain('board certified')
      expect(text).not.toContain('board-certified')
      expect(text).not.toContain('available now')
      expect(text).not.toContain('\u2014')
      for (const link of await page.locator(`${root(slug)} a[href^="/services/"]`).all()) {
        expect(await link.getAttribute('href')).not.toMatch(/clinician/)
      }
    })
  }

  test('the hero and highlights say a clinician licensed in Virginia, and the Maryland page still says board-certified', async ({ page }) => {
    await page.goto(`/services/dementia-evaluation${virginiaQuery}`)
    await expect(page.locator('.sp-lede')).toContainText('A clinician licensed in Virginia reviews symptoms')
    await expect(page.locator('.sp-points')).toContainText('Video visit with a clinician licensed in Virginia')
  })

  test('a Maryland visitor still sees the board-certified copy', async ({ page }) => {
    await page.goto('/services/dementia-evaluation')
    await expect(page.locator('.sp-lede')).toContainText('A board-certified neurologist reviews')
    await expect(page.locator('.sp-assurance li').nth(1)).toHaveText('Board certified clinicians')
  })

  test('the neurologist visit page FAQ drops the board-certified specialist line', async ({ page }) => {
    await page.goto(`/services/neurologist-visit${virginiaQuery}`)
    await expect(page.locator('.service-page')).not.toContainText(/board-certified/i)
  })

  for (const slug of drugSlugs) {
    test(`/services/${slug} shows Virginia copy for LD VA Treatment and ?state=va, and Maryland copy for LD MD Treatment and ?state=md`, async ({ page }) => {
      await page.goto(`/services/${slug}?utm_campaign=24609115874`)
      await expect(page.locator(root(slug))).toContainText('You are located in Virginia.')
      await expect(page.locator(root(slug))).not.toContainText('You are located in Maryland.')
      await expect(page.locator(`${root(slug)} .sp-assurance li`).nth(1)).toHaveText('Clinicians licensed in Virginia')
      await expect(page.locator(`${root(slug)} .sp-help a[href^="tel:"]`).last()).toHaveAttribute('href', 'tel:+15716095338')

      await page.goto(`/services/${slug}?state=va`)
      await expect(page.locator(root(slug))).toContainText('You are located in Virginia.')
      await expect(page.locator(root(slug))).not.toContainText('You are located in Maryland.')

      await page.goto(`/services/${slug}?utm_campaign=24609115439`)
      await expect(page.locator(root(slug))).toContainText('You are located in Maryland.')
      await expect(page.locator(root(slug))).not.toContainText('You are located in Virginia.')
      await expect(page.locator(`${root(slug)} .sp-assurance li`).nth(1)).toHaveText('Board certified clinicians')
      await expect(page.locator(`${root(slug)} .sp-help a[href^="tel:"]`).last()).toHaveAttribute('href', 'tel:+12403765730')

      await page.goto(`/services/${slug}?state=md`)
      await expect(page.locator(root(slug))).toContainText('You are located in Maryland.')
      await expect(page.locator(root(slug))).not.toContainText('You are located in Virginia.')
    })
  }
})
