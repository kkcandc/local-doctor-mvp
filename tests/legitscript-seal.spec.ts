import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { landingSlugs } from '../src/landing/landingMeta'
import { lpVariants } from '../src/lp/lpVariants'
import { servicePageSlugs } from '../src/services/servicePages'

/*
  The LegitScript certification seal (seal 52623532 for trylocaldoctor.com). It sits in the site-wide
  footer on every page and as a small trust item by the booking area on the landing pages. It must
  match LegitScript's issued code, render at exactly 73 by 79, and never be scaled by CSS.
*/

const HREF = 'https://www.legitscript.com/websites/?checker_keywords=trylocaldoctor.com'
const TITLE = 'Verify LegitScript Approval for www.trylocaldoctor.com'
const SRC = 'https://static.legitscript.com/seals/52623532.png'
const ALT = 'Verify Approval for www.trylocaldoctor.com'

const PHONE = { width: 390, height: 844 }
const DESKTOP = { width: 1440, height: 900 }

// 1x1 transparent PNG, so runs never reach LegitScript. The rendered box size must not depend on the file.
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

async function stubSeal(page: Page) {
  await page.route('https://static.legitscript.com/**', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG }))
}

async function expectIssuedMarkup(page: Page, seal: ReturnType<Page['locator']>) {
  await expect(seal).toHaveAttribute('href', HREF)
  await expect(seal).toHaveAttribute('target', '_blank')
  await expect(seal).toHaveAttribute('rel', 'noopener')
  await expect(seal).toHaveAttribute('title', TITLE)
  const img = seal.locator('img')
  await expect(img).toHaveAttribute('src', SRC)
  await expect(img).toHaveAttribute('alt', ALT)
  await expect(img).toHaveAttribute('width', '73')
  await expect(img).toHaveAttribute('height', '79')
  await expect(img).toHaveAttribute('loading', 'lazy')
  await img.scrollIntoViewIfNeeded()
  const box = await img.boundingBox()
  expect(box?.width).toBe(73)
  expect(box?.height).toBe(79)
  const style = await img.evaluate((node) => {
    const computed = getComputedStyle(node)
    return { width: computed.width, height: computed.height, transform: computed.transform, zoom: computed.zoom }
  })
  expect(style).toEqual({ width: '73px', height: '79px', transform: 'none', zoom: '1' })
  expect(await page.content()).not.toMatch(/livspecialtycare/i)
}

const footerPaths = [
  '/',
  '/how-it-works',
  '/services',
  '/treatments',
  '/about',
  '/faq',
  '/blog',
  '/privacy',
  '/get-started',
  ...servicePageSlugs.map((slug) => `/services/${slug}`),
  ...landingSlugs.map((slug) => `/${slug}`),
]

for (const [name, viewport] of [['desktop', DESKTOP], ['phone', PHONE]] as const) {
  test.describe(`footer seal on ${name}`, () => {
    test.use({ viewport })

    for (const path of footerPaths) {
      test(`${path} has the issued seal in the site footer at 73x79`, async ({ page }) => {
        await stubSeal(page)
        const response = await page.goto(path)
        expect(response?.status()).toBe(200)
        const seal = page.locator('footer.footer a.legitscript-seal')
        await expect(seal).toHaveCount(1)
        await expectIssuedMarkup(page, seal)
      })
    }

    for (const variant of lpVariants) {
      test(`/lp/${variant} has the issued seal in its minimal footer at 73x79`, async ({ page }) => {
        await stubSeal(page)
        await page.goto(`/lp/${variant}`)
        const seal = page.locator('footer.lp-footer a.legitscript-seal')
        await expect(seal).toHaveCount(1)
        await expectIssuedMarkup(page, seal)
      })
    }
  })
}

test.describe('booking-area trust item on the landing pages', () => {
  for (const slug of landingSlugs) {
    test(`/${slug} shows a second seal by the booking area, in addition to the footer`, async ({ page }) => {
      await stubSeal(page)
      await page.goto(`/${slug}`)
      const bookingSeal = page.locator('main a.legitscript-seal.booking-seal')
      await expect(bookingSeal).toHaveCount(1)
      await expectIssuedMarkup(page, bookingSeal)
      await expect(page.locator('a.legitscript-seal')).toHaveCount(2)
    })
  }

  test('the seal is not added to non-landing pages outside the footer', async ({ page }) => {
    await stubSeal(page)
    await page.goto('/services')
    await expect(page.locator('a.legitscript-seal')).toHaveCount(1)
  })

  test('on a phone the booking seal does not overflow the page', async ({ page }) => {
    await page.setViewportSize(PHONE)
    await stubSeal(page)
    await page.goto(`/${landingSlugs[0]}`)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
})

test.describe('static checks', () => {
  test('any Content-Security-Policy in vercel.json or index.html allows static.legitscript.com', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      headers?: { headers: { key: string; value: string }[] }[]
    }
    const policies: string[] = []
    for (const rule of vercel.headers ?? []) {
      for (const header of rule.headers) {
        if (/^content-security-policy/i.test(header.key)) policies.push(header.value)
      }
    }
    const indexHtml = readFileSync('index.html', 'utf8')
    for (const match of indexHtml.matchAll(/<meta[^>]+http-equiv=["']Content-Security-Policy["'][^>]*>/gi)) {
      policies.push(match[0])
    }
    for (const policy of policies) {
      const imgSrc = /img-src[^;"]*/i.exec(policy)?.[0] ?? /default-src[^;"]*/i.exec(policy)?.[0] ?? ''
      expect(imgSrc, 'img-src must allow the seal host').toMatch(/static\.legitscript\.com|https:/)
    }
  })

  test('no next/image config needs the host, and the seal is a plain img', () => {
    const source = readFileSync('src/LegitScriptSeal.tsx', 'utf8')
    expect(source).toContain('<img')
    expect(source).not.toMatch(/next\/image/)
  })

  test('no em or en dash characters in the seal code, styles, or this test', () => {
    const files = ['src/LegitScriptSeal.tsx', 'src/App.css', 'src/lp/lp.css', 'tests/legitscript-seal.spec.ts']
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/[\u2013\u2014]/)
    }
  })

  test('the old livspecialtycare.com seal is gone from the source', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((entry) => {
        const full = join(dir, entry)
        return statSync(full).isDirectory() ? walk(full) : [full]
      })
    for (const file of walk('src').filter((name) => /\.(tsx?|css)$/.test(name))) {
      expect(readFileSync(file, 'utf8'), file).not.toContain('52690841')
    }
  })
})
