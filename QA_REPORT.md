# QA report

> **Latest targeted-enhancement run:** **142/142 Chromium**, **142/142 Firefox**, **20/20 unit/render/artifact tests**, **98/98 original QA**. The final section below records the GitHub activity, icon-grid and LayRate changes. Earlier 137-check results are historical, not fresh evidence for this task.

Date: 2026-12-11. Tested locally on Linux / Node 25.2.1, using the lockfile and installed Playwright browsers. Production QA uses `http://127.0.0.1:4173`; no live portfolio or external project service was tested.

> **Final status (end of report):** all 24 certificate originals (12 PDFs + 12 JPG scans) are now private and absent from `public/`, `dist/` and every app link. Only 12 sanitized 1280px WebP previews are published, and the certificate action opens an in-page modal. The current gate result is **137/137 in Chromium and Firefox**, **13/13** artifact tests, **98/98** original QA and **0** dependency advisories. Public Git history still contains the 24 originals; see the history plan and **CONDITIONAL GO** verdict at the end. Earlier sections are retained as dated history.

## Fresh baseline, before application edits

| Check | Actual result |
| --- | --- |
| `npm run build` | PASS |
| `tsc -b --pretty false` | PASS |
| `npm run lint` | Exit 0, **4 warnings** — not a clean lint baseline |
| Original `scripts/qa.mjs` | **98/98**, zero reported browser errors |
| `npm audit --json` | **0 known advisories** |

The original QA source ran without assertion changes, with output redirected to `qa/audit/before/` to preserve historical artifacts. Its 98 passes were insufficient assurance: it accepted a missing portrait's HTML fallback, checked only reduced motion and omitted accessibility-name, history, CSP and clipboard-denial cases.

## Previous audit final verification (historical)

Build first; run preview in a separate terminal:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

| Command / scope | Actual result |
| --- | --- |
| `npm run build` | PASS; JS 330.47 kB / 110.07 kB gzip, CSS 18.80 / 4.38 kB |
| `npm run typecheck -- --force` | PASS, strict settings, full compiler rebuild |
| `npm run lint` | PASS, **zero warnings**, `--deny-warnings` |
| `npm test` | **5/5** artifact/policy/metadata/scan tests |
| `QA_BASE=http://127.0.0.1:4173 npm run qa` | **98/98**, original assertions retained and portrait validation strengthened |
| `npm run qa:regressions` | **94/94**, Chromium |
| `QA_BROWSER=firefox QA_OUT=qa/audit/firefox npm run qa:regressions` | **94/94**, Firefox |
| `npm run qa:performance` | 15 cold route/viewport samples collected |
| `QA_THROTTLE=1 QA_OUT=qa/audit/throttled npm run qa:performance` | 15 controlled CPU/network samples; LCP 1,088–2,000ms, maximum CLS 0.0193 |
| `npm run audit:secrets` | No recognized credential matches or sensitive paths in scanned history/worktree/build; limitations below |
| `npm audit --json` | **0 known advisories** |
| `git diff --check` | PASS |

## Release-final owner-approved changes

The official production domain is `https://jedv.vercel.app`. The initial HTML now serves absolute homepage canonical/Open Graph/Twitter URLs and matching homepage title/description. The existing page metadata hook updates canonical URL, `og:url`, Open Graph/Twitter title and description for each of the five routes; the 404 view is `noindex`. Crawlers that do not execute JavaScript receive the homepage shell metadata for inner routes. This limitation is documented; no framework migration or metadata dependency was added.

LayRate is shown as a completed capstone on Raspberry Pi 5; HILOM EHR is shown as a completed private project. Technical claims were retained without adding deployment, adoption or outcome metrics. The résumé remains unchanged: it says Raspberry Pi 4 and deployed/completed for LayRate, describes HILOM as under development toward sale-readiness, and labels the Certiport credential as Microsoft Certified. No editable résumé source is present.

The 12 unused JPG scans (2,230,234 bytes) were copied and hash-verified against `HEAD` in owner-controlled storage outside the repository (directory mode 700, files mode 600), then removed from `public/`. **This was superseded by the final correction pass:** the 12 PDFs were also moved to the same private storage (24/24 files SHA-256-matched), and only 12 sanitized WebP previews remain public. **The configured GitHub origin is public**, and remote `main` still points at `1be068e`; commit `47d9694` contains all 24 originals. The local removal does not remove those accessible GitHub history copies; no rewrite or push was done.

## Previous release-final verification (historical)

These are the counts from an earlier run, before the final branding, single-font and restored-transition work. The current final-gate results are in the section at the end of this report.

| Check | Result |
| --- | --- |
| `npm run build` | PASS; JS 331.54 kB / 110.35 kB gzip estimate; CSS 18.87 / 4.39 kB |
| `npm run typecheck -- --force` | PASS |
| `npm run lint` | PASS; zero warnings |
| `npm test` | **7/7**; policy, rewrite, initial metadata, build exclusion, sitemap, content and history regression |
| Original browser QA against production build preview | **98/98** |
| Chromium regression suite | **110/110** |
| Firefox regression suite | **110/110** |
| Secret scan | No known-pattern matches; six local commits, 132 unique history blobs; bounded scan limitations apply |
| `npm audit --json` | Zero advisories (fresh run; summary in `/tmp/opencode/portfolio-audit/release-npm-audit.json`) |
| `git diff --check` | PASS |

New original-QA screenshots and report are under `qa/audit/release-final/original/`; fresh Chromium and Firefox regression reports are in their separate `release-final` directories. The credential check verifies exact IT Specialist titles and Certiport issuer labels. Earlier QA artifacts were preserved.

Reports: `qa/audit/after/report.json`, `qa/audit/after/regressions.json`, `qa/audit/firefox/regressions.json`, `qa/audit/after/performance.json`, and `qa/audit/throttled/performance.json`. Counts are test/check groups, not a claim that every security/accessibility scenario has been exhaustively proven.

## Coverage

- All five routes at **1440×1000**, **834×1112**, **390×844**; additional **320px** reflow and **200% text resizing** checks on every route. Responsive screenshots cover all 15 final combinations. Firefox uses touch input at narrow widths without Chromium's unsupported-in-Firefox `isMobile` option.
- Direct route access, primary navigation to all five routes, titles/descriptions, one main/h1, unique IDs, named controls, no horizontal overflow, no decorative Tab stops and minimum 24px target geometry. Main controls/coarse-pointer links also have 44px minimum heights.
- Axe WCAG 2/2.1/2.2 A/AA tags on all 15 combinations in each browser; **zero violations**. No rules excluded to obtain this result.
- Keyboard skip link, visible outline, mobile disclosure Tab/Escape/focus return and leaving the disclosure without a trap. Both motion preferences, static content, no persistent animation loop.
- Back/forward scroll restoration, route focus, cross-route project fragments, direct/malformed fragments, Back to top, unknown routes and HTML-like URL input.
- Real Clipboard API copy in the original Chromium suite; boundary-simulated denial in the regression suites, without forced navigation. Phone/email/profile/resume destinations checked against supplied data; external delivery/availability not probed.
- At the previous gate, all 12 certificate PDFs were checked for HTTP MIME and `%PDF-` magic; all 12 optimized WebP previews were checked for MIME and payload size. Résumé MIME and real portrait MIME/body were checked. In the final correction pass the PDFs were removed from publication, so the current suite checks only the WebP previews and requires 404 for every original path.
- Production response headers on all five routes and résumé, plus actual browser rejection of injected inline scripts and inline handlers. These negative probes intentionally generate CSP violations in a separate page; normal navigation pages report **zero unexpected runtime/console errors**.

