import { useEffect, useId, useRef, useState } from 'react'
import { contributionLabel, formatActivityDate, liveActivitySource, type ActivitySnapshot } from '../../lib/github-activity'

type AvailableActivity = Extract<ActivitySnapshot, { status: 'available' }>

function ContributionCalendar({ activity }: { activity: AvailableActivity }) {
  const id = useId()
  const scroll = useRef<HTMLDivElement>(null)
  const figure = useRef<HTMLElement>(null)
  const [entered, setEntered] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(activity.days.length - 1)
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const [tooltipShown, setTooltipShown] = useState(false)
  const offset = new Date(`${activity.from}T00:00:00Z`).getUTCDay()
  const weeks = Math.ceil((activity.days.length + offset) / 7)
  const width = 48 + weeks * 18 + 8
  const activeIndex = hoverIndex ?? selectedIndex
  const activeDay = activity.days[activeIndex]
  const selectedDay = activity.days[selectedIndex]
  const total = activity.days.reduce((sum, [, count]) => sum + count, 0)
  const months = activity.days.flatMap(([date], index) => date.endsWith('-01') || index === 0 ? [{
    label: new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(new Date(date)),
    x: 48 + Math.floor((index + offset) / 7) * 18,
  }] : [])
  const tipX = Math.max(52, Math.min(width - 270, 48 + Math.floor((activeIndex + offset) / 7) * 18 - 80))
  const cellY = 30 + ((activeIndex + offset) % 7) * 18
  const tipY = cellY < 80 ? cellY + 22 : cellY - 38

  useEffect(() => {
    // Start at recent activity on narrow screens; never move the page itself.
    const node = scroll.current
    if (node) node.scrollLeft = node.scrollWidth
  }, [])

  useEffect(() => {
    const node = figure.current
    if (!node || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setEntered(true); observer.disconnect() }
    }, { threshold: 0.1 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!tooltipShown) return
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setTooltipShown(false); setHoverIndex(null) }
    }
    document.addEventListener('keydown', dismiss)
    return () => document.removeEventListener('keydown', dismiss)
  }, [tooltipShown])

  function inspectDay(index: number) {
    setSelectedIndex(index)
    setHoverIndex(null)
    setTooltipShown(true)
    const node = scroll.current
    const svg = node?.querySelector('svg')
    if (node && svg) {
      const left = (48 + Math.floor((index + offset) / 7) * 18) * svg.clientWidth / width
      node.scrollLeft = Math.max(0, left - node.clientWidth / 2)
    }
  }

  return <figure className="activity-calendar" ref={figure} data-entered={entered}>
    <figcaption id={`${id}-summary`}>
      <strong>{total.toLocaleString('en')} contributions</strong>
      <span>{formatActivityDate(activity.from)} — {formatActivityDate(activity.to)}</span>
    </figcaption>
    <p className="activity-context" id={`${id}-context`}>As displayed on my public GitHub profile. {activity.source === liveActivitySource ? 'Live data, updated from the public calendar. ' : 'Showing the last verified build-time snapshot, updated '} <time dateTime={activity.fetchedAt}>{formatActivityDate(activity.to)}</time>.</p>
    <div className="activity-chart-frame">
      <div className="activity-weekdays" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span></div>
      <div className="activity-scroll" ref={scroll} role="region" aria-label="Scrollable GitHub contribution calendar" aria-describedby={`${id}-scroll-help`} tabIndex={0}>
      <svg className="activity-heatmap" width={width} height={180} viewBox={`0 0 ${width} 180`} role="img" aria-labelledby={`${id}-title ${id}-summary`} aria-describedby={`${id}-context`}
        onPointerOver={(event) => {
          const cell = event.target instanceof SVGElement ? event.target.closest('[data-contribution-index]') : null
          const index = cell?.getAttribute('data-contribution-index')
          if (index !== null && index !== undefined) { setHoverIndex(Number(index)); setTooltipShown(true) }
        }}
        onPointerLeave={() => { setHoverIndex(null); setTooltipShown(false) }}
      >
        <title id={`${id}-title`}>GitHub contribution calendar</title>
        {months.map(({ label, x }, index) => <text className="activity-axis" key={index} x={x} y={16} aria-hidden="true">{label}</text>)}
        {activity.days.map(([date, count, level], index) => <rect key={date}
          className="activity-day" x={48 + Math.floor((index + offset) / 7) * 18} y={30 + ((index + offset) % 7) * 18}
          width={14} height={14} rx={2} data-level={level} data-contribution-date={date} data-contribution-count={count}
          data-contribution-index={index} data-selected={tooltipShown && index === activeIndex ? 'true' : undefined}
        />)}
        {tooltipShown && activeDay ? <g className="activity-tooltip" role="tooltip" transform={`translate(${tipX} ${tipY})`}>
          <rect width={266} height={32} rx={2} />
          <text x={10} y={21}>{contributionLabel(activeDay)}</text>
        </g> : null}
      </svg>
      </div>
    </div>
    <div className="activity-chart-footer">
      <p className="activity-scroll-hint" id={`${id}-scroll-help`}>Scroll to explore the year, or choose a day below.</p>
      <div className="activity-legend"><span>Less</span><span className="activity-legend-cells" aria-hidden="true">{[0, 1, 2, 3, 4].map((level) => <span className="activity-day" data-level={level} key={level} />)}</span><span>More</span><span className="sr-only">Darker squares indicate more contributions; exact counts are available below.</span></div>
    </div>
    <div className="activity-inspector">
      <label htmlFor={`${id}-day`}>Explore daily contributions</label>
      <input id={`${id}-day`} type="range" min={0} max={activity.days.length - 1} step={1} value={selectedIndex}
        aria-valuetext={selectedDay ? contributionLabel(selectedDay) : undefined}
        onChange={(event) => inspectDay(Number(event.currentTarget.value))}
        onFocus={() => setTooltipShown(true)} onBlur={() => setTooltipShown(false)} />
      <p aria-live="off">{activeDay ? contributionLabel(activeDay) : ''}</p>
    </div>
    <details className="activity-daily-data">
      <summary>View daily contribution data</summary>
      <div className="activity-table-scroll" role="region" aria-label="Daily contribution data" tabIndex={0}><table>
        <caption className="sr-only">Daily contributions displayed by GitHub, {formatActivityDate(activity.from)} to {formatActivityDate(activity.to)}</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Contributions</th></tr></thead>
        <tbody>{activity.days.map(([date, count]) => <tr key={date}><th scope="row"><time dateTime={date}>{formatActivityDate(date)}</time></th><td>{count}</td></tr>)}</tbody>
      </table></div>
    </details>
  </figure>
}

export function GithubActivity({ activity }: { activity: ActivitySnapshot }) {
  return <section className="activity-section wrap">
    <div className="subsection-heading"><span className="section-index">On GitHub</span><h2>Development activity</h2></div>
    <div className="activity-heading">
      <p>{activity.status === 'unavailable' ? 'Contribution data is temporarily unavailable.' : 'A year of building, one day at a time.'}</p>
      <a href="https://github.com/23-74173-cpu" className="text-link" target="_blank" rel="noopener noreferrer">GitHub profile <span aria-hidden="true">↗</span></a>
    </div>
    {activity.status === 'available' ? <ContributionCalendar activity={activity} /> : <p className="activity-context">The calendar could not be refreshed. You can still view my activity directly on GitHub.</p>}
  </section>
}
