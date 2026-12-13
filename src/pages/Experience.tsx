import { useEffect, useRef, useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import { useGroupReveal } from '../hooks/useGroupReveal'
import { TechnologyIcon } from '../components/ui/TechnologyIcon'
import { GithubActivity } from '../components/ui/GithubActivity'
import { experience, skillGroups } from '../data/portfolio'
import activitySnapshot from '../data/github-activity.json'
import { readActivitySnapshot, fetchLiveActivity } from '../lib/github-activity'

const fallback = readActivitySnapshot(activitySnapshot)

export function Experience() {
  const [activity, setActivity] = useState<import('../lib/github-activity').ActivitySnapshot>(fallback)
  const pageRef = useRef<HTMLDivElement>(null)
  useGroupReveal(pageRef)
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const window = fallback.status === 'available' ? { from: fallback.from, to: fallback.to } : undefined
      const live = await fetchLiveActivity(window ? { window } : {})
      if (!cancelled && live) setActivity(live)
    }
    load()
    return () => { cancelled = true }
  }, [])
  usePageMeta('Experience & Skills — John Eduard De Villa', 'Experience and technical skills across backend engineering, databases, analytics, embedded systems, and infrastructure.')
  return <div className="portfolio-page inner-page experience-page" ref={pageRef}>
    <header className="page-hero wrap">
      <h1>Experience &<br /><span className="heading-detail">technical skills.</span></h1>
      <p>Project work in data modeling, backend services, and local operation, across freelance and academic systems.</p>
    </header>
    <section className="experience-list wrap">
      <div className="subsection-heading"><span className="section-index">Experience</span><h2>Selected contributions</h2></div>
      {experience.map((item) => <article key={item.title} data-reveal-item>
        <span className="section-index">{item.date}</span>
        <div><h3>{item.title}</h3><span>{item.role}</span></div>
        <p>{item.detail}</p>
      </article>)}
    </section>
    <section className="skills-section">
      <div className="wrap">
        <div className="subsection-heading"><span className="section-index">Technical skills</span><h2>Tools & methods</h2></div>
        <div className="skills-groups">{skillGroups.map((group) => <article key={group.label} data-reveal-item>
          <h3>{group.label}</h3>
          <ul className="technology-grid" role="list">{group.items.map((item) => <li className="technology-skill" key={item}>
            <TechnologyIcon name={item} /><span>{item}</span>
          </li>)}</ul>
        </article>)}</div>
      </div>
    </section>
    <GithubActivity activity={activity} />
    <section className="engineering-notes wrap">
      <span className="section-index">Working principles</span>
      <div>
        <h2>Start with<br /><span className="heading-detail">the constraints.</span></h2>
        <ul role="list">
          <li>Model data and access boundaries deliberately.</li>
          <li>Keep sensitive information protected and actions auditable.</li>
          <li>Design for local operation when connectivity is unreliable.</li>
          <li>Measure analytical results against real historical data.</li>
        </ul>
      </div>
    </section>
  </div>
}
