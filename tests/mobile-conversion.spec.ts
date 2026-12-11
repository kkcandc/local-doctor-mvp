import { expect, test, type Page } from '@playwright/test'
import { DEFAULT_GOOGLE_ADS_ID } from '../src/analytics/googleAdsConfig'
import { CALENDLY_DEFAULT_HEIGHT_PX, calendlyEmbedUrl } from '../src/calendlyUrl'
import { DEFAULT_GA_MEASUREMENT_ID } from '../src/analytics/googleAnalyticsConfig'
import { resolveBookingUrl } from '../src/landing/destinations'
import { landingPages } from '../src/landing/landingContent'
import { isEvaluationLandingSlug } from '../src/landing/evaluationLandingContent'
import { landingSlugs, type LandingSlug } from '../src/landing/landingMeta'

const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const desktop = { viewport: { width: 1366, height: 900 } }
const clickQuery = '?gclid=test_gclid_123&utm_source=google'
const DASHES = /[\u2013\u2014]/
const CTA_CLICK_SEND_TO = `${DEFAULT_GOOGLE_ADS_ID}/A54CCNK03bUdEOuoosxE`
// "Appointments tomorrow" is allowed in the hero of the memory and Alzheimer's doctor pages; next-day and same-day wording is not.
const NEXT_DAY = /next[\s-]?day|same[\s-]?day/i
// The chatbot launcher sits in the bottom right corner; the bar keeps this much room for it.
const CHATBOT_GUTTER = 64

type StickyCase = { path: string; label: string; href: string; stops: string[]; tel?: string }

const VIRGINIA_TEL = 'tel:+15716095338'
const MARYLAND_TEL = 'tel:+12403765730'

function landingHref(slug: LandingSlug) {
  return landingPages[slug].funnel === 'evaluationForm' ? `/evaluation${clickQuery}` : `/get-started${clickQuery}`
}

const stickyCases: StickyCase[] = [
  { path: '/', label: 'Get Started', href: `/get-started${clickQuery}`, stops: ['.conversion-panel', '.footer'] },
  ...landingSlugs.map((slug) => ({
    path: `/${slug}`,
    label: landingPages[slug].ctaLabel,
    href: landingHref(slug),
    tel: slug.endsWith('-virginia') ? VIRGINIA_TEL : MARYLAND_TEL,
    stops:
      isEvaluationLandingSlug(slug)
        ? ['.memory-eval .me-hero-actions', '.memory-eval .me-form-section', '.footer']
        : ['.landing-mid-cta', '.landing-section-cta', '.landing-column-cta', '.me-form-section', '.landing-closing', '.footer'],
  })),
]

async function ctaEvents(page: Page) {
  return page.evaluate(() => {
    const layer = (window as { dataLayer?: unknown[] }).dataLayer ?? []
    return layer
      .map((item) => (item && typeof item === 'object' && 'length' in item ? Array.from(item as ArrayLike<unknown>) : null))
      .filter((item): item is unknown[] => Array.isArray(item) && item[0] === 'event')
      .map((item) => ({ name: item[1] as string, params: (item[2] ?? {}) as Record<string, unknown> }))
  })
}

async function stopsInViewport(page: Page, stops: string[]) {
  return page.evaluate((selectors) => {
    const height = window.innerHeight
    return selectors.some((selector) =>
      Array.from(document.querySelectorAll(selector)).some((element) => {
        const box = element.getBoundingClientRect()
        return box.bottom > 0 && box.top < height && box.height > 0
      }),
    )
  }, stops)
}

