import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.goto(new URL('../design-exploration/brand/social-preview.html', import.meta.url).href)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('img').evaluate((image) => image.decode())
  await page.screenshot({ path: fileURLToPath(new URL('../public/og-image.png', import.meta.url)) })
} finally {
  await browser.close()
}
