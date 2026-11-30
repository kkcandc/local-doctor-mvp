import { expect, test } from '@playwright/test'
import { adCopyConfig, adCopyScript, headlineKeys, inlineClinicState, inlineStateConfig, resolveAdCopy } from '../src/landing/adHeadlines'
import { MARYLAND_CAMPAIGN_IDS, VIRGINIA_CAMPAIGN_IDS, resolveClinicState } from '../src/clinicPhones'
import { landingPages } from '../src/landing/landingContent'
import { landingSlugs } from '../src/landing/landingMeta'

/*
  ?h= ad copy (src/landing/adHeadlines.ts). The keys the ad groups use (ads/adgroup_landing_map
  2026-11-30: tested, specialist, doctor, neurologist, evaluation, second-opinion) must all exist.
*/

const LONG_DASH = /[\u2012\u2013\u2014\u2015]/
const SPEED = /\b(same[- ]day|next[- ]day|tomorrow|today|within \d|in \d+ (hours|days)|fast|quick|instant)/i
const ONLINE_DIAGNOSIS = /(online|virtual)\s+(diagnos|test)|diagnos\w*\s+(online|by video)/i
const DRUGS = /leqembi|kisunla|lecanemab|donanemab/i
const ADGROUP_KEYS = ['tested', 'specialist', 'doctor', 'neurologist', 'evaluation', 'second-opinion']

test('every key the ad group map uses exists', () => {
  for (const key of ADGROUP_KEYS) expect(headlineKeys as readonly string[]).toContain(key)
  for (const key of headlineKeys) expect(Object.keys(adCopyConfig.copy)).toContain(key)
})

test('every key, topic, and state gives copy that follows the rules', () => {
  for (const slug of landingSlugs) {
    for (const key of headlineKeys) {
      for (const state of ['MD', 'VA']) {
        const copy = resolveAdCopy(adCopyConfig, `?h=${key}`, state, `/${slug}`)
        expect(copy, `${slug} ${key}`).not.toBeNull()
        const text = `${copy!.h1} ${copy!.subhead}`
        expect(text).not.toMatch(/\{\w+\}/)
        expect(text).toContain(state === 'MD' ? 'Maryland' : 'Virginia')
        expect(text).not.toMatch(LONG_DASH)
        expect(text).not.toMatch(SPEED)
        expect(text).not.toMatch(ONLINE_DIAGNOSIS)
        expect(text).not.toMatch(DRUGS)
      }
    }
  }
})

test('topic comes from the key, then the path', () => {
  expect(resolveAdCopy(adCopyConfig, '?h=tested', 'MD', '/alzheimers-evaluation')?.h1).toBe("Getting tested for Alzheimer's in Maryland")
  expect(resolveAdCopy(adCopyConfig, '?h=tested', 'VA', '/memory-evaluation')?.h1).toBe('Getting tested for memory problems in Virginia')
  expect(resolveAdCopy(adCopyConfig, '?h=alzheimers', 'MD', '/dementia-evaluation')?.h1).toBe("Alzheimer's evaluation in Maryland, by video")
  expect(resolveAdCopy(adCopyConfig, '?h=neurologist', 'MD', '/memory-specialist-maryland')?.h1).toBe('See a neurologist for memory loss in Maryland, by video')
  expect(resolveAdCopy(adCopyConfig, '?h=doctor', 'VA', '/memory-doctor-near-me')?.h1).toBe('See a memory doctor in Virginia, by video')
  expect(resolveAdCopy(adCopyConfig, '?h=second-opinion', 'MD', '/dementia-second-opinion')?.h1).toBe('A second opinion on a dementia diagnosis in Maryland')
  expect(resolveAdCopy(adCopyConfig, '?h=Test', 'MD', '/dementia-evaluation')?.h1).toBe('Getting tested for dementia in Maryland')
  expect(resolveAdCopy(adCopyConfig, '?h=diagnosis-alzheimers', 'VA', '/how-is-dementia-diagnosed')?.h1).toBe("How is Alzheimer's diagnosed? Start with a neurologist in Virginia")
  expect(resolveAdCopy(adCopyConfig, '?h=know-alzheimers', 'MD', '/how-is-dementia-diagnosed')?.h1).toBe("Worried it might be Alzheimer's? Talk with a neurologist in Maryland")
  expect(resolveAdCopy(adCopyConfig, '?h=second-opinion-alzheimers', 'MD', '/dementia-second-opinion')?.h1).toBe("A second opinion on an Alzheimer's diagnosis in Maryland")
  expect(resolveAdCopy(adCopyConfig, '?h=neurologist-alzheimers', 'MD', '/dementia-neurologist')?.h1).toBe("See an Alzheimer's neurologist in Maryland, by video")
  expect(resolveAdCopy(adCopyConfig, '?h=near-me', 'MD', '/memory-doctor-near-me')?.h1).toBe('A memory doctor near you in Maryland, by video from home')
  expect(resolveAdCopy(adCopyConfig, '?h=bogus-alzheimers', 'MD', '/dementia-evaluation')).toBeNull()
})

test('an unknown or empty key keeps the page copy', () => {
  for (const search of ['', '?h=', '?h=unknown', '?h=__proto__', '?h=constructor', '?h=toString', '?h=-alzheimers', '?gclid=abc']) {
    expect(resolveAdCopy(adCopyConfig, search, 'MD', '/dementia-evaluation')).toBeNull()
  }
})

test('the inline state rule matches resolveClinicState', () => {
  const searches = ['', `?utm_campaign=${VIRGINIA_CAMPAIGN_IDS[0]}`, `?utm_campaign=${MARYLAND_CAMPAIGN_IDS[1]}`, '?utm_campaign=999', `?utm_campaign=x_${VIRGINIA_CAMPAIGN_IDS[3]}_y`]
  for (const slug of [...landingSlugs, undefined]) {
    for (const search of searches) {
      for (const stored of [null, 'MD', 'VA', 'junk']) {
        const pageState = slug === 'alzheimers-doctor-virginia' || slug === 'memory-specialist-virginia' ? 'VA' : slug === 'alzheimers-doctor-maryland' || slug === 'memory-specialist-maryland' ? 'MD' : null
        expect(inlineClinicState(inlineStateConfig, pageState, search, stored)).toBe(resolveClinicState({ slug, search, stored }))
      }
    }
  }
})

test('the inline script sets the H1 and subhead before the app runs', async ({ page }) => {
  const html = (search: string) => `<!doctype html><html><body><h1 data-ad-h1="">${landingPages['dementia-evaluation'].h1}</h1><p data-ad-subhead="">sub</p><script>history.replaceState(null,'','/dementia-evaluation${search}')</script><script>${adCopyScript()}</script></body></html>`
  await page.route('http://ad.test/**', (route) => route.fulfill({ contentType: 'text/html', body: html(new URL(route.request().url()).search) }))
  await page.goto('http://ad.test/dementia-evaluation?h=tested&utm_campaign=24533466183')
  await expect(page.locator('h1')).toHaveText('Getting tested for dementia in Virginia')
  await expect(page.locator('p')).toHaveText(adCopyConfig.copy.tested.subhead)
  await page.goto('http://ad.test/dementia-evaluation?h=nope')
  await expect(page.locator('h1')).toHaveText(landingPages['dementia-evaluation'].h1)
})