test.describe('mobile sticky Get Started', () => {
  test.use(mobile)

  for (const item of stickyCases) {
    test(`${item.path} shows the sticky CTA, with the page label and destination, only away from other CTAs and the form`, async ({ page }) => {
      await page.goto(`${item.path}${clickQuery}`)
      await expect(page.locator('h1')).toBeVisible()
      const sticky = page.locator('[data-sticky-cta] [data-sticky-book]')
      const call = page.locator('[data-sticky-cta] [data-sticky-call]')
      await expect(sticky).toHaveCount(0)

      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight)
      let seen = 0
      for (let y = 0; y <= pageHeight; y += 280) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
        await page.waitForTimeout(120)
        const visible = (await sticky.count()) > 0
        if (!visible) continue
        seen += 1
        await expect(sticky).toHaveAttribute('data-cta-label', item.label)
        await expect(sticky).toHaveAttribute('href', item.href)
        if (item.tel) {
          // Paid landing pages: Call (the primary action) beside a short Book link.
          await expect(call).toHaveAttribute('href', item.tel)
          await expect(call).toHaveClass(/primary/)
          // The evaluation pages say Start, since their button opens the evaluation form rather than a calendar.
          await expect(sticky).toHaveText(isEvaluationLandingSlug(item.path.slice(1)) ? 'Start' : 'Book')
          const callBox = await call.boundingBox()
          expect(callBox!.height).toBeGreaterThanOrEqual(56)
        } else {
          await expect(call).toHaveCount(0)
          await expect(sticky).toHaveText(item.label)
        }
        expect(await stopsInViewport(page, item.stops), `sticky overlaps a CTA, the form, or the footer at y=${y}`).toBe(false)
        for (const box of [await sticky.boundingBox(), ...(item.tel ? [await call.boundingBox()] : [])]) {
          expect(box).not.toBeNull()
          expect(box!.x + box!.width).toBeLessThanOrEqual(390 - CHATBOT_GUTTER + 1)
          expect(box!.y + box!.height).toBeLessThanOrEqual(844)
          expect(box!.height).toBeGreaterThanOrEqual(44)
        }
      }
      expect(seen, 'sticky CTA never appeared').toBeGreaterThan(0)

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await expect(sticky).toHaveCount(0)
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await expect(sticky).toHaveCount(0)
    })

  }

  test('homepage sticky goes to /get-started with gclid and sends one GA4 cta_click and one Ads conversion', async ({ page }) => {
    await page.goto(`/${clickQuery}`)
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }))
    const sticky = page.locator('[data-sticky-cta] [data-sticky-book]')
    await expect(sticky).toBeVisible()
    const before = (await ctaEvents(page)).length
    await sticky.click()
    await expect(page).toHaveURL(/\/get-started\?gclid=test_gclid_123&utm_source=google$/)
    const events = (await ctaEvents(page)).slice(before)
    const clicks = events.filter((event) => event.name === 'cta_click')
    expect(clicks.map((event) => event.params.send_to)).toEqual([DEFAULT_GA_MEASUREMENT_ID])
    expect(clicks[0].params).toMatchObject({ page_path: '/', cta_location: 'sticky_mobile', cta_label: 'Get Started', cta_destination: '/get-started' })
    expect(events.filter((event) => event.name === 'conversion').map((event) => event.params.send_to)).toEqual([CTA_CLICK_SEND_TO])
  })

  for (const slug of ['alzheimers-doctor-maryland', 'dementia-evaluation'] as const) {
    test(`/${slug} sticky click dispatches exactly one GA4 cta_click and one Ads conversion`, async ({ page }) => {
      await page.goto(`/${slug}${clickQuery}`)
      await page.evaluate(() => window.scrollTo({ top: 2300, behavior: 'instant' }))
      const sticky = page.locator('[data-sticky-cta] [data-sticky-book]')
      await expect(sticky).toBeVisible()
      const before = (await ctaEvents(page)).length
      await sticky.click()
      await page.waitForTimeout(200)
      const events = (await ctaEvents(page)).slice(before)
      const clicks = events.filter((event) => event.name === 'cta_click')
      expect(clicks).toHaveLength(1)
      expect(clicks[0].params.send_to).toBe(DEFAULT_GA_MEASUREMENT_ID)
      expect(clicks[0].params).toMatchObject({
        page_path: `/${slug}`,
        cta_location: 'sticky_mobile',
        cta_label: landingPages[slug].ctaLabel,
        cta_destination: slug === 'dementia-evaluation' ? '/evaluation' : '/get-started',
      })
      expect(Object.keys(clicks[0].params).sort()).toEqual(['cta_destination', 'cta_label', 'cta_location', 'page_path', 'send_to'])
      expect(events.filter((event) => event.name === 'conversion').map((event) => event.params.send_to)).toEqual([CTA_CLICK_SEND_TO])
    })
  }

  const PHONE_SEND_TO = `${DEFAULT_GOOGLE_ADS_ID}/gJr-CJnG9LAdEOuoosxE`
  for (const [path, tel, display] of [
    ['/dementia-evaluation', MARYLAND_TEL, '(240) 376-5730'],
    ['/dementia-evaluation?utm_campaign=24533466183', VIRGINIA_TEL, '(571) 609-5338'],
    ['/memory-specialist-virginia', VIRGINIA_TEL, '(571) 609-5338'],
    ['/alzheimers-doctor-maryland?utm_campaign=24533466183', MARYLAND_TEL, '(240) 376-5730'],
  ] as const) {
    test(`${path} sticky Call uses ${display} and fires the phone conversion`, async ({ page }) => {
      await page.addInitScript(() => {
        window.dataLayer = window.dataLayer || []
        window.gtag = function gtag(...args: unknown[]) {
          window.dataLayer?.push(args)
        }
      })
      await page.goto(path)
      await page.evaluate(() => window.scrollTo({ top: 2300, behavior: 'instant' }))
      const call = page.locator('[data-sticky-cta] [data-sticky-call]')
      await expect(call).toBeVisible()
      await expect(call).toHaveAttribute('href', tel)
      await expect(call).toContainText(display)
      await expect(page.locator('.site-header a[href^="tel:"]').first()).toHaveAttribute('href', tel)
      await page.evaluate(() => document.addEventListener('click', (event) => event.preventDefault(), true))
      const before = (await ctaEvents(page)).length
      await call.click()
      await page.waitForTimeout(200)
      const events = (await ctaEvents(page)).slice(before)
      expect(events.some((event) => event.name === 'phone_tap')).toBe(true)
      expect(events.filter((event) => event.name === 'conversion').map((event) => event.params.send_to)).toEqual([PHONE_SEND_TO])
    })
  }

  test('/get-started has no sticky bar while scrolling', async ({ page }) => {
    await page.goto(`/get-started${clickQuery}`)
    await expect(page.locator('h1')).toBeVisible()
    const sticky = page.locator('[data-sticky-cta]')
    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y <= pageHeight; y += 280) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
      await page.waitForTimeout(120)
      await expect(sticky, `sticky bar showed at y=${y}`).toHaveCount(0)
    }
  })

  test('/get-started on a phone puts the scheduler near the top and hides the jump link', async ({ page }) => {
    await page.goto(`/get-started${clickQuery}`)
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('.page-hero-secondary a')).toBeHidden()
    const book = await page.locator('#book').boundingBox()
    expect(book!.y, 'scheduler section starts in the first screen').toBeLessThan(500)
    await expect(page.locator('.booking-trust')).toBeVisible()
    const photo = await page.locator('.start-photo-below').first().boundingBox()
    expect(photo!.y, 'photo sits below the scheduler').toBeGreaterThan(book!.y + book!.height - 1)
  })

  test('/get-started hero Book now link scrolls to the scheduler and logs one CTA click', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.goto(`/get-started${clickQuery}`)
    const heroJump = page.locator('.page-hero-secondary a')
    await expect(heroJump).toHaveText('Book now')
    await expect(heroJump).toHaveAttribute('href', '#book')

    const before = (await ctaEvents(page)).length
    await heroJump.click()
    // Wait for the jump to finish with the section landing just below the sticky header.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const top = document.getElementById('book')!.getBoundingClientRect().top
          const headerBottom = document.querySelector('.site-header')!.getBoundingClientRect().bottom
          return top >= headerBottom - 1 && top < 200
        }),
      )
      .toBe(true)
    const header = await page.locator('.site-header').boundingBox()
    const booking = await page.locator('#book').boundingBox()
    expect(booking!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1)
    const events = (await ctaEvents(page)).slice(before)
    expect(events.filter((event) => event.name !== 'page_view' && event.name !== 'conversion').map((event) => event.name)).toEqual(['cta_click'])
  })
})

