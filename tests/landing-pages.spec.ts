import { gunzipSync } from 'node:zlib'
import { mkdirSync } from 'node:fs'
import { expect, test, type Locator, type Page, type Request } from '@playwright/test'
import { isAllowedExternalHref, landingDestinations, resolveDestination } from '../src/landing/destinations'
import { landingPages } from '../src/landing/landingContent'
import { isEvaluationLandingSlug } from '../src/landing/evaluationLandingContent'
import { landingHtml } from '../src/landing/landingHtml'
import { isMemoryRedesignSlug, landingCanonical, landingMeta, landingSlugs, memoryRedesignSlugs, siteOrigin, type LandingSlug } from '../src/landing/landingMeta'
import { heroCtaLabel, redesignHero } from '../src/landing/redesignHero'
import { publicSitemapPaths, siteSitemapXml } from '../src/siteMap'

const HOME_H1 = /Get specialist care and treatment for changes in memory and thinking/
const MARYLAND_TEL = 'tel:+12403765730'
const MARYLAND_PHONE = '(240) 376-5730'
const VIRGINIA_TEL = 'tel:+15716095338'
const VIRGINIA_PHONE = '(571) 609-5338'
const VIRGINIA_SLUGS = ['alzheimers-doctor-virginia', 'memory-specialist-virginia'] as const

function clinicPhoneForSlug(slug: LandingSlug) {
  if ((VIRGINIA_SLUGS as readonly string[]).includes(slug)) {
    return { tel: VIRGINIA_TEL, display: VIRGINIA_PHONE, telephone: '+1-571-609-5338' }
  }
  return { tel: MARYLAND_TEL, display: MARYLAND_PHONE, telephone: '+1-240-376-5730' }
}
const HERO_REASSURANCE = 'Board-certified neurologist. We take Medicare, Medicaid, Aetna, CareFirst, Cigna, Kaiser and United.'
const VA_HERO_REASSURANCE = HERO_REASSURANCE.replace('Board-certified neurologist.', 'Care from a clinician licensed in Virginia.')
// Virginia pages: the neurologist named on the site is licensed in Maryland, so they name a Virginia-licensed clinician.
const reassuranceFor = (slug: string) => (slug.endsWith('-virginia') ? VA_HERO_REASSURANCE : HERO_REASSURANCE)
const TRUST_FACTS_BY_SLUG: Partial<Record<LandingSlug, string[]>> = {
  'alzheimers-doctor-maryland': [
    'Maryland video visits',
    'Board-certified neurologist',
    'Medicare accepted',
    'No referral needed',
  ],
  'memory-specialist-maryland': [
    'Maryland video visits',
    'Board-certified neurologist',
    'Medicare accepted',
    'No referral needed',
  ],
  'alzheimers-doctor-virginia': [
    'Virginia video visits',
    'Virginia-licensed clinician',
    'Medicare accepted',
    'No referral needed',
  ],
  'memory-specialist-virginia': [
    'Virginia video visits',
    'Virginia-licensed clinician',
    'Medicare accepted',
    'No referral needed',
  ],
}
const SHARED_TRUST_FACTS = [
  'MD & VA video visits',
  'Board-certified neurologist',
  'Medicare accepted',
  'No referral needed',
]
const DASHES = /[\u2013\u2014]/
// The hero button on the main-site layout pages says Book now (Get an answer now on the evaluation-form pages); their other buttons keep the page label.
const heroLabelFor = (slug: LandingSlug) => (isMemoryRedesignSlug(slug) ? heroCtaLabel(landingPages[slug]) : heroCtaLabels[slug])

const heroCtaLabels: Record<LandingSlug, string> = {
  // The header button. The hero button reads 'Get an answer now' (tests/memory-evaluation-landing.spec.ts).
  'dementia-evaluation': 'Start evaluation',
  'alzheimers-evaluation': 'Start evaluation',
  'memory-evaluation': 'Start evaluation',
  'alzheimers-doctor-maryland': 'See open visit times',
  'memory-specialist-maryland': 'See open visit times',
  'alzheimers-doctor-virginia': 'See open visit times',
  'memory-specialist-virginia': 'See open visit times',
  'alzheimers-second-opinion': 'See open visit times',
  'dementia-test-online': 'Get an answer now',
  'memory-doctor-near-me': 'See open visit times',
  'alzheimers-blood-test': 'Get an answer now',
  'dementia-second-opinion': 'See open visit times',
  'how-is-dementia-diagnosed': 'Get an answer now',
  'dementia-neurologist': 'See open visit times',
}
const evaluationSlugs: LandingSlug[] = ['dementia-evaluation', 'alzheimers-evaluation', 'memory-evaluation']

// /memory-evaluation, /dementia-evaluation, and /alzheimers-evaluation have their own layout (no callback form, no
// reassurance line, their own hero button), so the checks below that read the shared layout skip them.
// tests/memory-evaluation-landing.spec.ts covers them.
const sharedLayoutSlugs = landingSlugs.filter((slug) => !isEvaluationLandingSlug(slug))

const viewports = [
  { name: 'desktop', use: { viewport: { width: 1366, height: 900 } } },
  { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
] as const

type Box = { x: number; y: number; width: number; height: number }

function horizontalGap(a: Box, b: Box) {
  const [left, right] = a.x <= b.x ? [a, b] : [b, a]
  return right.x - (left.x + left.width)
}

function sameRow(a: Box, b: Box) {
  return a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1
}

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  expect(box, locator.toString()).not.toBeNull()
  return box!
}

function expectedDestination(slug: LandingSlug) {
  return resolveDestination(landingDestinations[landingPages[slug].funnel])
}

test('every landing route has its own title, description, and canonical', () => {
  const titles = landingSlugs.map((slug) => landingMeta[slug].title)
  const descriptions = landingSlugs.map((slug) => landingMeta[slug].description)
  expect(new Set(titles).size).toBe(landingSlugs.length)
  expect(new Set(descriptions).size).toBe(landingSlugs.length)
  for (const slug of landingSlugs) {
    expect(landingCanonical(slug)).toBe(`${siteOrigin}/${slug}`)
    expect(landingMeta[slug].title.length).toBeLessThanOrEqual(70)
    expect(landingMeta[slug].description.length).toBeLessThanOrEqual(170)
    expect(`${landingMeta[slug].title} ${landingMeta[slug].description}`).not.toMatch(DASHES)
    expect(landingPages[slug].ctaLabel).toBe(heroCtaLabels[slug])
    expect(landingPages[slug].reassurance).toBe(reassuranceFor(slug))
    const expectedFacts = TRUST_FACTS_BY_SLUG[slug] ?? SHARED_TRUST_FACTS
    expect(landingPages[slug].facts.items.slice(0, expectedFacts.length)).toEqual(expectedFacts)
    expect(landingPages[slug].reassurance).not.toMatch(/waitlist|price|\$|seen in days/i)
  }
})

