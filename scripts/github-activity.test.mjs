import assert from 'node:assert/strict'
import test from 'node:test'

// Synthetic parser fixture only. Never used by the application or public data.
function calendarFixture() {
  const cells = []
  const tips = []
  const counts = { '2025-12-09': 8, '2026-09-05': 4, '2026-12-10': 2 }
  for (let time = Date.parse('2025-12-07'); time <= Date.parse('2026-12-11'); time += 86_400_000) {
    const date = new Date(time).toISOString().slice(0, 10)
    const count = counts[date] ?? 0
    const id = `day-${date}`
    cells.push(`<td data-date="${date}" id="${id}" data-level="${count ? 2 : 0}"></td>`)
    tips.push(`<tool-tip for="${id}">${count ? `${count} contributions` : 'No contributions'} on a date.</tool-tip>`)
  }
  return `<h2 id="js-contribution-activity-description">14 contributions in the last year</h2>${cells.join('')}${tips.join('')}`
}

test('public calendar ingestion keeps actual daily counts and trims calendar padding to twelve months', async () => {
  const activity = await import('./github-activity.mjs').catch(() => null)
  assert.equal(typeof activity?.parseContributionPage, 'function', 'the build-time calendar reader must exist')
  const result = activity.parseContributionPage(calendarFixture(), new Date('2026-12-11T10:00:00Z'))
  assert.equal(result.status, 'available')
  assert.equal(result.from, '2025-12-12')
  assert.equal(result.to, '2026-12-11')
  assert.equal(result.days.length, 365)
  assert.deepEqual(result.days.find(([date]) => date === '2026-09-05'), ['2026-09-05', 4, 2])
  assert.equal(result.days.reduce((sum, [, count]) => sum + count, 0), 6)
})

test('ingestion rejects incomplete, contradictory or duplicated data instead of manufacturing quiet days', async () => {
  const { parseContributionPage } = await import('./github-activity.mjs')
  const now = new Date('2026-12-11T10:00:00Z')
  for (const html of [
    calendarFixture().replace('<tool-tip for="day-2026-09-05">4 contributions on a date.</tool-tip>', ''),
    calendarFixture().replace('14 contributions in the last year', '99 contributions in the last year'),
    calendarFixture().replace('data-level="2"', 'data-level="8"'),
    calendarFixture().replace('data-date="2026-09-05"', 'data-date="2026-09-04"'),
    calendarFixture().replace('4 contributions on a date.', '-4 contributions on a date.'),
    calendarFixture().replace('data-date="2025-12-07"', 'data-date="2025-13-07"'),
  ]) assert.throws(() => parseContributionPage(html, now))
})

test('snapshot refresh avoids repeat requests and survives temporary public GitHub outages honestly', async () => {
  const module = await import('./github-activity.mjs')
  assert.equal(typeof module.retrieveActivity, 'function', 'the bounded snapshot cache must exist')
  const now = new Date('2026-12-11T10:00:00Z')
  const cached = module.parseContributionPage(calendarFixture(), now)
  const offline = async () => { throw new Error('Simulated outage') }
  const fresh = await module.retrieveActivity({ cached, now, fetcher: offline })
  assert.equal(fresh.mode, 'cached')
  assert.deepEqual(fresh.snapshot, cached)
  const recent = await module.retrieveActivity({ cached, now: new Date('2026-12-13T10:00:00Z'), fetcher: offline })
  assert.equal(recent.mode, 'retained')
  assert.deepEqual(recent.snapshot, cached)
  const expired = await module.retrieveActivity({ cached, now: new Date('2026-12-20T10:00:00Z'), fetcher: offline })
  assert.equal(expired.snapshot.status, 'unavailable')
  assert.equal(expired.snapshot.days, undefined, 'an unavailable calendar must not imply zero contributions')
  const missing = await module.retrieveActivity({ now, fetcher: offline })
  assert.equal(missing.snapshot.status, 'unavailable')
  const fetched = await module.retrieveActivity({ now, fetcher: async (url, options) => {
    assert.equal(url, 'https://github.com/users/23-74173-cpu/contributions')
    assert.equal(options.headers.Authorization, undefined)
    assert.equal(options.redirect, 'error')
    return new Response(calendarFixture(), { headers: { 'Content-Type': 'text/html' } })
  } })
  assert.equal(fetched.mode, 'refreshed')
  assert.deepEqual(fetched.snapshot, cached)
})

test('unknown, expired-looking or malformed snapshots cannot become invented contribution summaries', async () => {
  const { readActivitySnapshot } = await import('../src/lib/github-activity.ts')
  const { parseContributionPage } = await import('./github-activity.mjs')
  const good = parseContributionPage(calendarFixture(), new Date('2026-12-11T10:00:00Z'))
  for (const input of [null, {}, { ...good, days: [] }, { ...good, source: 'https://example.invalid' },
    { ...good, days: good.days.map((day, index) => index === 0 ? [day[0], -1, 0] : day) },
    { ...good, days: good.days.map((day, index) => index === 0 ? [day[0], 4, 0] : day) },
    { ...good, from: '2025-02-30' }]) {
    assert.equal(readActivitySnapshot(input).status, 'unavailable')
  }
})

test('a leap-day snapshot covers the full twelve-month anniversary window', async () => {
  const { parseContributionPage } = await import('./github-activity.mjs')
  let html = '<h2 id="js-contribution-activity-description">0 contributions in the last year</h2>'
  for (let time = Date.parse('2023-03-01'); time <= Date.parse('2024-02-29'); time += 86_400_000) {
    const date = new Date(time).toISOString().slice(0, 10)
    html += `<td data-date="${date}" id="${date}" data-level="0"></td><tool-tip for="${date}">No contributions on a date.</tool-tip>`
  }
  const result = parseContributionPage(html, new Date('2024-02-29T12:00:00Z'))
  assert.equal(result.from, '2023-03-01')
  assert.equal(result.days.length, 366)
})