## Red → green evidence and defects caught

| Evidence | Before | Final |
| --- | --- | --- |
| `qa/audit/red-motion/regressions.json` | Destination obscured by route curtain | Immediate readable destination |
| `qa/audit/red-accessibility-corrected/regressions.json` | 15/15 axe route/view checks failed on label/content mismatch | 15/15 per browser pass |
| `qa/audit/red-accessibility/regressions.json` | 31 decorative Tab stops and missing clipboard failure status | Both corrected; the first axe harness error in this file was corrected before attributing axe findings |
| `qa/audit/red-csp/regressions.json` | Old preview executed injected inline code; no configured CSP enforcement | New preview blocks inline scripts and event handlers |
| `qa/audit/red-credential-label/regressions.json` | Three ITS titles incorrectly prefixed “Microsoft” | Matches supplied certificates and official program naming |
| History regression and instrumentation | Rapid navigation could miss the last scroll event; Firefox native fragments reused the default key | Stable subscriptions and URL-qualified keys; unchanged behavioral assertions pass in both browsers |

The initial 4 artifact tests also failed on missing header policy, stale sitemap routes and unsupported `llms.txt` claims (1/4 passed), then passed 4/4 after remediation. Final review added a fifth test: a temporary, hook-disabled Git fixture exposed a deduplicated-blob false negative for historical `.env` filenames. Path checks now run independently of content deduplication. The fixture uses dummy public text, an isolated environment and no portfolio Git writes. No existing test was weakened. New tests wait for the destination UI/title rather than treating a changed URL as proof React has committed; no arbitrary sleeps were added to mask navigation failures.

## Performance evidence, not field claims

- Final unthrottled samples: **LCP 72–196ms**, maximum CLS **0.0214**; navigation action→destination title **49–74ms**. One startup sample recorded 58ms of long-task blocking above the 50ms threshold. These are single loopback measurements, not representative network/device percentiles.
- The second profile uses **4× CPU slowdown, 150ms latency, 1.6Mbps download / 750Kbps upload**, with isolated cold contexts on all 15 route/viewport combinations. LCP was **1,088–2,000ms**, maximum CLS **0.0193**, maximum startup long-task blocking **141ms**, and navigation action→title **96–136ms**. It is a repeatable stress profile, not a physical mid-range phone/GPU test or a synthesized Lighthouse score.
- Synthetic Event Timing samples are recorded when available; a `null` means no qualifying entry was delivered. They are **not field INP**. No p75 field Core Web Vitals, real-user monitoring or Lighthouse score is claimed.
- Bundle output and credential preview reductions are detailed in `REFACTOR_REPORT.md`; font-display swapping remains local and image geometry is reserved. No speculative route-lazy-loading layer or tracking dependency was added to five small static pages.

## Screenshots and preserved work

Before: `qa/audit/before/{page}-{desktop,mobile}.png` (10 captures). After: `qa/audit/after/{page}-{desktop,tablet,mobile}.png` (15 captures), where page is `home`, `projects`, `experience`, `about`, or `contact`. All final layouts were visually reviewed; lazy certificate images are decoded before final captures. Baseline screenshots retain the original runner's lazy-image behavior.

The original audit hash check verified **all 57 original QA files** and **all 32 original public media files** before the owner-approved certificate scan change. In this release pass all 57 QA hashes still match. **Final correction:** all 12 JPGs and all 12 PDFs were deliberately removed from `public/` after private copies were verified, and 12 sanitized WebP previews are now the only published certificate files. `qa/portfolio/*`, older reports and original screenshots were not overwritten. The original starter README heading was retained. Intermediate failing audit artifacts are historical evidence, not final passing reports.

## Remaining risks / owner validation

- **WebKit/Safari UNVERIFIED:** the installed WebKit browser cannot launch because the host lacks `libicu74`. No sudo/OS package installation attempted. Run in an appropriately provisioned CI image or owner-approved machine.
- **Vercel preview UNVERIFIED:** no `.vercel` project link or installed CLI exists; a read-only CLI identity check did not complete. The local production preview now returns **404** for certificate `.pdf`/`.jpg`/`.png` paths (a preview-only middleware mirrors the four-rewrite host policy), but actual Vercel 404 behavior, WebP delivery, caching, TLS and response headers require an authorized preview.
- **Initial HTML metadata limitation:** direct inner-route requests currently return the same static SPA HTML; client-side route metadata becomes canonical after JavaScript runs. Non-JavaScript social crawlers may show the homepage card on inner routes.
- **Public GitHub history:** the removed JPG scans are still available in the public repository's current remote history. Do not claim they have been purged; history rewriting would require separate authorization.
- **Real assistive technology and devices UNVERIFIED:** semantic/axe/keyboard checks are not a substitute for NVDA/VoiceOver/TalkBack and physical touch-device testing. The 12 private original PDFs are untagged; their accessibility needs separate issuer/owner work. The published WebP previews use descriptive alt text supplied by the app.
- **Hosting UNVERIFIED:** Vite preview shares headers but does not emulate Vercel rewrites, dashboard overrides, TLS, HTTP redirects or CDN caching. Static preview may still return HTML for a missing asset, which is why tests check media type/bytes.
- Secret scanning is a known-pattern text scan of local refs/reflog/worktree/build, not an exhaustive secret detector. Remote-only history, binary secrets and host account configuration are outside its proof.
- Editable résumé source or separate PDF-editing approval is required to correct its hardware, completion and credential-branding conflicts. Only the résumé PDF remains published; certificate originals are private and only sanitized WebP previews are public, as detailed in `SECURITY_AUDIT.md`. No deploy, push or portfolio commit was performed.

## Previous final pre-push gate (2026-12-11, before the certificate and stack corrections)

The tables above are historical evidence. This section records the independently executed run after the branding, single-font, restored-transition and motion changes, but before the final certificate-privacy and technology-stack pass. Its certificate/PDF statements are superseded by the last section. Logs are preserved in `qa/release-gate/logs/`; the machine-readable summary is `qa/release-gate/verification-summary.json`.

### Commands and exit codes