test.describe('desktop', () => {
  test.use(desktop)

  for (const item of stickyCases) {
    test(`${item.path} never shows the sticky CTA on desktop`, async ({ page }) => {
      await page.goto(item.path)
      for (const top of [1200, 2400]) {
        await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top)
        await page.waitForTimeout(120)
        const sticky = page.locator('[data-sticky-cta]')
        if ((await sticky.count()) > 0) await expect(sticky).toBeHidden()
      }
    })
  }
})

for (const [name, use] of [['desktop', desktop], ['mobile', mobile]] as const) {
  test.describe(`${name} section CTAs and copy`, () => {
    test.use(use)

    // The evaluation pages have no steps CTA: their steps section is the service page one. The memory pages
    // (memory-specialist-*, memory-doctor-near-me) swap the booking steps for "Meet your new memory doctor", the same
    // steps section, so they have no steps CTA either. The six older ads pages moved to the same layout.
    const memoryLayoutSlugs: string[] = [
      'memory-specialist-maryland',
      'memory-specialist-virginia',
      'memory-doctor-near-me',
      'alzheimers-doctor-maryland',
      'alzheimers-doctor-virginia',
      'dementia-neurologist',
      'alzheimers-second-opinion',
      'dementia-second-opinion',
      'dementia-test-online',
      'alzheimers-blood-test',
      'how-is-dementia-diagnosed',
    ]
    for (const slug of landingSlugs.filter((landing) => !isEvaluationLandingSlug(landing) && !memoryLayoutSlugs.includes(landing))) {
      test(`/${slug} steps CTAs use the page label and destination`, async ({ page }) => {
          await page.goto(`/${slug}${clickQuery}`)
        const stepsCtas = page.locator('.landing-section-cta [data-cta-location="steps"]')
        const count = await stepsCtas.count()
        expect(count).toBe(landingPages[slug].sections.filter((section) => section.kind === 'steps').length)
        expect(count).toBeGreaterThan(0)
        for (let index = 0; index < count; index += 1) {
          const cta = stepsCtas.nth(index)
          await expect(cta).toHaveText(landingPages[slug].ctaLabel)
          await expect(cta).toHaveAttribute('href', landingHref(slug))
          const describedBy = await cta.getAttribute('aria-describedby')
          expect(describedBy).toBeTruthy()
          await expect(page.locator(`[id="${describedBy}"]`)).toHaveCount(1)
        }
      })
    }

    for (const path of ['/', '/get-started', ...landingSlugs.map((slug) => `/${slug}`)]) {
      test(`${path} has no next-day or same-day text and no long dashes`, async ({ page }) => {
          await page.goto(path)
        await expect(page.locator('h1')).toBeVisible()
        const text = await page.locator('main').innerText()
        expect(text).not.toMatch(NEXT_DAY)
        expect(text).not.toMatch(DASHES)
      })
    }
  })
}