test('the sitemap lists the homepage, intake, and every public route', () => {
  const xml = siteSitemapXml()
  expect(xml.startsWith('<?xml')).toBe(true)
  expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
  expect(xml).not.toMatch(DASHES)
  expect(xml).not.toMatch(/livspecialtycare|<html/i)
  for (const path of publicSitemapPaths) {
    expect(xml).toContain(`<loc>${siteOrigin}${path}</loc>`)
  }
  expect(xml).toContain('<loc>https://trylocaldoctor.com/</loc>')
  expect(xml).toContain('<loc>https://trylocaldoctor.com/get-started</loc>')
  for (const slug of landingSlugs) {
    expect(xml).toContain(`<loc>${landingCanonical(slug)}</loc>`)
  }
  expect(xml.match(/<loc>/g)?.length).toBe(publicSitemapPaths.length)
})

test('sitemap.xml and robots.txt are served as real files', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  expect(sitemap.headers()['content-type'] ?? '').toContain('application/xml')
  const xml = await sitemap.text()
  expect(xml.startsWith('<?xml')).toBe(true)
  expect(xml).not.toContain('<html')
  expect(xml).toContain('<loc>https://trylocaldoctor.com/memory-doctor-near-me</loc>')
  expect(xml).toContain('<loc>https://trylocaldoctor.com/alzheimers-blood-test</loc>')
  expect(xml).toContain('<loc>https://trylocaldoctor.com/get-started</loc>')
  expect(xml.match(/<loc>/g)?.length).toBe(publicSitemapPaths.length)

  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  const robotsBody = await robots.text()
  expect(robotsBody).toContain('Sitemap: https://trylocaldoctor.com/sitemap.xml')
  expect(robotsBody).not.toContain('<html')
})

const MEMORY_PAGES = [
  { slug: 'memory-specialist-maryland', meetTitle: 'Meet your new memory specialist' },
  { slug: 'memory-specialist-virginia', meetTitle: 'Meet your new memory specialist' },
  { slug: 'memory-doctor-near-me', meetTitle: 'Meet your new memory doctor' },
] as const
const SIGNS = [
  'Trouble finding the right words',
  'Occasional mistakes with managing finances or household bills',
  'Forgetting appointments for upcoming events',
  'Trouble recalling the day of the week or place',
  'Misplacing important items like keys or phone',
]
const MEMORY_FAQ_QUESTIONS = [
  'What kind of specialist will I see?',
  'Is a virtual visit needed?',
  'How does the virtual visit take place?',
  'Can a family member join the visit?',
  'Will insurance cover this?',
]
const TYPEFORM_ID = '01M64J1XGXT19BH7GGWPKJ243K'
const VIRGINIA_CAMPAIGN = '24533466183'

test('the memory pages use the signs, meet, fit, FAQ, and Typeform sections after the hero', () => {
  for (const { slug, meetTitle } of MEMORY_PAGES) {
    const page = landingPages[slug]
    expect(page.sections.map((section) => section.kind), slug).toEqual(['signs', 'meetDoctor', 'fit', 'faq', 'typeform'])
    expect(page.practiceFacts, slug).toBe(false)
    const [signs, meet, fit, , typeform] = page.sections
    expect(signs.kind === 'signs' ? signs.title : '', slug).toBe('What are signs of memory & thinking issues')
    expect(meet.kind === 'meetDoctor' ? meet.title : '', slug).toBe(meetTitle)
    expect(fit.kind === 'fit' ? fit.eyebrow : '', slug).toBe('Who is a good fit')
    expect(typeform.kind === 'typeform' ? typeform.title : '', slug).toBe('Not sure if this care is right for you?')
    expect(page.faqs.map(([question]) => question), slug).toEqual(MEMORY_FAQ_QUESTIONS)
    expect(JSON.stringify(page), slug).not.toMatch(DASHES)
  }
  // Virginia never claims a board-certified neurologist or a ranking. The state-neutral page keeps the
  // Maryland wording and swaps to the Virginia wording for Virginia visitors.
  const [, vaAnswer] = landingPages['memory-specialist-virginia'].faqs[0]
  expect(vaAnswer).toContain('clinician licensed in Virginia')
  expect(vaAnswer).not.toMatch(/board-certified|top 2%/)
  const [, mdAnswer] = landingPages['memory-specialist-maryland'].faqs[0]
  expect(mdAnswer).toContain('board-certified neurology doctor')
  const [, nearMeAnswer, nearMeVaAnswer] = landingPages['memory-doctor-near-me'].faqs[0]
  expect(nearMeAnswer).toContain('board-certified neurology doctor')
  expect(nearMeVaAnswer).toBe(vaAnswer)
})

test('no landing page mentions the request form', () => {
  for (const slug of landingSlugs) {
    const text = JSON.stringify(landingPages[slug])
    expect(text, slug).not.toMatch(/request form|request online|send the request/i)
    if (!evaluationSlugs.includes(slug)) expect(text, slug).not.toMatch(/short form|the form/i)
  }
})

test('homepage hero buttons share one row, 16px apart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const actions = page.locator('.hero-actions')
  const primary = await boxOf(actions.getByRole('button', { name: 'Speak with a neurologist' }))
  const secondary = await boxOf(actions.getByRole('button', { name: 'Learn more' }))
  expect(sameRow(primary, secondary)).toBe(true)
  expect(horizontalGap(primary, secondary)).toBeCloseTo(16, 0)
})

