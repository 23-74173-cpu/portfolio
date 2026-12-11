# Refactor report

> **Latest targeted-enhancement evidence:** 20/20 unit/render/artifact tests, 98/98 original QA, 142/142 Chromium and 142/142 Firefox. Final build: JS 369.59 kB / 122.89 kB gzip; CSS 37.93 kB / 7.87 kB gzip. See the final section; earlier bundle/count tables are historical.

Date: 2026-12-11. Scope: remove verified friction while keeping the public portfolio and its content model.

## Architecture

Before: BrowserRouter → custom transition context/link → GSAP/ScrollTrigger + Lenis/global scroll instance → page effects; active styles overlaid a separate demo theme.

After: BrowserRouter → ordinary React Router links → five cohesive pages backed by `src/data/portfolio.ts`. `RouteNavigation.tsx` owns only the necessary document synchronization: focus, safe ID lookup, native scroll and history positions. `usePageMeta.ts` remains a useful shared metadata hook. No backend, new framework, state-management library or component layer was added.

## Changes and concrete benefits

| Area | Change | Benefit / proof |
| --- | --- | --- |
| Navigation | Removed the GSAP `PageTransition.tsx`, `useReveal.ts`, `useSmoothScroll.ts`, `useMedia.ts`, `lib/gsap.ts`; use router links and one document-effects module. The recognizable five-panel curtain was later restored in `RouteTransition.tsx` with the native View Transitions API plus a CSS fallback — no animation library. | Removes blocking navigation, runtime library globals, ref-based callback routing, dynamic dependency arrays, unsafe selector parsing and double assertions. Tested through real routes, history, anchors, keyboard actions and rapid repeats. |
| History | Stable event subscriptions capture outgoing scroll before rapid history changes. Position keys include URL as well as router key. | Actual regression tests exposed a missed final scroll event and Firefox native-fragment key collision; both fixed without waits that mask the problem. All listeners restore/clean up on unmount. |
| Page naming | `Products.tsx` → `Projects.tsx`; `Technology.tsx` → `Experience.tsx`, including exports/imports. | File names now describe the unchanged `/projects` and `/experience` routes. |
| Dead UI | Removed unreferenced Accordion, Counter, CursorAura, CipherPortrait and NeuralField; removed unused Logo wrapper/inverse variant. | Import-graph inspection proved no route used these. Avoids maintaining unused WebGL, animation counters, fake portrait generators and their warnings. Three was already tree-shaken, so no imaginary baseline WebGL runtime cost is claimed. |
| CSS | Removed seven unimported legacy sheets (6,449 lines); replaced competing root themes with active tokens, reset and portfolio styles. | Eliminates theme leakage and dead selectors. Total CSS source: 7,249 → 269 lines; emitted CSS: 31.81 → 18.80 kB. |
| TypeScript | Enabled `strict`, `noUncheckedIndexedAccess`, app `exactOptionalPropertyTypes`; explicit root-element guard. | Compiler checks missing lookups/nulls instead of assertions. No `any`, error-suppression comments or new lint exceptions in application source. Existing third-party `skipLibCheck` was not expanded to application code. |
| Technology marks | Retained brand marks; removed generic concept glyphs and inline color assertions; CSS owns the palette. | Smaller icon surface, no glow, no decorative Tab stops, and a strict same-origin style CSP without `unsafe-inline`. Skill text is unchanged. |
| Clipboard | Stable action label, live status, cancellation version and timeout cleanup. | No unexpected mail-client launch on denial, no late update after leaving, no accumulating reset timers. Copy/denial behavior tested at the browser API seam. |
| Content / metadata | Removed unsupported `llms.txt` metrics/pilot claims, stale route URLs, invented coordinates and redundant marketing phrases. Applied owner-confirmed completed statuses, exact IT Specialist naming and production domain. | Route-specific absolute canonical/Open Graph URLs and matching titles/descriptions use the existing metadata hook; 404 routes are noindex. Tests cover initial HTML and client metadata. Inner routes still return the SPA shell, so non-JavaScript social crawlers see homepage metadata. Six project entries, supplied accomplishments and education remain. Résumé conflicts are owner decisions. |
| QA | Preserved original assertions, fixed portrait false positive, separated output from historical QA, decoded lazy images before screenshots. Added local-only guards, axe, HTTP/media/CSP and history tests. | Tests exercise public browser behavior rather than private hooks; missing assets cannot pass solely because SPA HTML returns 200. |

