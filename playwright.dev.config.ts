import { defineConfig } from '@playwright/test'
import { baseConfig, ORIGIN, PORT, serverEnv } from './playwright.config'

/*
  Runs tests/ against the Vite dev server (hot reload, no build step). Handy while editing one spec
  or component. tests-prerender/ needs the production build, so it only runs from the default
  config. The Vite middleware does not run here, so the /lp split is only covered there.
*/
export default defineConfig({
  ...baseConfig,
  testDir: 'tests',
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: ORIGIN,
    // Locally, reuse a dev server you already have open. strictPort makes a wrong one fail loudly.
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: serverEnv,
  },
})