for (const width of [1280, 1440]) {
  test.describe(`landing CTA rows at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })

    test('hero buttons stay 16px apart and closing pairs stay paired', async ({ page }) => {
      for (const slug of sharedLayoutSlugs) {
        await page.goto(`/${slug}`)
        const landing = page.locator(`.landing-page[data-landing="${slug}"]`)
        const hero = await boxOf(landing.locator('[data-cta-location="hero"]'))
        const phone = await boxOf(landing.locator('.landing-hero-buttons .landing-phone'))
        const gap = horizontalGap(hero, phone)
        expect(sameRow(hero, phone), slug).toBe(true)
        expect(gap, slug).toBeCloseTo(16, 0)
        // The evaluation-form pages on the main-site layout have a book link under the buttons instead of the note.
        const underButtons = landingPages[slug].funnel === 'evaluationForm' && isMemoryRedesignSlug(slug)
          ? await boxOf(landing.locator('.landing-hero-book'))
          : await boxOf(landing.locator(`#${slug}-reassurance`))
        expect(underButtons.y, slug).toBeGreaterThanOrEqual(Math.max(hero.y + hero.height, phone.y + phone.height) - 1)
        expect(underButtons.x, slug).toBeLessThanOrEqual(hero.x + 2)

        const closing = landing.locator('.landing-closing .conversion-actions')
        await closing.scrollIntoViewIfNeeded()
        const closingPrimary = await boxOf(closing.locator('[data-cta-location="closing"]'))
        const closingPhone = await boxOf(closing.locator('.landing-phone'))
        expect(sameRow(closingPrimary, closingPhone), `${slug} closing`).toBe(true)
        expect(horizontalGap(closingPrimary, closingPhone), `${slug} closing`).toBeCloseTo(16, 0)
      }
    })
  })
}

test('alzheimers doctor and second opinion hero copy', () => {
  expect(landingPages['alzheimers-doctor-maryland'].h1).toBe("Talk to an Alzheimer's doctor in Maryland")
  expect(landingMeta['alzheimers-doctor-maryland'].title).toBe("See an Alzheimer's Doctor in Maryland | Local Doctor")
  expect(landingPages['alzheimers-doctor-virginia'].h1).toBe("Talk to an Alzheimer's doctor in Virginia")
  expect(landingMeta['alzheimers-doctor-virginia'].title).toBe("See an Alzheimer's Doctor in Virginia | Local Doctor")
  expect(landingPages['memory-specialist-virginia'].h1).toBe('Talk to a memory specialist in Virginia')
  expect(landingPages['alzheimers-second-opinion'].h1).toBe('Get a clear second look')
})

test('dementia evaluation hero uses the approved copy', () => {
  const page = landingPages['dementia-evaluation']
  // Only the h1, subhead, and ctaLabel are read now (MemoryEvaluationLanding.tsx); the rest is left over.
  expect(page.h1).toBe('Is it just aging, or something more?')
  expect(page.subhead).toBe(
    "Occasional forgetfulness is a normal part of life, but ongoing or worsening memory changes are worth talking through with a specialist. If you're thinking about it, it's time to talk about it.",
  )
  expect(page.ctaLabel).toBe('Start evaluation')
})

const BLOOD_TEST_BANNED = /next-day|next day|\btoday\b|fast results|turnaround|lecanemab|donanemab|leqembi|kisunla|aducanumab|\$|\bprice\b|\bcost\b/i

test("alzheimers blood test page states only the confirmed facts", () => {
  const page = landingPages['alzheimers-blood-test']
  expect(page.h1).toBe("Get an Alzheimer's blood test, reviewed by a neurologist")
  expect(page.subhead).toBe(
    'Request the pTau217 blood test before a visit. A board-certified neurologist reviews the results with you.',
  )
  expect(page.ctaLabel).toBe('Get an answer now')
  expect(page.secondaryLink).toEqual({ label: 'Or book a specialist now', location: 'hero_book' })
  expect(page.funnel).toBe('evaluationForm')
  expect(page.faqs.map(([question]) => question)).toEqual([
    'What is pTau217?',
    'Can I request the blood test without a visit?',
    "Does a blood test diagnose Alzheimer's?",
    'What happens after results?',
  ])
  const copy = `${landingMeta['alzheimers-blood-test'].title} ${landingMeta['alzheimers-blood-test'].description} ${JSON.stringify(page)}`
  expect(copy).not.toMatch(DASHES)
  expect(copy).not.toMatch(BLOOD_TEST_BANNED)
  expect(copy.replaceAll('Insurance accepted', '')).not.toMatch(/insurance/i)
  expect(copy).not.toMatch(/request form|short form|the form/i)
})

test('alzheimers blood test CTAs keep allow-listed params and avoid banned claims', async ({ page }) => {
  const search =
    '?gclid=test_gclid_123&gbraid=GB1&wbraid=WB1&utm_source=google&utm_medium=cpc&utm_campaign=camp&utm_term=ptau217&utm_content=ad1&email=jane@example.com&phone=2403765730'
  await page.goto(`/alzheimers-blood-test${search}`)
  const landing = page.locator('.landing-page[data-landing="alzheimers-blood-test"]')
  await expect(landing.locator('h1')).toHaveText("Get an Alzheimer's blood test, reviewed by a neurologist")
  await expect(landing.locator('.landing-subhead')).toHaveText(landingPages['alzheimers-blood-test'].subhead)
  await expect(page.locator('.header-cta')).toHaveText('Get an answer now')

  const kept = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const
  const hero = landing.locator('[data-cta-location="hero"]')
  const secondary = landing.locator('[data-cta-location="hero_book"]')
  await expect(hero).toHaveText('Get an answer now')
  await expect(secondary).toHaveText('Or book a specialist now')
  for (const [locator, pathname] of [
    [hero, '/evaluation'],
    [secondary, '/get-started'],
  ] as const) {
    const href = new URL((await locator.getAttribute('href')) ?? '', 'https://trylocaldoctor.com')
    expect(href.pathname).toBe(pathname)
    for (const key of kept) expect(href.searchParams.get(key), key).toBeTruthy()
    expect(href.searchParams.get('gclid')).toBe('test_gclid_123')
    expect(href.searchParams.get('email')).toBeNull()
    expect(href.searchParams.get('phone')).toBeNull()
    expect(await locator.getAttribute('href')).not.toContain('jane')
  }

  const faq = landing.locator('.sp-faq')
  await faq.getByRole('button', { name: 'What is pTau217?' }).click()
  await expect(faq.locator('article.open p')).toContainText("measures a protein linked to Alzheimer's changes in the brain")
  await faq.getByRole('button', { name: 'Can I request the blood test without a visit?' }).click()
  await expect(faq.locator('article.open p')).toContainText('does not require seeing the neurologist first')
  await faq.getByRole('button', { name: "Does a blood test diagnose Alzheimer's?" }).click()
  await expect(faq.locator('article.open p')).toContainText("A blood test alone does not diagnose Alzheimer's")
  await faq.getByRole('button', { name: 'What happens after results?' }).click()
  await expect(faq.locator('article.open p')).toContainText('reviewed with a board-certified neurologist')

  const text = await landing.innerText()
  expect(text).not.toMatch(DASHES)
  expect(text).not.toMatch(BLOOD_TEST_BANNED)
  expect(text.replaceAll('Insurance accepted', '')).not.toMatch(/insurance/i)
})

