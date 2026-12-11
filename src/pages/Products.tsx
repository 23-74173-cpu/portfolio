import { usePageMeta } from '../hooks/usePageMeta'
import { projects } from '../data/portfolio'

export function Products() {
  usePageMeta('Projects — John Eduard De Villa', 'Selected backend, data, analytics, IoT, and full-stack projects by John Eduard De Villa.')
  return <div className="portfolio-page inner-page projects-page">
    <header className="page-hero wrap"><span className="section-index">WORK INDEX / 01—06</span><h1 data-reveal="clip">Built for the<br /><em>real conditions.</em></h1><p data-reveal="rise">Selected software and systems work across health records, farm monitoring, information management, and applied data.</p><div className="page-hero-meta"><span>06 selected projects</span><span>2023—2026</span><span>Backend / Data / IoT</span></div></header>
    <section className="project-list wrap" aria-label="Selected projects">{projects.map((project, index) => <article className="project-detail" id={project.id} key={project.id} data-reveal="rise">
      <div className="project-detail-head"><span className="section-index">0{index + 1} / {project.year}</span><span>{project.status}</span></div>
      <div className="project-detail-main"><div className="project-detail-title"><p className="eyebrow">{project.type}</p><h2>{project.title}</h2><p>{project.description}</p></div><div className="project-flow"><span className="section-index">SYSTEM MODEL</span><div>{project.visual.map((node, i) => <span key={node}><b>0{i + 1}</b>{node}</span>)}</div></div></div>
      <div className="project-detail-foot"><div><span className="section-index">CONTRIBUTION</span><p>{project.contribution}</p></div><div><span className="section-index">TECHNOLOGIES</span><ul className="tag-list">{project.stack.map((item) => <li key={item}>{item}</li>)}</ul></div></div>
    </article>)}</section>
    <section className="page-end wrap"><span className="section-index">MORE WORK IN THE ARCHIVE</span><p>Additional client and academic work spans desktop software, scheduling, job matching, and recommendation systems.</p></section>
  </div>
}