test('evaluation pages describe the evaluation form, not the Get Started intake', () => {
  for (const slug of ['dementia-evaluation', 'alzheimers-evaluation', 'memory-evaluation'] as const) {
    const page = landingPages[slug]
    expect(page.funnel).toBe('evaluationForm')
    expect(page.ctaLabel).toBe('Start evaluation')
    expect(page).not.toHaveProperty('ctaContext')
    expect(page.heroSecondary).toEqual({ label: 'How the evaluation works', href: '#how-it-works' })
    expect(page.sections.some((section) => section.kind === 'steps' && section.id === 'how-it-works')).toBe(true)
    const copy = JSON.stringify(page)
    expect(copy).not.toMatch(/opens our short evaluation form|does not book a visit|Sending it does not/)
    expect(copy).not.toMatch(/Get Started form|behind Get Started|our intake form/)
  }
})

test('the booking slot only accepts an allowed https URL and is off by default', () => {
  expect(resolveBookingUrl(undefined)).toBeNull()
  expect(resolveBookingUrl('')).toBeNull()
  expect(resolveBookingUrl('   ')).toBeNull()
  expect(resolveBookingUrl('http://trylocaldoctor.com/book')).toBeNull()
  expect(resolveBookingUrl('https://example.com/book')).toBeNull()
  expect(resolveBookingUrl('javascript:alert(1)')).toBeNull()
  expect(resolveBookingUrl('https://localdoctor.typeform.com/book')).toBe('https://localdoctor.typeform.com/book')
})