test('the static shell for a landing route carries its own head tags', () => {
  const shell = `<html><head>\n    <meta\n      name="description"\n      content="default"\n    />\n    <meta property="og:title" content="default" />\n    <meta\n      property="og:description"\n      content="default"\n    />\n    <title>Default</title>\n  </head><body></body></html>`
  const html = landingHtml(shell, 'alzheimers-second-opinion')
  expect(html).toContain("<title>Alzheimer's or Dementia Second Opinion | Local Doctor</title>")
  expect(html).toContain('<link rel="canonical" href="https://trylocaldoctor.com/alzheimers-second-opinion" />')
  expect(html).toContain('<meta property="og:url" content="https://trylocaldoctor.com/alzheimers-second-opinion" />')
  expect(html).toContain(`content="${landingMeta['alzheimers-second-opinion'].description}"`)
  expect(html).not.toContain('content="default"')
})

test('the homepage hero CTA reads Speak with a neurologist', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.hero-actions').getByRole('button', { name: 'Speak with a neurologist' })).toBeVisible()
})

test('evaluation-form pages send their primary CTAs to the on-site evaluation form', () => {
  expect(landingDestinations.evaluationForm).toEqual({ kind: 'evaluation' })
  expect(resolveDestination(landingDestinations.evaluationForm)).toEqual({ kind: 'evaluation' })
  expect(landingDestinations.evaluation).toEqual({ kind: 'intake' })
  expect(landingDestinations.onlineScreening).toEqual({ kind: 'intake' })
  const formSlugs = landingSlugs.filter((slug) => expectedDestination(slug).kind === 'evaluation')
  expect(formSlugs).toEqual([...evaluationSlugs, 'dementia-test-online', 'alzheimers-blood-test', 'how-is-dementia-diagnosed'])
  expect(isAllowedExternalHref('https://localdoctor.typeform.com/to/abc123')).toBe(true)
  expect(isAllowedExternalHref('https://form.typeform.com/to/abc123')).toBe(true)
  expect(isAllowedExternalHref('http://form.typeform.com/to/abc123')).toBe(false)
  expect(isAllowedExternalHref('https://livspecialtycare.com/start')).toBe(false)
  expect(isAllowedExternalHref('https://typeform.com.evil.example/x')).toBe(false)
  expect(isAllowedExternalHref('not a url')).toBe(false)
  expect(resolveDestination({ kind: 'external', href: 'https://livspecialtycare.com' })).toEqual({ kind: 'intake' })
})