| Command | Actual result | Status |
| --- | --- | --- |
| `npm run build` | exit 0; JS **334.37 kB / 111.09 kB gzip**; CSS **27.33 kB / 5.77 kB gzip** | PASS |
| `npm run typecheck` | exit 0 | PASS |
| `npm run lint` | exit 0, zero warnings | PASS |
| `npm test` | **13/13** | PASS |
| `QA_BASE=http://127.0.0.1:4173 npm run qa` | **98/98**, zero runtime errors | PASS |
| `QA_BROWSER=chromium npm run qa:regressions` | **134/134** | PASS |
| `QA_BROWSER=firefox npm run qa:regressions` | **134/134** | PASS |
| `QA_BROWSER=webkit npm run qa:regressions` | launch failed: `libicu74` missing | UNVERIFIED |
| `npm run qa:performance` | 15 samples; CLS 0; LCP 68–112ms | PASS |
| `QA_THROTTLE=1 npm run qa:performance` | 15 samples; CLS 0; LCP 1,252–1,852ms | PASS |
| `node scripts/security-secrets.mjs` | 6 commits, 132 blobs, 229 scans, 0 matches, 0 sensitive paths | PASS (bounded) |
| `npm audit --json` | 0 advisories | PASS |
| `git diff --check` | exit 0 | PASS |

### Route and viewport coverage

- All five routes were loaded directly, refreshed, navigated by mouse and keyboard, traversed with back/forward, and opened through fragments. Titles, canonical URLs, focus, scroll restoration, mobile disclosure, contact actions, résumé links and all 12 certificate previews were exercised (PDFs were still published during that earlier gate).
- Final visual samples covered **1920×1080, 1440×1000, 768×1024, 390×844 and 375×812** (25 route/viewport combinations): **zero horizontal overflow**, all `h1`s visible, correct per-route canonical, no console/page errors, no failed asset requests.
- Axe WCAG 2/2.1/2.2 A/AA checks ran on all 15 route/viewport combinations in both Chromium and Firefox: **zero violations**. This is automated coverage, not full conformance.
- Representative captures: `qa/release-gate/visual/routes-{desktop,tablet,mobile}.png`, `footer-desktop.png`, `mobile-menu.png`, `logo-{black,white}.png`.

### Restored transition and motion

- Curtain activates and clears on every route; rapid repeated navigation settles on the last destination; the CSS fallback works when `startViewTransition` is absent or completes without animating; the label fades before the light page is exposed.
- Logo entrance is 480ms, hover 180ms, reduced motion is static. Destination focus is retained, and no white flash, blank screen, stuck overlay, scroll jump or history failure was observed.

### Fonts, logo and favicon

- Sole interface family: **Instrument Sans** 400/500. Browser-computed styles confirm no serif/mono or italic fallback; no removed font is requested.
- Wordmark: 1290×278, pure white/black on transparency, source-silhouette overlap >99.5%, continuous upper J–E–D stroke and separate lower E/D strokes retained; used in header, mobile menu, footer, homepage, curtain and social preview.
- Favicon: separate JD monogram at 16/32/48/180 plus a multi-size ICO; white on opaque black, centered and high contrast.

### Performance comparison

| Metric | Previous reported baseline | Current | Difference |
| --- | ---: | ---: | ---: |
| JavaScript | 330.47 kB | 334.37 kB | +3.90 kB |
| JavaScript gzip estimate | 110.07 kB | 111.09 kB | +1.02 kB |
| CSS | 18.80 kB | 27.33 kB | +8.53 kB |
| CSS gzip estimate | 4.38 kB | 5.77 kB | +1.39 kB |
| WOFF2 fetched | — | 34,092 bytes (2 faces) | — |
| Wordmark PNGs | — | 26,765 bytes (2) | — |
| Favicons | — | 21,128 bytes | — |
| `dist/` total | — | 4,738,517 bytes / 47 files | — |

The increase is the restored curtain/view-transition CSS, motion tokens and responsive branding; JavaScript is essentially unchanged and no runtime dependency was added. CLS remained **0** in all 30 normal and throttled samples.

### Release-readiness findings

- **PASS:** build, types, lint, unit/artifact tests, original QA, Chromium, Firefox, axe, metadata, favicon, logo geometry, fonts, motion, transition, CSP, source-map exclusion, secret scan, dependency audit and Git whitespace.
- **UNVERIFIED:** Safari/WebKit (`libicu74` missing) and live Vercel behavior (no deployment authorized).
- **OWNER DECISION:** the résumé PDF still conflicts with the confirmed Raspberry Pi 5/completed LayRate, completed HILOM and non-Microsoft Certiport naming. No editable source was supplied; the PDF was not altered.
- **OWNER DECISION:** all 24 removed certificate originals (12 PDFs + 12 JPGs) remain in public GitHub history at commit `47d9694`; a normal commit does not purge them. See the cleanup plan in the final section.
- **MINOR:** `public/llms.txt` retains the pre-existing “Open to opportunities in Japan” preference, which is not repeated elsewhere. The owner may confirm or remove it.

### Explicit staging plan (not executed)

Add source, configuration, tests, branding and reports; do **not** use `git add .`.

```sh
# Intended release contents
git add -- README.md index.html package.json package-lock.json vercel.json
git add -- tsconfig.app.json tsconfig.node.json vite.config.ts .gitignore
git add -- src scripts
git add -- public
git add -- BRAND_INTEGRATION.md DESIGN_AUDIT.md QA_REPORT.md REFACTOR_REPORT.md SECURITY_AUDIT.md
git add -- design-exploration/brand        # approved originals + reproducible social master (optional)
# Review before committing
git status --short
git diff --cached --stat
git diff --cached --check
```

`git add -- src scripts public` records the intended deletions (old components/pages/styles, `jedv-mark.svg`, `og-image.svg`, `icons.svg`, all 12 certificate JPGs and all 12 certificate PDFs) and adds the new files, including the 12 sanitized WebP previews. It does **not** add `qa/`, `docs_dev/`, `dist/`, `node_modules/`, or anything under `~/.local/share/jedvportfolio-private/`. Keep `qa/audit/`, `qa/brand-integration/`, `qa/release-gate/` and the loose `qa/*.png` evidence local unless the owner explicitly wants QA screenshots in the repository. If the owner prefers provenance in Git, add only `design-exploration/brand/` — not the older rejected concept set in `design-exploration/logos/`.

### Final verdict input for that gate

All executable Git release-critical checks passed. The remaining blockers were owner decisions (public-history scans and résumé content) plus environment-limited WebKit/live-host verification. That run supported **CONDITIONAL GO — OWNER REVIEW REQUIRED**, not an unconditional push.

## Final certificate-privacy and stack correction pass (2026-12-11, this run)

This section supersedes the certificate/privacy statements above. It was executed against a fresh build of the current working tree; no staging, commit, push or deployment was performed.

### Stack recovery

