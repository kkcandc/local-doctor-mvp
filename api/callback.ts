import { put } from '@vercel/blob'
import {
  bestTimeLabels,
  cleanSource,
  relationshipLabels,
  validateCallbackRequest,
  type CallbackRequest,
  type CallbackSource,
} from '../src/callback/callbackRequest.js'

/*
  POST /api/callback: receives the "Request a call back" form.

  A request counts as received when at least one of these worked:
    - notify by email (Resend): RESEND_API_KEY and CALLBACK_EMAIL_FROM, to CALLBACK_EMAIL_TO
    - notify by webhook (Slack incoming webhook, Zapier, Make, ...): CALLBACK_WEBHOOK_URL
    - store a private JSON copy in Vercel Blob: BLOB_READ_WRITE_TOKEN
  With none of them set the endpoint answers 503, so the form tells the visitor to call instead
  of pretending a lead was captured. Details of a request are never written to the logs.
*/

const DEFAULT_EMAIL_TO = 'hello@trylocaldoctor.com'
const MAX_BODY_BYTES = 8 * 1024
const CHANNEL_TIMEOUT_MS = 8000

type Received = { id: string; receivedAt: string; request: CallbackRequest; source: CallbackSource }

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    return new URL(origin).host === (request.headers.get('x-forwarded-host') ?? new URL(request.url).host)
  } catch {
    return false
  }
}

function summary(received: Received): string {
  const { request, source } = received
  const lines = [
    'New call-back request from trylocaldoctor.com',
    '',
    `Name: ${request.name}`,
    `Phone: ${request.phone}`,
    `Best time to call: ${bestTimeLabels[request.bestTime]}`,
    `This is: ${relationshipLabels[request.relationship]}`,
    `State: ${request.state}`,
    `Note: ${request.note || '(none)'}`,
    '',
    `Received: ${received.receivedAt}`,
    `Page: ${source.path}${source.variant ? ` (test version ${source.variant.toUpperCase()})` : ''}`,
    ...Object.entries(source.params).map(([key, value]) => `${key}: ${value}`),
    `Reference: ${received.id}`,
  ]
  return lines.join('\n')
}

async function sendEmail(received: Received): Promise<void> {
  const to = (process.env.CALLBACK_EMAIL_TO ?? DEFAULT_EMAIL_TO).split(',').map((address) => address.trim()).filter(Boolean)
  const { request } = received
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'content-type': 'application/json',
      'idempotency-key': received.id,
    },
    body: JSON.stringify({
      from: process.env.CALLBACK_EMAIL_FROM,
      to,
      // No name or phone in the subject line.
      subject: `Call-back request: ${request.state}, ${bestTimeLabels[request.bestTime].toLowerCase()}, ${relationshipLabels[request.relationship].toLowerCase()}`,
      text: summary(received),
    }),
    signal: AbortSignal.timeout(CHANNEL_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`email ${response.status}`)
}

async function sendWebhook(received: Received): Promise<void> {
  const response = await fetch(process.env.CALLBACK_WEBHOOK_URL as string, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    // "text" makes this a valid Slack incoming webhook payload as well.
    body: JSON.stringify({
      text: summary(received),
      id: received.id,
      receivedAt: received.receivedAt,
      request: received.request,
      source: received.source,
    }),
    signal: AbortSignal.timeout(CHANNEL_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`webhook ${response.status}`)
}

async function storeBlob(received: Received): Promise<void> {
  await put(`callback-requests/${received.receivedAt.slice(0, 10)}/${received.id}.json`, JSON.stringify(received, null, 2), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: true,
  })
}

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return json({ ok: false, error: 'forbidden' }, 403)

  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) return json({ ok: false, error: 'too_large' }, 413)

  let body: Record<string, unknown>
  try {
    body = JSON.parse(text)
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400)
  }
  if (!body || typeof body !== 'object') return json({ ok: false, error: 'bad_request' }, 400)

  // Hidden field a person never fills in. A bot that does gets a normal-looking answer and nothing is sent.
  if (typeof body.website === 'string' && body.website.trim() !== '') return json({ ok: true }, 200)

  const validation = validateCallbackRequest(body)
  if (!validation.ok) return json({ ok: false, error: 'invalid', fields: validation.errors }, 400)

  const received: Received = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    request: validation.value,
    source: cleanSource(body.source),
  }

  const notify: Promise<void>[] = []
  if (process.env.RESEND_API_KEY && process.env.CALLBACK_EMAIL_FROM) notify.push(sendEmail(received))
  if (process.env.CALLBACK_WEBHOOK_URL) notify.push(sendWebhook(received))
  const store: Promise<void>[] = process.env.BLOB_READ_WRITE_TOKEN ? [storeBlob(received)] : []

  if (notify.length + store.length === 0) {
    console.error('callback: no delivery channel configured')
    return json({ ok: false, error: 'not_configured' }, 503)
  }

  const [notified, stored] = await Promise.all(
    [notify, store].map(async (group) => {
      const results = await Promise.allSettled(group)
      for (const result of results) {
        if (result.status === 'rejected') console.error('callback: delivery failed', result.reason instanceof Error ? result.reason.message : 'unknown')
      }
      return results.some((result) => result.status === 'fulfilled')
    }),
  )

  if (!notified && !stored) return json({ ok: false, error: 'delivery_failed' }, 502)
  if (!notified) console.error('callback: saved but nobody was notified')
  return json({ ok: true }, 200)
}