for (const viewport of viewports) {
  test.describe(`landing pages on ${viewport.name}`, () => {
    test.use(viewport.use)

    for (const slug of sharedLayoutSlugs) {
      test(`/${slug} renders, links correctly, and fits the screen`, async ({ page }) => {
        const redesigned = isMemoryRedesignSlug(slug)
        await page.goto(`/${slug}`)
        const landing = page.locator(`.landing-page[data-landing="${slug}"]`)
        await expect(landing).toBeVisible()
        await expect(page.locator('h1')).toHaveCount(1)
        await expect(page.locator('h1')).not.toHaveText(HOME_H1)

        await expect(page).toHaveTitle(landingMeta[slug].title)
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', landingMeta[slug].description)
        await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', landingCanonical(slug))
        await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', landingCanonical(slug))

        const ctas = landing.locator('[data-cta-location]')
        expect(await ctas.count()).toBeGreaterThanOrEqual(2)
        const destination = expectedDestination(slug)
        const secondary = landingPages[slug].secondaryLink
        for (const cta of await ctas.all()) {
          const location = await cta.getAttribute('data-cta-location')
          if (secondary && location === secondary.location) {
            await expect(cta).toHaveText(secondary.label)
            await expect(cta).toHaveAttribute('href', '/get-started')
            continue
          }
          await expect(cta).toHaveText(location === 'hero' ? heroLabelFor(slug) : heroCtaLabels[slug])
          if (destination.kind === 'evaluation') await expect(cta).toHaveAttribute('href', '/evaluation')
          else await expect(cta).toHaveAttribute('href', /^\/get-started/)
        }

        const hero = landing.locator('[data-cta-location="hero"]')
        // The evaluation-form pages on the main-site layout offer a book link instead of the appointments note.
        if (redesigned && landingPages[slug].funnel === 'evaluationForm') {
          await expect(landing.locator(`#${slug}-reassurance`)).toHaveCount(0)
        } else {
          await expect(hero).toHaveAttribute('aria-describedby', `${slug}-reassurance`)
          await expect(landing.locator(`#${slug}-reassurance`)).toHaveText(redesigned ? redesignHero.ctaNote : reassuranceFor(slug))
        }
        await expect(landing.locator('.landing-cta-context')).toHaveCount(0)
        // Virginia pages never say "board-certified": the pre-paint swap rewrites the subhead.
        const subhead = (VIRGINIA_SLUGS as readonly string[]).includes(slug)
          ? landingPages[slug].subhead.replace('A board-certified neurologist', 'A clinician licensed in Virginia')
          : landingPages[slug].subhead
        await expect(landing.locator('.landing-subhead')).toHaveText(subhead)
        if (redesigned) await expect(landing.locator('.landing-lede')).toHaveCount(0)
        else await expect(landing.locator('.landing-lede')).toHaveText(landingPages[slug].lede)
        const buttonRow = landing.locator('.landing-hero-buttons')
        await expect(buttonRow.locator('[data-cta-location="hero"]')).toBeVisible()
        await expect(buttonRow.locator('.landing-phone')).toHaveCount(1)
        if (!redesigned) await expect(buttonRow.locator('.landing-reassurance')).toHaveCount(0)
        const expectedPhone = clinicPhoneForSlug(slug)
        const phone = landing.locator('.landing-phone').first()
        await expect(phone).toBeVisible()
        await expect(phone).toContainText(expectedPhone.display)
        await expect(phone).toHaveAttribute('href', expectedPhone.tel)

        const tels = await landing.locator('a[href^="tel:"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
        expect(tels.length).toBeGreaterThan(0)
        expect(new Set(tels)).toEqual(new Set([expectedPhone.tel]))

        await expect(page.locator('.header-phone')).toHaveText(expectedPhone.display)
        await expect(page.locator('.header-phone')).toHaveAttribute('href', expectedPhone.tel)
        await expect(page.locator('.footer-identity').first()).toHaveText(`Phone: ${expectedPhone.display}`)

        const jsonLd = page.locator('script#blog-article-jsonld')
        if ((VIRGINIA_SLUGS as readonly string[]).includes(slug)) {
          await expect(jsonLd).toHaveCount(1)
          const data = JSON.parse((await jsonLd.textContent()) ?? '{}') as { telephone?: string; areaServed?: { name?: string } }
          expect(data.telephone).toBe(expectedPhone.telephone)
          expect(data.areaServed?.name).toBe('Virginia')
          expect(JSON.stringify(data)).not.toContain('240')
        } else {
          await expect(jsonLd).toHaveCount(0)
        }

        const hrefs = await page.locator('a[href]').evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
        expect(hrefs.filter((href) => /livspecialtycare/i.test(href))).toEqual([])
        for (const href of hrefs.filter((value) => value.startsWith('#'))) {
          await expect(page.locator(href)).toHaveCount(1)
        }

        const text = await page.locator('main').innerText()
        expect(text).not.toMatch(DASHES)
        expect(text).not.toMatch(/livspecialtycare|LIV Specialty/i)

        await page.waitForLoadState('load')
        await page.evaluate(() => document.fonts.ready)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(overflow).toBeLessThanOrEqual(0)

        const heroBox = await hero.boundingBox()
        const phoneBox = await phone.boundingBox()
        const hasNote = !(redesigned && landingPages[slug].funnel === 'evaluationForm')
        const reassuranceBox = hasNote ? await landing.locator(`#${slug}-reassurance`).boundingBox() : heroBox
        expect(heroBox, 'hero CTA').not.toBeNull()
        expect(phoneBox, 'phone CTA').not.toBeNull()
        expect(reassuranceBox, 'reassurance').not.toBeNull()
        const fold = viewport.use.viewport.height
        if (viewport.name === 'desktop') {
          expect(heroBox!.y + heroBox!.height, 'hero CTA above the fold').toBeLessThanOrEqual(fold)
          expect(phoneBox!.y + phoneBox!.height, 'phone above the fold').toBeLessThanOrEqual(fold)
          expect(reassuranceBox!.y + reassuranceBox!.height, 'reassurance above the fold').toBeLessThanOrEqual(fold)
        }
        // The call-back form is the main ask: its heading and first field sit above the fold on every screen.
        // The main-site layout pages have no call-back form; their hero buttons are the ask.
        if (redesigned) {
          await expect(landing.locator('.callback-card')).toHaveCount(0)
        } else {
          const formTitle = await landing.locator('.landing-hero .callback-card h2').boundingBox()
          const formFirstField = await landing.locator('.landing-hero .callback-card input[name="name"]').boundingBox()
          expect(formTitle, 'call-back heading').not.toBeNull()
          expect(formTitle!.y + formTitle!.height, 'call-back heading above the fold').toBeLessThanOrEqual(fold)
          expect(formFirstField!.y + formFirstField!.height, 'call-back first field above the fold').toBeLessThanOrEqual(fold)
        }
        if (viewport.name === 'desktop') {
          expect(sameRow(heroBox!, phoneBox!), 'hero and phone share a row').toBe(true)
          expect(horizontalGap(heroBox!, phoneBox!), 'hero to phone gap').toBeCloseTo(16, 0)
          if (hasNote) {
            expect(reassuranceBox!.y).toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height - 1)
            expect(reassuranceBox!.y).toBeGreaterThanOrEqual(phoneBox!.y + phoneBox!.height - 1)
          }
        } else if (redesigned && !hasNote) {
          // No note on these pages: the phone button stacks right under the hero button.
          expect(phoneBox!.y, 'phone stacks under the hero button').toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height - 1)
          expect(Math.abs(heroBox!.width - phoneBox!.width), 'stacked buttons match width').toBeLessThanOrEqual(2)
        } else if (redesigned) {
          // The note sits right under Book now, then the phone button stacks below it.
          expect(reassuranceBox!.y, 'note under the hero button').toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height - 1)
          expect(phoneBox!.y, 'phone stacks under the note').toBeGreaterThanOrEqual(reassuranceBox!.y + reassuranceBox!.height - 1)
          expect(Math.abs(heroBox!.width - phoneBox!.width), 'stacked buttons match width').toBeLessThanOrEqual(2)
        } else {
          expect(phoneBox!.y, 'phone stacks under the hero button').toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height - 1)
          expect(reassuranceBox!.y, 'reassurance follows both buttons').toBeGreaterThanOrEqual(phoneBox!.y + phoneBox!.height - 1)
          expect(Math.abs(heroBox!.width - phoneBox!.width), 'stacked buttons match width').toBeLessThanOrEqual(2)
        }
      })
    }

    test('every internal link on the landing pages opens a real page', async ({ page }) => {
      const internal = new Set<string>()
      for (const slug of landingSlugs) {
        await page.goto(`/${slug}`)
        const hrefs = await page.locator('main a[href^="/"]').evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
        hrefs.forEach((href) => internal.add(href.split('#')[0]))
      }
      internal.delete('/')
      // Ads landing pages drop the site menu and the related pages block, so only page CTAs remain.
      expect(internal.size).toBeGreaterThan(0)
      for (const href of internal) {
        await page.goto(href)
        await expect(page.locator('h1').first(), href).toBeVisible()
        await expect(page.locator('h1').first(), href).not.toHaveText(HOME_H1)
        expect(new URL(page.url()).pathname, href).toBe(href)
      }
    })

    test('the hero CTA opens its destination from each landing page', async ({ page }) => {
      for (const slug of landingSlugs) {
        await page.goto(`/${slug}`)
        const heroLabel = isEvaluationLandingSlug(slug) ? 'Get an answer now' : heroLabelFor(slug)
        await expect(page.locator('[data-cta-location="hero"]')).toHaveText(heroLabel)
        await page.locator('[data-cta-location="hero"]').click()
        const destination = expectedDestination(slug)
        if (destination.kind === 'evaluation') {
          await expect(page).toHaveURL(/\/evaluation$/)
          await expect(page.locator('h1')).toHaveText('Start your evaluation')
          await page.goBack()
          await expect(page).toHaveURL(new RegExp(`/${slug}$`))
          await expect(page.locator(isEvaluationLandingSlug(slug) ? '.memory-eval' : `.landing-page[data-landing="${slug}"]`)).toBeVisible()
          continue
        }
        await expect(page).toHaveURL(/\/get-started$/)
        await expect(page.locator('#book .calendly-inline-widget')).toHaveAttribute('data-url', /^https:\/\/calendly\.com\/local-doctor\//)
        expect(await page.evaluate(() => window.scrollY)).toBe(0)
        await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://trylocaldoctor.com/get-started')
      }
    })

    for (const slug of memoryRedesignSlugs) {
      test(`/${slug} uses the main-site layout: standard navigation, home-style hero, no eyebrows`, async ({ page }) => {
        const isVirginia = (VIRGINIA_SLUGS as readonly string[]).includes(slug)
        await page.goto(`/${slug}`)
        const landing = page.locator(`.landing-page[data-landing="${slug}"]`)

        // Standard top navigation, with Get started as the header button.
        await expect(page.locator('.site-header-minimal')).toHaveCount(0)
        if (viewport.name === 'desktop') {
          await expect(page.locator('.site-header .desktop-nav')).toBeVisible()
          await expect(page.locator('.site-header .desktop-nav button', { hasText: 'How it works' })).toBeVisible()
        } else {
          await expect(page.locator('.site-header .menu-button')).toBeVisible()
        }
        await expect(page.locator('.header-cta')).toHaveText('Get started')

        // Hero: the home photo and wash, no form or facts card, four bullets, Book now, the note, the phone, three pills.
        await expect(landing.locator('.landing-hero-photo')).toHaveAttribute('src', '/assets/hero-home-family.webp')
        await expect(landing.locator('.hero-overlay')).toHaveCount(1)
        await expect(landing.locator('.callback-card, .landing-facts, .landing-hero-form')).toHaveCount(0)
        await expect(landing.locator('.landing-hero-bullets li')).toHaveText(redesignHero.bullets.map((bullet) => (slug.endsWith('-virginia') ? bullet.replace('neurology doctors', 'neurology specialists') : bullet)))
        const book = landing.locator('[data-cta-location="hero"]')
        await expect(book).toHaveText(redesignHero.ctaLabel)
        await expect(book).toHaveClass(/primary/)
        await expect(book).toHaveAttribute('href', /^\/get-started/)
        await expect(landing.locator('.landing-appointments')).toHaveText(redesignHero.ctaNote)
        await expect(landing.locator('.landing-hero-buttons .landing-phone')).toHaveCount(1)
        const pills = redesignHero.pills.map((pill) => pill.label)
        // Virginia never says "board-certified": the first pill names a Virginia-licensed clinician instead.
        if (isVirginia) pills[0] = 'Clinicians licensed in Virginia'
        await expect(landing.locator('.landing-trust-pills li')).toHaveText(pills)
        await expect(landing.locator('.landing-trust-pills li svg')).toHaveCount(3)
        const pillColors = await landing.locator('.landing-trust-pills li').first().evaluate((item) => {
          const style = getComputedStyle(item)
          return { color: style.color, border: style.borderTopColor }
        })
        expect(pillColors.color).toBe('rgb(22, 101, 52)')
        expect(pillColors.border).toBe('rgb(22, 101, 52)')
        if (isVirginia) expect((await landing.locator('.landing-hero-redesign').innerText()).toLowerCase()).not.toContain('board-certified')

        // No small all-caps eyebrow above any section heading, including the FAQ and the practice facts. The one
        // exception is the memory pages' "Who is a good fit" label, which the page copy asks for.
        const hasFit = landingPages[slug].sections.some((section) => section.kind === 'fit' || section.kind === 'alzFit')
        if (hasFit) await expect(landing.locator('.eyebrow')).toHaveText(['Who is a good fit'])
        else await expect(landing.locator('.eyebrow')).toHaveCount(0)
      })
    }

    test('the older ads pages show the site menu but no related pages, and keep phone, FAQ, and legal links', async ({ page }) => {
      await page.goto('/alzheimers-second-opinion')
      await expect(page.locator('.landing-related')).toHaveCount(0)
      await expect(page.locator('.site-header-minimal')).toHaveCount(0)
      await expect(page.locator('.site-header .menu-button, .site-header .desktop-nav').first()).toBeAttached()
      await expect(page.locator('.site-header a[href^="tel:"]').first()).toBeAttached()
      await expect(page.locator('.sp-faq')).toBeVisible()
      await expect(page.locator('footer a[href="/privacy"]').first()).toBeAttached()
    })
  })
}

