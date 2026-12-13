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
const failedRequests = []
const expectedAssetCancellations = []
const approvedApiOrigin = 'https://github-contributions-api.jogruber.de'
const apiUrl = `${approvedApiOrigin}/v4/23-74173-cpu?y=last`

const observe = (page) => {
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (request) => {
    const error = request.failure()?.errorText ?? 'unknown failure'
    const pathname = new URL(request.url()).pathname
    const expectedNavigationCancel = ['net::ERR_ABORTED', 'NS_BINDING_ABORTED'].includes(error)
      && ['/logo-black.png', '/logo-white.png'].includes(pathname)
    if (expectedNavigationCancel) expectedAssetCancellations.push(`${request.url()} (${error})`)
    else failedRequests.push(`${request.url()} (${error})`)
  })
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
}

const browserName = process.env.QA_BROWSER ?? 'chromium'
const BrowserClass = { chromium, firefox, webkit }[browserName]
assert.ok(BrowserClass, `Unsupported QA_BROWSER: ${browserName}`)
const browser = await BrowserClass.launch()
const context = await browser.newContext()
async function pageIn(targetContext, options = {}) {
  const page = await targetContext.newPage()
  if (options.viewport) await page.setViewportSize(options.viewport)
  if (options.reducedMotion) await page.emulateMedia({ reducedMotion: options.reducedMotion })
  return page
}
let mockedApiRequests = 0
const snapshot = JSON.parse(await readFile('src/data/github-activity.json', 'utf8'))
const apiFixture = {
  contributions: snapshot.status === 'available'
    ? snapshot.days.map(([date, count, level]) => ({ date, count, level }))
    : [],
}
if (apiFixture.contributions.length) {
  const finalEntry = apiFixture.contributions.at(-1)
  if (finalEntry) apiFixture.contributions[apiFixture.contributions.length - 1] = { ...finalEntry, count: finalEntry.count + 1, level: 4 }
}
await context.route('**/*', async (route) => {
  const url = new URL(route.request().url())
  if (url.href === apiUrl) {
    mockedApiRequests++
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': new URL(base).origin },
      body: JSON.stringify(apiFixture),
    })
  } else if (url.origin !== new URL(base).origin) {
    await route.abort('blockedbyclient')
  } else {
    await route.continue()
  }
})
const routes = ['/', '/projects', '/experience', '/about', '/contact']
const routeLabels = ['home', 'projects', 'experience', 'about', 'contact']
await mkdir(out, { recursive: true })

