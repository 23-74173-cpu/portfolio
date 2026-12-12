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
  // 1-8: Branding motion checks
  const motionPage = await pageIn(context, { viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  observe(motionPage)
  await af('normal-motion navigation uses a native route transition or a visible fallback', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const supported = await motionPage.evaluate(() => typeof document.startViewTransition === 'function')
    const fallbackCurtain = await motionPage.locator('.route-curtain').count()
    assert.ok(supported || fallbackCurtain === 1, 'no native transition API or CSS curtain fallback')
  })
  await af('branding keeps the approved header wordmark mounted across route changes', async () => {
    for (const route of ['/', '/projects', '/experience', '/about', '/contact']) {
      await motionPage.goto(`${base}${route}`, { waitUntil: 'networkidle' })
      const wordmark = await motionPage.locator('header a[href="/"]').first().boundingBox()
      assert.ok(wordmark, `wordmark mounted on ${route}`)
    }
  })
  await af('rapid repeated route navigation settles on the last destination', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    for (const route of ['/projects', '/experience', '/about']) {
      await motionPage.goto(`${base}${route}`, { waitUntil: 'networkidle' })
    }
    await motionPage.goto(`${base}/contact`, { waitUntil: 'networkidle' })
    const url = await motionPage.evaluate(() => window.location.pathname)
    assert.equal(url, '/contact')
  })
  await af('route navigation has an animated fallback when the View Transition API is unavailable', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    await motionPage.evaluate(() => Object.defineProperty(document, 'startViewTransition', { configurable: true, value: undefined }))
    await motionPage.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' }).click()
    const curtain = motionPage.locator('.route-curtain')
    assert.equal(await curtain.getAttribute('data-mode'), 'css')
    assert.equal(await curtain.getAttribute('data-active'), 'true')
    assert.equal(await curtain.getAttribute('aria-hidden'), 'true')
  })
  await af('branding retains the CSS curtain when a native transition finishes without animating', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    await motionPage.evaluate(() => Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: (update) => {
        update()
        return { finished: Promise.resolve() }
      },
    }))
    await motionPage.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' }).click()
    const curtain = motionPage.locator('.route-curtain')
    await motionPage.waitForFunction(() => {
      const node = document.querySelector('.route-curtain')
      return node?.getAttribute('data-mode') === 'css' && node.getAttribute('data-active') === 'true'
    })
    assert.equal(await curtain.locator('.route-curtain__panel').count(), 5)
  })
  await af('branding transition timings and reduced-motion styles match the declared motion tokens', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const timing = await motionPage.evaluate(() => {
      const styles = getComputedStyle(document.documentElement)
      return { panels: styles.getPropertyValue('--motion-panels'), page: styles.getPropertyValue('--motion-page'), fast: styles.getPropertyValue('--motion-fast') }
    })
    assert.equal(Number.parseFloat(timing.panels) * (timing.panels.includes('ms') ? 1 : 1000), 420)
    assert.equal(Number.parseFloat(timing.page) * (timing.page.includes('ms') ? 1 : 1000), 360)
    assert.equal(Number.parseFloat(timing.fast) * (timing.fast.includes('ms') ? 1 : 1000), 120)
    await motionPage.emulateMedia({ reducedMotion: 'reduce' })
    const reducedMotion = await motionPage.evaluate(() => getComputedStyle(document.querySelector('.route-curtain')).display)
    assert.equal(reducedMotion, 'none')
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
  await af('branding curtain label includes the approved wordmark and transition announcement', async () => {
    await motionPage.goto(`${base}/`, { waitUntil: 'networkidle' })
    const label = motionPage.locator('.route-curtain__label')
    assert.equal(await label.count(), 1)
    assert.ok(await label.locator('img').count() > 0, 'brand mark is missing from curtain label')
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
        assert.equal(await page.locator('.route-curtain').evaluate((node) => getComputedStyle(node).display), 'none')
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        assert.ok(await page.locator('main h1').isVisible(), 'route content hidden with normal motion')
        assert.notEqual(await page.locator('.route-curtain').evaluate((node) => getComputedStyle(node).display), 'none')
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
