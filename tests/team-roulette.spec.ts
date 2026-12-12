import { expect, test, type Page } from '@playwright/test'
import { landingSlugs } from '../src/landing/landingMeta'

/*
  The "Our team" roulette (src/team/TeamRoulette.tsx) sits directly above the FAQ on the landing pages, the
  evaluation landing pages, and the Leqembi and Kisunla pages. The home page has no FAQ, so there it is
  the third section from the end (before the treatments preview and the closing panel).
*/

const NAMES = ["Dr. Kyra O'Brien", 'Dr. Deborah Rose', 'Dr. Myrick Shinall', 'Eric Tabarly']

async function expectTeam(page: Page) {
  const team = page.locator('[data-team-roulette]')
  await expect(team).toHaveCount(1)
  await expect(team.locator('.team-card h3')).toHaveText(NAMES)
  await expect(team.locator('.team-card .team-bio').first()).toContainText('GUIDE dementia care program')
  await expect(team.locator('img.team-photo')).toHaveCount(3)
  return team
}

async function expectDirectlyAboveFaq(page: Page) {
  const team = await expectTeam(page)
  const nextIsFaq = await team.evaluate((node) => {
    const next = node.nextElementSibling
    return Boolean(next && (next.matches('[class*="faq"]') || next.querySelector('.faq-accordion')))
  })
  expect(nextIsFaq).toBe(true)
}

test('home: third section from the end, above the treatments preview', async ({ page }) => {
  await page.goto('/')
  const team = await expectTeam(page)
  const positions = await team.evaluate((node) => {
    const sections = Array.from(node.parentElement!.children).filter((child) => child.matches('section'))
    return { fromEnd: sections.length - sections.indexOf(node), faq: Boolean(document.querySelector('.faq-accordion')) }
  })
  expect(positions.fromEnd).toBe(3)
  expect(positions.faq).toBe(false)
})

for (const slug of landingSlugs) {
  test(`/${slug}: directly above the FAQ`, async ({ page }) => {
    await page.goto(`/${slug}`)
    await expectDirectlyAboveFaq(page)
  })
}

for (const slug of ['leqembi', 'kisunla']) {
  test(`/services/${slug}: directly above the FAQ`, async ({ page }) => {
    await page.goto(`/services/${slug}`)
    await expectDirectlyAboveFaq(page)
  })
}

test('other service pages and the LP test variants B and C do not show it', async ({ page }) => {
  for (const path of ['/services/neurologist-visit', '/lp/b', '/lp/c']) {
    await page.goto(path)
    await expect(page.locator('[data-team-roulette]')).toHaveCount(0)
  }
})

test('the arrow buttons scroll the row', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  const team = page.locator('[data-team-roulette]')
  const track = team.locator('.team-track')
  await track.scrollIntoViewIfNeeded()
  const before = await track.evaluate((node) => node.scrollLeft)
  await team.getByRole('button', { name: 'Next team member' }).click()
  await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBeGreaterThan(before)
})
