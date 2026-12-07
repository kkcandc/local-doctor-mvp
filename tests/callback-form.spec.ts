import { expect, test, type Page } from '@playwright/test'

const gaId = 'G-PR7CJ8TK79'
const adsLabel = 'AW-18413556843/8Ej9CNz-7cMdEOuoosxE'
const pages = ['/lp/a', '/lp/b', '/lp/c']
// Every intent landing page uses a main-site hero, which has no call-back form.
const formFreePages = [
  '/dementia-neurologist',
  '/alzheimers-second-opinion',
  '/dementia-second-opinion',
  '/dementia-test-online',
  '/alzheimers-blood-test',
  '/how-is-dementia-diagnosed',
  '/alzheimers-doctor-maryland',
  '/alzheimers-doctor-virginia',
  '/memory-doctor-near-me',
  '/memory-specialist-maryland',
  '/memory-specialist-virginia',
]
const banned = ['leqembi', 'kisunla', 'lecanemab', 'donanemab', '\u2014', 'free', 'low cost', 'today', 'next-day', 'within days', 'this week', 'online diagnosis']

type Hit = unknown[]

async function dataLayerHits(page: Page): Promise<Hit[]> {
  return page.evaluate(() => {
    const layer = (window as { dataLayer?: unknown[] }).dataLayer ?? []
    return layer.map((item) => (item && typeof item === 'object' && 'length' in item ? Array.from(item as ArrayLike<unknown>) : [])).filter((entry) => entry.length > 0)
  })
}

async function stubCallback(page: Page, status = 200, body: Record<string, unknown> = { ok: true }) {
  const requests: Record<string, unknown>[] = []
  await page.route('**/api/callback', async (route) => {
    requests.push(route.request().postDataJSON())
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
  })
  return requests
}

async function fill(page: Page) {
  const form = page.locator('[data-callback-form]')
  await form.getByLabel('Your name').fill('Test Person')
  await form.getByLabel('Best phone number').fill('(301) 555-0142')
  await form.getByLabel('Evening').check()
  await form.getByLabel('For a loved one').check()
  await form.getByLabel('Anything you would like us to know').fill('Test note, please ignore.')
}

for (const path of pages) {
  test(`${path} shows the call-back form and keeps the tap-to-call link`, async ({ page }) => {
    await page.goto(path)
    const card = page.locator('.callback-card')
    await expect(card).toHaveCount(1)
    await expect(card.locator('h2')).toHaveText('Talk with our care team')
    await expect(card.getByRole('button', { name: 'Request a call back' })).toBeVisible()
    await expect(card.locator('a[href^="tel:"]')).toHaveCount(1)
    await expect(card).toContainText('call or text the number you provided')
    const text = (await card.innerText()).toLowerCase()
    for (const word of banned) expect(text, `${word} in the form on ${path}`).not.toContain(word)
    expect(text).not.toMatch(/\bnow\b/)
    expect(text).not.toContain('board-certified')
  })
}

for (const path of formFreePages) {
  test(`${path} has no call-back form`, async ({ page }) => {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('.callback-card, [data-callback-form]')).toHaveCount(0)
  })
}

test('the form shows validation messages and sends nothing when fields are missing', async ({ page }) => {
  const requests = await stubCallback(page)
  await page.goto('/lp/b')
  await page.getByRole('button', { name: 'Request a call back' }).click()
  await expect(page.getByText('Please enter your name.')).toBeVisible()
  await expect(page.getByText('Please enter a 10 digit phone number.')).toBeVisible()
  await expect(page.getByText('Please choose a time of day.')).toBeVisible()
  await expect(page.getByText('Please choose who this is for.')).toBeVisible()
  await expect(page.getByText('Please choose Maryland or Virginia.')).toBeVisible()
  expect(requests).toHaveLength(0)
})