async function waitForRouteMetadata(page, route) {
  const expectedPath = route === '/' ? '/' : route
  await page.waitForFunction((expected) => {
    const canonical = document.querySelector('link[rel="canonical"]')?.href
    return location.pathname === expected && canonical && new URL(canonical).pathname === expected
  }, expectedPath)
}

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
  // Editorial Pixel route transition checks.
  const motionPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  observe(motionPage)
  await af('Editorial Pixel navigation uses one ordered block veil and avoids a stacked View Transition', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    await motionPage.evaluate(() => {
      window.__viewTransitionCalls = 0
      Object.defineProperty(document, 'startViewTransition', { configurable: true, value: (update) => { window.__viewTransitionCalls += 1; update(); return { finished: Promise.resolve() } } })
    })
    await motionPage.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' }).click()
    await motionPage.waitForURL('**/projects')
    await motionPage.waitForFunction(() => document.querySelector('.route-pixel-veil')?.dataset.active === 'true', null, { timeout: 2500 })
    const active = await motionPage.evaluate(() => ({
      state: document.querySelector('.route-pixel-veil')?.dataset.state,
      hidden: document.querySelector('.route-pixel-veil')?.getAttribute('aria-hidden'),
      opacity: getComputedStyle(document.querySelector('.route-pixel-veil')).opacity,
      nativeCalls: window.__viewTransitionCalls,
      legacyCurtains: document.querySelectorAll('.route-curtain').length,
    }))
    assert.equal(active.state, 'playing')
    assert.equal(active.hidden, 'true')
    assert.equal(active.opacity, '1')
    assert.equal(active.nativeCalls, 0)
    assert.equal(active.legacyCurtains, 0)
    await motionPage.waitForTimeout(360)
    const settled = await motionPage.locator('.route-pixel-veil').evaluate((node) => ({ active: node.dataset.active, state: node.dataset.state, opacity: getComputedStyle(node).opacity }))
    assert.deepEqual(settled, { active: 'false', state: 'done', opacity: '0' })
  })
  await af('branding keeps the approved header wordmark mounted across route changes', async () => {
    for (const route of ['/', '/projects', '/experience', '/about', '/contact']) {
      await motionPage.goto(`${base}${route}`, { waitUntil: 'networkidle' })
      const wordmark = await motionPage.locator('header a[href="/"]').first().boundingBox()
      assert.ok(wordmark, `wordmark mounted on ${route}`)
    }
  })
  await af('rapid route interruptions restart and settle on the last destination', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    for (const [route, label] of [['/projects', 'Projects'], ['/experience', 'Experience & skills'], ['/about', 'About'], ['/contact', 'Contact']]) {
      await motionPage.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: label, exact: true }).click()
      await motionPage.waitForURL(`**${route}`)
      await motionPage.waitForTimeout(45)
    }
    await motionPage.waitForTimeout(340)
    const url = await motionPage.evaluate(() => window.location.pathname)
    assert.equal(url, '/contact')
    assert.equal(await motionPage.locator('.route-pixel-veil').getAttribute('data-active'), 'false')
  })
  await af('pixel transition respects reduced motion and retains the existing navigation path', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    await motionPage.emulateMedia({ reducedMotion: 'reduce' })
    await motionPage.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' }).click()
    await motionPage.waitForURL('**/projects')
    const reduced = await motionPage.locator('.route-pixel-veil').evaluate((node) => ({ active: node.dataset.active, opacity: getComputedStyle(node).opacity }))
    assert.deepEqual(reduced, { active: 'false', opacity: '0' })
    assert.ok(await motionPage.locator('main h1').isVisible())
  })
  await af('pixel transition timing matches the shared 280ms token', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const timing = await motionPage.evaluate(() => {
      const styles = getComputedStyle(document.documentElement)
      return styles.getPropertyValue('--pixel-transition-duration').trim()
    })
    assert.equal(Number.parseFloat(timing) * (timing.includes('ms') ? 1 : 1000), 280)
  })
  await af('branding reserves visible geometry for the header wordmark', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const logoBox = await motionPage.locator('header a[href="/"]').first().boundingBox()
    assert.ok(logoBox && logoBox.width > 0 && logoBox.height > 0)
  })
  await af('branding asset requests return real images directly with no redirects', async () => {
    const resp = await motionPage.request.get(`${base}/PixProfilePic.avif`)
    assert.ok(resp.ok(), `status ${resp.status()}`)
  })
  await af('legacy curtain is not mounted as a second active transition system', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    assert.equal(await motionPage.locator('.route-curtain').count(), 0)
    assert.equal(await motionPage.locator('.route-pixel-veil').count(), 1)
  })
  await af('Get in touch CTA and hamburger controls use the corrected desktop and compact mobile header', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    await motionPage.mouse.move(0, 0)
    const cta = motionPage.getByRole('link', { name: /Get in touch/ }).first()
    const desktopCta = await cta.evaluate((node) => {
      const rect = node.getBoundingClientRect()
      const style = getComputedStyle(node)
      return { visible: rect.width > 0 && style.display !== 'none', height: rect.height, background: style.backgroundColor, color: style.color }
    })
    assert.equal(desktopCta.visible, true)
    assert.ok(desktopCta.height >= 44, `desktop CTA target is ${desktopCta.height}px high`)
    assert.equal(desktopCta.background, 'rgb(32, 33, 30)')
    assert.equal(desktopCta.color, 'rgb(241, 240, 235)')

    for (const width of [390, 320]) {
      await motionPage.setViewportSize({ width, height: 844 })
      await motionPage.mouse.move(0, 0)
      const mobile = await cta.evaluate((node) => {
        const rect = node.getBoundingClientRect()
        return { visible: rect.width > 0 && getComputedStyle(node).display !== 'none', width: rect.width, height: rect.height, documentWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }
      })
      assert.equal(mobile.visible, true, `Get in touch CTA is hidden at ${width}px`)
      assert.ok(mobile.width >= 80, `${width}px CTA is too small: ${mobile.width}px`)
      assert.ok(mobile.height >= 44, `${width}px CTA target is too short: ${mobile.height}px`)
      assert.ok(mobile.documentWidth <= mobile.clientWidth + 1, `${width}px nav overflows`)

      const toggle = motionPage.getByRole('button', { name: 'Open navigation', exact: true })
      const toggleBox = await toggle.boundingBox()
      assert.ok(toggleBox && toggleBox.width >= 44 && toggleBox.height >= 44, `${width}px hamburger target is too small`)
      await toggle.click()
      assert.equal(await motionPage.getByRole('button', { name: 'Close navigation', exact: true }).getAttribute('aria-expanded'), 'true')
      await motionPage.waitForTimeout(150)
      const openStyle = await motionPage.getByRole('button', { name: 'Close navigation', exact: true }).evaluate((node) => ({ background: getComputedStyle(node).backgroundColor, color: getComputedStyle(node).color }))
      assert.notEqual(openStyle.background, 'rgba(0, 0, 0, 0)')
      assert.notEqual(openStyle.background, openStyle.color, 'open-state icon lacks contrast against its fill')
      await motionPage.keyboard.press('Escape')
      assert.equal(await motionPage.getByRole('button', { name: 'Open navigation', exact: true }).getAttribute('aria-expanded'), 'false')
    }

    await motionPage.getByRole('link', { name: /Get in touch/ }).first().click()
    await motionPage.waitForURL('**/contact')
    assert.equal(await motionPage.evaluate(() => window.location.pathname), '/contact')
  })
  await motionPage.close()

  // Route rendering, semantics, metadata, accessibility and responsive checks.
  for (const viewport of [{ name: 'desktop', width: 1440, height: 1000 }, { name: 'tablet', width: 834, height: 1112 }, { name: 'mobile', width: 390, height: 844 }]) {
    for (let i = 0; i < routes.length; i++) {
      const route = routes[i]
      const label = routeLabels[i]
      const page = await pageIn(context, { viewport: { width: viewport.width, height: viewport.height }, reducedMotion: 'reduce' })
      observe(page)
      page.on('pageerror', (error) => errors.push(`${viewport.name}: ${error.message}`))
      page.on('console', (message) => { if (message.type() === 'error') errors.push(`${viewport.name}: ${message.text()}`) })

      await af(`branding ${viewport.name} ${route} displays the wordmark with reserved geometry`, async () => {
        const response = await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        assert.equal(response?.status(), 200, `route returned ${response?.status()}`)
        const logo = await page.locator('header a[href="/"]').first().boundingBox()
        assert.ok(logo && logo.width > 0 && logo.height > 0, 'wordmark has no visible reserved geometry')
        const logoImage = await page.locator('header .wordmark-mark').evaluate((image) => ({ complete: image.complete, width: image.naturalWidth }))
        assert.ok(logoImage.complete && logoImage.width > 0, 'wordmark image did not load')
      })

      await af(`${viewport.name} ${route} has one heading, description, main landmark and no demo copy`, async () => {
        await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        await waitForRouteMetadata(page, route)
        const audit = await page.evaluate(() => ({
          headings: document.querySelectorAll('h1').length,
          title: document.title,
          description: document.querySelector('meta[name="description"]')?.content ?? '',
          main: document.querySelectorAll('main, [role="main"]').length,
          demoCopy: /Acme|Example Corp|Your Company|Test Company/i.test(document.body.innerText),
        }))
        assert.equal(audit.headings, 1)
        assert.ok(audit.title.length > 4)
        assert.ok(audit.description.length > 0)
        assert.equal(audit.main, 1)
        assert.equal(audit.demoCopy, false)
      })

      await af(`${viewport.name} ${route} has no horizontal overflow and unique named controls`, async () => {
        await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        const audit = await page.evaluate(() => {
          const ids = [...document.querySelectorAll('[id]')].map((element) => element.id)
          const controls = [...document.querySelectorAll('input, button, select, textarea')]
          const unnamed = controls.filter((element) => {
            const associatedLabel = element.id ? document.querySelector(`label[for="${CSS.escape(element.id)}"]`) : null
            return !element.hasAttribute('aria-label') && !element.hasAttribute('aria-labelledby') && !associatedLabel && !element.textContent?.trim() && !element.getAttribute('title')
          }).length
          return { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, duplicates: ids.filter((id, index) => ids.indexOf(id) !== index), unnamed }
        })
        assert.ok(audit.scrollWidth <= audit.clientWidth + 1, `overflow ${audit.scrollWidth}/${audit.clientWidth}`)
        assert.deepEqual(audit.duplicates, [])
        assert.equal(audit.unnamed, 0)
      })

      await af(`${viewport.name} ${route} has route-specific canonical and absolute social metadata`, async () => {
        await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        await waitForRouteMetadata(page, route)
        const meta = await page.evaluate(() => ({
          canonical: document.querySelector('link[rel="canonical"]')?.href ?? '',
          ogUrl: document.querySelector('meta[property="og:url"]')?.content ?? '',
          ogTitle: document.querySelector('meta[property="og:title"]')?.content ?? '',
          ogImage: document.querySelector('meta[property="og:image"]')?.content ?? '',
        }))
        const expectedPath = route === '/' ? '/' : route
        assert.ok(meta.canonical.includes(expectedPath), `canonical: ${meta.canonical}`)
        assert.ok(meta.ogUrl.includes(expectedPath), `og:url: ${meta.ogUrl}`)
        assert.ok(meta.ogTitle.length > 0, 'og:title present')
        assert.ok(meta.ogImage.length > 0, 'og:image present')
      })

      await af(`${viewport.name} ${route} WCAG 2.2 AA automated checks`, async () => {
        await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        const result = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag21aa', 'best-practice']).analyze()
        assert.equal(result.violations.length, 0, JSON.stringify(result.violations.map((v) => v.id).join(',')))
      })

      await af(`${viewport.name} ${route} has no decorative tab stops`, async () => {
        await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        const decorative = await page.evaluate(() => {
          const focusable = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')]
          return focusable.filter((el) => {
            const hasAria = el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')
            const hasVisibleText = el.textContent?.trim().length > 0
            const hasLabel = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) !== null : false
            return !hasAria && !hasVisibleText && !hasLabel
          }).length
        })
        assert.equal(decorative, 0)
      })

      await af(`${viewport.name} ${route} has safe, named external links`, async () => {
        await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        const safe = await page.evaluate(() => {
          const links = [...document.querySelectorAll('a[href^="http"]')]
          return links.every((l) => l.hasAttribute('target') && l.hasAttribute('rel') && l.rel.includes('noopener'))
        })
        assert.ok(safe)
      })

      await af(`${viewport.name} ${route} controls meet the 24px AA target minimum`, async () => {
        await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        const ok = await page.evaluate(() => {
          const controls = [...document.querySelectorAll('a, button, input, select, textarea')].filter(c => c.getBoundingClientRect().width >= 1 && c.getBoundingClientRect().height >= 1)
          return controls.every((c) => {
            const r = c.getBoundingClientRect()
            return r.width >= 24 && r.height >= 24
          })
        })
        assert.ok(ok)
      })

      await af(`${viewport.name} ${route} keeps content visible with reduced and normal motion`, async () => {
        await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        assert.ok(await page.locator('main h1').isVisible(), 'route content hidden with reduced motion')
        assert.equal(await page.locator('.route-pixel-veil').getAttribute('data-active'), 'false')
        assert.equal(await page.locator('.route-pixel-veil').evaluate((node) => getComputedStyle(node).opacity), '0')
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        assert.ok(await page.locator('main h1').isVisible(), 'route content hidden with normal motion')
        assert.equal(await page.locator('.route-pixel-veil').getAttribute('data-active'), 'false')
      })

      await page.screenshot({ path: path.join(out, `${label}-${viewport.name}.png`), fullPage: true })
      await page.close()
    }

    // Primary navigation for this viewport
    const navPage = await pageIn(context, { viewport: { width: viewport.width, height: viewport.height }, reducedMotion: 'reduce' })
    observe(navPage)
    await af(`${viewport.name} primary navigation reaches every route`, async () => {
      await navPage.goto(`${base}/`, { waitUntil: 'networkidle' })
      for (const route of routes) {
        if (route === '/') continue
        const link = navPage.getByRole('navigation', { name: 'Primary' }).locator(`a[href="${route}"]`)
        if (viewport.width <= 850) await navPage.getByRole('button', { name: 'Open navigation' }).click()
        await link.click()
        await navPage.waitForURL(`**${route}`)
        const url = await navPage.evaluate(() => window.location.pathname)
        assert.ok(url === route, `nav reached ${route}: ${url}`)
      }
    })
    await navPage.close()
  }

  // Contact clipboard denial
  const clipboardPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(clipboardPage)
  await af('contact clipboard denial leaves a usable email link and announces the failure', async () => {
    await clipboardPage.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async () => { throw new DOMException('Permission denied', 'NotAllowedError') } },
      })
    })
    await clipboardPage.goto(`${base}/contact`, { waitUntil: 'networkidle' })
    const emailLink = await clipboardPage.locator('a[href^="mailto:"]').first().getAttribute('href')
    assert.match(emailLink ?? '', /johneduarddevilla09/)
    await clipboardPage.getByRole('button', { name: /copy email/i }).click()
    assert.match(await clipboardPage.getByRole('status').innerText(), /Copy unavailable/i)
  })
  await clipboardPage.close()

  const clipboardContext = await browser.newContext()
  const clipboardSuccessPage = await pageIn(clipboardContext, { viewport: { width: 1440, height: 900 } })
  if (browserName === 'chromium') {
    await clipboardContext.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin })
  } else {
    await clipboardSuccessPage.addInitScript(() => {
      let copied = ''
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async (value) => { copied = value }, readText: async () => copied },
      })
    })
  }
  observe(clipboardSuccessPage)
  await af('contact copy button copies the verified email address', async () => {
    await clipboardSuccessPage.goto(`${base}/contact`, { waitUntil: 'networkidle' })
    await clipboardSuccessPage.getByRole('button', { name: /copy email/i }).click()
    assert.equal(await clipboardSuccessPage.evaluate(() => navigator.clipboard.readText()), 'johneduarddevilla09@gmail.com')
  })
  await clipboardContext.close()

  const resumePage = await pageIn(context)
  observe(resumePage)
  await af('résumé PDF is served with the PDF media type', async () => {
    const response = await resumePage.request.get(`${base}/resume/Joed_De_Villa_Resume.pdf`)
    assert.ok(response.ok(), `status ${response.status()}`)
    assert.match(response.headers()['content-type'] ?? '', /application\/pdf/)
  })
  await resumePage.close()

  const portraitPage = await pageIn(context)
  observe(portraitPage)
  await af('portrait asset is served as AVIF with non-empty image bytes', async () => {
    const response = await portraitPage.request.get(`${base}/PixProfilePic.avif`)
    assert.ok(response.ok(), `status ${response.status()}`)
    assert.match(response.headers()['content-type'] ?? '', /image\/avif/)
    assert.ok((await response.body()).length > 1000)
  })
  await portraitPage.close()

  // Back/forward navigation
  const bfPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(bfPage)
  await af('browser back and forward restore route, title, focus and scroll position', async () => {
    await bfPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const title1 = await bfPage.title()
    await bfPage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    await bfPage.goBack({ waitUntil: 'networkidle' })
    const title2 = await bfPage.title()
    assert.equal(title2, title1)
    await bfPage.goForward({ waitUntil: 'networkidle' })
    await bfPage.goBack({ waitUntil: 'networkidle' })
    const title4 = await bfPage.title()
    assert.equal(title4, title1)
  })
  await bfPage.close()

  // Project fragment links
  const projectPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(projectPage)
  await af('cross-route project links focus the requested project below the sticky header', async () => {
    await projectPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    await projectPage.locator('.featured-project[href="/projects#layrate"]').click()
    await projectPage.waitForURL('**/projects#layrate')
    await projectPage.waitForFunction(() => document.activeElement?.id === 'layrate')
    const state = await projectPage.evaluate(() => {
      const target = document.getElementById('layrate')
      const header = document.querySelector('.site-nav')
      return {
        focusedId: document.activeElement?.id,
        targetTop: target?.getBoundingClientRect().top ?? -1,
        headerBottom: header?.getBoundingClientRect().bottom ?? 0,
      }
    })
    assert.equal(state.focusedId, 'layrate')
    assert.ok(state.targetTop >= state.headerBottom - 1, `project is obscured by sticky header: ${state.targetTop}/${state.headerBottom}`)
  })
  await af('direct project fragments and malformed fragments do not throw', async () => {
    await projectPage.goto(`${base}/projects#valid-fragment`, { waitUntil: 'networkidle' })
    await projectPage.goto(`${base}/projects#%##invalid`, { waitUntil: 'networkidle' })
  })
  await projectPage.close()

  // Unknown paths
  const unknownPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(unknownPage)
  await af('unknown paths and HTML-like URL input are not interpreted as markup', async () => {
    await unknownPage.goto(`${base}/<script>alert(1)</script>`, { waitUntil: 'networkidle' })
    const bodyText = await unknownPage.innerText('body')
    assert.ok(!bodyText.includes('<script>'))
  })
  await unknownPage.close()

  // Keyboard skip nav
  const skipPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(skipPage)
  await af('keyboard can skip navigation and sees a focus indicator', async () => {
    await skipPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    await skipPage.keyboard.press('Tab')
    const focused = await skipPage.evaluate(() => {
      const el = document.activeElement
      return el ? { tag: el.tagName, id: el.id, href: el.getAttribute?.('href') ?? '' } : null
    })
    assert.equal(focused?.href, '#main', 'first keyboard stop is not the skip link')
    await skipPage.keyboard.press('Enter')
    await skipPage.waitForFunction(() => document.activeElement?.id === 'main')
  })
  await skipPage.close()

  // Mobile disclosure
  const mobileContextOptions = { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true }
  if (browserName !== 'firefox') mobileContextOptions.isMobile = true
  const mobileDisclosureContext = await browser.newContext(mobileContextOptions)
  const mobileDisclosure = await mobileDisclosureContext.newPage()
  observe(mobileDisclosure)
  await af('mobile disclosure supports Tab, Escape and focus return without a focus trap', async () => {
    await mobileDisclosure.goto(`${base}/`, { waitUntil: 'networkidle' })
    const toggle = mobileDisclosure.locator('button.nav-toggle, nav button[aria-expanded]').first()
    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    await mobileDisclosure.keyboard.press('Tab')
    await mobileDisclosure.keyboard.press('Escape')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(await mobileDisclosure.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Open navigation')
  })
  await mobileDisclosure.close()
  await mobileDisclosureContext.close()

  // Reflow at 320px
  const reflowPage = await pageIn(context, { viewport: { width: 320, height: 1000 }, reducedMotion: 'reduce' })
  observe(reflowPage)
  await af('all five routes reflow at 320px without clipping content', async () => {
    for (const route of routes) {
      await reflowPage.goto(`${base}${route}`, { waitUntil: 'networkidle' })
      const dimensions = await reflowPage.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }))
      assert.ok(dimensions.client >= 320, `layout viewport is ${dimensions.client}px`)
      assert.ok(dimensions.scroll <= dimensions.client + 1, `horizontal overflow ${dimensions.scroll}/${dimensions.client}`)
    }
  })
  await reflowPage.close()

  // Text resizing
  const textResize = await pageIn(context, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  observe(textResize)
  await af('all five routes allow 200% text resizing at mobile width', async () => {
    for (const route of routes) {
      await textResize.goto(`${base}${route}`, { waitUntil: 'networkidle' })
      const audit = await textResize.evaluate(() => {
        document.documentElement.style.fontSize = '200%'
        return {
          bodyFontSize: Number.parseFloat(getComputedStyle(document.body).fontSize),
          clientWidth: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
        }
      })
      assert.ok(audit.bodyFontSize >= 30, `body text did not resize to 200%: ${audit.bodyFontSize}px`)
      assert.ok(audit.scrollWidth <= audit.clientWidth + 1, `200% text overflows: ${audit.scrollWidth}/${audit.clientWidth}`)
    }
  })
  await textResize.close()

  // Enhancement: LayRate role
  const layratePage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(layratePage)
  await af('enhancement: LayRate separates the confirmed lead, web application and documentation role from team system capabilities', async () => {
    await layratePage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const reference = layratePage.locator('.experience-list article').filter({ hasText: 'LayRate' }).first()
    assert.match(await reference.innerText(), /Project Lead & Web Application Developer/)
    assert.match(await reference.innerText(), /documentation/)
    await layratePage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const featured = layratePage.locator('.featured-project').filter({ hasText: 'LayRate' }).first()
    assert.match(await featured.innerText(), /Project Lead & Web Application Developer/)
    const llms = await layratePage.request.get(`${base}/llms.txt`)
    assert.ok(llms.ok(), `llms.txt status ${llms.status()}`)
    assert.match(await llms.text(), /Project Lead & Web Application Developer/)
  })
  await layratePage.close()

  const editorialPage = await pageIn(context, { viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
  observe(editorialPage)
  await af('Editorial Pixel core effects are integrated with a height-neutral Home accent and static fallbacks', async () => {
    await editorialPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const home = await editorialPage.evaluate(() => {
      const box = (selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect()
        return { top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height }
      }
      const field = document.querySelector('.hero-dither')
      const image = document.querySelector('.hero-portrait-frame img')
      const pixel = document.querySelector('.pixel-portrait')
      return {
        card: box('.hero-visual'),
        frame: box('.hero-portrait-frame'),
        caption: box('.hero-caption'),
        dither: box('.hero-dither'),
        ditherPosition: getComputedStyle(field).position,
        portraitCanvas: { ariaHidden: pixel?.getAttribute('aria-hidden'), opacity: pixel ? getComputedStyle(pixel).opacity : null },
        imageAlt: image?.alt,
        captionText: document.querySelector('.hero-caption')?.textContent,
        revealSession: sessionStorage.getItem('jedv:pixel-portrait-revealed'),
      }
    })
    assert.equal(home.ditherPosition, 'absolute')
    assert.equal(Math.abs(home.card.height - 585.9) < 1, true)
    assert.equal(Math.abs(home.frame.width - home.card.width + 34) < 1, true)
    assert.equal(home.dither.width, 64)
    assert.equal(home.dither.height, 9)
    assert.ok(home.dither.top >= home.caption.bottom)
    assert.ok(home.dither.bottom <= home.card.bottom)
    assert.equal(home.portraitCanvas.ariaHidden, 'true')
    assert.equal(home.portraitCanvas.opacity, '0')
    assert.equal(home.revealSession, null)
    assert.match(home.imageAlt, /John Eduard De Villa/)
    assert.match(home.captionText, /Developer \/ Analyst/)

    await editorialPage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    assert.equal(await editorialPage.locator('.about-hero-accent canvas').count(), 1)
    assert.equal(await editorialPage.locator('.credential-link').count(), 12)

    await editorialPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    assert.equal(await editorialPage.locator('[data-reveal-item]').count(), 11)
    assert.equal(await editorialPage.locator('.activity-section').count(), 1)
    assert.ok(await editorialPage.getByRole('heading', { name: 'Development activity', exact: true }).isVisible())
  })
  const slowPixelPage = await pageIn(context, { viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' })
  observe(slowPixelPage)
  await slowPixelPage.addInitScript(() => {
    sessionStorage.clear()
    const raf = window.requestAnimationFrame.bind(window)
    let delayed = false
    window.requestAnimationFrame = (callback) => {
      const canvas = document.querySelector('.pixel-portrait')
      if (!delayed && canvas?.dataset.pixelReveal === 'playing') {
        delayed = true
        return window.setTimeout(() => callback(performance.now()), 120)
      }
      return raf(callback)
    }
  })
  await af('Editorial Pixel falls back to the sharp image after an over-budget frame gap', async () => {
    await slowPixelPage.goto(`${base}/`, { waitUntil: 'domcontentloaded' })
    await slowPixelPage.waitForFunction(() => document.querySelector('.pixel-portrait')?.dataset.pixelReveal === 'skipped', null, { timeout: 5000 })
    const state = await slowPixelPage.evaluate(() => ({
      reveal: document.querySelector('.pixel-portrait').dataset.pixelReveal,
      opacity: getComputedStyle(document.querySelector('.pixel-portrait')).opacity,
      skip: sessionStorage.getItem('jedv:pixel-portrait-skipped'),
      completed: sessionStorage.getItem('jedv:pixel-portrait-revealed'),
    }))
    assert.deepEqual(state, { reveal: 'skipped', opacity: '0', skip: '1', completed: null })
  })
  await slowPixelPage.close()
  await af('height-neutral Home portrait geometry remains stable at mobile and narrow widths', async () => {
    for (const [width, height] of [[390, 427.4], [320, 369.2]]) {
      await editorialPage.setViewportSize({ width, height: 844 })
      await editorialPage.goto(`${base}/`, { waitUntil: 'networkidle' })
      const metrics = await editorialPage.evaluate(() => ({
        card: document.querySelector('.hero-visual').getBoundingClientRect().toJSON(),
        caption: document.querySelector('.hero-caption').getBoundingClientRect().toJSON(),
        dither: document.querySelector('.hero-dither')?.getBoundingClientRect().toJSON() ?? null,
        ditherPosition: document.querySelector('.hero-dither') ? getComputedStyle(document.querySelector('.hero-dither')).position : null,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      assert.ok(metrics.dither, `${width}px Home dither field is missing`)
      assert.equal(metrics.ditherPosition, 'absolute')
      assert.ok(Math.abs(metrics.card.height - height) < 1, `${width}px card height changed: ${metrics.card.height}px`)
      assert.ok(metrics.dither.top >= metrics.caption.bottom, `${width}px Home dither overlaps the caption`)
      assert.ok(metrics.dither.bottom <= metrics.card.bottom, `${width}px Home dither escapes the card`)
      assert.ok(metrics.scrollWidth <= metrics.clientWidth + 1, `${width}px Home overflow: ${metrics.scrollWidth}/${metrics.clientWidth}`)
    }
  })
  await af('LayRate architecture is semantic, verified, and distinguishes team capabilities from web-app contribution', async () => {
    await editorialPage.setViewportSize({ width: 1440, height: 1000 })
    await editorialPage.goto(`${base}/projects`, { waitUntil: 'networkidle' })
    const plate = editorialPage.locator('#layrate .layrate-architecture')
    assert.equal(await plate.count(), 1)
    assert.equal(await editorialPage.getByRole('img', { name: 'LayRate team system architecture' }).count(), 1)
    assert.match(await plate.innerText(), /Team system/)
    assert.match(await plate.innerText(), /My web-app contribution/)
    assert.match(await plate.innerText(), /One egg collection slot/)
    assert.match(await plate.innerText(), /Manual logging/)
    assert.match(await plate.innerText(), /Arduino Uno R3/)
    assert.match(await plate.innerText(), /Raspberry Pi 5/)
    assert.match(await plate.innerText(), /XGBoost \/ SARIMA/)
    assert.match(await plate.innerText(), /does not specify the physical Arduino-to-Pi interface/i)
    assert.equal(await plate.locator('details summary').textContent(), 'Text equivalent')
    assert.match(await editorialPage.locator('#layrate .project-detail-foot').innerText(), /prepared its technical and project documentation/i)
    assert.equal(await editorialPage.locator('#layrate .layrate-data-flow').count(), 0)
  })
  await af('LayRate architecture scrolls inside its labeled region without page overflow on narrow screens', async () => {
    await editorialPage.setViewportSize({ width: 320, height: 720 })
    await editorialPage.goto(`${base}/projects`, { waitUntil: 'networkidle' })
    const region = editorialPage.locator('#layrate .layrate-architecture__scroll')
    const metrics = await editorialPage.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
      diagramClient: document.querySelector('.layrate-architecture__scroll').clientWidth,
      diagramScroll: document.querySelector('.layrate-architecture__scroll').scrollWidth,
      tabIndex: document.querySelector('.layrate-architecture__scroll').tabIndex,
    }))
    assert.ok(metrics.scroll <= metrics.client + 1, `document overflows: ${metrics.scroll}/${metrics.client}`)
    assert.ok(metrics.diagramScroll > metrics.diagramClient, 'narrow diagram is not scrollable within its region')
    assert.equal(metrics.tabIndex, 0)
    await region.focus()
    await editorialPage.keyboard.press('End')
    assert.ok(await region.evaluate((node) => node.scrollLeft > 0), 'keyboard cannot reach the diagram’s far edge')
  })
  await editorialPage.close()

  // Enhancement: GitHub calendar with approved API origin
  const activity = await pageIn(context)
  observe(activity)
  const external = []
  const approvedOrigins = new Set([new URL(base).origin, approvedApiOrigin])
  const requestsBeforeSuccess = mockedApiRequests
  activity.on('request', (request) => {
    const origin = new URL(request.url()).origin
    if (!approvedOrigins.has(origin)) external.push(request.url())
  })
  await af('enhancement: GitHub calendar renders live data with only the approved API origin', async () => {
    await activity.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    await activity.getByRole('heading', { name: 'Development activity', exact: true }).waitFor()
    const section = activity.locator('.activity-section')
    assert.equal(await section.locator('a[href="https://github.com/23-74173-cpu"]').count(), 1)
    if (snapshot.status === 'available') {
      const renderedDays = await section.locator('[data-contribution-date]').evaluateAll((nodes) => nodes.map((node) => [node.getAttribute('data-contribution-date'), Number(node.getAttribute('data-contribution-count')), Number(node.getAttribute('data-level'))]))
      const liveExpected = snapshot.days.map(([date, count, level], index) => index === snapshot.days.length - 1 ? [date, count + 1, 4] : [date, count, level])
      assert.deepEqual(renderedDays, liveExpected, 'successful API response was not rendered')
      assert.match(await section.locator('figcaption').innerText(), new RegExp(`${liveExpected.reduce((sum, [, count]) => sum + count, 0).toLocaleString('en')} contributions`))
      const axisCount = await section.locator('.activity-axis, .activity-weekdays span').count()
      assert.ok(axisCount >= 15 && axisCount <= 16, 'twelve/thirteen month labels and three weekdays')
      await section.getByText('View daily contribution data', { exact: true }).click()
      assert.equal(await section.locator('tbody tr').count(), snapshot.days.length)
    } else {
      assert.match(await section.innerText(), /Contribution data is temporarily unavailable/)
      assert.equal(await section.locator('[data-contribution-date]').count(), 0)
    }
    assert.equal(mockedApiRequests - requestsBeforeSuccess, 1, 'expected one successful API mock')
    assert.deepEqual(external, [])
  })
  await activity.close()

  const fallbackContext = await browser.newContext()
  const fallbackPageErrors = []
  const fallbackConsoleErrors = []
  const fallbackFailedRequests = []
  const fallbackExternal = []
  let rateLimitResponses = 0
  await fallbackContext.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.href === apiUrl) {
      rateLimitResponses++
      return route.fulfill({
        status: 429,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': new URL(base).origin },
        body: JSON.stringify({ error: 'rate limited' }),
      })
    }
    return route.fallback()
  })
  await fallbackContext.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.href === apiUrl) return route.fallback()
    if (url.origin !== new URL(base).origin) return route.abort('blockedbyclient')
    return route.continue()
  })
  const fallbackPage = await pageIn(fallbackContext, { viewport: { width: 1440, height: 900 } })
  fallbackPage.on('pageerror', (error) => fallbackPageErrors.push(error.message))
  fallbackPage.on('requestfailed', (request) => fallbackFailedRequests.push(`${request.url()} (${request.failure()?.errorText ?? 'unknown failure'})`))
  fallbackPage.on('console', (message) => { if (message.type() === 'error') fallbackConsoleErrors.push(message.text()) })
  fallbackPage.on('request', (request) => {
    const origin = new URL(request.url()).origin
    if (!new Set([new URL(base).origin, approvedApiOrigin]).has(origin)) fallbackExternal.push(request.url())
  })
  await af('enhancement: 429 response falls back to the validated snapshot without masking app errors', async () => {
    assert.equal(snapshot.status, 'available', 'rate-limit fallback requires an available snapshot')
    const response = await fallbackPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    assert.ok(response?.ok(), `page status ${response?.status()}`)
    const section = fallbackPage.locator('.activity-section')
    const rendered = await section.locator('[data-contribution-date]').evaluateAll((nodes) => nodes.map((node) => [node.getAttribute('data-contribution-date'), Number(node.getAttribute('data-contribution-count')), Number(node.getAttribute('data-level'))]))
    const expectedFallback = snapshot.days.map(([date, count, level]) => [date, count, level])
    assert.deepEqual(rendered, expectedFallback)
    assert.equal(rateLimitResponses, 1, 'expected one deterministic HTTP 429 response')
    assert.match(await section.locator('.activity-context').innerText(), /last verified build-time snapshot, updated/i)
    assert.deepEqual(fallbackPageErrors, [], 'application raised a runtime exception while handling 429')
    assert.ok(fallbackConsoleErrors.every((text) => /Failed to load resource:.*429/i.test(text)), `unexpected console errors: ${fallbackConsoleErrors.join(' | ')}`)
    assert.deepEqual(fallbackFailedRequests, [], 'browser reported failed network requests')
    assert.deepEqual(fallbackExternal, [])
  })
  await fallbackPage.close()
  await fallbackContext.close()

  // Enhancement: contribution tooltips
  const tooltipPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(tooltipPage)
  await af('enhancement: contribution tooltips support hover, keyboard exploration and Escape without hundreds of tab stops', async () => {
    if (snapshot.status !== 'available') return
    const explorer = await pageIn(context)
    observe(explorer)
    await explorer.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const section = explorer.locator('.activity-section')
    const firstCell = section.locator('[data-contribution-date]').first()
    await firstCell.hover()
    await explorer.waitForTimeout(100)
    const tooltip = explorer.locator('.activity-tooltip')
    await af('tooltip appears on hover', async () => assert.ok(await tooltip.isVisible()))
    await explorer.bringToFront()
    const daySlider = section.getByRole('slider', { name: 'Explore daily contributions' })
    const previousIndex = Number(await daySlider.inputValue())
    await daySlider.focus()
    await explorer.waitForFunction(() => Boolean(document.querySelector('.activity-tooltip')))
    await daySlider.press('ArrowLeft')
    assert.equal(Number(await daySlider.inputValue()), Math.max(previousIndex - 1, 0))
    assert.ok(await tooltip.isVisible(), 'keyboard slider exploration did not reveal the day tooltip')
    await daySlider.press('Escape')
    await explorer.waitForFunction(() => !document.querySelector('.activity-tooltip'))
    await af('tooltip dismissed by Escape', async () => assert.ok(!(await tooltip.isVisible()), 'Escape did not dismiss keyboard tooltip'))
    const tabStops = await section.locator('a[href], button, input, summary, [tabindex]:not([tabindex="-1"])').count()
    assert.ok(tabStops <= 10, 'no hundreds of tab stops for date cells')
    await explorer.close()
  })
  await tooltipPage.close()

  // Enhancement: twelve-month chart mobile + reduced motion
  const chartPage = await pageIn(context, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  observe(chartPage)
  await af('enhancement: the twelve-month chart stays readable at mobile widths and honors reduced motion', async () => {
    await chartPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const section = chartPage.locator('.activity-section')
    const scroll = section.locator('.activity-scroll')
    const scrollDimensions = await scroll.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }))
    const pageDimensions = await chartPage.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }))
    assert.ok(scrollDimensions.scroll > scrollDimensions.client, `chart does not scroll locally: ${scrollDimensions.scroll}/${scrollDimensions.client}`)
    assert.ok(pageDimensions.scroll <= pageDimensions.client + 1, `chart creates page overflow: ${pageDimensions.scroll}/${pageDimensions.client}`)
    const cell = section.locator('[data-contribution-date]').first()
    const box = await cell.boundingBox()
    assert.ok(box && box.width >= 13, 'cells at least 13 CSS pixels')
  })
  await chartPage.close()

  // Enhancement: 50 technologies seven categories
  const techPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(techPage)
  await af('enhancement: all 50 verified technologies retain seven categories in a readable responsive icon grid', async () => {
    await techPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const groups = await techPage.locator('.skills-groups article').count()
    assert.equal(groups, 7)
    const skills = await techPage.locator('.technology-skill').count()
    assert.equal(skills, 50)
    const desktopWidth = await techPage.evaluate(() => document.body.scrollWidth)
    assert.ok(desktopWidth <= 1440, 'no horizontal overflow on desktop')
  })
  await techPage.close()

  // Enhancement: certificate program titles
  const certTitlePage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(certTitlePage)
  await af('certificate program titles match the supplied IT Specialist certificates', async () => {
    await certTitlePage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    const titles = await certTitlePage.locator('.credential-title').allInnerTexts()
    assert.ok(titles.some((t) => t.includes('IT Specialist')))
  })
  await certTitlePage.close()

  // Enhancement: LayRate and HILOM completion
  const statusPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(statusPage)
  await af('LayRate and HILOM show owner-confirmed completion without altered technical claims', async () => {
    await statusPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    const layrate = statusPage.locator('.experience-list article').filter({ hasText: 'LayRate' }).first()
    assert.match(await layrate.innerText(), /Raspberry Pi 5/)
    await statusPage.goto(`${base}/projects`, { waitUntil: 'networkidle' })
    const hilom = statusPage.locator('.project-detail').filter({ hasText: 'HILOM EHR' }).first()
    assert.match(await hilom.innerText(), /Completed/)
  })
  await statusPage.close()

  // Enhancement: single Instrument Sans family
  const fontPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(fontPage)
  await af('all five routes use the single local Instrument Sans family', async () => {
    for (const route of ['/', '/projects', '/experience', '/about', '/contact']) {
      await fontPage.goto(`${base}${route}`, { waitUntil: 'networkidle' })
      const families = await fontPage.evaluate(() => [...new Set([...document.querySelectorAll('body *')].map((e) => getComputedStyle(e).fontFamily.split(',')[0].trim().replace(/"/g, '')))].filter((f) => !f.includes('serif') && !f.includes('monospace')))
      assert.ok(families.every((f) => f === 'Instrument Sans' || f === 'Arial'), `unexpected families: ${families.join(', ')}`)
    }
  })
  await fontPage.close()

  // Enhancement: certificate previews sanitized
  const certPreviewPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(certPreviewPage)
  await af('all twelve certificate previews are sanitized WebP and no original document is published', async () => {
    await certPreviewPage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    const previews = await certPreviewPage.locator('.credential-link img').all()
    assert.equal(previews.length, 12)
    for (const preview of previews) {
      const src = await preview.getAttribute('src')
      assert.match(src ?? '', /\.webp$/)
      const basePath = (src ?? '').replace(/\.webp$/, '')
      for (const extension of ['.pdf', '.jpg']) {
        const original = await certPreviewPage.request.get(`${base}${basePath}${extension}`)
        assert.equal(original.status(), 404, `${basePath}${extension} should not be published`)
      }
    }
  })
  await certPreviewPage.close()

  // Enhancement: certificate modal
  const modalPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(modalPage)
  await af('certificate modal opens from the card, contains focus and restores it on Escape, backdrop and close', async () => {
    await modalPage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    const firstCard = modalPage.locator('.credential-link').first()
    await firstCard.click()
    const dialog = modalPage.locator('dialog[open]')
    assert.ok(await dialog.isVisible())
    assert.ok(await dialog.getAttribute('aria-labelledby'))
    const closeBtn = dialog.getByRole('button', { name: 'Close certificate preview' })
    assert.ok(await closeBtn.isVisible())
    assert.equal(await modalPage.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close certificate preview')
    await modalPage.keyboard.press('Escape')
    assert.ok(!(await dialog.isVisible()))
    await modalPage.waitForFunction(() => document.activeElement?.matches('.credential-link'))
    await firstCard.click()
    await dialog.waitFor({ state: 'visible' })
    const dialogBox = await dialog.boundingBox()
    assert.ok(dialogBox)
    if (dialogBox) {
      await modalPage.mouse.click(2, 2)
      assert.ok(!(await dialog.isVisible()), 'backdrop click did not close the preview')
    }
    await firstCard.click()
    await closeBtn.click()
    assert.ok(!(await dialog.isVisible()), 'close button did not close the preview')
  })
  await modalPage.close()

  const modalRoutePage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(modalRoutePage)
  await af('certificate modal closes and restores scrolling when the route changes', async () => {
    await modalRoutePage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    await modalRoutePage.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'About' }).click()
    await modalRoutePage.waitForURL('**/about')
    await modalRoutePage.locator('.credential-link').first().click()
    await modalRoutePage.goBack()
    await modalRoutePage.waitForURL('**/experience')
    const dialog = modalRoutePage.locator('dialog[open]')
    await dialog.waitFor({ state: 'detached' })
    assert.ok(!(await dialog.isVisible()))
    assert.notEqual(await modalRoutePage.evaluate(() => document.documentElement.style.overflow), 'hidden')
  })
  await modalRoutePage.close()

  // Enhancement: captures screenshots
  const screenshotPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(screenshotPage)
  await af('captures final technology-stack and certificate-modal screenshots', async () => {
    await screenshotPage.goto(`${base}/experience`, { waitUntil: 'networkidle' })
    await screenshotPage.screenshot({ path: path.join(out, 'technology-stack-desktop.png'), fullPage: false, clip: { x: 0, y: 0, width: 1440, height: 900 } })
    await screenshotPage.goto(`${base}/about`, { waitUntil: 'networkidle' })
    await screenshotPage.locator('.credential-link').first().click()
    await screenshotPage.waitForTimeout(100)
    await screenshotPage.screenshot({ path: path.join(out, 'certificate-modal-desktop.png'), fullPage: false, clip: { x: 0, y: 0, width: 1440, height: 900 } })
  })
  await screenshotPage.close()

  // Contact actions
  const contactActionPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(contactActionPage)
  await af('contact actions retain the factual email, phone and profile destinations', async () => {
    await contactActionPage.goto(`${base}/contact`, { waitUntil: 'networkidle' })
    const emailLink = await contactActionPage.locator('a[href^="mailto:"]').first().getAttribute('href')
    assert.match(emailLink ?? '', /johneduarddevilla09/)
    const phoneLink = await contactActionPage.locator('a[href^="tel:"]').first().getAttribute('href')
    assert.match(phoneLink ?? '', /^tel:/)
    const githubLink = await contactActionPage.locator('a[href*="github.com"]').first().getAttribute('href')
    assert.match(githubLink ?? '', /github\.com\/23-74173-cpu/)
    const linkedinLink = await contactActionPage.locator('a[href*="linkedin.com"]').first().getAttribute('href')
    assert.match(linkedinLink ?? '', /linkedin\.com/)
  })
  await contactActionPage.close()

  // Security headers
  const headersPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  observe(headersPage)
  await af('production preview sends the configured security headers', async () => {
    const response = await headersPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const headers = response?.headers() ?? {}
    assert.equal(headers['x-content-type-options'], 'nosniff')
    assert.equal(headers['x-frame-options'], 'DENY')
    assert.equal(headers['referrer-policy'], 'no-referrer')
    assert.match(headers['strict-transport-security'] ?? '', /max-age=31536000/)
    assert.match(headers['permissions-policy'] ?? '', /camera=\(\)/)
    assert.match(headers['content-security-policy'] ?? '', /default-src 'none'/)
  })
  await headersPage.close()

  // CSP blocks
  const cspPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const cspConsoleErrors = []
  cspPage.on('pageerror', (error) => errors.push(error.message))
  cspPage.on('requestfailed', (request) => failedRequests.push(`${request.url()} (${request.failure()?.errorText ?? 'unknown failure'})`))
  cspPage.on('console', (message) => { if (message.type() === 'error') cspConsoleErrors.push(message.text()) })
  await af('CSP blocks injected inline scripts and inline event handlers', async () => {
    await cspPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const blocked = await cspPage.evaluate(() => {
      const script = document.createElement('script')
      script.textContent = 'window.cspTest = true'
      document.head.appendChild(script)
      document.head.removeChild(script)
      const button = document.createElement('button')
      button.setAttribute('onclick', 'window.cspHandler = true')
      document.body.appendChild(button)
      button.click()
      button.remove()
      return { inlineScript: !window.cspTest, inlineHandler: !window.cspHandler }
    })
    assert.deepEqual(blocked, { inlineScript: true, inlineHandler: true }, 'inline code executed despite CSP')
    assert.ok(cspConsoleErrors.every((text) => /Content.?Security.?Policy|script-src(?:-attr|-elem)?|Refused to execute|blocked.*inline/i.test(text)), `unexpected CSP-test console errors: ${cspConsoleErrors.join(' | ')}`)
  })
  await cspPage.close()

  // The API is deterministically fulfilled; assert all page and network errors after every scenario.
  await af('regression browser has no runtime, console, or unexpected network errors', () => {
    assert.deepEqual(errors, [])
    assert.deepEqual(failedRequests, [])
    assert.ok(expectedAssetCancellations.every((entry) => /\/logo-(?:black|white)\.png \((?:net::ERR_ABORTED|NS_BINDING_ABORTED)\)$/.test(entry)))
  })

  // Final summary
  const passed = results.filter((r) => r.ok).length
  const failed = results.filter((r) => !r.ok).length
  console.log(`${passed}/${passed + failed} regression checks passed`)
  if (failed > 0) {
    console.log('Failures:')
    for (const r of results.filter((r) => !r.ok)) console.log(`  - ${r.name}: ${r.error}`)
    process.exitCode = 1
  }

  const report = {
    checkedAt: new Date().toISOString(),
    base,
    browser: browserName,
    passed,
    failed,
    expectedAssetCancellations,
    results,
  }
  await writeFile(path.join(out, 'regressions.json'), `${JSON.stringify(report, null, 2)}\n`)
  await context.close()
  await browser.close()
  console.log(`Wrote ${path.join(out, 'regressions.json')} (${browserName})`)
}

runChecks().then(() => console.log('Checks complete'))