`src/data/content.ts` was deliberately retained: it explicitly documents an integration compatibility export. It is the only unreachable source module; keeping a documented three-line re-export was judged lower risk than removing a path third-party code may import. Final import inspection found **no cycles**. No certificate original is retained in `public/`: all 12 JPG scans and all 12 PDFs were verified byte-for-byte, copied to owner-only private storage and removed from the production tree; only 12 sanitized WebP previews remain. The unreferenced starter `public/icons.svg` was also removed. Other approved media (portrait and résumé PDF) remain.

## Dependencies and engineering guidance

| Removed | Reason |
| --- | --- |
| `gsap`, `lenis` | No remaining interaction warrants the runtime/scroll integration. |
| `@gsap/react` | Unused before and after removal of animation code. |
| `three`, `@types/three` | Used only by unreachable NeuralField. |
| `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` | No import, no requested face and no remaining interface use. Removed in the final gate to keep the font dependency set equal to the single approved family. |

Added **only dev tooling**: `@axe-core/playwright@4.14.1` (and transitive `axe-core`). It supplies repeatable WCAG checks; it is not imported into the application. All dependency operations disabled lifecycle scripts. No unrelated dependency upgrades; final npm advisory count is zero.

Official skills were retrieved, README/license/install instructions reviewed, then installed **as text guidance, not npm dependencies**:

| Upstream / reviewed revision | Inspected guidance | Installed OpenCode IDs |
| --- | --- | --- |
| `emilkowalski/skills` @ `8191efe18fc813cc77854c0b7dc10960d18130fa` | `emil-design-eng`, `remove-animations`, `animation-performance` | `portfolio-emil-design-eng`, `portfolio-remove-animations`, `portfolio-animation-performance` |
| `mattpocock/skills` @ `de544d8daf3a6da0c6e55fee8b0c136bef0b1b8e` | `codebase-design`, `tdd` and test/mocking references; architecture-survey skill also inspected, not installed | `portfolio-codebase-design`, `portfolio-tdd` |