- `src/data/portfolio.ts` now publishes **seven** skill groups without invented claims: Data & analytics (Python, SQL, Power BI, Tableau, data modeling, forecasting, SARIMA, XGBoost), Backend (Node.js, Express.js, Laravel, CodeIgniter, PHP, REST APIs, authentication & access control, JWT, bcryptjs), Databases (MySQL, MariaDB, SQLite, relational schema design, AES-256-GCM encryption, audit logging), Infrastructure & embedded (Docker, Git/GitHub, Linux, Windows, Railway, Hostinger, Vercel, XAMPP/LAMPP, basic networking, Raspberry Pi, Arduino), Languages (JavaScript, TypeScript, Java, C#, C++), Frontend & interfaces (React, Next.js, React Native/Expo, Java Swing, Tailwind CSS, HTML, CSS), and Design & AI-assisted workflow (Claude Code, OpenCode, Cursor, Figma).
- `TechnologyIcon.tsx` maps every skill and project tag to a monochrome brand or neutral semantic icon, normalizes naming variants, and rejects duplicates. Java uses `FaJava` (not the Linux penguin); Power BI/Tableau use restrained chart glyphs; Figma uses an inline SVG because the installed icon package lacks it. Missing brand marks fall back to neutral glyphs rather than inventing a logo.
- The desktop and mobile stack captures show consistent baseline alignment, no clipped labels and no horizontal overflow. Evidence: `qa/release-gate/final/technology-stack-desktop.png` and `technology-stack-mobile.png` (the mobile evidence hides the sticky header/skip link only for the element capture; product CSS is unchanged).

### Certificate modal and privacy

- Credential cards are now `<button aria-haspopup="dialog">` controls labelled **View certificate**. There are no PDF links, downloads, print actions, badges or preview notices. Both the thumbnail and the action open the same modal.
- The modal is a native `<dialog>` with a dark charcoal panel, white JEDV wordmark upper-left, a subtle mono geometric accent, a 44px close control upper-right, title/issuer, and a large centered preview in a thin-bordered figure. Typography inherits Instrument Sans. CSS `@starting-style`/`allow-discrete` animates opacity, transform and backdrop at 220ms.
- Interaction: Escape (`cancel`), backdrop click and close all dismiss; focus is trapped inside and restored to the invoking card; page scroll is locked and restored; the last preview stays mounted during exit; unmount/route-change closes the dialog and restores scrolling. Reduced motion collapses the transition to 1ms and removes the transform. No new dependency was added. Firefox needed an explicit Tab cycle because its native dialog let focus escape with only one focusable control; Chromium's native trap is unchanged.
- All 12 PDFs and 12 JPG scans now live only in owner-only storage (`~/.local/share/jedvportfolio-private/`, directories `700`, files `600`); all 24 SHA-256 digests match `HEAD`. `public/certs/` and `dist/certs/` contain only 12 sanitized 1280px WebP files (596,230 bytes total). `sanitize-certificates.py` paints over handwritten signatures, the CCNA/Apply AI private instructor name and the IT Specialist verification codes before re-encoding; WebP output carries no source EXIF/ICC payload.
- Requesting `/certs/its-data-analytics.pdf`, `/certs/its-data-analytics.jpg` or a nonexistent certificate document returns **404** from the production preview, not the SPA shell. `vercel.json` still rewrites only `/projects`, `/experience`, `/about` and `/contact`; no catch-all hides missing assets. There are no hidden-download, right-click-blocking or obfuscation tricks.

### Fresh verification

| Check | Actual result | Status |
| --- | --- | --- |
| `npm run build` | PASS; JS **353.63 kB / 118.51 kB gzip**, CSS **32.64 kB / 6.88 kB gzip** | PASS |
| `npm run typecheck` | strict TypeScript, exit 0 | PASS |
| `npm run lint` | `--deny-warnings`, exit 0 | PASS |
| `npm test` | **13/13** | PASS |
| `QA_BASE=http://127.0.0.1:5173 npm run qa` | **98/98**, zero runtime errors | PASS |
| Chromium regressions | **137/137** | PASS |
| Firefox regressions | **137/137** | PASS |
| Open-modal axe (Chromium + Firefox, 1440/390) | **0 violations, 0 incomplete, 0 page errors** | PASS |
| WebKit regressions | launch blocked: `libicu74` missing | UNVERIFIED |
| `npm run audit:secrets` | 6 commits, 132 blobs, **234** text scans, 0 matches, 0 sensitive paths | PASS (bounded) |
| `npm audit` | **0** vulnerabilities | PASS |
| `git diff --check` | clean | PASS |
| `dist/` inspection | **35 files / 1,759,793 bytes**; 12 WebP only; no certificate PDF/JPG, source map or env file; the only PDF is the résumé | PASS |

Screenshots: `qa/release-gate/final/technology-stack-{desktop,mobile}.png` and `certificate-modal-{desktop,mobile}.png`. Both modal captures show the title, issuer, full certificate and close control; no clipped content at 1440×1000 or 390×844.

### Git-history cleanup plan (not executed)

No rewrite or force-push was performed. The public remote `https://github.com/23-74173-cpu/portfolio.git` still serves `main` at `1be068e`, and commit `47d9694` contains all 24 originals. A normal deletion commit removes them only from the tip.

1. **Back up first:** create a mirror clone outside the repository and record `git rev-list --objects --all` plus SHA-256 digests; confirm 12 PDF and 12 JPG paths are present.
2. **Rewrite all refs:** after explicit owner authorization, run `git filter-repo --invert-paths --path-glob 'public/certs/*.pdf' --path-glob 'public/certs/*.jpg'` (or the equivalent `--paths-from-file` list). There is one branch (`main`) and no tags, so no tag rewrite is needed.
3. **Expire local copies:** `git reflog expire --expire=now --all && git gc --prune=now --aggressive`, then re-scan the rewritten object database for the 24 paths.
4. **Publish deliberately:** `git push --force-with-lease origin main`, then verify the remote commit and that the original paths are absent. Coordinate with any other clone; cached GitHub views, forks, pull-request refs and third-party mirrors may retain old objects, so request provider cache removal if required.
5. **Deployment exposure:** the live host returned **503** for all probed paths during this audit, so production exposure could not be confirmed or ruled out. Review Vercel deployment history/cache and purge old deployments if any served the originals.

### Remaining owner decisions

- **History:** authorize or decline the rewrite above. Until then the privacy requirement is met for the working tree and next deployment, but **not** for the existing public repository history.
- **Résumé:** the PDF still says Raspberry Pi 4, describes LayRate as deployed/completed, describes HILOM as under development, and labels IT Specialist credentials as Microsoft. No editable source was supplied and the PDF was not altered.
- **WebKit/live host:** Ubuntu host lacks `libicu74`; no system package changes were made. Vercel headers, 404s, caching and TLS need an authorized preview.
- **Historical live probe:** Before the official-domain switch, the then-configured host returned HTTP 503 for `/about` and certificate probes. This is superseded by the Phase D results for the official domain.

### Verdict

**CONDITIONAL GO — OWNER AUTHORIZATION REQUIRED.** The working tree, production build and local preview satisfy the functional, accessibility, privacy and artifact requirements, and both tested browsers pass 137/137. Release is conditional on the owner authorizing or declining the public-history rewrite, deciding the résumé correction, and verifying WebKit/live Vercel in a suitable environment. No staging, commit, push or deployment was performed.

## Targeted enhancements — GitHub activity, icon grid and LayRate (2026-12-11)

This is a new verification of the targeted enhancements, not a repeat of the full audit. The preceding 137/137 reports remain unchanged as historical baselines. Fresh reports and captures are in `qa/release-gate/enhancements/verified/`.

### Contribution source and refresh

- Source: the anonymous [GitHub profile contribution calendar](https://github.com/users/23-74173-cpu/contributions), fetched at build time into a validated snapshot. The fetched snapshot contains **365 verified dates**, **2025-12-12 through 2026-12-11**, with **722 contributions**. Counts and intensity come from GitHub's cells/tooltips; the reader cross-checks the heading total and requires contiguous dates. Calendar padding is excluded, not converted into invented data.
- `scripts/github-activity.mjs` runs in `prebuild`, writes the allowlisted snapshot to `src/data/github-activity.json`, and shares validation with `src/lib/github-activity.ts`. A valid snapshot is reused for **24 hours**. Refresh has a 12-second timeout and rejects redirects or invalid/incomplete data. A failed refresh retains a valid snapshot up to **seven days** old with its original visible date; without one, the component renders an unavailable message and GitHub link instead of zeros.
- `npm run activity:refresh` forces retrieval. **A deployed static site updates only after rebuilding and deploying.** No scheduled deployment was added. No token, environment variable, private repository name/detail, or new dependency is involved. CSP `connect-src` now permits only the live-activity origin (see below).

**Live runtime refresh (2026-12-11):** When the Experience page mounts, the calendar now fetches public JSON from `https://github-contributions-api.jogruber.de/v4/23-74173-cpu?y=last` (credential-free, `no-referrer`, 10-second abort timeout, cancellation on unmount, one-hour in-memory cache, duplicate-request deduplication). The JSON is fully validated before rendering: valid dates, safe-integer counts, intensity 0–4 consistent with counts, and contiguous dates; padding outside the window is trimmed and any defect rejects the response. On any failure the validated build-time snapshot is shown with its last successful update date. The CSP was changed only in the `connect-src` directive to allow this origin; all other security restrictions are unchanged. Visitor connection metadata is exposed to this third-party operator and availability depends on it; the snapshot covers outages. No GitHub Actions, Deploy Hooks, scheduled rebuilds, serverless functions, tokens, environment variables, or dependencies were added. Targeted tests in `scripts/github-live.test.mjs` cover retrieval, trimming, caching, expiry, malformed responses, network failure, timeout, cancellation, and fallback validity.

### Focused UI and contribution checks

- The Experience page places **Development activity** immediately after the technology stack. The custom SVG calendar has month labels, persistent weekday indicators, five restrained intensity levels, a dated contribution summary, profile link and hoverable date/count tooltip dismissible with Escape. A native date slider exposes the same counts through `aria-valuetext`; a semantic daily table is available through a disclosure. Keyboard navigation uses named scroll regions and one slider, not 365 tab stops.
- At 320/390/834px, the calendar scrolls locally without squashing its cells or widening the page. Weekday labels stay fixed while dates scroll. A once-only container entrance uses existing 360ms motion/easing tokens; reduced motion is static. No per-day stagger or data animation.
- All **50 technologies / seven categories** remain. Grid icons measure **34px desktop / 28px mobile**, labels **14.5px**. No card backgrounds, pills, added item borders or horizontal overflow. Tableau uses `IoLogoTableau` already installed; Power BI uses its sourced three-part silhouette as inline monochrome SVG. Filled brand marks no longer inherit the Lucide stroke width that closed letterform cutouts.
- LayRate consistently shows **Project Lead & Web Application Developer** on Projects, Home, Experience and `llms.txt`. Individual contribution copy covers team leadership, web application development, documentation and responsibility coordination. Hardware, monitoring, metrics and forecasting remain team-system capabilities; Raspberry Pi 5 and Completed are preserved. The résumé PDF was not edited.

### Fresh results

| Check | Result |
| --- | --- |
| `npm run build` (including cached public snapshot step) | PASS; JS **369.59 kB / 122.89 kB gzip**, CSS **37.93 kB / 7.87 kB gzip** |
| `npm run typecheck` | PASS, strict settings |
| `npm run lint` | PASS, zero warnings |
| `npm test` | **20/20**, including parser integrity, leap day, cache/outage and unavailable-render cases |
| Production original QA | **98/98**, zero runtime errors |
| Chromium regressions | **142/142** |
| Firefox regressions | **142/142** |
| Axe WCAG A/AA | **0 violations** on all five routes × three viewports in each browser, plus focused chart checks at 1440/834/390/320px |
| Secret scan / dependency audit | No recognized credential matches or sensitive paths / **0 advisories**; bounded-scan limitations remain |
| Artifact/privacy inspection | **35 files / 1,781,351 file bytes**; only résumé PDF plus 12 sanitized certificate WebPs; **24/24** original certificate URLs return 404 without an SPA shell; no source map/env file |
| Preservation | **336/336 pre-existing QA files unchanged** by SHA-256; certificate WebPs, résumé, branding, CSP, TS config and lockfile unchanged from this task's starting inventory |
| WebKit | Fresh launch blocked by **`libicu74`**; UNVERIFIED, no OS changes |
| Git validation | `git diff --check` clean; no staged files; HEAD unchanged |

Five focused regression groups cover source-to-render equality and no external browser requests; tooltip/slider/Escape behavior; responsive chart/reduced motion/axe; all 50 icon sizes/grid/monochrome marks; and LayRate's role/attribution. The scroll-region and brand-stroke regressions were seen failing before correction. Unavailable data was verified through the actual React component using an explicit unavailable input, not a production-only testing flag.

### Visual and performance evidence

- Chromium and Firefox captures: `verified/{chromium,firefox}/screenshots/github-activity-{desktop,mobile}.png` and `technology-stack-{desktop,mobile}.png`, relative to `qa/release-gate/enhancements/`. Captures at 1440×1000 and 390×844 were visually reviewed. Existing certificate-modal captures are also reverified in the new directories. Screenshot-only header positioning does not change product CSS.
- Relative to the preceding 353.63 kB / 118.51 kB gzip build, JS increased **15.96 kB raw / 4.38 kB gzip**. CSS increased **5.29 kB raw / 0.99 kB gzip**. No new dependency or runtime network request; calendar data is bundled locally.
- Gzip values above are the **Vite reporter's estimates**, not measured CDN transfer sizes. `verified/asset-inspection.json` separately records raw hashes/bytes and Node zlib compression; encoding implementation/settings can produce different gzip byte counts.
- Privacy artifacts: `verified/certificate-http.json` records all 24 original-document 404s and 12 valid WebP responses; `verified/asset-inspection.json` records all 24 private originals SHA-256-matched to HEAD and `700` directory / `600` file permissions.
- Fresh 15-sample loopback profile: **LCP 72–144ms**, **CLS 0** throughout, maximum startup long-task blocking **18ms**; Experience LCP was 120/132/112ms on desktop/tablet/mobile. This is local lab evidence, not field CWV or a Lighthouse score. See `verified/performance/performance.json`.

### Files changed in this task

- New: `src/components/ui/GithubActivity.tsx`, `src/lib/github-activity.ts`, `src/data/github-activity.json`, `scripts/github-activity.mjs`, `scripts/github-activity.test.mjs`, `scripts/portfolio-enhancements.test.mjs`.
- Updated: `src/pages/Experience.tsx`, `src/pages/Projects.tsx`, `src/pages/Home.tsx`, `src/components/ui/TechnologyIcon.tsx`, `src/data/portfolio.ts`, `src/styles/portfolio.css`, `public/llms.txt`, `package.json`, `scripts/qa-regressions.mjs`, `README.md`, the existing audit/brand reports and local progress notes. Existing unrelated working-tree changes remain untouched.
- Release source should include the new public JSON snapshot and scripts. Keep QA evidence/planning files local under the existing staging policy; **do not stage anything without owner authorization**.

### Release verdict

**CONDITIONAL GO.** These enhancements pass the fresh functional, accessibility, privacy and build checks. The existing **24 certificate originals in public Git history** still require an authorized cleanup/acceptance decision; résumé content conflicts remain; WebKit cannot launch on this host; actual Vercel headers/404s/caching need an authorized live preview. The earlier live 503 probes are historical and were not repeated for this task. No stage, commit, push, deploy or history rewrite was performed.

## Final Git and Vercel release preparation

**Approval gate: STOPPED before staging, committing, rewriting, pushing or deploying.** This preparation changed documentation/private inventories only. Application/configuration files and the verified production JS/CSS hashes are unchanged, so the preceding 142/142 browser and 20/20 unit/artifact evidence remains applicable; the full audit was not repeated.

### Certificate backups and historical references

All **24 originals / 5,748,039 bytes** were freshly SHA-256-compared against their Git blobs: **24/24 match**. PDFs are in `~/.local/share/jedvportfolio-private/certificate-originals/`; JPGs are in `certificate-scans/`. The parent/directories are `700`, files `600`, outside the repository and publication tree. No backup was modified.

Exact owner-only inventories are in `~/.local/share/jedvportfolio-private/release-preparation/`:

- `history-and-backup-inventory.json`: backup hashes, blob IDs, all current refs, historical commits, reflogs and unreachable-tree findings.
- `certificate-paths.txt`: the 24 literal deletion paths below; no WebP, résumé or directory wildcard.
- `certificate-blobs.txt`: the 24 original Git blob IDs, for content-based verification after filtering.
- `release-stage-paths.txt`, `release-stage-paths.nul`, `release-stage-inventory.json`: all 138 proposed staged paths/actions/hashes. `release-add-paths.nul` selects 120 ordinary add/update/deletion paths; `release-untrack-qa-paths.nul` selects 18 index-only QA removals.
- `legacy-public-exposure.json`: read-only evidence of the separate legacy repository exposure.

Historical commits in this repository:

| Commit | Original documents in its tree |
| --- | ---: |
| `47d96948bfb73af69164eafd0fa51889321ab565` | 24; introduction commit |
| `664a65375e34418064d18ccadd0cb263a9a17afc` | 24 |
| `11be6b8d0ab1c0d09bad13ce811711931755fc76` | 24 |
| `96c76a48c6830af0a9b261dbab4b03a3fa192a9c` | 24 |
| `1be068edd2f04751f0c7947a00441f24b4697f4e` | 24; current local/remote main |
| `8580ca53c5cf5df8d98f3be6c9aebb0029edb083` | 0; initial README commit |

Named refs: `refs/heads/main`, `refs/remotes/origin/main` and symbolic `refs/remotes/origin/HEAD` currently resolve to the 24-document tree. `HEAD` points to main. The old commits are also retained by `HEAD@{0}` through `HEAD@{4}`, `main@{0}` through `main@{4}`, and `origin/main@{0}` through `origin/main@{3}`; the remaining initial-commit reflog entries contain no originals.

One additional **local, non-commit tool checkpoint ref** points to tree `7b6590a63b568ca878ba14d20b2a3ea64b0b600c`, retaining **12 original PDFs and 12 older WebP previews**:

```text
refs/codex/turn-diffs/checkpoints/16f40e141acb1361ae7081d2a5a71389/bbc316eec5cbb0fa3d0a523fbe9d0a5d/1796963100784/e01ade4d-e221-4ba8-a548-55df82d6b739
```

Six unreachable local tree objects also retain original blobs; the inventory records their IDs and relative tree paths. These are **objects, not additional public branches**. No extra historical filename aliases were found in commits/named refs. Do not delete the checkpoint, expire the original checkout's reflogs or garbage-collect it implicitly.

GitHub advertises only `refs/heads/main` plus symbolic HEAD at `1be068e`; **no tags**, and public metadata currently reports **zero PRs and zero forks** for `23-74173-cpu/portfolio`. This does not prove that provider caches/internal refs or independent copies are absent.

**Newly verified separate exposure:** `23-74173-cpu/JEDV_portfolio` is public and its default-branch tip currently contains the **same 24 original blob IDs**. It is the remote of the read-only reference checkout `/home/joed/portfolio`. Cleaning `portfolio` does not clean this independent repository. No legacy-repository change is authorized; its owner must separately authorize history remediation or an appropriate access restriction. Cached copies may still require provider assistance.

### Exact history-removal paths

```text
public/certs/cisco-ai-fundamentals-ibm.jpg
public/certs/cisco-ai-fundamentals-ibm.pdf
public/certs/cisco-apply-ai-reviews.jpg
public/certs/cisco-apply-ai-reviews.pdf
public/certs/cisco-ccna.jpg
public/certs/cisco-ccna.pdf
public/certs/cisco-data-analytics-essentials.jpg
public/certs/cisco-data-analytics-essentials.pdf
public/certs/cisco-data-science.jpg
public/certs/cisco-data-science.pdf
public/certs/cisco-english-it-1.jpg
public/certs/cisco-english-it-1.pdf
public/certs/cisco-english-it-2.jpg
public/certs/cisco-english-it-2.pdf
public/certs/cisco-modern-ai.jpg
public/certs/cisco-modern-ai.pdf
public/certs/cisco-packet-tracer.jpg
public/certs/cisco-packet-tracer.pdf
public/certs/its-data-analytics.jpg
public/certs/its-data-analytics.pdf
public/certs/its-databases.jpg
public/certs/its-databases.pdf
public/certs/its-device-configuration.jpg
public/certs/its-device-configuration.pdf
```

### Staging inventory — inspected, not staged

**138 paths**: 74 additions/updates, 46 already-missing-file deletions (24 original certificate files and 22 already-approved obsolete files), and 18 **index-only QA removals**. Groups: 13 root files, four approved brand-source/master files, 50 public paths, 12 scripts, 41 source paths and 18 QA removals. The full list and action/hash records are in the private release inventory above.

- Include production source/configuration/lockfile, public branding and 12 sanitized WebPs, GitHub snapshot/retrieval/validator/tests, source tests and the five existing audit/brand handovers.
- Include only the two approved JEDV/JD source PNGs, brand inspection JSON and social-card master under `design-exploration/brand/`. The JEDV master is required by the silhouette regression; rejected concepts and the unused Angular master remain local.
- Exclude all **357 new/untracked QA artifacts**, six `docs_dev` planning files, all private certificate contents, credentials/env files, `node_modules`, `dist`, internal inventories and rejected designs. The **18 QA files already tracked in Git will be untracked with `git rm --cached` only**, not deleted from disk; all 18 were freshly matched byte-for-byte to HEAD. Thus the new tip contains no QA artifacts while every original local artifact remains intact. Historical QA is not an additional history-filter target.
- The résumé remains tracked and unchanged, but is not a changed staging path. It still says Raspberry Pi 4/LayRate deployed, HILOM under development and Microsoft-branded IT Specialist credentials. Per the owner, retain it until a corrected version is supplied; this is a documented deferral, not a request to alter it.

### Planned commands — authorization required before use

**Recommended approach:** preserve the current checkout and its tool refs; prepare a release commit locally, then filter a fresh, independent, single-branch publishing clone. Only the cleaned clone may push. The original checkout/archive will deliberately retain old history privately and must not later push it back. These instructions supersede the earlier generic in-place reflog/GC plan.

`git-filter-repo` is already installed and supports `--sensitive-data-removal` / `--no-fetch`. No installation or destructive rehearsal was performed.

**Phase A — only after explicit approval for backup, staging (including index-only QA removal), commit and isolated cleanup.** Run in one shell and stop at every failed assertion. Re-inspect the inventory if any source, remote ref or file hash has changed since this handover.

```sh
set -e
SOURCE=/home/joed/portfolio_V1
PREP="$HOME/.local/share/jedvportfolio-private/release-preparation"
EXPECTED=1be068edd2f04751f0c7947a00441f24b4697f4e
BACKUP="$HOME/.local/share/jedvportfolio-private/release-$(date -u +%Y%m%dT%H%M%SZ)"
CLEAN="$BACKUP/clean"
umask 077

test "$(git -C "$SOURCE" branch --show-current)" = main
test "$(git -C "$SOURCE" rev-parse HEAD)" = "$EXPECTED"
test -z "$(git -C "$SOURCE" diff --cached --name-only)"
test ! -e "$SOURCE/.git/index.lock"
test "$(git -C "$SOURCE" ls-remote --heads --tags origin)" = "$(printf '%s\t%s' "$EXPECTED" refs/heads/main)"

mkdir -m 700 "$BACKUP"
tar -C "$SOURCE" --exclude='./node_modules' --exclude='./dist' -czf "$BACKUP/checkout-and-git.tar.gz" .
sha256sum "$BACKUP/checkout-and-git.tar.gz" > "$BACKUP/checkout-and-git.tar.gz.sha256"
tar -tzf "$BACKUP/checkout-and-git.tar.gz" > "$BACKUP/checkout-and-git.contents.txt"
cp "$PREP/certificate-paths.txt" "$PREP/certificate-blobs.txt" "$PREP/release-stage-paths.nul" "$PREP/release-add-paths.nul" "$PREP/release-untrack-qa-paths.nul" "$PREP/release-stage-inventory.json" "$BACKUP/"

python3 - "$SOURCE" "$BACKUP/release-stage-inventory.json" <<'PY'
import hashlib, json, pathlib, sys
root = pathlib.Path(sys.argv[1])
inventory = json.loads(pathlib.Path(sys.argv[2]).read_text())
for item in inventory['selectedPaths']:
    path = root / item['path']
    if item['action'] == 'delete':
        assert not path.exists(), item['path']
    else:
        assert path.is_file(), item['path']
        assert hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256'], item['path']
PY

git -C "$SOURCE" --literal-pathspecs add --pathspec-from-file="$BACKUP/release-add-paths.nul" --pathspec-file-nul
git -C "$SOURCE" --literal-pathspecs rm --cached --pathspec-from-file="$BACKUP/release-untrack-qa-paths.nul" --pathspec-file-nul
git -C "$SOURCE" diff --cached --name-status
git -C "$SOURCE" diff --cached --stat
git -C "$SOURCE" diff --cached --check

python3 - "$SOURCE" "$BACKUP/release-stage-paths.nul" <<'PY'
import pathlib, subprocess, sys
expected = set(pathlib.Path(sys.argv[2]).read_bytes().split(b'\0')) - {b''}
actual = set(subprocess.check_output(['git', '-C', sys.argv[1], 'diff', '--cached', '--name-only', '-z']).split(b'\0')) - {b''}
assert actual == expected, (actual - expected, expected - actual)
PY

# Review the staged content before authorizing the commit to proceed.
git -C "$SOURCE" diff --cached
git -C "$SOURCE" commit -m "feat(portfolio): finalize verified production release"
git -C "$SOURCE" rev-parse HEAD > "$BACKUP/release-commit.txt"
git -C "$SOURCE" rev-parse 'HEAD^{tree}' > "$BACKUP/release-tree.txt"
git -C "$SOURCE" bundle create "$BACKUP/release-history.bundle" refs/heads/main
git -C "$SOURCE" bundle verify "$BACKUP/release-history.bundle"

git clone --no-local --single-branch --no-tags --branch main "$SOURCE" "$CLEAN"
git -C "$CLEAN" filter-repo --sensitive-data-removal --no-fetch --invert-paths --paths-from-file="$BACKUP/certificate-paths.txt"

python3 - "$CLEAN" "$BACKUP" <<'PY'
import pathlib, subprocess, sys
root, backup = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
def git(*args):
    return subprocess.check_output(['git', '-C', str(root), *args], text=True).strip()
assert git('rev-parse', 'HEAD^{tree}') == (backup / 'release-tree.txt').read_text().strip(), 'Current release tree changed'
bad_paths = set((backup / 'certificate-paths.txt').read_text().splitlines())
bad_blobs = set((backup / 'certificate-blobs.txt').read_text().splitlines())
objects = git('rev-list', '--objects', '--all').splitlines()
for line in objects:
    oid, _, path = line.partition(' ')
    assert oid not in bad_blobs and path not in bad_paths, line
stored = set(git('cat-file', '--batch-all-objects', '--batch-check=%(objectname)').splitlines())
assert not (stored & bad_blobs), 'Original blobs still physically present: stop and inspect, do not push'
previews = list((root / 'public/certs').iterdir())
assert len(previews) == 12 and all(path.suffix == '.webp' for path in previews)
assert (root / 'public/resume/Joed_De_Villa_Resume.pdf').is_file()
assert not git('ls-files', 'qa'), 'QA files should not be in the release tip'
PY

git -C "$CLEAN" for-each-ref --format='%(refname) %(objectname)'
git -C "$CLEAN" diff --check
git -C "$CLEAN" status --short
git -C "$CLEAN" config remote.origin.url https://github.com/23-74173-cpu/portfolio.git
git -C "$CLEAN" config --replace-all remote.origin.fetch '+refs/heads/main:refs/remotes/origin/main'
git -C "$CLEAN" remote -v
```

The full archive includes `.git`, reflogs, checkpoint refs, unreachable objects and current uncommitted/untracked work; only reproducible dependencies/build output are omitted. It is sensitive and must remain owner-only. The release bundle additionally preserves the new release commit. The private certificate backups are outside both worktrees and are not rewritten. **Do not substitute an in-place filter, `--force` freshness override, `git add .`, reset, broad delete, or mirror push.** If filtering fails a safety check, stop rather than bypass it.

Why `--no-fetch`: sensitive-data-removal mode otherwise fetches origin refs. Here origin initially points to the original local checkout; fetching could bring in tool refs or discard prepared local release changes. All advertised GitHub branch/tag refs have already been inventoried, and the publishing clone intentionally contains only main.

**Phase B — separate explicit authorization for the remote rewrite and any resulting Git-triggered Vercel deployment.** Confirm the actual project linkage first; a push to a connected production branch may deploy automatically. Reuse the verified `$CLEAN` path from Phase A, not the original checkout.

```sh
test "$(git -C "$CLEAN" ls-remote --heads --tags origin)" = "$(printf '%s\t%s' 1be068edd2f04751f0c7947a00441f24b4697f4e refs/heads/main)"
git -C "$CLEAN" push --force-with-lease=refs/heads/main:1be068edd2f04751f0c7947a00441f24b4697f4e --set-upstream origin refs/heads/main:refs/heads/main
git -C "$CLEAN" ls-remote origin refs/heads/main
```

The explicit lease fails if GitHub main has advanced; stop and reconcile rather than overwrite newer work. Only `main` is updated. No tags, checkpoint refs, backup refs or other repository are pushed. Commit hashes change from the introduction commit onward (and the new release commit); signatures/PR links can be affected. Branch protection may require an owner-approved temporary exception. Old clones must not merge/push old history back. GitHub cached commit views and historical Vercel deployments can retain copies; request provider cleanup and retire affected deployments after separate authorization. No automatic rollback to an old certificate-bearing deployment.

### Vercel configuration and preserved implementation

| Setting | Required value | Current confirmation |
| --- | --- | --- |
| Project | `jedv` | Existing owner-designated Vercel project; Phase D Git integration status verified |
| Framework | Vite (`vite`) | Pinned in `vercel.json` |
| Root directory | `./` (repository root) | Correct source root; dashboard setting must be confirmed |
| Build | `npm run build` | Pinned; includes verified public-calendar `prebuild` |
| Install | `npm ci` | Set explicitly in Vercel project settings; **not pinned in the current JSON** |
| Output | `dist` | Pinned in `vercel.json` |
| Required environment variables | **None** | No app/build credential/env reads; no GitHub token required |
| Canonical domain | `https://jedv.vercel.app` | Official owner-designated production host; live HTTPS and route responses verified in Phase D |
| Node | Recommend `24.x`; implementation needs ≥22.18 | Native TS stripping is used by the build-time calendar validator; confirm the build runtime |

No `.vercel` link exists, which does **not** prove that Git integration is absent. No dashboard settings, environment values, domain assignments or deploy controls were changed. Configure/confirm the table during the authorized deployment; `npm ci` is a dashboard override unless separately approved as a repository config change. Vercel documents supported Node 24.x and install-command overrides.

The existing public-only GitHub retrieval, 24-hour cache, seven-day dated fallback/unavailable state and bundled snapshot remain unchanged. No VITE variable/token/backend/runtime GitHub request is needed. All approved branding, five-panel route motion, Instrument Sans, 50 technology icons, certificate modal, sanitized WebPs and professional content remain unchanged. Résumé delivery remains as explicitly deferred above.

### Authorized post-deployment verification (not performed yet)

Use a read-only HTTP/browser smoke against the actual approved deployment/domain. Existing regression scripts intentionally reject non-loopback URLs; do not weaken that guard to test production.

1. Load and refresh `/`, `/projects`, `/experience`, `/about`, `/contact`; confirm real 200 HTML, rendered route content, navigation/history and no unexpected console/asset errors.
2. Verify all six security headers on pages and assets, HTTPS/redirect behavior and unchanged CSP. Check each rendered route's canonical/Open Graph URLs against the canonical origin. Non-JavaScript inner-route metadata remains the documented SPA-shell limitation, not a new SSR promise.
3. Open the branded certificate modal via thumbnail/action on desktop/mobile; verify preview, Escape/backdrop/close, focus/scroll behavior and real WebP MIME/signature.
4. GET all 24 literal original URLs and a nonexistent certificate name with redirects disabled. Require 404/403, no original bytes and no SPA-shell 200. Check older deployment URLs separately before declaring public exposure resolved.
5. Verify the contribution chart's date range/snapshot state, month/fixed weekday labels, tooltip/date slider, mobile scroll and profile link; confirm a credential-free request to `github-contributions-api.jogruber.de` with `no-referrer`, and that CSP `connect-src` allows only that origin. A legitimately unavailable state must remain honest, not zeros.
6. Verify JS/CSS/fonts/JEDV/JD/social image/portrait/résumé/12 WebPs return correct content types and signatures with no source maps/env/source-master/private-document delivery. Compare deployed asset hashes/build provenance to the authorized release, accounting for a freshly retrieved public calendar snapshot.

### Actual remaining blockers and deferrals

- **Approval required:** staging/commit/isolated cleanup first; remote force-with-lease push and possible automatic deployment separately. No such operation has occurred.
- **Privacy closure:** originals remain in both public repositories; legacy remediation/access restriction is outside the current write scope and needs its own owner decision. GitHub/provider cached copies and old Vercel deployments also need follow-up.
- **Deployment confirmation:** apply/confirm project/root/install/Node/domain settings and verify the actual authorized deployment; local evidence is not live-host proof.
- **Known, deferred limitations:** résumé inconsistencies are explicitly accepted until the corrected PDF arrives; WebKit remains unverified on this host (`libicu74`). Neither is being silently modified or reported as passing.

**Handover: prepared, awaiting explicit authorization.** The implementation evidence remains valid; no application redesign/refactor/feature or configuration change was made in this preparation.
