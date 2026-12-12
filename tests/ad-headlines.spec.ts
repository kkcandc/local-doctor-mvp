import { expect, test } from '@playwright/test'
import { adCopyConfig, adCopyScript, headlineKeys, inlineClinicState, inlineStateConfig, resolveAdCopy, stateWords, treatmentHeadlineKeys } from '../src/landing/adHeadlines'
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
  expect(resolveAdCopy(adCopyConfig, '?h=diagnosis-alzheimers', 'VA', '/how-is-dementia-diagnosed')?.h1).toBe("How is Alzheimer's diagnosed? Start with a specialist in Virginia")
  expect(resolveAdCopy(adCopyConfig, '?h=diagnosis-alzheimers', 'MD', '/how-is-dementia-diagnosed')?.h1).toBe("How is Alzheimer's diagnosed? Start with a neurologist in Maryland")
  expect(resolveAdCopy(adCopyConfig, '?h=neurologist', 'VA', '/memory-evaluation')?.h1).toBe('See a memory specialist in Virginia, by video')
  expect(resolveAdCopy(adCopyConfig, '?h=know-alzheimers', 'MD', '/how-is-dementia-diagnosed')?.h1).toBe("Worried it might be Alzheimer's? Talk with a neurologist in Maryland")
  expect(resolveAdCopy(adCopyConfig, '?h=know-alzheimers', 'VA', '/how-is-dementia-diagnosed')?.h1).toBe("Worried it might be Alzheimer's? Talk with a specialist in Virginia")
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
  await expect(page.locator('p')).toHaveText(stateWords(adCopyConfig, 'VA', adCopyConfig.copy.tested.subhead))
  await expect(page.locator('p')).toContainText('A clinician licensed in Virginia reviews')
  await page.goto('http://ad.test/dementia-evaluation?h=tested&utm_campaign=24437868716')
  await expect(page.locator('p')).toHaveText(adCopyConfig.copy.tested.subhead)
  await page.goto('http://ad.test/dementia-evaluation?h=nope')
  await expect(page.locator('h1')).toHaveText(landingPages['dementia-evaluation'].h1)
})

test('without ?h=, the inline script gives Virginia visitors the Virginia wording', async ({ page }) => {
  const html = `<!doctype html><html><body><h1 data-ad-h1="">A memory evaluation with a neurologist, by video</h1><p data-ad-subhead="">A board-certified neurologist reviews it.</p><span data-ad-words="">Board-certified neurologist. Insurance accepted.</span><span data-ad-va="Care from a clinician licensed in Virginia">Board-certified neurologist, licensed in Maryland</span><script>${adCopyScript()}</script></body></html>`
  await page.route('http://ad.test/**', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await page.goto('http://ad.test/lp/b?utm_campaign=24533466183')
  await expect(page.locator('h1')).toHaveText('A memory evaluation with a specialist, by video')
  await expect(page.locator('p')).toHaveText('A clinician licensed in Virginia reviews it.')
  await expect(page.locator('[data-ad-words]')).toHaveText('Clinician licensed in Virginia. Insurance accepted.')
  await expect(page.locator('[data-ad-va]')).toHaveText('Care from a clinician licensed in Virginia')
  await page.goto('http://ad.test/lp/b?utm_campaign=24437868716')
  await expect(page.locator('h1')).toHaveText('A memory evaluation with a neurologist, by video')
  await expect(page.locator('[data-ad-va]')).toHaveText('Board-certified neurologist, licensed in Maryland')
})

// The neurologist named on the site is licensed in Maryland only, so Virginia copy never claims a neurologist.
test('Virginia ad copy names a clinician licensed in Virginia, not a neurologist', () => {
  for (const key of Object.keys(adCopyConfig.copy)) {
    for (const path of ['/dementia-evaluation', '/alzheimers-evaluation', '/memory-evaluation']) {
      const copy = resolveAdCopy(adCopyConfig, `?h=${key}`, 'VA', path)
      expect(copy, key).not.toBeNull()
      expect(`${copy?.h1} ${copy?.subhead}`, key).not.toMatch(/neurolog/i)
      expect(`${copy?.h1} ${copy?.subhead}`, key).toContain('Virginia')
    }
  }
  expect(stateWords(adCopyConfig, 'VA', 'Board-certified neurologist. Insurance accepted.')).toBe('Clinician licensed in Virginia. Insurance accepted.')
  expect(stateWords(adCopyConfig, 'MD', 'Board-certified neurologist.')).toBe('Board-certified neurologist.')
})

test('treatment ad headline keys resolve cleanly on treatment pages and keep Virginia wording', () => {
  for (const path of ['/treatments', '/services/leqembi', '/services/kisunla']) {
    for (const key of treatmentHeadlineKeys) {
      for (const state of ['MD', 'VA'] as const) {
        const copy = resolveAdCopy(adCopyConfig, `?h=${key}`, state, path)
        expect(copy, `${path} ${key} ${state}`).not.toBeNull()
        const text = `${copy!.h1} ${copy!.subhead}`
        expect(text).not.toMatch(/\{\w+\}/)
        expect(text).toContain(state === 'MD' ? 'Maryland' : 'Virginia')
        expect(text).not.toMatch(LONG_DASH)
        expect(text).not.toMatch(SPEED)
        if (state === 'VA') expect(text).not.toMatch(/neurolog/i)
      }
    }
  }
  expect(resolveAdCopy(adCopyConfig, '?h=lecanemab', 'MD', '/services/leqembi')?.h1).toBe('Leqembi (lecanemab) infusion treatment in Maryland')
  expect(resolveAdCopy(adCopyConfig, '?h=donanemab-cost', 'VA', '/services/kisunla')?.h1).toBe('Kisunla cost and insurance coverage in Virginia')
  // Treatment keys never leak onto general evaluation/doctor landing pages.
  expect(resolveAdCopy(adCopyConfig, '?h=leqembi', 'MD', '/dementia-evaluation')).toBeNull()
})

// Site-wide copy rules: no next-day visit or same-day promises (the "Appointments tomorrow" hero line is allowed), and the named neurologist is licensed in Maryland only.
test('no source file promises a next-day visit or claims a neurologist licensed in Virginia', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs')
  const { join } = await import('node:path')
  const files: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (/\.(ts|tsx|md)$/.test(name)) files.push(path)
    }
  }
  walk('src')
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    expect(text, file).not.toMatch(/next[- ]day (visit|appointment)|same[- ]day (visit|appointment|evaluation)|within a day/i)
    expect(text, file).not.toMatch(/licensed in (Maryland and Virginia|MD and VA)|neurologist licensed in Virginia/i)
  }
})
