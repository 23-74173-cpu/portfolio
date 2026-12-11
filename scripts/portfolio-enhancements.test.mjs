import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import { readFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'

let server
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true, hmr: false }, appType: 'custom' })
})
after(async () => { await server?.close() })

test('an unavailable contribution source renders an honest message and profile link, not a zero-filled chart', async () => {
  const module = await server.ssrLoadModule('/src/components/ui/GithubActivity.tsx').catch(() => null)
  assert.equal(typeof module?.GithubActivity, 'function', 'the public activity component must exist')
  const html = renderToStaticMarkup(createElement(module.GithubActivity, { activity: { status: 'unavailable', login: '23-74173-cpu', source: 'https://github.com/users/23-74173-cpu/contributions' } }))
  assert.match(html, /Contribution data is temporarily unavailable/)
  assert.match(html, /href="https:\/\/github.com\/23-74173-cpu"/)
  assert.doesNotMatch(html, /data-contribution-date=|0 contributions|<svg/)
})

test('the rendered calendar exposes its real dated summary, labels and a semantic daily alternative', async () => {
  const { GithubActivity } = await server.ssrLoadModule('/src/components/ui/GithubActivity.tsx')
  const { readActivitySnapshot } = await server.ssrLoadModule('/src/lib/github-activity.ts')
  const activity = readActivitySnapshot(JSON.parse(await readFile('src/data/github-activity.json', 'utf8')))
  assert.equal(activity.status, 'available', 'this evidence run requires a real public snapshot')
  const html = renderToStaticMarkup(createElement(GithubActivity, { activity }))
  assert.equal([...html.matchAll(/data-contribution-date=/g)].length, activity.days.length)
  assert.match(html, /Development activity/)
  assert.match(html, /Explore daily contributions/)
  assert.match(html, /type="range"/)
  assert.match(html, /View daily contribution data/)
  assert.match(html, /<table/)
  assert.match(html, /<th scope="col">Date/)
  for (const label of ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Mon', 'Wed', 'Fri', 'Less', 'More']) assert.ok(html.includes(label), label)
  assert.doesNotMatch(html, /<iframe|<img|streak|troph/i)
})