Both repositories use MIT licenses. Selected Markdown/reference files and license notices are installed under `~/.config/opencode/skills/portfolio-*`, without overwriting existing skills. The upstream `npx skills ... add` and plugin/setup commands were read, **not executed**. Manual installation follows [OpenCode's documented skill discovery](https://opencode.ai/v2/docs/skills). Updating these pinned copies is a deliberate future action, not an automatic runtime update.

Applied principles: subtract motion that cannot justify itself; keep interaction feedback short and interruptible; use existing platform/router interfaces; concentrate necessary behavior behind one useful interface; test observable results before fixing failures. No speculative repository/service layers were introduced.

## Before / after build evidence

| Build output | Fresh baseline | Post-refactor | 
| --- | ---: | ---: |
| JS, all emitted chunks | 480.94 kB | 330.47 kB |
| JS gzip, Vite's estimate | 166.07 kB | 110.07 kB |
| CSS | 31.81 kB | 18.80 kB |
| CSS gzip | 7.81 kB | 4.38 kB |
| Imported font faces | 8 | 4 |
| Lint warnings | 4 | 0; warnings now fail lint |

Those numbers record the refactor before the branding and restored-transition work. The final-gate build is **334.37 kB JS / 111.09 kB gzip** and **27.33 kB CSS / 5.77 kB gzip**; the difference is the restored five-panel curtain, motion tokens and responsive wordmark CSS, not new JavaScript or dependencies.

Baseline JS includes the Lenis chunk; reduced-motion visitors previously did not fetch that chunk. Gzip values are build estimates, not a claim that every host sends compressed responses. Original document/image bytes remain available; only displayed credential previews changed.

## Verification and limits

The previous audit's fresh build, strict type-check, warning-free lint and original 98-check QA passed. In this release-final pass, the build, strict type-check, lint, 13 artifact/policy tests, original 98-check QA and expanded **137-check** suites in Chromium **and Firefox** pass. All 57 original QA files still match their saved hashes. **Final correction:** all 24 certificate originals (12 PDFs + 12 JPGs) were removed from public output after SHA-256 verification into owner-only storage; only 12 sanitized WebP previews are published and they open in an in-page native dialog. The résumé PDF remains public. See `QA_REPORT.md` for WebKit and hosting limits.

Release-final verification updated the counts to 13 artifact/policy tests, 98 original QA checks and 137 regression checks each in Chromium and Firefox. The production JavaScript remains a single 353.63 kB entry (118.51 kB gzip); five small static routes do not justify speculative splitting. The increase over the previous 334.37 kB is the icon map for 50 skills and the certificate modal, not a new runtime dependency. Certificate entries show the supported issuing organizations, with the exact IT Specialist titles retained.

No portfolio commit, push, deployment, CI-provider change, OS package installation or credential rotation was performed. The scan regression creates and removes its own temporary Git fixture only, with hooks/signing disabled and an isolated environment. Remaining approvals concern Vercel project linking/preview deployment, public Git history, the résumé source, production PDF privacy, and physical-device/assistive-technology validation.

## Final pre-push release gate (2026-12-11, this run)

### Code and configuration review

- Re-read the complete application source, scripts, `vite.config.ts`, both tsconfigs, `vercel.json`, `.oxlintrc.json`, `.gitignore`, metadata and public documents. No unused imports, stale listeners, uncleaned timers, merge markers, debugging statements, suppressed lint rules or weakened TypeScript settings were found.
- `content.ts` remains a documented three-line compatibility re-export and the only unreachable source module; it is intentionally retained.
- `src/components/layout/RouteTransition.tsx` cleans up its reset timer and `popstate` listener. `RouteNavigation.tsx` cleans up scroll/popstate/click listeners and restores `history.scrollRestoration`. The contact copy flow cancels stale attempts and clears its timer on unmount.
- No GSAP, Lenis, Three.js or comparable animation dependency was reintroduced. The restored curtain uses only the platform View Transitions API and CSS.
- `vercel.json` now pins `framework: "vite"`, `buildCommand: "npm run build"` and `outputDirectory: "dist"` instead of relying on host autodetection. Rewrites remain four exact inner routes; no catch-all conceals missing assets.
- Removed `public/icons.svg` (unreferenced starter sprite) and the two unused font packages. `npm ls --depth=0` is a clean, single-version tree.

### Fresh verification

| Check | Actual result |
| --- | --- |
| `npm run build` | PASS; JS **353.63 kB / 118.51 kB gzip**, CSS **32.64 kB / 6.88 kB gzip** |
| `npm run typecheck` | PASS, strict settings |
| `npm run lint` | PASS, **zero warnings**, `--deny-warnings` |
| `npm test` | **13/13** |
| Original `qa.mjs` | **98/98** |
| Chromium regressions | **137/137** |
| Firefox regressions | **137/137** |
| WebKit regressions | **UNVERIFIED**: `libicu74` missing; no sudo or OS package change |
| `npm audit` | **0** advisories |
| Secret scan | 6 commits, 132 blobs, 234 text scans, **0** matches, **0** sensitive paths |
| `git diff --check` | PASS |
| Original QA hashes | **57/57** unchanged |

The JavaScript change is **+23.16 kB raw / +8.44 kB gzip** over the historical 330.47 kB / 110.07 kB baseline. CSS is **+13.84 kB raw / +2.50 kB gzip** over 18.80 kB / 4.38 kB. The increase is the restored five-panel curtain, view-transition rules, navigation indicator, hover/press feedback, responsive logo sizing, the 50-item icon map, the certificate modal and the single consolidated stylesheet; it is not a new runtime dependency. Total `dist/` is **1,759,793 bytes across 35 files**, with 12 sanitized certificate WebPs (596,230 bytes), the résumé PDF and the portrait. Two WOFF2 faces total 34,092 bytes; both logo assets total 26,765 bytes.

### Final correction-pass code notes

- `CertificateModal.tsx` uses the native dialog, an explicit focus cycle (Firefox otherwise let Tab leave the dialog with a single control), scroll lock/restore, focus restore, Escape/backdrop/close and unmount cleanup. The last preview stays mounted during the 220ms exit, so closing does not flash empty.
- `TechnologyIcon.tsx` normalizes skill names and resolves every one of the 50 stack entries to a single monochrome icon; Java uses `FaJava`, Power BI/Tableau use neutral chart glyphs and Figma uses inline SVG.
- `vite.config.ts` adds a preview-only middleware that returns 404 for `/certs/*.pdf|jpg|png`, matching `vercel.json`'s four-rewrite (no catch-all) policy. Production behavior still requires Vercel verification.
- `sanitize-certificates.py` rebuilds the 12 WebPs from private originals with hard-coded redactions and strips metadata. A re-run requires the owner-only source directory.
- `scripts/qa-regressions.mjs` now checks WebP-only previews, original-path 404s, modal focus/scroll/route behavior and final screenshots. `scripts/security.test.mjs` rejects certificate originals in `dist/` and permits only the résumé PDF.

### Git readiness

Current branch `main`; HEAD remains `1be068e`; index contains **no staged files**; `origin` is configured but `main` has no upstream. The working tree intentionally contains the full uncommitted refactor, new branding assets, tests, reports and local QA evidence. The release commit must add source/config/tests/branding and the 12 WebP previews but must **not** add the 24 private originals, `qa/audit/`, `qa/brand-integration/`, `qa/release-gate/`, `qa/*.png` screenshots, `dist/`, `node_modules/` or internal planning notes. See `QA_REPORT.md` for the explicit staging plan and the unexecuted history-rewrite plan.

**Verdict: CONDITIONAL GO — OWNER AUTHORIZATION REQUIRED.** The deployable tree passes all executable checks, but the public Git history still contains the 24 certificate originals; the owner must authorize or decline the rewrite, resolve the résumé conflicts and arrange WebKit/live Vercel verification.

## Targeted enhancement implementation (2026-12-11)

- **Activity data boundary:** `scripts/github-activity.mjs` reads the fixed anonymous public GitHub calendar at build time; `src/lib/github-activity.ts` validates cache and imported data through one allowlisted, discriminated `ActivitySnapshot` interface. The tuple contains only date/count/intensity. Source total and contiguous date checks prevent fabricated fill. Twelve-month trimming includes leap-day coverage. No auth, dependency, environment variable, private repository detail or browser fetch.
- **Refresh:** npm `prebuild` reuses a validated snapshot for 24 hours, retrieves when due, retains at most seven-day dated cache on temporary failure and otherwise emits `unavailable`. `activity:refresh` forces retrieval. Static hosting updates only on rebuild/deployment; no schedule/deployment automation was added. Node 22.18+ is documented for native TS stripping; tests ran on Node 25.2.1.
- **UI boundary:** `GithubActivity.tsx` accepts the typed snapshot and renders either the real calendar or an honest unavailable message/profile link. Custom SVG/data inspection uses existing React, native range/details/table and CSS. IntersectionObserver and Escape listeners clean up on unmount. Full-size mobile cells scroll inside a named keyboard-focusable region; weekday labels stay fixed; one date slider replaces per-cell Tab stops. Exact values and a semantic table remain available independently of intensity color.
- **Stack:** seven existing groups / 50 skills, now a responsive grid. Marks measure 34px desktop / 28px mobile; labels are 14.5px. Tableau comes from already-installed Ionicons; Power BI is local monochrome SVG from the sourced product silhouette. Brand marks retain zero added stroke; Lucide concept icons retain their 1.6 stroke. No new asset request or dependency.
- **Attribution:** LayRate has a shared primary role, **Project Lead & Web Application Developer**, used by Home, Projects and Experience. Individual leadership/web-app/documentation/coordination copy is separate from overall system capabilities. `llms.txt` and README agree. Raspberry Pi 5, Completed and all verified capabilities remain; résumé untouched.
- **Tests/evidence:** seven new unit/render tests cover parsing, invalid data, caching/outage, leap day, unavailable UI and actual calendar semantics. Five focused browser groups raise the historical 137-check suites to fresh **142/142** each. `qa-regressions.mjs` now saves screenshots under the caller's `QA_OUT`, avoiding the former hard-coded directory. All **336** pre-existing QA files match their starting SHA-256 hashes.

Current production output: **JS 369.59 kB / 122.89 kB gzip**, **CSS 37.93 kB / 7.87 kB gzip**. The change over the prior correction pass is **+15.96 / +4.38 kB JS** and **+5.29 / +0.99 kB CSS** (raw / gzip). No package dependency or lockfile change. Fresh local 15-sample profiling reports **LCP 72–144ms, CLS 0**, maximum startup long-task blocking 18ms; these are loopback lab values, not field metrics.

Gzip comparisons use Vite's reporter estimate consistently. Actual CDN compression/transfer sizes are unverified; the asset-inspection JSON records raw file hashes/bytes and a separately labelled Node zlib measurement.

Source changes: new `GithubActivity.tsx`, `github-activity.ts`, `github-activity.json`, `github-activity.mjs` and two focused test files; updates to Experience/Projects/Home, TechnologyIcon, portfolio data/styles, `llms.txt`, npm scripts, regression checks and README. Existing reports/progress notes were updated in place. Unrelated work was not reverted. `vercel.json`, strict TS configuration, branding assets, certificate previews, résumé and lockfile are byte-identical to this task's initial inventory.

**CONDITIONAL GO** remains the release verdict: no new implementation blocker, but public Git-history certificate exposure, résumé conflicts, unavailable WebKit (`libicu74`) and live Vercel verification remain unresolved. No staging, commit, push, deployment or history rewrite.
