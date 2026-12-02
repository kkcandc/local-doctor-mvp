import { expect, test } from '@playwright/test'
import { POST } from '../api/callback'
import { cleanSource, validateCallbackRequest } from '../src/callback/callbackRequest'

const valid = {
  name: 'Test Person',
  phone: '301-555-0142',
  bestTime: 'afternoon',
  relationship: 'self',
  state: 'VA',
  note: 'Line one\nline two',
  source: { path: '/lp/b', variant: 'b', params: { gclid: 'abc', utm_source: 'google', email: 'jane@example.com', utm_term: 'a@b.co' } },
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return POST(
    new Request('https://trylocaldoctor.com/api/callback', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  )
}

const envKeys = ['RESEND_API_KEY', 'CALLBACK_EMAIL_FROM', 'CALLBACK_EMAIL_TO', 'CALLBACK_WEBHOOK_URL', 'BLOB_READ_WRITE_TOKEN'] as const
const realFetch = globalThis.fetch
const realError = console.error

test.describe.configure({ mode: 'serial' })

test.beforeEach(() => {
  for (const key of envKeys) delete process.env[key]
})

test.afterEach(() => {
  globalThis.fetch = realFetch
  console.error = realError
})

test('validation normalizes the phone and rejects bad input', () => {
  const ok = validateCallbackRequest(valid)
  expect(ok).toMatchObject({ ok: true, value: { phone: '(301) 555-0142', note: 'Line one\nline two' } })
  const bad = validateCallbackRequest({ ...valid, name: '', phone: '123', bestTime: 'noon', relationship: 'x', state: 'DC' })
  expect(bad.ok).toBe(false)
  if (!bad.ok) expect(Object.keys(bad.errors).sort()).toEqual(['bestTime', 'name', 'phone', 'relationship', 'state'])
  expect(validateCallbackRequest({ ...valid, phone: '1 (301) 555-0142' }).ok).toBe(true)
})

test('only allow-listed source params without email-like values are kept', () => {
  expect(cleanSource(valid.source)).toEqual({ path: '/lp/b', variant: 'b', params: { gclid: 'abc', utm_source: 'google' } })
  expect(cleanSource({ path: 'https://evil.example', variant: 'zz', params: 'x' })).toEqual({ path: '/', variant: '', params: {} })
})

test('with no delivery channel configured the endpoint answers 503 instead of dropping the lead', async () => {
  console.error = () => {}
  const response = await post(valid)
  expect(response.status).toBe(503)
  expect((await response.json()).ok).toBe(false)
})

test('rejects bad JSON, invalid fields, oversize bodies, and another site as the origin', async () => {
  process.env.CALLBACK_WEBHOOK_URL = 'https://hooks.example/test'
  globalThis.fetch = (async () => new Response('ok')) as typeof fetch
  expect((await post('{nope')).status).toBe(400)
  const invalid = await post({ ...valid, phone: '12' })
  expect(invalid.status).toBe(400)
  expect((await invalid.json()).fields.phone).toBeTruthy()
  expect((await post('x'.repeat(9000))).status).toBe(413)
  expect((await post(valid, { origin: 'https://evil.example' })).status).toBe(403)
  expect((await post(valid, { origin: 'https://trylocaldoctor.com' })).status).toBe(200)
})

test('the honeypot answers ok and sends nothing', async () => {
  process.env.CALLBACK_WEBHOOK_URL = 'https://hooks.example/test'
  let calls = 0
  globalThis.fetch = (async () => {
    calls += 1
    return new Response('ok')
  }) as typeof fetch
  const response = await post({ ...valid, website: 'http://spam.example' })
  expect(response.status).toBe(200)
  expect(calls).toBe(0)
})

test('email goes out through Resend to the configured (or default) address, with no name in the subject', async () => {
  process.env.RESEND_API_KEY = 're_test'
  process.env.CALLBACK_EMAIL_FROM = 'Local Doctor <callbacks@trylocaldoctor.com>'
  const seen: { url: string; init: RequestInit }[] = []
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    seen.push({ url, init })
    return new Response('{}', { status: 200 })
  }) as typeof fetch
  const response = await post(valid)
  expect(response.status).toBe(200)
  expect(seen).toHaveLength(1)
  expect(seen[0].url).toBe('https://api.resend.com/emails')
  const payload = JSON.parse(seen[0].init.body as string)
  expect(payload.to).toEqual(['hello@trylocaldoctor.com'])
  expect(payload.from).toContain('callbacks@trylocaldoctor.com')
  expect(payload.subject).toBe('Call-back request: VA, afternoon, for me')
  expect(payload.subject).not.toContain('Test Person')
  expect(payload.text).toContain('Name: Test Person')
  expect(payload.text).toContain('Phone: (301) 555-0142')
  expect(payload.text).toContain('gclid: abc')
  expect(payload.text).not.toContain('jane@example.com')
  expect(payload.text).not.toContain('\u2014')
})

test('a failed notification is an error unless the request was stored, and the logs never hold the lead', async () => {
  process.env.CALLBACK_WEBHOOK_URL = 'https://hooks.example/test'
  const logged: string[] = []
  console.error = (...args: unknown[]) => logged.push(args.join(' '))
  globalThis.fetch = (async () => new Response('nope', { status: 500 })) as typeof fetch
  const response = await post(valid)
  expect(response.status).toBe(502)
  expect(logged.length).toBeGreaterThan(0)
  for (const line of logged) {
    expect(line).not.toContain('Test Person')
    expect(line).not.toContain('555')
  }
})
