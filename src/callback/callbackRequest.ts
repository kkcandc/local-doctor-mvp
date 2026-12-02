/*
  Call-back request: the shape, limits, and validation shared by the form (browser) and the
  /api/callback function (server). Plain data and pure functions only, so both can import it.

  The visitor's name, phone, and note only ever travel to our own endpoint. They are never
  passed to an analytics or ad tag (see trackCallbackRequest in analytics/tracking.ts).
*/

export const BEST_TIMES = ['morning', 'afternoon', 'evening'] as const
export const RELATIONSHIPS = ['self', 'loved_one'] as const
export const STATES = ['MD', 'VA'] as const

export type BestTime = (typeof BEST_TIMES)[number]
export type Relationship = (typeof RELATIONSHIPS)[number]
export type CallbackState = (typeof STATES)[number]

export const bestTimeLabels: Record<BestTime, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
}

export const relationshipLabels: Record<Relationship, string> = {
  self: 'For me',
  loved_one: 'For a loved one',
}

export const NAME_MAX = 80
export const NOTE_MAX = 300

export type CallbackField = 'name' | 'phone' | 'bestTime' | 'relationship' | 'state' | 'note'

export type CallbackInput = {
  name: string
  phone: string
  bestTime: BestTime | ''
  relationship: Relationship | ''
  state: CallbackState | ''
  note: string
}

// Where the request came from. Used by the practice to see which page and ad led to it.
export type CallbackSource = {
  path: string
  variant: string
  params: Record<string, string>
}

export type CallbackRequest = {
  name: string
  phone: string
  bestTime: BestTime
  relationship: Relationship
  state: CallbackState
  note: string
}

export type ValidationResult =
  | { ok: true; value: CallbackRequest }
  | { ok: false; errors: Partial<Record<CallbackField, string>> }

// Ad click ids and utm_* only. Same list the rest of the site keeps (ADS_CLICK_PARAMS).
export const SOURCE_PARAM_KEYS = [
  'gclid',
  'gbraid',
  'wbraid',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const

// Control characters (including line breaks) become spaces so a value cannot add a line to an email.
function cleanLine(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

function cleanNote(value: unknown): string {
  if (typeof value !== 'string') return ''
  // eslint-disable-next-line no-control-regex
  return value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, NOTE_MAX)
}

// US numbers only: 10 digits, or 11 starting with 1. Returns the 10 digits or null.
export function usPhoneDigits(value: string): string | null {
  const digits = value.replace(/\D/g, '')
  const ten = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  if (ten.length !== 10) return null
  // NANP: area code and exchange cannot start with 0 or 1.
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(ten)) return null
  return ten
}

export function formatUsPhone(digits: string): string {
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
}

export function validateCallbackRequest(input: unknown): ValidationResult {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const errors: Partial<Record<CallbackField, string>> = {}

  const name = cleanLine(raw.name, NAME_MAX)
  if (name.length < 2) errors.name = 'Please enter your name.'

  const phoneDigits = usPhoneDigits(typeof raw.phone === 'string' ? raw.phone : '')
  if (!phoneDigits) errors.phone = 'Please enter a 10 digit phone number.'

  const bestTime = (BEST_TIMES as readonly unknown[]).includes(raw.bestTime) ? (raw.bestTime as BestTime) : null
  if (!bestTime) errors.bestTime = 'Please choose a time of day.'

  const relationship = (RELATIONSHIPS as readonly unknown[]).includes(raw.relationship) ? (raw.relationship as Relationship) : null
  if (!relationship) errors.relationship = 'Please choose who this is for.'

  const state = (STATES as readonly unknown[]).includes(raw.state) ? (raw.state as CallbackState) : null
  if (!state) errors.state = 'Please choose Maryland or Virginia.'

  if (Object.keys(errors).length > 0 || !phoneDigits || !bestTime || !relationship || !state) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    value: { name, phone: formatUsPhone(phoneDigits), bestTime, relationship, state, note: cleanNote(raw.note) },
  }
}

// Only the allow-listed params, short values, no email-like values. Anything else is dropped.
export function cleanSource(input: unknown): CallbackSource {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const path = typeof raw.path === 'string' && /^\/[A-Za-z0-9/_-]{0,120}$/.test(raw.path) ? raw.path : '/'
  const variant = typeof raw.variant === 'string' && /^[a-z]$/.test(raw.variant) ? raw.variant : ''
  const params: Record<string, string> = {}
  const rawParams = (raw.params && typeof raw.params === 'object' ? raw.params : {}) as Record<string, unknown>
  for (const key of SOURCE_PARAM_KEYS) {
    const value = rawParams[key]
    if (typeof value !== 'string') continue
    const cleaned = cleanLine(value, 200)
    if (cleaned && !cleaned.includes('@')) params[key] = cleaned
  }
  return { path, variant, params }
}
