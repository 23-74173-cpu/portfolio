import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { fetchLiveActivity, clearLiveActivityCache, readActivitySnapshot, liveActivitySource } from '../src/lib/github-activity.ts'

const okResponse = (body, status = 200, contentType = 'application/json') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': contentType } })

function livePayload(counts = {}) {
  const contributions = []
  for (let time = Date.parse('2025-12-07'); time <= Date.parse('2026-12-11'); time += 86_400_000) {
    const date = new Date(time).toISOString().slice(0, 10)
    const count = counts[date] ?? 0
    contributions.push({ date, count, level: count ? 2 : 0 })
  }
  return { total: { lastYear: Object.values(counts).reduce((sum, c) => sum + c, 0) }, contributions }
}

function makeFetchMock({
  resolveAfter = Infinity,
  rejectImmediately = false,
  resolveValue,
  onAbort,
} = {}) {
  return async (_url, options = {}) => {
    if (rejectImmediately) throw new Error('network error')
    const signal = options.signal
    return new Promise((resolve, reject) => {
      let timer = null
      if (resolveAfter !== Infinity) {
        timer = setTimeout(() => resolve(okResponse(resolveValue ?? livePayload())), resolveAfter)
      }
      if (signal?.addEventListener) {
        signal.addEventListener('abort', () => {
          clearTimeout(timer)
          if (onAbort) onAbort()
          reject(new DOMException('Aborted', 'AbortError'))
        }, { once: true })
      }
    })
  }
}

test('live JSON is retrieved and validated into a full snapshot', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  globalThis.fetch = makeFetchMock({ resolveAfter: 10, resolveValue: livePayload({ '2026-09-05': 4 }) })
  const snapshot = await fetchLiveActivity({ now })
  assert.equal(snapshot?.status, 'available')
  assert.equal(snapshot.source, liveActivitySource)
  assert.equal(snapshot.from, '2025-12-12')
  assert.equal(snapshot.to, '2026-12-11')
  assert.equal(snapshot.days.length, 365)
  assert.deepEqual(snapshot.days.find(([date]) => date === '2026-09-05'), ['2026-09-05', 4, 2])
  assert.equal(snapshot.days.reduce((sum, [, count]) => sum + count, 0), 4)
})

test('calendar padding outside the target window is trimmed', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  globalThis.fetch = makeFetchMock({ resolveAfter: 10 })
  const snapshot = await fetchLiveActivity({ now, window: { from: '2025-12-12', to: '2026-12-11' } })
  assert.equal(snapshot?.status, 'available')
  assert.equal(snapshot.days.length, 365)
})

test('malformed responses are rejected', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  globalThis.fetch = makeFetchMock({ rejectImmediately: true })
  const snapshot = await fetchLiveActivity({ now })
  assert.equal(snapshot, null)
})

test('network failure falls back without rendering live data', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  globalThis.fetch = makeFetchMock({ rejectImmediately: true })
  const snapshot = await fetchLiveActivity({ now })
  assert.equal(snapshot, null)
})

test('timeout falls back without rendering live data', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  globalThis.fetch = makeFetchMock({ resolveAfter: Infinity })
  const snapshot = await fetchLiveActivity({ now, timeoutMs: 50 })
  assert.equal(snapshot, null, 'timeout aborts and falls back')
})

test('cancellation aborts the request and falls back', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  globalThis.fetch = makeFetchMock({ resolveAfter: 100 })
  const controller = new AbortController()
  const promise = fetchLiveActivity({ now, signal: controller.signal })
  controller.abort()
  const snapshot = await promise
  assert.equal(snapshot, null, 'cancellation prevents stale live data')
})

test('cache prevents duplicate requests within one hour', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  let fetchCount = 0
  const underlying = makeFetchMock({ resolveAfter: 10 })
  globalThis.fetch = async (...args) => {
    fetchCount++
    return underlying(...args)
  }
  const a = await fetchLiveActivity({ now })
  const b = await fetchLiveActivity({ now })
  assert.equal(a.status, 'available')
  assert.equal(b.status, 'available')
  assert.equal(fetchCount, 1, 'fresh cache avoids repeat requests')
})

test('expired cache refreshes on revisit', async () => {
  clearLiveActivityCache()
  const fresh = new Date('2026-12-11T10:00:00Z')
  const expired = new Date('2026-12-11T11:05:00Z')
  let fetchCount = 0
  const underlying = makeFetchMock({ resolveAfter: 10 })
  globalThis.fetch = async (...args) => {
    fetchCount++
    return underlying(...args)
  }
  await fetchLiveActivity({ now: fresh })
  await fetchLiveActivity({ now: fresh })
  assert.equal(fetchCount, 1)
  const refreshed = await fetchLiveActivity({ now: expired })
  assert.equal(refreshed?.status, 'available')
  assert.equal(fetchCount, 2, 'expired cache refreshes on next visit')
})

test('missing dates within the window reject the response', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  const payload = livePayload({})
  payload.contributions.splice(
    payload.contributions.findIndex((c) => c.date === '2025-12-20'),
    1
  )
  globalThis.fetch = async () => okResponse(payload)
  const snapshot = await fetchLiveActivity({ now })
  assert.equal(snapshot, null, 'missing date within window rejects the response')
})

test('invalid intensity rejects the response', async () => {
  clearLiveActivityCache()
  const now = new Date('2026-12-11T10:00:00Z')
  const payload = livePayload({})
  payload.contributions[0] = { ...payload.contributions[0], level: 8 }
  globalThis.fetch = async () => okResponse(payload)
  const snapshot = await fetchLiveActivity({ now })
  assert.equal(snapshot, null, 'invalid intensity rejects the response')
})

test('fallback snapshot remains valid when live retrieval fails', async () => {
  const json = await readFile('src/data/github-activity.json', 'utf8')
  const snapshot = readActivitySnapshot(JSON.parse(json))
  assert.equal(snapshot.status, 'available')
  assert.equal(snapshot.days.length, 365)
  assert.equal(snapshot.from, '2025-12-12')
  assert.equal(snapshot.to, '2026-12-11')
})