const CALENDLY_URL = calendlyEmbedUrl('')

// Stands in for Calendly's widget.js so tests never reach the network. Like the real script, it
// provides Calendly.initInlineWidget. It adds one iframe per call, so a double embed is visible.
// The srcdoc calendar has a real height so a phone-width test can measure rendered content.
async function stubCalendly(page: Page) {
  await page.route('https://assets.calendly.com/assets/external/widget.js', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: `window.Calendly = { initInlineWidget: function (options) {
        var frame = document.createElement('iframe');
        frame.srcdoc = '<!doctype html><title>Select a Date & Time - Calendly</title><body style="margin:0"><div id="calendar" style="height:560px">November</div></body>';
        frame.title = 'Select a Date & Time - Calendly';
        frame.style.width = '100%';
        frame.style.height = '100%';
        frame.dataset.url = options.url;
        var spinner = document.createElement('div');
        spinner.className = 'calendly-spinner';
        spinner.style.position = 'absolute';
        spinner.style.zIndex = '-1';
        spinner.textContent = 'loading';
        options.parentElement.appendChild(spinner);
        options.parentElement.appendChild(frame);
      } };`,
    }),
  )
}

test('/get-started embeds the Calendly scheduler and drops the Typeform and Eligibility section', async ({ page }) => {
  await stubCalendly(page)
  await page.goto('/get-started')
  await expect(page.locator('h1')).toContainText('Book a video visit with a board-certified neurologist to find out if treatment is right for you')
  await expect(page.locator('#book .expect-heading')).toHaveText('Book a consultation')
  const widget = page.locator('#book .calendly-inline-widget')
  await expect(widget).toHaveAttribute('data-url', CALENDLY_URL)
  await expect(widget.locator('iframe')).toHaveCount(1)
  expect(await widget.evaluate((node) => (node as HTMLElement).style.height)).toBe(`${CALENDLY_DEFAULT_HEIGHT_PX}px`)
  await expect(page.locator('.typeform-live-embed')).toHaveCount(0)
  await expect(page.locator('script[src*="embed.typeform.com"]')).toHaveCount(0)
  await expect(page.getByText('Eligibility', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Book your neurologist appointment')).toHaveCount(0)
  const text = await page.locator('main').innerText()
  expect(text).not.toContain('Neurologist')
  expect(text).not.toMatch(/appointment (is )?confirmed|booking confirmed|you are booked/i)
})

test('mobile embed keeps click ids, shows calendar content, and ignores a collapsed page height', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await stubCalendly(page)
  const search = '?gclid=TEST123&gbraid=GB1&utm_source=google&utm_medium=cpc&utm_campaign=test&email=jane@example.com&phone=2403765730'
  await page.goto(`/get-started${search}`)
  const widget = page.locator('#book .calendly-inline-widget')
  const embed = new URL((await widget.getAttribute('data-url')) ?? '')
  expect(embed.searchParams.get('hide_gdpr_banner')).toBe('1')
  expect(embed.searchParams.get('gclid')).toBe('TEST123')
  expect(embed.searchParams.get('gbraid')).toBe('GB1')
  expect(embed.searchParams.get('salesforce_uuid')).toBe('gclid:TEST123|gbraid:GB1')
  expect(embed.searchParams.get('utm_source')).toBe('google')
  expect(embed.searchParams.get('utm_medium')).toBe('cpc')
  expect(embed.searchParams.get('utm_campaign')).toBe('test')
  expect(embed.searchParams.get('utm_content')).not.toBe('TEST123')
  expect(embed.search).not.toContain('jane')
  expect(embed.search).not.toContain('2403765730')

  const iframe = widget.locator('iframe')
  await expect(iframe).toHaveCount(1)
  await expect(widget).toHaveAttribute('data-auto-load', 'false')
  const spinner = widget.locator('.calendly-spinner')
  await expect(spinner).toHaveCount(1)
  await expect(spinner).toBeHidden()
  const contentHeight = await iframe.evaluate((node) => {
    const calendar = (node as HTMLIFrameElement).contentDocument?.getElementById('calendar')
    return calendar?.getBoundingClientRect().height ?? 0
  })
  expect(contentHeight).toBeGreaterThan(0)
  const box = await widget.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.height).toBeGreaterThan(0)
  expect(box!.width).toBeGreaterThan(0)
  expect(box!.width).toBeLessThanOrEqual(390)

  await page.evaluate(() => {
    window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://calendly.com',
      data: { event: 'calendly.page_height', payload: { height: '2px' } },
    }))
  })
  expect(await widget.evaluate((node) => (node as HTMLElement).style.height)).toBe(`${CALENDLY_DEFAULT_HEIGHT_PX}px`)

  await page.evaluate(() => {
    window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://evil.example',
      data: { event: 'calendly.page_height', payload: { height: '900px' } },
    }))
  })
  expect(await widget.evaluate((node) => (node as HTMLElement).style.height)).toBe(`${CALENDLY_DEFAULT_HEIGHT_PX}px`)

  await page.evaluate(() => {
    window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://calendly.com',
      data: { event: 'calendly.page_height', payload: { height: '602px' } },
    }))
  })
  await expect.poll(async () => widget.evaluate((node) => (node as HTMLElement).style.height)).toBe('602px')
  const sized = await widget.boundingBox()
  expect(sized!.height).toBeGreaterThan(400)
  const stillThere = await iframe.evaluate((node) => {
    const calendar = (node as HTMLIFrameElement).contentDocument?.getElementById('calendar')
    return calendar?.getBoundingClientRect().height ?? 0
  })
  expect(stillThere).toBeGreaterThan(0)
})

