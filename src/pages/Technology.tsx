import { usePageMeta } from '../hooks/usePageMeta'
import { TechnologyIcon } from '../components/ui/TechnologyIcon'
import { experience, skillGroups } from '../data/portfolio'

export function Technology() {
  usePageMeta('Experience & Skills — John Eduard De Villa', 'Experience and technical skills across backend engineering, databases, analytics, embedded systems, and infrastructure.')
  return <div className="portfolio-page inner-page experience-page">
    <header className="page-hero wrap"><span className="section-index">PRACTICE / EXPERIENCE</span><h1 data-reveal="clip">Build the whole<br /><em>working system.</em></h1><p data-reveal="rise">My work sits across the layers: data modeling, service logic, interfaces, and the environment where software actually runs.</p><div className="page-hero-meta"><span>Backend systems</span><span>Data workflows</span><span>Embedded / IoT</span></div></header>
    <section className="experience-list wrap"><div className="subsection-heading" data-reveal="rise"><span className="section-index">01 / EXPERIENCE</span><h2>Selected contributions</h2></div>{experience.map((item, index) => <article key={item.title} data-reveal="rise"><span className="section-index">{item.date} / 0{index + 1}</span><div><h3>{item.title}</h3><span>{item.role}</span></div><p>{item.detail}</p></article>)}</section>
    <section className="skills-section" data-reveal="rise"><div className="wrap"><div className="subsection-heading"><span className="section-index">02 / TECHNICAL SKILLS</span><h2>Tools chosen<br />for the <em>job.</em></h2></div><div className="skills-groups" data-reveal="stagger">{skillGroups.map((group, index) => <article key={group.label}><span className="section-index">0{index + 1}</span><h3>{group.label}</h3><ul className="tag-list">{group.items.map((item) => <li className="technology-skill" key={item} tabIndex={0}><TechnologyIcon name={item} /><span>{item}</span></li>)}</ul></article>)}</div></div></section>
    <section className="engineering-notes wrap"><span className="section-index">03 / ENGINEERING NOTES</span><div><h2 data-reveal="rise">Make the constraints<br /><em>part of the design.</em></h2><ul data-reveal="stagger"><li>Model data and access boundaries deliberately.</li><li>Keep sensitive information protected and actions auditable.</li><li>Design for local operation when connectivity is unreliable.</li><li>Measure analytical results against real historical data.</li></ul></div></section>
  </div>
}
