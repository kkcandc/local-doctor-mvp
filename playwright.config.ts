import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test'

/*
  Default e2e config: runs the whole suite plus tests-prerender/ against the production build,
  served the way Vercel serves dist (scripts/serve-dist.mjs). Prerendered pages load in about half
  the time of the Vite dev server, so this is the fast path and also what visitors get.

  For quick iteration on one spec with hot reload, use playwright.dev.config.ts (npm run test:e2e:dev).
*/

// Override with PW_PORT when another checkout or worktree already has 5175 open.
export const PORT = process.env.PW_PORT ?? '5175'
export const ORIGIN = `http://127.0.0.1:${PORT}`

// Point PostHog at a path on the test server so test runs never reach a real project.
// Ads and GA ids match production so landing-route tracking tests can assert real tags.
// The production build bakes these in, the dev server reads them at start.
export const serverEnv = {
  VITE_POSTHOG_KEY: 'phc_playwright_test_token',
  VITE_POSTHOG_HOST: `${ORIGIN}/__posthog`,
  VITE_GOOGLE_ADS_ID: 'AW-18413556843',
  VITE_GOOGLE_ADS_LEAD_LABEL: 'KA47CJbG9LAdEOuoosxE',
  VITE_GOOGLE_ADS_PHONE_LABEL: 'gJr-CJnG9LAdEOuoosxE',
  VITE_GA_MEASUREMENT_ID: 'G-PR7CJ8TK79',
}

// Settings shared by the production-build and dev-server configs.
export const baseConfig: PlaywrightTestConfig = {
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // Pages are static and the host has spare cores. Set PW_WORKERS to tune (a number or '50%').
  workers: process.env.PW_WORKERS ?? (process.env.CI ? 4 : '75%'),
  reporter: process.env.CI ? [['dot'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: ORIGIN,
    // A trace is only worth its cost when a test is retried (retries are on in CI).
    trace: 'on-first-retry',
    // index.css sets html { scroll-behavior: smooth }, so every scrollTo/scrollIntoView in a test
    // animates for a second or more. Reduced motion turns that off, and the tests wait on the
    // result either way.
    reducedMotion: 'reduce',
    // The site-wide chatbot embed loads more scripts and an iframe from this host. Keep test
    // runs off the network for it so page loads stay fast and nothing talks to the live agent.
    // The /get-started Calendly scheduler is kept off the network the same way, so no test books
    // against the live calendar. Specs that need its widget script stub it with page.route.
    launchOptions: {
      args: [
        // Google collection endpoints are blocked as well, so a test run never sends a hit or a
        // conversion to GA4 or Ads. The gtag.js request itself is stubbed per context in
        // tests/fixtures.ts, so it never waits on the network either.
        // The Typeform embed (form.typeform.com) is stubbed per test with page.route.
        `--host-resolver-rules=${[
          'forms.mylocalinfusion.com',
          'assets.calendly.com',
          'calendly.com',
          'www.google.com',
          'google.com',
          'www.googleadservices.com',
          'googleadservices.com',
          'google-analytics.com',
          '*.google-analytics.com',
          'analytics.google.com',
          '*.analytics.google.com',
          '*.doubleclick.net',
        ]
          .map((host) => `MAP ${host} ~NOTFOUND`)
          .join(', ')}`,
      ],
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
}

export default defineConfig({
  ...baseConfig,
  testDir: '.',
  testMatch: ['tests/**/*.spec.ts', 'tests-prerender/**/*.spec.ts'],
  webServer: {
    command: `npm run build && node scripts/serve-dist.mjs ${PORT}`,
    url: ORIGIN,
    // Always build fresh: a reused server could be serving stale or another checkout's dist.
    reuseExistingServer: false,
    timeout: 180_000,
    env: serverEnv,
  },
})
