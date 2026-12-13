import { usePageMeta } from '../hooks/usePageMeta'
import { projects } from '../data/portfolio'
import { LayRateArchitecture } from '../components/ui/LayRateArchitecture'
import { TechnologyIcon } from '../components/ui/TechnologyIcon'

export function Projects() {
  usePageMeta('Projects — John Eduard De Villa', 'Selected backend, data, analytics, IoT, and full-stack projects by John Eduard De Villa.')
  return <div className="portfolio-page inner-page projects-page">
    <header className="page-hero wrap">
      <h1>Selected <span className="heading-detail">projects.</span></h1>
      <p>Health records, farm monitoring, document workflows, and applied data. Each project below describes the system and my contribution.</p>
      <nav className="project-index" aria-label="Projects on this page">{projects.map((project) => <a href={`#${project.id}`} key={project.id}>{project.title}</a>)}</nav>
    </header>
    <section className="project-list wrap" aria-label="Selected projects">{projects.map((project) => <article className="project-detail" id={project.id} key={project.id}>
      <div className="project-detail-head"><span className="section-index">{project.year} · {project.type}</span><span>{project.status}</span></div>
      <div className={`project-detail-main${project.id === 'layrate' ? ' project-detail-main--layrate' : ''}`}>
        <div className="project-detail-title"><h2>{project.title}</h2>{project.role ? <p className="project-role">{project.role}</p> : null}<p>{project.description}</p>{project.systemDetail ? <p>{project.systemDetail}</p> : null}</div>
        {project.id === 'layrate' ? null : <div className="project-flow"><h3 className="section-index">System focus</h3><ul role="list">{project.visual.map((node) => <li key={node}>{node}</li>)}</ul></div>}
      </div>
      {project.id === 'layrate' ? <LayRateArchitecture /> : null}
      <div className="project-detail-foot">
        <div><h3 className="section-index">My contribution</h3><p>{project.contribution}</p></div>
        <div><h3 className="section-index">Technologies</h3><ul className="tag-list" role="list">{project.stack.map((item) => <li className="technology-skill" key={item}><TechnologyIcon name={item} /><span>{item}</span></li>)}</ul></div>
      </div>
    </article>)}</section>
    <section className="page-end wrap"><span className="section-index">Other work</span><p>Additional client and academic work spans desktop software, scheduling, job matching, and recommendation systems.</p></section>
  </div>
}