test('evaluation landing CTAs append allow-listed params and drop contact details', async ({ page }) => {
  const search = '?gclid=TEST123&gbraid=GB1&wbraid=WB1&utm_source=google&utm_medium=cpc&utm_campaign=test&utm_id=id9&email=jane@example.com&phone=2403765730'
  for (const slug of ['dementia-evaluation', 'alzheimers-evaluation', 'memory-evaluation']) {
    await page.goto(`/${slug}${search}`)
    await expect(page.locator('[data-cta-location="hero"]')).toBeVisible()
    const links = await page.locator('[data-cta-location]').evaluateAll((nodes) =>
      nodes.map((node) => ({ href: node.getAttribute('href') ?? '', location: node.getAttribute('data-cta-location') ?? '' })),
    )
    // These pages also have 'Or book a specialist now', which goes to /get-started.
    expect(links.filter((link) => link.location === 'hero_book').every(() => isEvaluationLandingSlug(slug))).toBe(true)
    const hrefs = links.filter((link) => link.location !== 'hero_book').map((link) => link.href)
    expect(hrefs.length).toBeGreaterThanOrEqual(isEvaluationLandingSlug(slug) ? 1 : 2)
    for (const href of hrefs) {
      const url = new URL(href, 'https://trylocaldoctor.com')
      expect(url.pathname).toBe('/evaluation')
      expect(url.searchParams.get('gclid')).toBe('TEST123')
      expect(url.searchParams.get('gbraid')).toBe('GB1')
      expect(url.searchParams.get('wbraid')).toBe('WB1')
      expect(url.searchParams.get('utm_source')).toBe('google')
      expect(url.searchParams.get('utm_medium')).toBe('cpc')
      expect(url.searchParams.get('utm_campaign')).toBe('test')
      expect(url.searchParams.get('utm_id')).toBe('id9')
      expect(url.searchParams.get('email')).toBeNull()
      expect(href).not.toContain('jane')
      expect(href).not.toContain('2403765730')
    }
    const label = isEvaluationLandingSlug(slug) ? 'Get an answer now' : landingPages[slug].ctaLabel
    await expect(page.locator('[data-cta-location="hero"]')).toHaveText(label)
  }
})

