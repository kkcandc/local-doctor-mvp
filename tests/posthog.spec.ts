import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, test, type Page, type Request } from '@playwright/test'

// posthog-js ignores bots: a HeadlessChrome user agent or client hint, or navigator.webdriver.
// The browser tests present as plain Chrome so events are actually captured.
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'

type Recorded = { event: string; url: string }

function decodeBody(request: Request): string {
  const buffer = request.postDataBuffer()
  if (!buffer) return ''
  let text: string
  try {
    text = gunzipSync(buffer).toString('utf8')
  } catch {
    text = buffer.toString('utf8')
  }
  if (text.startsWith('data=')) {
    text = Buffer.from(decodeURIComponent(text.slice(5)), 'base64').toString('utf8')
  }
  return text
}

function eventsIn(text: string): Recorded[] {
  try {
    const parsed = JSON.parse(text)
    const list: unknown[] = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.batch) ? parsed.batch : [parsed]
    return list
      .filter((item): item is { event: string; properties?: { $current_url?: string } } => typeof (item as { event?: unknown })?.event === 'string')
      .map((item) => ({ event: item.event, url: item.properties?.$current_url ?? '' }))
  } catch {
    return []
  }
}

// The test server points PostHog at /__posthog on the dev server (see playwright.config.ts).
async function recordPostHog(page: Page) {
  const events: Recorded[] = []
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false })
    Object.defineProperty(navigator, 'userAgentData', { get: () => undefined })
  })
  await page.route('**/__posthog/**', async (route) => {
    const request = route.request()
    if (request.method() === 'POST') events.push(...eventsIn(decodeBody(request)))
    // posthog-js only starts autocapture once remote config says it is not opted out, as PostHog does for a live project.
    const isRemoteConfig = /\/array\/[^/]+\/config$/.test(new URL(request.url()).pathname)
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: isRemoteConfig ? JSON.stringify({ autocapture_opt_out: false }) : '{}',
    })
  })
  return events
}

async function goTo(page: Page, path: string) {
  await page.evaluate((next) => {
    window.history.pushState({}, '', next)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
}

function sawPageview(events: Recorded[], pathEnd: string) {
  return events.some((e) => e.event === '$pageview' && new URL(e.url).pathname === pathEnd)
}

test.use({ userAgent: BROWSER_USER_AGENT })

test('pageviews arrive on every page, including /get-started', async ({ page }) => {
  const events = await recordPostHog(page)

  await page.goto('/treatments')
  await expect.poll(() => sawPageview(events, '/treatments'), { timeout: 20_000 }).toBe(true)

  await goTo(page, '/get-started')
  await expect(page.locator('.calendly-inline-widget')).toBeVisible()
  await expect.poll(() => sawPageview(events, '/get-started'), { timeout: 20_000 }).toBe(true)

  await goTo(page, '/faq')
  await expect.poll(() => sawPageview(events, '/faq'), { timeout: 20_000 }).toBe(true)

  // Memory-only persistence: PostHog leaves nothing in cookies or browser storage.
  const stored = await page.evaluate(() => ({
    cookie: document.cookie,
    local: Object.keys(window.localStorage),
    session: Object.keys(window.sessionStorage),
  }))
  expect(stored.cookie).not.toMatch(/ph_|posthog/i)
  expect([...stored.local, ...stored.session].filter((key) => /^ph_|posthog/i.test(key))).toEqual([])
})

test('landing directly on /get-started is captured like any other page', async ({ page }) => {
  const events = await recordPostHog(page)

  await page.goto('/get-started')
  await expect(page.locator('.calendly-inline-widget')).toBeVisible()
  await expect.poll(() => sawPageview(events, '/get-started'), { timeout: 20_000 }).toBe(true)

  // Autocapture is not switched off on this page.
  await page.evaluate(() => {
    const button = document.createElement('button')
    button.id = 'posthog-test-button'
    button.textContent = 'Test'
    document.body.appendChild(button)
  })
  await page.locator('#posthog-test-button').click()
  await expect
    .poll(() => events.some((e) => e.event === '$autocapture' && new URL(e.url).pathname === '/get-started'), { timeout: 20_000 })
    .toBe(true)
})

type RawEvent = { event: string; properties: Record<string, unknown> }

function parseRawEvents(text: string): RawEvent[] {
  try {
    const parsed = JSON.parse(text)
    const list: unknown[] = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.batch) ? parsed.batch : [parsed]
    return list.filter((item): item is RawEvent => typeof (item as RawEvent)?.event === 'string')
  } catch {
    return []
  }
}

async function stubPostHogWithReplay(page: Page) {
  const sent: RawEvent[] = []
  const recorder = readFileSync('node_modules/posthog-js/dist/lazy-recorder.js', 'utf8')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false })
    Object.defineProperty(navigator, 'userAgentData', { get: () => undefined })
  })
  await page.route('**/__posthog/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    if (request.method() === 'POST') sent.push(...parseRawEvents(decodeBody(request)))
    if (/\/static\/(?:[^/]+\/)?lazy-recorder\.js$/.test(pathname)) {
      await route.fulfill({ status: 200, contentType: 'application/javascript', body: recorder })
      return
    }
    const isRemoteConfig = /\/array\/[^/]+\/config$/.test(pathname)
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: isRemoteConfig
        ? JSON.stringify({
            autocapture_opt_out: false,
            heatmaps: true,
            sessionRecording: { endpoint: '/s/' },
          })
        : '{}',
    })
  })
  return sent
}

