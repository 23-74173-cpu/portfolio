import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { activitySource as source, readActivitySnapshot } from '../src/lib/github-activity.ts'

// Read only the anonymous public calendar. No token/environment credentials or
// private contribution details are requested, stored or passed to the browser.
const dayMs = 86_400_000

export function parseContributionPage(html, now = new Date()) {
  const tips = new Map([...html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g)].map((match) => [
    match[1].match(/\bfor="([^"]+)"/)?.[1], match[2].trim(),
  ]))
  const days = []
  for (const [tag] of html.matchAll(/<td\b[^>]*>/g)) {
    const date = tag.match(/\bdata-date="([^"]+)"/)?.[1]
    if (!date) continue
    const id = tag.match(/\bid="([^"]+)"/)?.[1]
    const level = Number(tag.match(/\bdata-level="([0-4])"/)?.[1])
    const tooltip = tips.get(id) ?? ''
    const countMatch = tooltip.match(/^(No contributions|[\d,]+ contributions?) on /)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(level) || !countMatch) {
      throw new Error('GitHub calendar format is incomplete')
    }
    const count = countMatch[1].startsWith('No ') ? 0 : Number(countMatch[1].match(/^[\d,]+/)[0].replaceAll(',', ''))
    days.push([date, count, level])
  }
  days.sort(([a], [b]) => a.localeCompare(b))
  const to = now.toISOString().slice(0, 10)
  const start = new Date(`${to}T00:00:00Z`)
  const month = start.getUTCMonth()
  start.setUTCFullYear(start.getUTCFullYear() - 1)
  // February 29 rolls into March in a non-leap year; clamp the anniversary.
  if (start.getUTCMonth() !== month) start.setUTCDate(0)
  start.setUTCDate(start.getUTCDate() + 1)
  const from = start.toISOString().slice(0, 10)
  const selected = days.filter(([date]) => date >= from && date <= to)
  const expected = (Date.parse(to) - Date.parse(from)) / dayMs + 1
  if (selected.length !== expected || new Set(days.map(([date]) => date)).size !== days.length) {
    throw new Error('GitHub calendar is missing or duplicates dates')
  }
  for (let i = 0; i < selected.length; i++) {
    if (selected[i][0] !== new Date(start.getTime() + i * dayMs).toISOString().slice(0, 10)) {
      throw new Error('GitHub calendar is not contiguous')
    }
  }
  const publishedTotal = html.match(/id="js-contribution-activity-description"[^>]*>\s*([\d,]+)/)?.[1]
  if (!publishedTotal || Number(publishedTotal.replaceAll(',', '')) !== days.reduce((total, [, count]) => total + count, 0)) {
    throw new Error('GitHub calendar count does not match its summary')
  }
  return { status: 'available', login: '23-74173-cpu', source, fetchedAt: now.toISOString(), from, to, days: selected }
}

export async function retrieveActivity({ cached, now = new Date(), fetcher = fetch, force = false } = {}) {
  const previous = readActivitySnapshot(cached)
  const age = previous.status === 'available' ? now.getTime() - Date.parse(previous.fetchedAt) : Infinity
  if (!force && age >= 0 && age < dayMs) return { snapshot: previous, mode: 'cached' }
  try {
    const response = await fetcher(source, {
      headers: { Accept: 'text/html', 'User-Agent': 'JEDV-Portfolio-Public-Calendar' },
      redirect: 'error', signal: AbortSignal.timeout(12_000),
    })
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error('Calendar unavailable')
    const html = await response.text()
    if (html.length > 1_000_000) throw new Error('Unexpected calendar size')
    const snapshot = readActivitySnapshot(parseContributionPage(html, now))
    if (snapshot.status !== 'available') throw new Error('Calendar failed validation')
    return { snapshot, mode: 'refreshed' }
  } catch {
    if (age >= 0 && age <= dayMs * 7) return { snapshot: previous, mode: 'retained' }
    return { snapshot: readActivitySnapshot(null), mode: 'unavailable' }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const output = new URL('../src/data/github-activity.json', import.meta.url)
  const cached = await readFile(output, 'utf8').then(JSON.parse).catch(() => null)
  const { snapshot, mode } = await retrieveActivity({ cached, force: process.argv.includes('--force') })
  await writeFile(output, `${JSON.stringify(snapshot)}\n`)
  console.log(`GitHub activity: ${mode}${snapshot.status === 'available' ? ` (${snapshot.days.length} days, ${snapshot.from} – ${snapshot.to})` : ' (profile link remains available)'}`)
}
