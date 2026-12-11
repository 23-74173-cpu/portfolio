import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? filesIn(path.join(directory, entry.name)) : path.join(directory, entry.name)))).flat()
}

test('deployment policy denies inline scripts, framing, forms and unused capabilities', async () => {
  const deployment = JSON.parse(await readFile('vercel.json', 'utf8'))
  const headers = Object.fromEntries(deployment.headers.find(({ source }) => source === '/(.*)').headers.map(({ key, value }) => [key.toLowerCase(), value]))
  const policy = headers['content-security-policy']
  for (const directive of ["default-src 'none'", "script-src 'self'", "script-src-attr 'none'", "style-src 'self'", "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'"]) {
    assert.ok(policy.split(';').some((part) => part.trim() === directive), `missing ${directive}`)
  }
  assert.ok(policy.split(';').some((part) => part.trim() === "connect-src https://github-contributions-api.jogruber.de"), 'missing connect-src live activity allowlist')
  assert.ok(!/unsafe-inline|unsafe-eval|https:|\*/.test(policy.split(';').filter((part) => !part.trim().startsWith('connect-src')).join(';')))
  assert.equal(headers['x-content-type-options'], 'nosniff')
  assert.equal(headers['referrer-policy'], 'no-referrer')
  assert.equal(headers['x-frame-options'], 'DENY')
  assert.match(headers['strict-transport-security'], /max-age=31536000/)
  assert.match(headers['permissions-policy'], /camera=\(\)/)
})

test('SPA rewrites target only the four client routes and leave missing assets unmatched', async () => {
  const deployment = JSON.parse(await readFile('vercel.json', 'utf8'))
  assert.deepEqual(deployment.rewrites, [
    { source: '/projects', destination: '/index.html' },
    { source: '/experience', destination: '/index.html' },
    { source: '/about', destination: '/index.html' },
    { source: '/contact', destination: '/index.html' },
  ])
  assert.ok(deployment.rewrites.every(({ source }) => !/[()*:]/.test(source)))
})

test('built artifact does not publish env files, source maps or recognizable credential formats', async () => {
  const files = await filesIn('dist')
  assert.ok(files.length > 0, 'run npm run build before the artifact checks')
  const forbidden = files.filter((file) => /(?:^|\/)\.env(?:\.|$)|\.map$|\.(?:pem|key|p12)$|(?:^|\/)qa(?:\/|$)|(?:^|\/)scripts(?:\/|$)|\.jpe?g$/i.test(file))
  assert.deepEqual(forbidden, [])
  const certificateOriginals = files.filter((file) => /(?:^|\/)certs\/.*\.pdf$/i.test(file))
  assert.deepEqual(certificateOriginals, [], 'original certificate PDFs must not be published')
  const publishedPdfs = files.filter((file) => /\.pdf$/i.test(file)).map((file) => file.replace(/\\/g, '/')).sort()
  assert.deepEqual(publishedPdfs, ['dist/resume/Joed_De_Villa_Resume.pdf'])
  const previews = files.filter((file) => /(?:^|\/)certs\/.*\.webp$/i.test(file))
  assert.equal(previews.length, 12)
  const rules = [
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b/,
    /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
    /\bAIza[0-9A-Za-z_-]{35}\b/,
    /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/,
    /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/,
    /(?:mysql|postgres(?:ql)?|mongodb(?:\+srv)?|redis):\/\/[^\s/:]+:[^\s@]+@/,
  ]
  const matches = []
  for (const file of files.filter((file) => /\.(?:js|html|css|txt|xml)$/.test(file))) {
    const content = await readFile(file, 'utf8')
    rules.forEach((rule, index) => { if (rule.test(content)) matches.push({ file, rule: index }) })
  }
  assert.deepEqual(matches, [], 'Credential-like matches are reported by path/rule only; never print secret values.')
})