// PostHog gzips rrweb DOM snapshots and mutation fields into latin1 strings before sending them.
function expandSnapshot(value: unknown): string {
  if (typeof value === 'string') {
    if (value.startsWith('\u001f\u008b')) {
      try {
        return expandSnapshot(JSON.parse(gunzipSync(Buffer.from(value, 'latin1')).toString('utf8')))
      } catch {
        return ''
      }
    }
    return value
  }
  if (Array.isArray(value)) return value.map(expandSnapshot).join('\n')
  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => `${key}=${expandSnapshot(item)}`)
      .join('\n')
  }
  return String(value)
}

const snapshots = (sent: RawEvent[]) => sent.filter((item) => item.event === '$snapshot')

function snapshotText(sent: RawEvent[]): string {
  return snapshots(sent)
    .map((item) => expandSnapshot(item.properties.$snapshot_data))
    .join('\n')
}

async function poke(page: Page) {
  await page.mouse.move(30 + Math.random() * 200, 30 + Math.random() * 200)
  await page.keyboard.press('Shift')
  await page.mouse.wheel(0, 40)
  await page.mouse.wheel(0, -40)
}

async function waitFor(page: Page, check: () => boolean, timeout = 30_000) {
  await expect
    .poll(
      async () => {
        await poke(page)
        return check()
      },
      { timeout, intervals: [400] },
    )
    .toBe(true)
}

test('init config enables replay, heatmaps, full autocapture, and unmasked inputs without URL stripping', () => {
  const source = readFileSync('src/analytics/posthog.ts', 'utf8')
  expect(source).toContain('disable_session_recording: false')
  expect(source).toContain('maskAllInputs: false')
  expect(source).toContain('password: true')
  expect(source).toContain('capture_heatmaps: true')
  expect(source).toContain('autocapture: true')
  expect(source).toContain("person_profiles: 'identified_only'")
  expect(source).not.toContain('maskTextSelector')
  expect(source).not.toContain('blockSelector')
  expect(source).not.toContain('before_send')
  expect(source).not.toContain('sanitize_properties')
})

test('records session replay and heatmaps with unmasked text inputs, masked passwords, and full query strings', async ({
  page,
}) => {
  test.setTimeout(60_000)
  const sent = await stubPostHogWithReplay(page)

  await page.goto('/memory-doctor-near-me?gclid=TEST-GCLID-123&utm_source=google&utm_campaign=memory')
  await waitFor(page, () => snapshots(sent).length > 0)

  // Query strings (gclid, utm_*) stay intact on pageview URLs.
  const pageview = sent.find((item) => item.event === '$pageview')
  expect(String(pageview?.properties.$current_url)).toContain('gclid=TEST-GCLID-123')
  expect(String(pageview?.properties.$current_url)).toContain('utm_source=google')
  expect(String(pageview?.properties.$current_url)).toContain('utm_campaign=memory')

  // Add a form with text, textarea, and password inputs to check replay masking.
  await page.evaluate(() => {
    const form = document.createElement('form')
    form.id = 'replay-unmasked-form'
    form.innerHTML =
      '<label>VISIBLE-FORM-LABEL</label><input id="replay-text" type="text"><textarea id="replay-area"></textarea><input id="replay-pass" type="password">'
    document.body.appendChild(form)
  })
  await page.locator('#replay-text').fill('VISIBLE-TYPED-VALUE')
  await page.locator('#replay-area').fill('VISIBLE-NOTES-VALUE')
  await page.locator('#replay-pass').fill('HIDDEN-PASSWORD-VALUE')

  await waitFor(page, () => snapshotText(sent).includes('VISIBLE-TYPED-VALUE'))

  const text = snapshotText(sent)
  expect(text).toContain('VISIBLE-FORM-LABEL')
  expect(text).toContain('VISIBLE-TYPED-VALUE')
  expect(text).toContain('VISIBLE-NOTES-VALUE')
  expect(text).not.toContain('HIDDEN-PASSWORD-VALUE')

  // Heatmaps are captured.
  await page.locator('h1').click()
  await waitFor(page, () => sent.some((item) => item.event === '$$heatmap'))
})

test('session replay runs on /get-started and /evaluation too', async ({ page }) => {
  test.setTimeout(60_000)
  const sent = await stubPostHogWithReplay(page)

  await page.goto('/get-started?gclid=BOOK-GCLID-456')
  await expect(page.locator('.calendly-inline-widget')).toBeVisible()
  await waitFor(page, () => snapshots(sent).length > 0)
  expect(
    sent.some(
      (item) =>
        item.event === '$pageview' && String(item.properties.$current_url).includes('/get-started?gclid=BOOK-GCLID-456'),
    ),
  ).toBe(true)

  const countBeforeEvaluation = snapshots(sent).length
  await goTo(page, '/evaluation?utm_medium=cpc')
  await waitFor(
    page,
    () =>
      sent.some(
        (item) => item.event === '$pageview' && String(item.properties.$current_url).includes('/evaluation?utm_medium=cpc'),
      ) && snapshots(sent).length > countBeforeEvaluation,
  )
})
