import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

const base = process.env.QA_BASE ?? 'http://127.0.0.1:4173'
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname)) throw new Error('QA is restricted to a local test server.')
const out = path.resolve(process.env.QA_OUT ?? 'qa/audit/after')
const throttled = process.env.QA_THROTTLE === '1'
const routes = ['/', '/projects', '/experience', '/about', '/contact']
const results = []
const browser = await chromium.launch()
try {
  for (const viewport of [{ name: 'desktop', width: 1440, height: 1000 }, { name: 'tablet', width: 834, height: 1112 }, { name: 'mobile', width: 390, height: 844 }]) {
    for (const route of routes) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, reducedMotion: 'no-preference' })
      const page = await context.newPage()
      if (throttled) {
        const session = await context.newCDPSession(page)
        await session.send('Network.enable')
        await session.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 })
        await session.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      }
      await page.addInitScript(() => {
        window.__metrics = { lcp: 0, cls: 0, longTaskBlockingMs: 0, interactionDurations: [] }
        new PerformanceObserver((list) => { window.__metrics.lcp = list.getEntries().at(-1).startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
        new PerformanceObserver((list) => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__metrics.cls += entry.value }).observe({ type: 'layout-shift', buffered: true })
        new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.__metrics.longTaskBlockingMs += Math.max(0, entry.duration - 50) }).observe({ type: 'longtask', buffered: true })
        new PerformanceObserver((list) => { for (const entry of list.getEntries()) if (entry.interactionId) window.__metrics.interactionDurations.push(entry.duration) }).observe({ type: 'event', buffered: true, durationThreshold: 16 })
      })
      const started = performance.now()
      await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      const loaded = performance.now() - started
      const initial = await page.evaluate(() => ({
        ...window.__metrics,
        resources: performance.getEntriesByType('resource').map(({ name, decodedBodySize, transferSize }) => ({ path: new URL(name).pathname, decodedBodySize, transferSize })),
      }))
      const toggle = page.getByRole('button', { name: 'Open navigation', exact: true })
      if (await toggle.isVisible()) await toggle.click()
      const destination = route === '/projects' ? '/about' : '/projects'
      const label = route === '/projects' ? 'About' : 'Projects'
      const navStarted = performance.now()
      await page.locator('#primary-navigation').getByRole('link', { name: label, exact: true }).click()
      await page.waitForURL(`${base}${destination}`)
      await page.waitForFunction((text) => document.title.startsWith(text), label)
      const navigationMs = performance.now() - navStarted
      const interactions = await page.evaluate(() => window.__metrics.interactionDurations)
      assert.ok(initial.lcp > 0, 'LCP observer did not report')
      results.push({ viewport: viewport.name, route, coldLoadToNetworkIdleMs: Math.round(loaded), lcpMs: Math.round(initial.lcp), cls: initial.cls, longTaskBlockingMs: Math.round(initial.longTaskBlockingMs), navigationActionToTitleMs: Math.round(navigationMs), syntheticInteractionMaxMs: interactions.length ? Math.max(...interactions) : null, resources: initial.resources })
      await context.close()
    }
  }
} finally {
  await browser.close()
  await mkdir(out, { recursive: true })
  await writeFile(path.join(out, 'performance.json'), `${JSON.stringify({ checkedAt: new Date().toISOString(), base, method: `Cold Chromium contexts; ${throttled ? '4x CPU throttling, 150ms latency, 1.6Mbps download / 750Kbps upload' : 'loopback network, no CPU throttling'}; single samples, not field Core Web Vitals or a p75 INP measurement.`, results }, null, 2)}\n`)
}
console.table(results, ['viewport', 'route', 'lcpMs', 'cls', 'longTaskBlockingMs', 'navigationActionToTitleMs', 'syntheticInteractionMaxMs'])
