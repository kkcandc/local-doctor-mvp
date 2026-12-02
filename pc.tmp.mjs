import { chromium } from '@playwright/test'
const [,, base, tag, extra = ''] = process.argv
const OUT = '/opt/cursor/artifacts'
const hosts = ['www.google.com','google.com','www.googleadservices.com','googleadservices.com','google-analytics.com','*.google-analytics.com','analytics.google.com','*.analytics.google.com','*.doubleclick.net','www.googletagmanager.com','googletagmanager.com','*.posthog.com','calendly.com','assets.calendly.com']
const browser = await chromium.launch({ args: [`--host-resolver-rules=${hosts.map(h=>`MAP ${h} ~NOTFOUND`).join(', ')}`] })
const size = { width: 390, height: 844 }
const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
if (extra) await page.goto(base + '/lp/b' + extra)
for (const [name, q] of [['md', ''], ['va', '?utm_campaign=24533466183']]) {
  await page.goto(base + '/services/dementia-evaluation' + q + (extra && q ? '&' + extra.slice(1) : extra && !q ? extra : ''))
  await page.waitForSelector('.sp-hero')
  await page.waitForTimeout(1500)
  const info = await page.evaluate(() => ({ bandTop: document.querySelector('.sp-band').getBoundingClientRect().top + scrollY, heroBottom: document.querySelector('.sp-hero').getBoundingClientRect().bottom + scrollY }))
  console.log(name, info)
  const rows = []
  for (const y of [0, 700, 1100, 1700, 2300]) {
    await page.evaluate((y) => window.scrollTo(0, y), y)
    await page.waitForTimeout(500)
    const bar = await page.locator('[data-sticky-cta]').count()
    rows.push(`${y}:${bar ? 'bar' : 'no bar'}`)
    if (name === 'va') await page.screenshot({ path: `${OUT}/services_${tag}_va_mobile_scroll${y}.png` })
  }
  console.log(name, rows.join('  '))
}
await browser.close()