test.describe('the online dementia test page', () => {
  test('says plainly that no online screening is offered and does not pose as a test', async ({ page }) => {
    await page.goto('/dementia-test-online')
    const landing = page.locator('.landing-page')
    await expect(landing.locator('h1')).toHaveText('Skip the online dementia test')
    await expect(landing.locator('.landing-subhead')).toContainText('video visit with a board-certified neurologist, not a quiz')
    await expect(landing.locator('.landing-facts')).toHaveCount(0)
    await expect(landing.locator('#three-steps')).toContainText('Local Doctor does not currently offer an online screening tool')
    await expect(landing.locator('#three-steps')).toContainText('Screening')
    await expect(landing.locator('#three-steps')).toContainText('Evaluation')
    await expect(landing.locator('#three-steps')).toContainText('Diagnosis')

    // No quiz controls anywhere. The call-back form is gone from this page too.
    const controls = await landing
      .locator('form, input, select, textarea, [role="radiogroup"], [role="slider"]')
      .evaluateAll((items) => items.filter((item) => !item.closest('.callback-card')).length)
    expect(controls).toBe(0)
    const actionLabels = await landing.locator('a, button').evaluateAll((items) => items.map((item) => item.textContent?.trim() ?? ''))
    expect(actionLabels.filter((label) => /start (online|the)? ?(test|screen)|take (the|a) test|begin (test|quiz)|coming soon/i.test(label))).toEqual([])
    expect(await landing.innerText()).not.toMatch(/coming soon|waitlist/i)
  })
})