test('leaving /get-started and coming back never adds a second Calendly iframe', async ({ page }) => {
  await stubCalendly(page)
  await page.goto('/get-started')
  await expect(page.locator('.calendly-inline-widget iframe')).toHaveCount(1)
  await page.locator('.brand-link').first().click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.calendly-inline-widget')).toHaveCount(0)
  await page.getByRole('button', { name: 'Speak with a neurologist' }).click()
  await expect(page).toHaveURL(/\/get-started#book$/)
  await expect(page.locator('.calendly-inline-widget iframe')).toHaveCount(1)
  await expect(page.locator('script[data-local-doctor-calendly]')).toHaveCount(1)
})

test.describe('/get-started booking layout', () => {
  async function layout(page: Page) {
    const box = async (selector: string) => {
      const found = await page.locator(selector).first().boundingBox()
      expect(found, selector).not.toBeNull()
      return found!
    }
    return { embed: await box('#book .calendly-inline-widget'), aside: await box('.booking-aside'), faq: await box('.expect-faq') }
  }

  test('desktop: details sit to the right of the scheduler and the FAQs run below both', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 })
    await stubCalendly(page)
    await page.goto('/get-started')
    const { embed, aside, faq } = await layout(page)
    expect(aside.x).toBeGreaterThanOrEqual(embed.x + embed.width - 1)
    // 80px of space between the scheduler and details above and the FAQs below.
    expect(faq.y).toBeGreaterThanOrEqual(Math.max(embed.y + embed.height, aside.y + aside.height) + 80 - 1)
    await expect(page.locator('.expect-faq article')).toHaveCount(4)
  })

  test('mobile: the scheduler comes first, then the details, then the FAQs', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await stubCalendly(page)
    await page.goto('/get-started')
    const { embed, aside, faq } = await layout(page)
    expect(aside.y).toBeGreaterThanOrEqual(embed.y + embed.height - 1)
    expect(faq.y).toBeGreaterThanOrEqual(aside.y + aside.height - 1)
    expect(embed.x + embed.width).toBeLessThanOrEqual(390)
  })

  test('the details list, in order, and the clinic phone link', async ({ page }) => {
    await stubCalendly(page)
    await page.goto('/get-started')
    const aside = page.locator('.booking-aside')
    await expect(aside.locator('h3')).toHaveText(['What to expect', 'What to have handy', 'Prefer to speak with someone now?'])
    await expect(aside.locator('ol li')).toHaveText([
      'Book your appointment for the day and time that works best for you.',
      'We will call you to review your medical history and verify your insurance and eligibility.',
      'You join the virtual visit over a video call to meet your neurologist.',
    ])
    await expect(aside).toContainText('Call or text (240) 376-5730 to speak with a member of our team')
    await expect(aside.locator('a[href="tel:+12403765730"]')).toHaveText('(240) 376-5730')
  })
})
