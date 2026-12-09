import type { ClinicState } from '../clinicPhones'

/*
  Service pages are one page for both states, written for Maryland. For a Virginia visitor (a
  Virginia ad, or a Virginia page earlier in the session) the page body must not call the
  clinician a "board-certified neurologist". It says "a clinician licensed in Virginia" instead,
  the same wording the Virginia landing pages use.

  Only the visible body copy is rewritten. Top-level fields that are names or lookups (title,
  eyebrow, meta, moreCare, imageAlt) are left as they are, and so are link slugs and hrefs.
*/

const SKIP_TOP_LEVEL = new Set(['title', 'eyebrow', 'meta', 'moreCare', 'imageAlt'])
const SKIP_ANYWHERE = new Set(['slug', 'href'])

const virginiaRules: Array<[RegExp, string]> = [
  [/\bYou are located in Maryland\./g, 'You are located in Virginia.'],
  [/\bA board-certified neurology specialist who is licensed in the state where you are located during the visit\./g, 'A clinician licensed in Virginia.'],
  [/\b([Aa]) board-certified neurologists?\b/g, '$1 clinician licensed in Virginia'],
  [/\bboard-certified neurologists?\b/gi, 'clinician licensed in Virginia'],
  [/\bOur team of neurology specialists is each board-certified and works interchangeably\./g, 'Our team of clinicians is each licensed in Virginia and works interchangeably.'],
  [/\b([Aa]) neurology specialist\b/g, '$1 clinician'],
  [/\bneurology specialists?\b/g, 'clinicians'],
  [/\bNeurologists\b/g, 'Clinicians'],
  [/\bneurologists\b/g, 'clinicians'],
  [/\bNeurologist\b/g, 'Clinician'],
  [/\bneurologist\b/g, 'clinician'],
]

export function virginiaText(text: string): string {
  return virginiaRules.reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), text)
}

function mapStrings<T>(value: T, depth = 0): T {
  if (typeof value === 'string') return virginiaText(value) as T
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, depth + 1)) as T
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, SKIP_ANYWHERE.has(key) || (depth === 0 && SKIP_TOP_LEVEL.has(key)) ? item : mapStrings(item, depth + 1)])
    return Object.fromEntries(entries) as T
  }
  return value
}

export function contentForState<T extends object>(content: T, state: ClinicState): T {
  return state === 'VA' ? mapStrings(content) : content
}