// posthog-js ignores headless Chrome, so present as plain Chrome (same as tests/posthog.spec.ts).
test.describe('CTA attribution', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' })

  function decode(request: Request): string {
    const buffer = request.postDataBuffer()
    if (!buffer) return ''
    let text: string
    try {
      text = gunzipSync(buffer).toString('utf8')
    } catch {
      text = buffer.toString('utf8')
    }
    if (text.startsWith('data=')) text = Buffer.from(decodeURIComponent(text.slice(5)), 'base64').toString('utf8')
    return text
  }

  async function recordEvents(page: Page) {
    const events: { event: string; properties: Record<string, unknown> }[] = []
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false })
      Object.defineProperty(navigator, 'userAgentData', { get: () => undefined })
    })
    await page.route('**/__posthog/**', async (route) => {
      const request = route.request()
      if (request.method() === 'POST') {
        try {
          const parsed = JSON.parse(decode(request))
          const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.batch) ? parsed.batch : [parsed]
          for (const item of list) if (typeof item?.event === 'string') events.push(item)
        } catch {
          // Non-JSON bodies (replay chunks) are not events.
        }
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    })
    return events
  }

  test('a landing CTA reports the source page and button slot only', async ({ page }) => {
    const events = await recordEvents(page)
    await page.goto('/memory-evaluation')
    const cta = page.locator('.memory-eval [data-cta-location="hero"]')
    await expect(cta).toHaveAttribute('href', '/evaluation')
    // Stay on the page so the recorded events are not cut off by leaving for Typeform.
    // Navigation itself is covered by the hero CTA test above.
    await page.evaluate(() => document.addEventListener('click', (event) => event.preventDefault(), true))
    await cta.click()
    await expect
      .poll(() => events.find((e) => e.event === 'eligibility_check_started')?.properties, { timeout: 20_000 })
      .toMatchObject({ source_path: '/memory-evaluation', cta_location: 'hero' })
  })
})

test.describe('screenshots', () => {
  test.skip(!process.env.SCREENSHOT_DIR, 'Set SCREENSHOT_DIR to capture landing page screenshots.')

  for (const viewport of viewports) {
    test.describe(viewport.name, () => {
      test.use(viewport.use)
      for (const slug of landingSlugs) {
        test(`capture /${slug}`, async ({ page }) => {
          const dir = process.env.SCREENSHOT_DIR!
          mkdirSync(dir, { recursive: true })
          await page.goto(`/${slug}`)
          await page.waitForLoadState('load')
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: `${dir}/${viewport.name}-${slug}-hero.png` })
          await page.screenshot({ path: `${dir}/${viewport.name}-${slug}-full.png`, fullPage: true })
        })
      }
    })
  }
})

test.describe('ad-matched headlines (?h=)', () => {
  for (const [path, expected] of [
    ['/dementia-test-online?h=tested', 'Getting tested for dementia in Maryland'],
    ['/dementia-test-online?h=tested&utm_campaign=24533466183', 'Getting tested for dementia in Virginia'],
    ['/alzheimers-doctor-virginia?h=tested', "Getting tested for Alzheimer's in Virginia"],
    ['/memory-specialist-maryland?h=specialist', 'See a memory specialist in Maryland, by video'],
    ['/dementia-test-online?h=unknown', landingPages['dementia-test-online'].h1],
    ['/dementia-test-online', landingPages['dementia-test-online'].h1],
  ] as const) {
    test(`${path} shows "${expected}"`, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('h1')).toHaveText(expected)
    })
  }

  test('the dementia FAQ answers how testing works without an online test claim', () => {
    const faq = landingPages['dementia-evaluation'].faqs.find(([question]) => question === 'How do I get tested for dementia?')
    expect(faq?.[1]).toContain("Testing starts with a neurologist's evaluation.")
    expect(faq?.[1]).toContain('Quest or LabCorp near you')
  })
})

// The memory pages share their sections with /memory-evaluation (src/landing/MemoryEvaluationLanding.tsx), so the
// carousel mechanics are covered in memory-evaluation-landing.spec.ts. These tests cover the three landing pages.
// The memory pages share their sections with /memory-evaluation (src/landing/MemoryEvaluationLanding.tsx), so the
// carousel mechanics are covered in memory-evaluation-landing.spec.ts. These tests cover the three landing pages.
for (const viewport of viewports) {
  test.describe(`memory pages sections on ${viewport.name}`, () => {
    test.use(viewport.use)

    for (const { slug, meetTitle } of MEMORY_PAGES) {
      test(`/${slug} shows the new sections in order`, async ({ page }) => {
        await page.goto(`/${slug}`)
        const landing = page.locator(`.landing-page[data-landing="${slug}"]`)
        // The hero's call-back form has its own h2 but is not a direct child. Then the five sections, then the closing panel.
        const headings = await landing.locator(':scope > section h2').evaluateAll((nodes) => nodes.map((node) => node.textContent?.trim() ?? ''))
        expect(headings.slice(0, 5)).toEqual([
          'What are signs of memory & thinking issues',
          meetTitle,
          'Is a cognitive evaluation right for you?',
          landingPages[slug].faqTitle,
          'Not sure if this care is right for you?',
        ])
        await expect(landing.locator('.me-signs-section .section-intro p')).toContainText('our specialists can help guide you')
        await expect(landing.locator('#steps .eyebrow')).toHaveCount(0)
        await expect(landing.locator('#steps .sp-steps li')).toHaveCount(4)
        await expect(landing.locator('.sp-split .eyebrow')).toHaveText('Who is a good fit')
        await expect(landing.locator('.sp-fit-card li')).toHaveCount(5)
        // The about-us practice facts block and the mid-page band are not part of these pages.
        await expect(landing.getByText('Who you will see, and who we are.')).toHaveCount(0)
        await expect(landing.locator('.landing-mid-cta')).toHaveCount(0)
        await expect(landing.locator('.landing-closing')).toBeVisible()
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(overflow).toBeLessThanOrEqual(0)
      })

      test(`/${slug} FAQ starts collapsed with no FAQ label`, async ({ page }) => {
        await page.goto(`/${slug}`)
        const faq = page.locator('.me-faq')
        await expect(faq).toHaveCount(1)
        await expect(faq.locator('.eyebrow')).toHaveCount(0)
        await expect(faq.locator('.faq-accordion article')).toHaveCount(5)
        await expect(faq.locator('button[aria-expanded="true"]')).toHaveCount(0)
        await expect(faq.locator('.faq-accordion article p')).toHaveCount(0)
        await faq.getByRole('button', { name: 'Will insurance cover this?' }).click()
        await expect(faq.locator('article.open p')).toContainText('one free evaluation per person')
        await faq.getByRole('button', { name: 'Is a virtual visit needed?' }).click()
        await expect(faq.locator('article.open')).toHaveCount(1)
        await expect(faq.locator('article.open p')).toContainText('review symptoms, history, medications')
        // Less room above and below than the signs section.
        const compact = await faq.evaluate((node) => parseFloat(getComputedStyle(node).paddingTop))
        const usual = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.me-signs-section')!).paddingTop))
        expect(compact).toBeLessThan(usual)
      })

      test(`/${slug} has the Typeform embed with the call-or-text line`, async ({ page }) => {
        await page.goto(`/${slug}`)
        const section = page.locator('.me-form-section')
        // The form loads when the section is about to scroll into view, not with the page.
        await expect(section.locator('[data-tf-live]')).toHaveCount(0)
        await section.scrollIntoViewIfNeeded()
        await expect(section.getByRole('heading', { level: 2 })).toHaveText('Not sure if this care is right for you?')
        const expectedPhone = clinicPhoneForSlug(slug)
        const line = section.locator('.section-intro p')
        await expect(line).toHaveText(`Call/text us at ${expectedPhone.display} or fill out the form below and we can reach out to you to help you find out.`)
        await expect(line.locator('a')).toHaveAttribute('href', expectedPhone.tel)
        await expect(section.locator(`[data-tf-live="${TYPEFORM_ID}"]`)).toHaveCount(1)
        await expect(page.locator('script[src="//embed.typeform.com/next/embed.js"]')).toHaveCount(1)
      })

      test(`/${slug} signs cards: four in view on a wide screen, rows of two on a phone`, async ({ page }) => {
        await page.goto(`/${slug}`)
        const cards = page.locator('.me-sign:not(.me-sign-repeat)')
        await expect(cards).toHaveCount(5)
        for (const [index, text] of SIGNS.entries()) await expect(cards.nth(index)).toContainText(text)
        if (viewport.name === 'desktop') {
          const inView = await page.locator('.me-sign').evaluateAll((els) => {
            const frame = document.querySelector('.me-signs-viewport')!.getBoundingClientRect()
            return els.filter((el) => {
              const box = el.getBoundingClientRect()
              return box.left >= frame.left - 2 && box.right <= frame.right + 2
            }).length
          })
          expect(inView).toBe(4)
          await expect(page.locator('.me-signs-controls')).toBeVisible()
        } else {
          const lefts = await cards.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))
          expect(new Set(lefts).size).toBe(2)
          await expect(page.locator('.me-signs-controls')).toBeHidden()
        }
      })
    }
  })
}