test('initial HTML contains absolute production home canonical and social URLs', async () => {
  const html = await readFile('dist/index.html', 'utf8')
  assert.match(html, /<link rel="canonical" href="https:\/\/jedvportfolio\.vercel\.app\/"/)
  assert.match(html, /property="og:url" content="https:\/\/jedvportfolio\.vercel\.app\/"/)
  assert.match(html, /property="og:image" content="https:\/\/jedvportfolio\.vercel\.app\/og-image\.png"/)
  assert.match(html, /name="twitter:image" content="https:\/\/jedvportfolio\.vercel\.app\/og-image\.png"/)
  const title = html.match(/<title>(.*?)<\/title>/)?.[1].replaceAll('&amp;', '&')
  const ogTitle = html.match(/property="og:title" content="([^"]+)"/)?.[1]
  const twitterTitle = html.match(/name="twitter:title" content="([^"]+)"/)?.[1]
  const description = html.match(/name="description"\s+content="([^"]+)"/)?.[1]
  const ogDescription = html.match(/property="og:description" content="([^"]+)"/)?.[1]
  const twitterDescription = html.match(/name="twitter:description" content="([^"]+)"/)?.[1]
  assert.equal(ogTitle, title)
  assert.equal(twitterTitle, title)
  assert.equal(ogDescription, description)
  assert.equal(twitterDescription, description)
})

test('sitemap advertises the five actual routes, not nonexistent project pages', async () => {
  const sitemap = await readFile('public/sitemap.xml', 'utf8')
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]))
  assert.ok(locations.every((url) => url.origin === 'https://jedvportfolio.vercel.app'))
  const paths = locations.map((url) => url.pathname).sort()
  assert.deepEqual(paths, ['/', '/about', '/contact', '/experience', '/projects'])
  const robots = await readFile('public/robots.txt', 'utf8')
  assert.match(robots, /^Sitemap: https:\/\/jedvportfolio\.vercel\.app\/sitemap\.xml$/m)
})

test('machine-readable copy does not repeat unsupported deployment or client metrics', async () => {
  const content = await readFile('public/llms.txt', 'utf8')
  assert.doesNotMatch(content, /\d+ systems shipped|\d+ clients|live pilot|projects\/(?:hilom-ehr|layrate|chs-sc-uim)/i)
  assert.match(content, /HILOM EHR: completed private/i)
  assert.match(content, /Completed capstone:/)
  assert.match(content, /Raspberry Pi 5/)
  const siteUrls = [...content.matchAll(/https:\/\/jedvportfolio\.vercel\.app[^\s)]+/g)].map((match) => new URL(match[0]))
  assert.ok(siteUrls.length > 0 && siteUrls.every((url) => url.origin === 'https://jedvportfolio.vercel.app'))
})

test('history scan reports env paths even when a public file already supplied the same blob', () => {
  const fixture = mkdtempSync(path.join(existsSync('/tmp/opencode') ? '/tmp/opencode' : tmpdir(), 'portfolio-secret-fixture-'))
  const hooks = path.join(fixture, 'empty-hooks')
  const config = path.join(fixture, 'empty-gitconfig')
  const env = { PATH: process.env.PATH, HOME: fixture, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: config }
  const git = (...args) => execFileSync('git', ['-c', `core.hooksPath=${hooks}`, '-c', 'commit.gpgsign=false', '-c', 'user.name=QA Fixture', '-c', 'user.email=qa@example.invalid', ...args], { cwd: fixture, env, stdio: 'pipe' })
  try {
    mkdirSync(hooks)
    writeFileSync(config, '')
    git('init', '--quiet', '--template=')
    mkdirSync(path.join(fixture, 'dist'))
    writeFileSync(path.join(fixture, '.env'), 'Public fixture contents.\n')
    writeFileSync(path.join(fixture, 'public.txt'), 'Public fixture contents.\n')
    git('add', '--force', '.env', 'public.txt')
    git('commit', '--quiet', '-m', 'Fixture with env path')
    unlinkSync(path.join(fixture, '.env'))
    git('add', '--update')
    git('commit', '--quiet', '-m', 'Fixture without env path')
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('./security-secrets.mjs', import.meta.url))], { cwd: fixture, env, encoding: 'utf8' })
    assert.equal(result.status, 1, 'a historical env path must fail the policy even without a credential-pattern match')
    const report = JSON.parse(result.stdout)
    assert.ok(report.sensitivePaths.some(({ file }) => file === '.env'))
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})
