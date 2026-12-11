export const activitySource = 'https://github.com/users/23-74173-cpu/contributions'
export const liveActivitySource = 'https://github-contributions-api.jogruber.de/v4/23-74173-cpu?y=last'
export const activityLogin = '23-74173-cpu'

export type ContributionDay = readonly [date: string, count: number, level: number]
export type LiveContributionEntry = { date: string; count: number; level: number }
export type ActivitySnapshot = {
  status: 'available'
  login: string
  source: string
  fetchedAt: string
  from: string
  to: string
  days: readonly ContributionDay[]
} | { status: 'unavailable'; login: string; source: string }
export type ActivityWindow = { from: string; to: string }

const dayMs = 86_400_000
const cacheDurationMs = 60 * 60 * 1000
const requestTimeoutMs = 10_000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}

function isDay(value: unknown): value is ContributionDay {
  return Array.isArray(value) && value.length === 3 && isDate(value[0])
    && Number.isSafeInteger(value[1]) && value[1] >= 0
    && Number.isInteger(value[2]) && value[2] >= 0 && value[2] <= 4
    && (value[1] === 0) === (value[2] === 0)
}

function isLiveEntry(value: unknown): value is LiveContributionEntry {
  if (!isRecord(value)) return false
  const date = value['date']
  const count = value['count']
  const level = value['level']
  return isDate(date)
    && typeof count === 'number' && Number.isSafeInteger(count) && count >= 0
    && typeof level === 'number' && Number.isInteger(level) && level >= 0 && level <= 4
    && (count === 0) === (level === 0)
}

// The same boundary validates both the cached JSON in Node and imported build data.
// Return only allowlisted public fields; malformed data is never a zero calendar.
export function readActivitySnapshot(value: unknown, allowedSource: string = activitySource): ActivitySnapshot {
  const unavailable = { status: 'unavailable', login: activityLogin, source: activitySource } as const
  if (!isRecord(value) || value['status'] !== 'available'
    || value['login'] !== activityLogin || value['source'] !== allowedSource
    || typeof value['fetchedAt'] !== 'string' || !Number.isFinite(Date.parse(value['fetchedAt']))
    || !isDate(value['from']) || !isDate(value['to'])) return unavailable
  const days = value['days']
  if (!Array.isArray(days) || !days.every(isDay) || days.length < 365 || days.length > 366) return unavailable
  const first = days[0]
  const last = days[days.length - 1]
  if (!first || !last || first[0] !== value['from'] || last[0] !== value['to']
    || value['fetchedAt'].slice(0, 10) !== value['to']) return unavailable
  for (let index = 0; index < days.length; index++) {
    const day = days[index]
    if (!day || day[0] !== new Date(Date.parse(value['from']) + index * dayMs).toISOString().slice(0, 10)) return unavailable
  }
  return {
    status: 'available', login: activityLogin, source: allowedSource,
    fetchedAt: value['fetchedAt'], from: value['from'], to: value['to'], days,
  }
}

function parseLiveContributions(value: unknown): LiveContributionEntry[] | null {
  if (!isRecord(value) || !Array.isArray(value['contributions'])) return null
  const entries: LiveContributionEntry[] = []
  for (const item of value['contributions']) {
    if (!isLiveEntry(item)) return null
    entries.push(item)
  }
  entries.sort((a, b) => a.date.localeCompare(b.date))
  for (let i = 1; i < entries.length; i++) {
    const prev = entries[i - 1]
    const curr = entries[i]
    if (!prev || !curr) return null
    if (new Date(`${curr.date}T00:00:00Z`).getTime() - new Date(`${prev.date}T00:00:00Z`).getTime() !== dayMs) return null
  }
  return entries
}

function liveWindow(entries: LiveContributionEntry[], window?: ActivityWindow): ActivityWindow | null {
  if (window && isDate(window.from) && isDate(window.to)) {
    return window.from <= window.to ? window : null
  }
  if (entries.length === 0) return null
  const lastEntry = entries[entries.length - 1]
  if (!lastEntry) return null
  const to = lastEntry.date
  const fromTime = Date.parse(to) - 364 * dayMs
  if (!Number.isFinite(fromTime)) return null
  return { from: new Date(fromTime).toISOString().slice(0, 10), to }
}

// Validate the external JSON and turn it into the same snapshot shape the
// build-time snapshot uses. Every date in the target window must exist in
// the response; padding outside the window is ignored and missing dates,
// invalid counts or invalid intensity reject the result.
export function buildLiveSnapshot(value: unknown, window?: ActivityWindow): ActivitySnapshot | null {
  const entries = parseLiveContributions(value)
  if (!entries || entries.length === 0) return null
  const range = liveWindow(entries, window)
  if (!range) return null
  const byDate = new Map(entries.map((entry) => [entry.date, entry]))
  const days: ContributionDay[] = []
  for (let time = Date.parse(range.from); time <= Date.parse(range.to); time += dayMs) {
    const date = new Date(time).toISOString().slice(0, 10)
    const entry = byDate.get(date)
    if (!entry) return null
    days.push([date, entry.count, entry.level])
  }
  return readActivitySnapshot({
    status: 'available', login: activityLogin, source: liveActivitySource,
    fetchedAt: new Date(`${range.to}T00:00:00Z`).toISOString(), from: range.from, to: range.to, days,
  }, liveActivitySource)
}

let liveCache: { snapshot: ActivitySnapshot; fetchedAt: number } | null = null
let liveInFlight: Promise<ActivitySnapshot | null> | null = null

export function clearLiveActivityCache(): void {
  liveCache = null
}

async function retrieveLiveActivity(options?: {
  window?: ActivityWindow
  signal?: AbortSignal
  timeoutMs?: number
}): Promise<ActivitySnapshot | null> {
  const controller = new AbortController()
  const external = options?.signal
  if (external) {
    if (external.aborted) controller.abort()
    else external.addEventListener('abort', () => controller.abort(), { once: true })
  }
  const timer = setTimeout(() => controller.abort(), options?.timeoutMs ?? requestTimeoutMs)
  try {
    const response = await fetch(liveActivitySource, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    })
    if (!response.ok) return null
    if (!response.headers.get('content-type')?.includes('application/json')) return null
    const data: unknown = await response.json()
    return buildLiveSnapshot(data, options?.window)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    if (external) external.removeEventListener('abort', () => controller.abort())
  }
}

export async function fetchLiveActivity(options?: {
  window?: ActivityWindow
  signal?: AbortSignal
  now?: Date
}): Promise<ActivitySnapshot | null> {
  const now = options?.now ?? new Date()
  const cached = liveCache
  if (cached) {
    if (now.getTime() - cached.fetchedAt < cacheDurationMs) return cached.snapshot
  }
  if (liveInFlight) return liveInFlight
  liveInFlight = (async () => {
    try {
      const snapshot = await retrieveLiveActivity(options)
      if (snapshot) liveCache = { snapshot, fetchedAt: now.getTime() }
      return snapshot
    } finally {
      liveInFlight = null
    }
  })()
  return liveInFlight
}

export function formatActivityDate(date: string): string {
  return new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

export function contributionLabel([date, count]: ContributionDay): string {
  return `${count.toLocaleString('en')} ${count === 1 ? 'contribution' : 'contributions'} on ${formatActivityDate(date)}`
}