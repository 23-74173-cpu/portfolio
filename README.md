# portfolio

# John Eduard De Villa — Portfolio

A responsive five-page portfolio presenting work in backend development, data engineering, analytics, and embedded systems. Built with React 19, strict TypeScript, Vite, and React Router. Navigation keeps native scrolling, focus and history behaviour. The owner-approved five-panel page transition uses the View Transitions API with a CSS fallback and a reduced-motion fade; it covers the viewport only for the short route-change sweep and never blocks the destination content.

Production: <https://jedv.vercel.app>

## Run locally

```sh
npm ci --ignore-scripts
npm run dev
```

The Vite server prints the local URL when it starts.
Use Node 22.18+ (tested here with Node 25.2.1); the build-time calendar reader uses native TypeScript stripping for its shared validator.

## Pages

- `/` — introduction, selected projects, specialties, education, and résumé action.
- `/projects` — LayRate, HILOM EHR, CHS SC · UIM, and selected additional projects.
- `/experience` — project contributions, 50 verified technologies in seven icon grids, and a public GitHub contribution calendar.
- `/about` — professional background, education, and credentials.
- `/contact` — verified email, GitHub, LinkedIn, and résumé links.

## Project notes

- **LayRate** is a completed team capstone hosted on Raspberry Pi 5 with Arduino Uno R3, one DHT22, and one IR break-beam pair at a single egg collection slot. Remaining sections are manually logged. Forecasting work uses XGBoost and SARIMA. My role was **Project Lead & Web Application Developer**: team leadership, web application development, technical/project documentation and responsibility coordination. The hardware and model capabilities describe the team's system, not sole authorship.
- **HILOM EHR** is a completed private project using React, Node.js, Express, MySQL, and Docker. Its technical scope includes a 28+ table schema, audit logging, field-level AES-256-GCM encryption, and PII sanitization.
- **CHS SC · UIM** supports committee-scoped document management and requests with role-based access and multi-level approval workflows.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Refresh the cached public calendar when due, type-check and build |
| `npm run activity:refresh` | Force a public GitHub calendar refresh; rebuild afterward to publish it |
| `npm run lint` | Run Oxlint |
| `npm run typecheck` | Run strict TypeScript checks |
| `npm test` | Unit/render tests, calendar parser/cache, policy, metadata and artifact checks; build first |
| `npm run audit:secrets` | Redacted pattern scan of local Git history, worktree and build |
| `npm run qa` | Original responsive and interaction checks, with real asset validation |
| `npm run qa:regressions` | Accessibility, navigation/history, links, clipboard denial and CSP checks |
| `npm run qa:performance` | Local route timing, LCP/CLS and interaction samples; not field Core Web Vitals |

For production QA, build and start `npm run preview -- --host 127.0.0.1 --port 4173`, then in another terminal:

```sh
QA_BASE=http://127.0.0.1:4173 QA_OUT=qa/local-check/original npm run qa
QA_OUT=qa/local-check/chromium npm run qa:regressions
QA_OUT=qa/local-check/performance npm run qa:performance
```

Install the Playwright Chromium browser if it is not already available (`npx playwright install chromium`). New screenshots and reports go to `qa/audit/after`; use `QA_OUT` for a separate run. Historical files in `qa/portfolio` and other existing QA artifacts are not overwritten. Browser QA is restricted to loopback addresses.

The regression runner also accepts `QA_BROWSER=firefox` or `QA_BROWSER=webkit` when those browsers and their system dependencies are installed. For simulated slower hardware/network, use `QA_THROTTLE=1 QA_OUT=qa/audit/throttled npm run qa:performance`. These are lab measurements, not field Core Web Vitals.

## GitHub activity data and icons

`scripts/github-activity.mjs` reads only the anonymous [public GitHub contribution calendar](https://github.com/users/23-74173-cpu/contributions). It extracts date/count/intensity values, checks the source total and complete date coverage, and trims GitHub's calendar padding to the past twelve months. It never retrieves repository names, private activity details or credentials. The compact snapshot is `src/data/github-activity.json`, validated again before rendering.

`npm run build` runs this reader first. A valid snapshot is reused for 24 hours. If refresh fails, a valid snapshot up to seven days old can be retained with its original visible date; otherwise an unavailable message and profile link replace the chart. `npm run activity:refresh` bypasses the 24-hour cache. A deployed static site changes **only after a rebuild and deployment**; no scheduled deployment has been configured. Keep the snapshot in the intended release source so development and offline builds have a recent starting point.

In the browser, the calendar fetches live public JSON from the `github-contributions-api.jogruber.de` service (`https://github-contributions-api.jogruber.de/v4/23-74173-cpu?y=last`) when the Experience page mounts. Responses are cached in memory for one hour. The request uses no credentials and a `no-referrer` policy. Any failure (network error, timeout, malformed JSON, missing dates, invalid counts/intensity) falls back to the validated build-time snapshot and displays its last successful update date. The external JSON is validated before rendering; contribution data is never fabricated. The CSP `connect-src` allows only this origin. This third-party dependency means visitor connection metadata (IP address, approximate request time) is sent to the service operator, and the calendar is unavailable if the service is down — in which case the build-time snapshot is shown instead. The data is public GitHub activity only; no token, cookies, or repository data are requested.

The custom chart has month/weekday labels, restrained intensity levels, keyboard date exploration, date/count tooltips, and a semantic daily table. Small screens scroll the calendar rather than shrinking its cells.

Stack icons use existing `react-icons`/`lucide-react` dependencies. Tableau uses the installed Ionicons `IoLogoTableau`; Power BI uses the [Microsoft product silhouette](https://commons.wikimedia.org/wiki/File:New_Power_BI_Logo.svg) as local monochrome SVG (no gradient, filter or external request). The old portfolio contained only generic chart glyphs. Marks identify technologies, not affiliation or endorsement.

## Deployment and security

`vercel.json` supplies the four inner-route rewrites and security headers, including a same-origin-only CSP. Vite preview reads the same policy for local verification; Vite development intentionally does not apply it because HMR requires different permissions. A different host must configure equivalent headers and route fallbacks. Deploy only `dist/`, not the repository or Vite development server.

No environment variables or backend services are required. Anything read through `VITE_*` is public browser data, never a place for secrets. See `SECURITY_AUDIT.md`, `DESIGN_AUDIT.md`, `REFACTOR_REPORT.md`, and `QA_REPORT.md` for evidence and owner decisions. Live hosting/TLS and third-party link availability have not been tested.

The portrait (`public/PixProfilePic.*`), approved JEDV wordmark (`public/logo-{black,white}.png`), separate JD favicon set and résumé remain available. Supplied brand originals and the social-card master are preserved outside production in `design-exploration/brand/`. See `BRAND_INTEGRATION.md` for brand assets, motion, verification and screenshots. About opens the branded native certificate dialog using only sanitized WebP previews. All 12 original certificate PDFs and 12 JPG scans are in owner-only storage outside this repository and excluded from production. The unresolved copies in public Git history still require an authorized history-cleanup decision. The résumé PDF remains unchanged: it describes LayRate with Raspberry Pi 4 as deployed, HILOM as in development toward sale-readiness, and IT Specialist credentials with Microsoft branding. Its editable source or separate authorization is needed before correction.
