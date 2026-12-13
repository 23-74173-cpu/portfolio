import type { KeyboardEvent } from 'react'

export function LayRateArchitecture() {
  const onDiagramKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const region = event.currentTarget
    const step = Math.max(48, Math.round(region.clientWidth * .75))
    if (event.key === 'ArrowRight') region.scrollLeft += step
    else if (event.key === 'ArrowLeft') region.scrollLeft -= step
    else if (event.key === 'Home') region.scrollLeft = 0
    else if (event.key === 'End') region.scrollLeft = region.scrollWidth
    else return
    event.preventDefault()
  }

  return <figure className="layrate-architecture" aria-labelledby="layrate-architecture-heading">
    <header className="layrate-architecture__head">
      <div>
        <p className="section-index">Team system / architecture</p>
        <h3 id="layrate-architecture-heading">System architecture</h3>
      </div>
      <ul className="layrate-architecture__legend" aria-label="Diagram legend">
        <li><span className="layrate-architecture__swatch" aria-hidden="true" />Team system</li>
        <li><span className="layrate-architecture__swatch layrate-architecture__swatch--contribution" aria-hidden="true" />My web-app contribution</li>
      </ul>
    </header>

    <div className="layrate-architecture__scroll" role="region" aria-label="LayRate system architecture diagram, horizontally scrollable" tabIndex={0} onKeyDown={onDiagramKeyDown}>
      <svg className="layrate-architecture__svg" viewBox="0 0 1160 410" role="img" aria-labelledby="layrate-svg-title layrate-svg-description" xmlns="http://www.w3.org/2000/svg">
        <title id="layrate-svg-title">LayRate team system architecture</title>
        <desc id="layrate-svg-description">One DHT22 and one IR break-beam pair at a single egg collection slot provide readings to an Arduino Uno R3. The offline team system uses a Raspberry Pi 5 hosting a local Laravel application and MySQL. Other sections are logged manually. Team outputs include a local dashboard, relay-controlled ventilation, and Python experiments comparing XGBoost and SARIMA. Filled nodes identify the documented web-application contribution.</desc>
        <defs>
          <pattern id="layrate-pixel-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M16 0H0V16" className="layrate-architecture__grid-stroke" fill="none" />
          </pattern>
          <pattern id="layrate-pixel-dither" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect x="1" y="1" width="2" height="2" className="layrate-architecture__dither-dot" />
            <rect x="5" y="3" width="2" height="2" className="layrate-architecture__dither-dot" />
            <rect x="3" y="5" width="2" height="2" className="layrate-architecture__dither-dot" />
          </pattern>
          <marker id="layrate-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M1 1 6 4 1 7" className="layrate-architecture__arrow" fill="none" />
          </marker>
        </defs>

        <rect width="1160" height="410" className="layrate-architecture__paper" />
        <rect width="1160" height="410" fill="url(#layrate-pixel-grid)" className="layrate-architecture__grid" />
        <text x="30" y="28" className="layrate-architecture__eyebrow">OFFLINE FARM MONITORING / TEAM BUILD</text>
        <rect x="1061" y="13" width="68" height="32" fill="url(#layrate-pixel-dither)" className="layrate-architecture__dither" />

        <path d="M284 64V365M558 64V365M850 64V365" className="layrate-architecture__column-rule" />
        <text x="34" y="76" className="layrate-architecture__step">01 / FIELD INPUTS</text>
        <text x="312" y="76" className="layrate-architecture__step">02 / EDGE</text>
        <text x="585" y="76" className="layrate-architecture__step">03 / LOCAL HOST</text>
        <text x="878" y="76" className="layrate-architecture__step">04 / USE</text>

        <path d="M254 132H286V196H322" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <path d="M254 204H322" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <path d="M514 204H548V112H586" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <path d="M254 276H568V276H586" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <path d="M696 140V164" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <path d="M696 226V244" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <path d="M806 195H833V146H878" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <path d="M806 195H833V244H878" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <path d="M806 112H833V342H878" className="layrate-architecture__connector" markerEnd="url(#layrate-arrow)" />
        <text x="260" y="122" className="layrate-architecture__flow-label">readings</text>
        <text x="516" y="192" className="layrate-architecture__flow-label">system link*</text>
        <text x="518" y="266" className="layrate-architecture__flow-label">manual entries</text>

        <rect x="34" y="106" width="220" height="52" className="layrate-architecture__node" />
        <text x="48" y="127" className="layrate-architecture__node-title">DHT22</text>
        <text x="48" y="145" className="layrate-architecture__node-meta">Temperature / humidity</text>
        <rect x="34" y="178" width="220" height="52" className="layrate-architecture__node" />
        <text x="48" y="199" className="layrate-architecture__node-title">IR break-beam pair</text>
        <text x="48" y="217" className="layrate-architecture__node-meta">One egg collection slot</text>
        <rect x="34" y="250" width="220" height="52" className="layrate-architecture__node layrate-architecture__node--muted" />
        <text x="48" y="271" className="layrate-architecture__node-title">Manual logging</text>
        <text x="48" y="289" className="layrate-architecture__node-meta">Other sections</text>

        <rect x="322" y="162" width="192" height="84" className="layrate-architecture__node" />
        <text x="338" y="190" className="layrate-architecture__node-title">Arduino Uno R3</text>
        <text x="338" y="210" className="layrate-architecture__node-meta">Gathers both field inputs</text>
        <text x="338" y="228" className="layrate-architecture__node-meta">Single slot instrumented</text>

        <rect x="586" y="86" width="220" height="54" className="layrate-architecture__node" />
        <text x="602" y="108" className="layrate-architecture__node-title">Raspberry Pi 5</text>
        <text x="602" y="127" className="layrate-architecture__node-meta">Local host</text>
        <rect x="586" y="164" width="220" height="62" className="layrate-architecture__node layrate-architecture__node--contribution" />
        <text x="602" y="188" className="layrate-architecture__node-title layrate-architecture__node-title--inverse">Laravel application</text>
        <text x="602" y="208" className="layrate-architecture__node-meta layrate-architecture__node-meta--inverse">Web application · my contribution</text>
        <rect x="586" y="244" width="220" height="62" className="layrate-architecture__node" />
        <text x="602" y="268" className="layrate-architecture__node-title">MySQL</text>
        <text x="602" y="288" className="layrate-architecture__node-meta">Local database</text>

        <rect x="878" y="112" width="250" height="66" className="layrate-architecture__node layrate-architecture__node--contribution" />
        <text x="894" y="137" className="layrate-architecture__node-title layrate-architecture__node-title--inverse">Local dashboard</text>
        <text x="894" y="158" className="layrate-architecture__node-meta layrate-architecture__node-meta--inverse">Conditions · output · HDEP · feed conversion</text>
        <rect x="878" y="211" width="250" height="66" className="layrate-architecture__node" />
        <text x="894" y="236" className="layrate-architecture__node-title">Python experiments</text>
        <text x="894" y="257" className="layrate-architecture__node-meta">XGBoost / SARIMA comparison</text>
        <rect x="878" y="309" width="250" height="66" className="layrate-architecture__node" />
        <text x="894" y="334" className="layrate-architecture__node-title">Relay-controlled ventilation</text>
        <text x="894" y="355" className="layrate-architecture__node-meta">Documented team-system output</text>

        <text x="30" y="397" className="layrate-architecture__footnote">* The project description does not specify the physical Arduino-to-Pi interface.</text>
      </svg>
    </div>
    <p className="layrate-architecture__scroll-hint">Scroll horizontally to inspect the diagram →</p>
    <figcaption>Outlined nodes describe the team system; filled nodes identify the web application I developed. The project’s documented team capabilities remain distinct from my role.</figcaption>
    <details className="layrate-architecture__equivalent">
      <summary>Text equivalent</summary>
      <ol>
        <li>One DHT22 and one IR break-beam pair at a single egg collection slot provide readings to an Arduino Uno R3; other sections are logged manually.</li>
        <li>The offline team system uses a Raspberry Pi 5 hosting a local Laravel application and MySQL database. The physical Arduino-to-Pi interface is unspecified.</li>
        <li>The team system includes a local dashboard, relay-controlled ventilation, and Python experiments comparing XGBoost and SARIMA forecasts.</li>
        <li>Filled nodes identify the documented web-application contribution; hardware and the broader system are team accomplishments.</li>
      </ol>
    </details>
  </figure>
}
