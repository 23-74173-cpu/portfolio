import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const base = process.env.QA_BASE ?? 'http://127.0.0.1:5173'
const out = path.resolve(process.env.QA_OUT ?? 'qa/audit/after')
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname)) throw new Error('QA is restricted to a local test server.')
const routes = ['/', '/projects', '/experience', '/about', '/contact']
const results = []
const errors = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok: Boolean(ok), detail })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`)
}

await mkdir(out, { recursive: true })
const browser = await chromium.launch()
try {
  for (const viewport of [{ name: 'desktop', width: 1440, height: 1000 }, { name: 'tablet', width: 834, height: 1112 }, { name: 'mobile', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(`${viewport.name}: ${error.message}`))
    page.on('console', (message) => { if (message.type() === 'error') errors.push(`${viewport.name}: ${message.text()}`) })
    for (const route of routes) {
      const response = await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
      const audit = await page.evaluate(() => ({
        width: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        viewport: innerWidth,
        title: document.title,
        h1: document.querySelectorAll('main h1').length,
        main: Boolean(document.querySelector('main#main')),
        description: Boolean(document.querySelector('meta[name="description"]')?.content),
        fake: /Nexora|fictional|example\.com/i.test(document.body.innerText),
        duplicateIds: [...new Set([...document.querySelectorAll('[id]')].map((node) => node.id).filter((id, index, ids) => ids.indexOf(id) !== index))],
        unnamed: [...document.querySelectorAll('a[href], button')].filter((node) => !node.textContent?.trim() && !node.getAttribute('aria-label') && !node.getAttribute('aria-labelledby')).length,
      }))
      check(`${viewport.name} ${route} returns 200`, response?.ok() === true, String(response?.status()))
      check(`${viewport.name} ${route} avoids horizontal overflow`, audit.width <= audit.viewport + 1, `${audit.width}/${audit.viewport}`)
      check(`${viewport.name} ${route} has one h1 and metadata`, audit.h1 === 1 && audit.title.length > 4 && audit.description)
      check(`${viewport.name} ${route} has main landmark`, audit.main)
      check(`${viewport.name} ${route} has no demo company copy`, !audit.fake)
      check(`${viewport.name} ${route} has named controls and unique ids`, audit.unnamed === 0 && audit.duplicateIds.length === 0, `${audit.unnamed} unnamed, ${audit.duplicateIds.length} duplicate ids`)
      for (const image of await page.locator('img[loading="lazy"]').all()) {
        await image.scrollIntoViewIfNeeded()
        await image.evaluate((node) => node.decode())
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await page.screenshot({ path: path.join(out, `${route === '/' ? 'home' : route.slice(1)}-${viewport.name}.png`), fullPage: true })
    }
    await page.close()
  }

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  await desktop.goto(`${base}/`, { waitUntil: 'networkidle' })
  await desktop.getByRole('link', { name: 'Projects', exact: true }).first().click()
  await desktop.waitForURL('**/projects')
  check('desktop navigation opens projects', desktop.url().endsWith('/projects'))
  await desktop.getByRole('link', { name: 'Experience & skills', exact: true }).first().click()
  await desktop.waitForURL('**/experience')
  check('desktop navigation opens experience', desktop.url().endsWith('/experience'))
  await desktop.close()

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true })
  await mobile.goto(`${base}/`, { waitUntil: 'networkidle' })
  await mobile.getByRole('button', { name: 'Open navigation' }).click()
  check('mobile navigation opens', await mobile.locator('#primary-navigation').evaluate((el) => el.classList.contains('is-open')))
  await mobile.locator('#primary-navigation').getByRole('link', { name: 'Contact' }).click()
  await mobile.waitForURL('**/contact')
  check('mobile navigation reaches contact and closes', mobile.url().endsWith('/contact') && !(await mobile.locator('#primary-navigation').evaluate((el) => el.classList.contains('is-open'))))
  try {
    await mobile.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base })
    await mobile.getByRole('button', { name: 'Copy email' }).click()
    const copied = await mobile.evaluate(() => navigator.clipboard.readText())
    check('contact copy button copies the verified email', copied === 'johneduarddevilla09@gmail.com', copied)
  } catch (error) {
    check('contact copy button copies the verified email', false, String(error))
  }
  await mobile.close()

  const requestContext = await browser.newContext()
  const resume = await requestContext.request.get(`${base}/resume/Joed_De_Villa_Resume.pdf`)
  check('résumé PDF is served', resume.ok() && (resume.headers()['content-type'] ?? '').includes('pdf'), resume.headers()['content-type'] ?? '')
   const portrait = await requestContext.request.get(`${base}/PixProfilePic.avif`)
   check('portrait asset is served', portrait.ok() && (portrait.headers()['content-type'] ?? '').includes('image/avif') && (await portrait.body()).length > 1000, `${portrait.status()} ${portrait.headers()['content-type']}`)
  await requestContext.close()
  check('browser reports no runtime errors', errors.length === 0, errors.slice(0, 6).join(' | '))
} finally {
  await browser.close()
}

const report = { checkedAt: new Date().toISOString(), base, passed: results.filter((entry) => entry.ok).length, failed: results.filter((entry) => !entry.ok).length, results, errors }
await writeFile(path.join(out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
console.log(`\n${report.passed}/${results.length} checks passed; ${report.failed} failed.`)
if (report.failed) process.exitCode = 1
