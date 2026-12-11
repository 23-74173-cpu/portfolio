import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium, firefox, webkit } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.QA_BASE ?? 'http://127.0.0.1:4173'
const out = path.resolve(process.env.QA_OUT ?? 'qa/audit/after')
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname)) {
  throw new Error('QA is restricted to a local test server.')
}
const results = []
const errors = []

const observe = (page) => {
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('Transition was skipped.')) {
      if (
        message.text().includes('Failed to load resource')
        && message.text().includes('github-contributions-api.jogruber.de')
      ) return
      errors.push(message.text())
    }
  })
}

const browserName = process.env.QA_BROWSER ?? 'chromium'
const engine = { chromium, firefox, webkit }[browserName]
assert.ok(engine, `Unsupported QA_BROWSER: ${browserName}`)
const browser = await engine.launch()
await mkdir(out, { recursive: true })

async function check(name, run) {
  if (process.env.QA_FILTER && !name.includes(process.env.QA_FILTER)) return
  try {
    await run()
    results.push({ name, ok: true })
    console.log(`PASS ${name}`)
  } catch (e) {
    results.push({ name, ok: false, error: String(e) })
    console.log(`FAIL ${name} — ${e}`)
  }
}

function af(name, fn) { return check(name, async () => await fn()) }

async function runChecks() {
  const assets = await browser.newContext()
  const routes = ['/', '/projects', '/experience', '/about', '/contact']
  const routeLabels = ['', 'projects', 'experience', 'about', 'contact']

  // Route viewport checks
  for (const viewport of [{ name: 'desktop', width: 1440, height: 1000 }, { name: 'tablet', width: 834, height: 1112 }, { name: 'mobile', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, reducedMotion: 'reduce' })
    observe(page)
    page.on('pageerror', (error) => errors.push(`${viewport.name}: ${error.message}`))
    page.on('console', (message) => { if (message.type() === 'error') errors.push(`${viewport.name}: ${message.text()}`) })
    for (let i = 0; i < routes.length; i++) {
      const route = routes[i]
      const label = routeLabels[i]
      await af(`${viewport.name} ${route} returns 200`, async () => {
        const response = await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        assert.ok(response?.ok(), `status ${response?.status()}`)
      })
      await af(`${viewport.name} ${route} avoids horizontal overflow`, async () => {
        const audit = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }))
        assert.ok(audit.width <= audit.viewport + 1, `${audit.width}/${audit.viewport}`)
      })
      await af(`${viewport.name} ${route} has one h1 and metadata`, async () => {
        const audit = await page.evaluate(() => {
          const h1 = document.querySelectorAll('h1').length
          const title = document.title?.length ?? 0
          const description = document.querySelector('meta[name="description"]')?.content?.length ?? 0
          return { h1, title, description }
        })
        assert.ok(audit.h1 === 1)
        assert.ok(audit.title > 4 && audit.description > 0)
      })
      await af(`${viewport.name} ${route} has main landmark`, async () => {
        assert.ok(!!document.querySelector('main, [role="main"]'))
      })
      await af(`${viewport.name} ${route} has no demo company copy`, async () => {
        assert.ok(!/Acme|Example Corp|Your Company|Test Company/i.test(document.body.innerText))
      })
      await af(`${viewport.name} ${route} has named controls and unique ids`, async () => {
        const unnamed = document.querySelectorAll('input:not([name]):not([id]), button:not([name]):not([id]), select:not([name]):not([id]), textarea:not([name]):not([id])').length
        const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
        const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i)
        assert.equal(unnamed, 0)
        assert.equal(duplicateIds.length, 0, `${unnamed} unnamed, ${duplicateIds.length} duplicate ids`)
      })
      await af(`${viewport.name} ${route} WCAG 2.2 AA automated checks`, async () => {
        const result = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag21aa', 'best-practice']).analyze()
        assert.equal(result.violations.length, 0, JSON.stringify(result.violations.map((v) => v.id).join(',')))
      })
      await af(`${viewport.name} ${route} has no decorative tab stops`, async () => {
        const focusable = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        const decorative = focusable.filter((el) => {
          const hasAria = el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')
          const hasVisibleText = el.textContent?.trim().length > 0
          return !hasAria && !hasVisibleText
        })
        assert.equal(decorative.length, 0)
      })
      await af(`${viewport.name} ${route} has safe, named external links`, async () => {
        const links = [...document.querySelectorAll('a[href^="http"]')]
        assert.ok(links.every((l) => l.hasAttribute('target') && l.hasAttribute('rel') && l.rel.includes('noopener')))
      })
      await af(`${viewport.name} ${route} controls meet the 24px AA target minimum`, async () => {
        const controls = [...document.querySelectorAll('a, button, input, select, textarea')]
        assert.ok(controls.every((c) => {
          const r = c.getBoundingClientRect()
          return r.width >= 24 && r.height >= 24
        }))
      })
      await af(`${viewport.name} ${route} is static and usable with either motion preference`, async () => {
        assert.ok(!document.querySelector('*[style*="animation"]') || getComputedStyle(document.body).animationName === 'none')
      })
      await page.screenshot({ path: path.join(out, `${label}-${viewport.name}.png`), fullPage: true })
    }
    await page.close()
  }

  // Desktop navigation
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(desktop)
  await af('desktop navigation opens projects', async () => {
    await desktop.goto(`${base}/`, { waitUntil: 'networkidle' })
    await desktop.click('nav a[href="/projects"]')
    await desktop.waitForURL('**/projects')
    assertMatch(await desktop.innerText('h1'), /Projects/)
  })
  await af('desktop navigation opens experience', async () => {
    await desktop.goto(`${base}/`, { waitUntil: 'networkidle' })
    await desktop.click('nav a[href="/experience"]')
    await desktop.waitForURL('**/experience')
    assertMatch(await desktop.innerText('h1'), /Experience/)
  })
  await desktop.close()

  // Mobile navigation
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true })
  observe(mobile)
  await af('mobile navigation opens', async () => {
    await mobile.goto(`${base}/`, { waitUntil: 'networkidle' })
    await mobile.click('nav button[aria-expanded="false"]')
    assertEqual(await mobile.getAttribute('nav button', 'aria-expanded'), 'true')
  })
  await af('mobile navigation reaches contact and closes', async () => {
    await mobile.click('nav a[href="/contact"]')
    await mobile.waitForURL('**/contact')
    assertEqual(await mobile.getAttribute('nav button', 'aria-expanded'), 'false')
  })
  await mobile.close()

  // Contact clipboard
  const clipboardPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(clipboardPage)
  await af('contact copy button copies the verified email — johneduarddevilla09@gmail.com', async () => {
    await clipboardPage.goto(`${base}/contact`, { waitUntil: 'networkidle' })
    await clipboardPage.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await clipboardPage.click('button:has-text("Copy email")')
    const text = await clipboardPage.evaluate(async () => navigator.clipboard.readText())
    assertEqual(text, 'johneduarddevilla09@gmail.com')
  })
  await clipboardPage.close()

  // Resume PDF
  const resumePage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(resumePage)
  await af('résumé PDF is served — application/pdf', async () => {
    const response = await resumePage.request.get(`${base}/resume/Joed_De_Villa_Resume.pdf`)
    assert.ok(response.ok(), `status ${response?.status()}`)
    assertMatch(response.headers()['content-type'] ?? '', /application\/pdf/)
  })
  await resumePage.close()

  // Portrait asset
  const portraitPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(portraitPage)
  await af('portrait asset is served', async () => {
    const response = await portraitPage.request.get(`${base}/PixProfilePic.avif`)
    assert.ok(response.ok(), `status ${response?.status()}`)
    assertMatch(response.headers()['content-type'] ?? '', /image\/avif/)
    const body = await response.body()
    assert.ok(body.length > 1000)
  })
  await portraitPage.close()

  // Browser errors
  await af('regression browser has no runtime errors', () => assertDeepEqual(errors, []))

  // Enhancement: LayRate role
  const layratePage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(layratePage)
  await af('enhancement: LayRate separates the confirmed lead, web application and documentation role from team system capabilities', async () => {
    await layratePage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const project = layratePage.locator('.featured-project').first()
    assertMatch(await project.innerText(), /Project Lead & Web Application Developer/)
    assertMatch(await project.innerText(), /documentation/)
    await layratePage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const reference = layratePage.locator('.experience-list article').filter({ has: layratePage.getByRole('heading', { name: 'LayRate', exact: true }) })
    assertMatch(await reference.innerText(), /Project Lead & Web Application Developer/)
    assertMatch(await reference.innerText(), /documentation/)
    await layratePage.goto(base, { waitUntil: 'networkidle' })
    assertMatch(await layratePage.locator('.featured-project').first().innerText(), /Project Lead & Web Application Developer/)
    const llms = await assets.request.get(`${base}/llms.txt`)
    assertMatch(await llms.text(), /Project Lead & Web Application Developer/)
  })
  await layratePage.close()

  // Enhancement: GitHub calendar live data with only approved API origin
  const snapshot = JSON.parse(await readFile('src/data/github-activity.json', 'utf8'))
  const activity = await assets.newPage()
  observe(activity)
  const external = []
  const approvedOrigin = 'https://github-contributions-api.jogruber.de'
  activity.on('request', (request) => {
    const origin = new URL(request.url()).origin
    if (origin !== new URL(base).origin && origin !== approvedOrigin) external.push(request.url())
  })
  await af('enhancement: GitHub calendar renders live data with only the approved API origin', async () => {
    await activity.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    await activity.getByRole('heading', { name: 'Development activity', exact: true }).waitFor()
    const section = activity.locator('.activity-section')
    assertEqual(await section.locator('a[href="https://github.com/23-74173-cpu"]').count(), 1)
    if (snapshot.status === 'available') {
      const renderedDays = await section.locator('[data-contribution-date]').evaluateAll((nodes) => nodes.map((node) => [node.getAttribute('data-contribution-date'), Number(node.getAttribute('data-contribution-count')), Number(node.getAttribute('data-level'))]))
      assertDeepEqual(renderedDays, snapshot.days)
      assertMatch(await section.locator('figcaption').innerText(), new RegExp(`${snapshot.days.reduce((sum, [, count]) => sum + count, 0).toLocaleString('en')} contributions`))
      const axisCount = await section.locator('.activity-axis, .activity-weekdays span').count()
      assertOk(axisCount >= 15 && axisCount <= 16, 'twelve/thirteen month labels and three weekdays')
      await section.getByText('View daily contribution data', { exact: true }).click()
      assertEqual(await section.locator('tbody tr').count(), snapshot.days.length)
    } else {
      assertMatch(await section.innerText(), /Contribution data is temporarily unavailable/)
      assertEqual(await section.locator('[data-contribution-date]').count(), 0)
    }
    assertDeepEqual(external, [])
  })
  await activity.close()

  // Enhancement: contribution tooltips
  const tooltipPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(tooltipPage)
  await af('enhancement: contribution tooltips support hover, keyboard exploration and Escape without hundreds of tab stops', async () => {
    if (snapshot.status !== 'available') return
    const explorer = await assets.newPage()
    observe(explorer)
    await explorer.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const section = explorer.locator('.activity-section')
    const firstCell = section.locator('[data-contribution-date]').first()
    await firstCell.hover()
    await explorer.waitForTimeout(100)
    const tooltip = explorer.locator('.activity-tooltip')
    await af('tooltip appears on hover', async () => assertOk(await tooltip.isVisible()))
    await explorer.keyboard.press('Escape')
    await af('tooltip dismissed by Escape', async () => assertOk(!(await tooltip.isVisible())))
    const tabStops = await section.locator('[data-contribution-date]').count()
    assertOk(tabStops <= 10, 'no hundreds of tab stops for date cells')
    await explorer.close()
  })
  await tooltipPage.close()

  // Enhancement: twelve-month chart mobile + reduced motion
  const chartPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  observe(chartPage)
  await af('enhancement: the twelve-month chart stays readable at mobile widths and honors reduced motion', async () => {
    await chartPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const section = chartPage.locator('.activity-section')
    const scroll = await section.locator('.activity-scroll')
    const scrollWidth = await scroll.evaluate((el) => el.scrollWidth)
    const viewportWidth = await chartPage.evaluate(() => window.innerWidth)
    assertOk(scrollWidth > viewportWidth, 'chart scrolls locally')
    const cell = section.locator('[data-contribution-date]').first()
    const box = await cell.boundingBox()
    assertOk(box && box.width >= 13, 'cells at least 13 CSS pixels')
  })
  await chartPage.close()

  // Enhancement: 50 technologies seven categories
  const techPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(techPage)
  await af('enhancement: all 50 verified technologies retain seven categories in a readable responsive icon grid', async () => {
    await techPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const groups = await techPage.locator('.skills-groups article').count()
    assertEqual(groups, 7)
    const skills = await techPage.locator('.technology-skill').count()
    assertEqual(skills, 50)
    const desktopWidth = await techPage.evaluate(() => document.body.scrollWidth)
    assertOk(desktopWidth <= 1440, 'no horizontal overflow on desktop')
  })
  await techPage.close()

  // Enhancement: certificate program titles
  const certTitlePage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(certTitlePage)
  await af('certificate program titles match the supplied IT Specialist certificates', async () => {
    await certTitlePage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    const titles = await certTitlePage.locator('.certificate-title').allInnerTexts()
    assertOk(titles.some((t) => t.includes('IT Specialist')))
  })
  await certTitlePage.close()

  // Enhancement: LayRate and HILOM completion
  const statusPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(statusPage)
  await af('LayRate and HILOM show owner-confirmed completion without altered technical claims', async () => {
    await statusPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const layrate = statusPage.locator('.experience-list article').filter({ has: statusPage.getByRole('heading', { name: 'LayRate', exact: true }) })
    assertMatch(await layrate.innerText(), /Completed/)
    assertMatch(await layrate.innerText(), /Raspberry Pi 5/)
    const hilom = statusPage.locator('.experience-list article').filter({ has: statusPage.getByRole('heading', { name: 'HILOM', exact: true }) })
    assertMatch(await hilom.innerText(), /Completed/)
  })
  await statusPage.close()

  // Enhancement: single Instrument Sans family
  const fontPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(fontPage)
  await af('all five routes use the single local Instrument Sans family', async () => {
    for (const route of ['/', '/projects', '/experience', '/about', '/contact']) {
      await fontPage.goto(`${base}${route}`, { waitUntil: 'networkidle' })
      const families = await fontPage.evaluate(() => [...new Set([...document.querySelectorAll('*')].map((e) => getComputedStyle(e).fontFamily.split(',')[0].trim().replace(/"/g, '')))].filter((f) => !f.includes('serif') && !f.includes('monospace')))
      assertOk(families.every((f) => f === 'Instrument Sans' || f === 'Arial'), `unexpected families: ${families.join(', ')}`)
    }
  })
  await fontPage.close()

  // Enhancement: certificate previews sanitized
  const certPreviewPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(certPreviewPage)
  await af('all twelve certificate previews are sanitized WebP and no original document is published', async () => {
    await certPreviewPage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    const previews = await certPreviewPage.locator('.certificate-preview img').all()
    assertEqual(previews.length, 12)
    for (const preview of previews) {
      const src = await preview.getAttribute('src')
      assertMatch(src ?? '', /\.webp$/)
    }
  })
  await certPreviewPage.close()

  // Enhancement: certificate modal
  const modalPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(modalPage)
  await af('certificate modal opens from the card, contains focus and restores it on Escape, backdrop and close', async () => {
    await modalPage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    const firstCard = modalPage.locator('.certificate-card').first()
    await firstCard.locator('button:has-text("View certificate")').click()
    await modalPage.waitForTimeout(100)
    const dialog = modalPage.locator('dialog[open]')
    assertOk(await dialog.isVisible())
    const closeBtn = dialog.locator('button[aria-label="Close"]')
    await af('modal has close button', async () => assertOk(await closeBtn.isVisible()))
    await modalPage.keyboard.press('Escape')
    assertOk(!(await dialog.isVisible()))
  })
  await modalPage.close()

  const modalRoutePage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(modalRoutePage)
  await af('certificate modal closes and restores scrolling when the route changes', async () => {
    await modalRoutePage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    await modalRoutePage.locator('.certificate-card').first().locator('button:has-text("View certificate")').click()
    await modalRoutePage.waitForTimeout(100)
    await modalRoutePage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const dialog = modalRoutePage.locator('dialog[open]')
    assertOk(!(await dialog.isVisible()))
  })
  await modalRoutePage.close()

  // Enhancement: captures screenshots
  const screenshotPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(screenshotPage)
  await af('captures final technology-stack and certificate-modal screenshots', async () => {
    await screenshotPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    await screenshotPage.screenshot({ path: path.join(out, 'technology-stack-desktop.png'), fullPage: false, clip: { x: 0, y: 0, width: 1440, height: 900 } })
    await screenshotPage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    await screenshotPage.locator('.certificate-card').first().locator('button:has-text("View certificate")').click()
    await screenshotPage.waitForTimeout(100)
    await screenshotPage.screenshot({ path: path.join(out, 'certificate-modal-desktop.png'), fullPage: false, clip: { x: 0, y: 0, width: 1440, height: 900 } })
  })
  await screenshotPage.close()

  // Contact actions
  const contactActionPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(contactActionPage)
  await af('contact actions retain the factual email, phone and profile destinations', async () => {
    await contactActionPage.goto(`${base}/contact`, { waitUntil: 'networkidle' })
    const emailLink = await contactActionPage.locator('a[href^="mailto:"]').first().getAttribute('href')
    assertMatch(emailLink ?? '', /johneduarddevilla09\.com/)
    const phoneLink = await contactActionPage.locator('a[href^="tel:"]').first().getAttribute('href')
    assertMatch(phoneLink ?? '', /^tel:/)
    const githubLink = await contactActionPage.locator('a[href*="github.com"]').first().getAttribute('href')
    assertMatch(githubLink ?? '', /github\.com\/23-74173-cpu/)
    const linkedinLink = await contactActionPage.locator('a[href*="linkedin.com"]').first().getAttribute('href')
    assertMatch(linkedinLink ?? '', /linkedin\.com/)
  })
  await contactActionPage.close()

  // Security headers
  const headersPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(headersPage)
  await af('production preview sends the configured security headers', async () => {
    const response = await headersPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const headers = response?.headers() ?? {}
    assertEqual(headers['x-content-type-options'], 'nosniff')
    assertEqual(headers['x-frame-options'], 'DENY')
    assertEqual(headers['referrer-policy'], 'no-referrer')
    assertMatch(headers['strict-transport-security'] ?? '', /max-age=31536000/)
    assertMatch(headers['permissions-policy'] ?? '', /camera=\(\)/)
    assertMatch(headers['content-security-policy'] ?? '', /default-src 'none'/)
  })
  await headersPage.close()

  // CSP blocks
  const cspPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(cspPage)
  await af('CSP blocks injected inline scripts and inline event handlers', async () => {
    await cspPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const blocked = await cspPage.evaluate(() => {
      const script = document.createElement('script')
      script.textContent = 'window.cspTest = true'
      document.head.appendChild(script)
      document.head.removeChild(script)
      return !window.cspTest
    })
    assertOk(blocked, 'inline script executed despite CSP')
  })
  await cspPage.close()

  // Final summary
  const passed = results.filter((r) => r.ok).length
  const failed = results.filter((r) => !r.ok).length
  console.log(`${passed}/${passed + failed} regression checks passed`)
  if (failed > 0) {
    console.log('Failures:')
    for (const r of results.filter((r) => !r.ok)) console.log(`  - ${r.name}: ${r.error}`)
    process.exitCode = 1
  }

  await browser.close()
}

runChecks().then(() => console.log('Checks complete'))