for (const path of ['/lp/a', '/lp/b', '/lp/c']) {
  test(`${path}: a successful submit posts the request and fires the conversion with no personal data`, async ({ page }) => {
    const requests = await stubCallback(page)
    await page.goto(`${path}?gclid=TEST_GCLID&utm_source=google&utm_campaign=24437868713&email=jane@example.com`)
    await page.waitForFunction(() => typeof (window as { gtag?: unknown }).gtag === 'function')
    await fill(page)
    await page.locator('[data-callback-form]').getByLabel('Maryland').check()

    // Nothing is sent to Google before the server accepts the form.
    const before = await dataLayerHits(page)
    expect(before.some((hit) => hit[1] === 'callback_request_submit')).toBe(false)

    await page.getByRole('button', { name: 'Request a call back' }).click()
    await expect(page.locator('.callback-sent h2')).toHaveText('Thank you. We have your request.')
    await expect(page.locator('.callback-sent h2')).toBeFocused()

    expect(requests).toHaveLength(1)
    expect(requests[0]).toMatchObject({
      name: 'Test Person',
      phone: '(301) 555-0142',
      bestTime: 'evening',
      relationship: 'loved_one',
      state: 'MD',
      note: 'Test note, please ignore.',
      website: '',
    })
    const source = requests[0].source as { path: string; params: Record<string, string> }
    expect(source.params).toEqual({ gclid: 'TEST_GCLID', utm_source: 'google', utm_campaign: '24437868713' })
    expect(source.path).toBe(path)

    const hits = (await dataLayerHits(page)).filter((hit) => hit[0] === 'event')
    const ga = hits.filter((hit) => hit[1] === 'callback_request_submit')
    expect(ga).toHaveLength(1)
    const gaParams = ga[0][2] as Record<string, string>
    expect(gaParams.send_to).toBe(gaId)
    expect(gaParams.form_name).toBe('callback_request')
    expect(Object.keys(gaParams).sort()).toEqual(['form_name', 'page_path', 'send_to', ...(path.startsWith('/lp/') ? ['lp_variant'] : [])].sort())
    const conversions = hits.filter((hit) => hit[1] === 'conversion' && (hit[2] as { send_to?: string }).send_to === adsLabel)
    expect(conversions).toHaveLength(1)
    expect(conversions[0][2]).toEqual({ send_to: adsLabel })

    const everything = JSON.stringify(await dataLayerHits(page))
    for (const secret of ['Test Person', '0142', '301', 'Test note', 'loved_one', 'evening', 'jane@example.com']) {
      expect(everything, `${secret} reached the data layer`).not.toContain(secret)
    }
  })
}

test('a server error shows the phone fallback and fires no conversion', async ({ page }) => {
  await stubCallback(page, 503, { ok: false, error: 'not_configured' })
  await page.goto('/lp/c')
  await page.waitForFunction(() => typeof (window as { gtag?: unknown }).gtag === 'function')
  await fill(page)
  await page.locator('[data-callback-form]').getByLabel('Maryland').check()
  await page.getByRole('button', { name: 'Request a call back' }).click()
  await expect(page.getByRole('alert')).toContainText('We could not send your request')
  await expect(page.getByRole('alert').locator('a[href="tel:+12403765730"]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Request a call back' })).toBeEnabled()
  const hits = await dataLayerHits(page)
  expect(hits.some((hit) => hit[1] === 'callback_request_submit')).toBe(false)
  expect(hits.some((hit) => JSON.stringify(hit).includes('8Ej9CNz'))).toBe(false)
})

test('an HTML 200 from a host with no endpoint is not treated as success', async ({ page }) => {
  await page.route('**/api/callback', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }))
  await page.goto('/lp/b')
  await fill(page)
  await page.locator('[data-callback-form]').getByLabel('Maryland').check()
  await page.getByRole('button', { name: 'Request a call back' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('.callback-sent')).toHaveCount(0)
})

test('Virginia ads preselect Virginia and show the Virginia number', async ({ page }) => {
  const requests = await stubCallback(page)
  await page.goto('/lp/b?utm_campaign=24533466183')
  const form = page.locator('[data-callback-form]')
  await expect(form.getByLabel('Virginia')).toBeChecked()
  await expect(form.getByLabel('Maryland')).not.toBeChecked()
  await expect(page.locator('.callback-card a[href="tel:+15716095338"]')).toHaveCount(1)
  await form.getByLabel('Your name').fill('Test Person')
  await form.getByLabel('Best phone number').fill('5716095338')
  await form.getByLabel('Morning').check()
  await form.getByLabel('For me').check()
  await page.getByRole('button', { name: 'Request a call back' }).click()
  await expect(page.locator('.callback-sent')).toBeVisible()
  expect(requests[0]).toMatchObject({ state: 'VA', relationship: 'self', bestTime: 'morning', note: '' })
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  for (const path of ['/lp/a', '/lp/b', '/lp/c']) {
    test(`${path}: heading, name and phone fields are above the fold, with no sideways scroll`, async ({ page }) => {
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)
      const fold = 844
      for (const target of [page.locator('.callback-card h2'), page.getByLabel('Your name'), page.getByLabel('Best phone number')]) {
        const box = await target.boundingBox()
        expect(box!.y + box!.height).toBeLessThanOrEqual(fold)
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }
})
