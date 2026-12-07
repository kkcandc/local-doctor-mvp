import { expect, test as base } from '@playwright/test'

/*
  Shared test object for the browser specs. Import `test` and `expect` from here instead of
  '@playwright/test'.

  The site injects gtag.js from www.googletagmanager.com on every page, and that request blocks the
  window load event. The tag only matters here as a <script> element: the app's inline gtag() stub
  already pushes to window.dataLayer, and the Google collection hosts are blocked in
  playwright.config.ts. So fulfil the script request with an empty file and keep each page load
  off the network.
*/
export const test = base.extend<{ stubGtagScript: void }>({
  stubGtagScript: [
    async ({ context }, use) => {
      await context.route(/^https:\/\/www\.googletagmanager\.com\//, (route) =>
        route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }),
      )
      await use()
    },
    { auto: true },
  ],
})

export { expect }