test.describe('memory pages Virginia wording', () => {
  test('the Virginia page never says board-certified in its FAQ', async ({ page }) => {
    await page.goto('/memory-specialist-virginia')
    const faq = page.locator('.me-faq')
    for (const button of await faq.locator('.faq-accordion button').all()) {
      await button.click()
      await expect(faq.locator('article.open p')).not.toContainText(/board-certified|top 2%/)
    }
    await faq.getByRole('button', { name: 'What kind of specialist will I see?' }).click()
    await expect(faq.locator('article.open p')).toHaveText('You would see a clinician licensed in Virginia who specializes in memory and thinking changes. We have top rated neurology specialists in the country.')
  })

  test('the near-me page shows Maryland wording, and Virginia wording to Virginia visitors', async ({ page }) => {
    await page.goto('/memory-doctor-near-me')
    await page.locator('.me-faq').getByRole('button', { name: 'What kind of specialist will I see?' }).click()
    await expect(page.locator('.me-faq article.open p')).toContainText('board-certified neurology doctor')
    await page.goto(`/memory-doctor-near-me?utm_campaign=${VIRGINIA_CAMPAIGN}`)
    await page.locator('.me-faq').getByRole('button', { name: 'What kind of specialist will I see?' }).click()
    await expect(page.locator('.me-faq article.open p')).toHaveText('You would see a clinician licensed in Virginia who specializes in memory and thinking changes. We have top rated neurology specialists in the country.')
  })
})

const ALZ_DOCTOR_PAGES = ['alzheimers-doctor-maryland', 'alzheimers-doctor-virginia'] as const

test.describe("Alzheimer's doctor pages sections", () => {
  for (const slug of ALZ_DOCTOR_PAGES) {
    test(`/${slug} shows the new sections in order`, async ({ page }) => {
      await page.goto(`/${slug}`)
      const landing = page.locator(`.landing-page[data-landing="${slug}"]`)
      const headings = await landing.locator(':scope > section h2').evaluateAll((nodes) => nodes.map((node) => node.textContent?.trim() ?? ''))
      expect(headings.slice(0, 5)).toEqual([
        "Meet the best Alzheimer's doctors in the country",
        'As easy as it gets',
        "Is an Alzheimer's evaluation right for you?",
        'Frequently asked questions',
        'Not sure if we can help?',
      ])
      await expect(landing.locator('#doctors .landing-cards article')).toHaveCount(6)
      await expect(landing.locator('#steps .sp-steps li')).toHaveCount(4)
      await expect(landing.locator('.sp-split .eyebrow')).toHaveText('Who is a good fit')
      await expect(landing.getByText('Who you will see, and who we are.')).toHaveCount(0)
      await expect(landing.locator('.landing-closing')).toBeVisible()
      if (slug.endsWith('virginia')) {
        for (const id of ['#doctors', '#steps']) await expect(landing.locator(id)).not.toContainText(/board-certified|neurologist|top 2%/i)
      }
    })

    test(`/${slug} FAQ starts collapsed, has no FAQ label, and links the treatments`, async ({ page }) => {
      await page.goto(`/${slug}`)
      const faq = page.locator('.me-faq')
      await expect(faq.locator('.eyebrow')).toHaveCount(0)
      await expect(faq.locator('.faq-accordion article')).toHaveCount(7)
      await expect(faq.locator('button[aria-expanded="true"]')).toHaveCount(0)
      await faq.getByRole('button', { name: "What treatment options are there for Alzheimer's?" }).click()
      await expect(faq.locator('article.open a[href="/services/leqembi"]')).toHaveCount(1)
      await expect(faq.locator('article.open a[href="/services/kisunla"]')).toHaveCount(1)
    })

    test(`/${slug} has the Typeform with the call-or-text line`, async ({ page }) => {
      await page.goto(`/${slug}`)
      const section = page.locator('.me-form-section')
      await section.scrollIntoViewIfNeeded()
      const expectedPhone = clinicPhoneForSlug(slug)
      await expect(section.locator('.section-intro p')).toHaveText(`Call/text us at ${expectedPhone.display} or fill out the form below and we can reach out to you to help you find out.`)
      await expect(section.locator(`[data-tf-live="${TYPEFORM_ID}"]`)).toHaveCount(1)
    })
  }
})
