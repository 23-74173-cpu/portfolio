# Security audit

> **Latest targeted update:** public-only build-time GitHub activity introduces no credentials, runtime external requests, new dependency or CSP relaxation. Fresh enhancements: 20/20 unit/artifact tests and 142/142 in each tested browser. See the final section; older audit evidence remains historical.

Date: 2026-12-11. Baseline: `1be068e`; findings below include the uncommitted remediation. Scope: repository source/configuration, local Git history, public assets, production build, loopback browser tests and one read-only HTTPS availability probe of the canonical origin. No deployment, credential use or write to any remote was performed.

## Outcome and boundaries

No exploitable application vulnerability was confirmed in this static portfolio. This is a source/local hardening review, not a penetration-test certification or a guarantee that a live deployment is secure.

`src/App.tsx` defines five public routes and a not-found view. Pages render trusted `src/data/portfolio.ts` data through React. There are no API handlers, accounts, sessions, databases, payments, file uploads, or AI inference. Project descriptions of these features are **not implementations in this repository**. Contact uses `mailto:`, `tel:`, static links and the Clipboard API; it does not submit a form.

## The 14 requested scenarios

PASS means the stated, bounded check passed. NOT APPLICABLE means the relevant capability does not exist, not that a hypothetical future implementation would be safe.

| # | Scenario | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Unauthorized administrative routes | NOT APPLICABLE | `src/App.tsx`: no administrative routes or privileged actions. A not-found page is not an authorization mechanism. |
| 2 | IDOR / broken object authorization | NOT APPLICABLE | Project IDs are public document fragments; no per-user objects, requests or object API. |
| 3 | Keys in browser bundles | PASS | No application `import.meta.env` reads, API clients or credential assignments. Built-artifact tests and redacted secret scan found no recognized credentials. |
| 4 | Client-side price manipulation | NOT APPLICABLE | No prices, cart, checkout or order API. |
| 5 | Negative quantities / invalid numbers | NOT APPLICABLE | No numeric inputs or transactional calculations. |
| 6 | Payment verification bypass | NOT APPLICABLE | No payment provider or verification flow. |
| 7 | Redemption / replay attacks | NOT APPLICABLE | No redemption endpoint, tokens or state-changing transactions. |
| 8 | Registration privilege escalation | NOT APPLICABLE | No registration or roles in this app. |
| 9 | Authentication brute force | NOT APPLICABLE | No login or credential-verification endpoint. |
| 10 | AI prompt injection | NOT APPLICABLE | AI is mentioned in project copy only; no model, agent, prompt execution or retrieved-content pipeline. |
| 11 | Cross-site scripting | PASS | No application HTML injection/eval sinks; URL input is not rendered as markup. `RouteNavigation.tsx` uses `getElementById`, not fragment-to-selector construction. Local browser tests confirm URL payload handling and CSP rejection of inline scripts/handlers. This is not proof against every possible XSS gadget. |
| 12 | Unsafe uploads | NOT APPLICABLE | PDFs and pictures are repository-owned static downloads, not upload endpoints. |
| 13 | Committed environment files / secrets | PASS | All six locally available refs/reflog commits scanned: 132 unique history blobs; no sensitive paths or known-pattern matches. Worktree/build also checked. `.gitignore` excludes `.env` and `.env.*` except `.env.example`. Binary/large-file and detector limitations apply. |
| 14 | SQL injection | NOT APPLICABLE | No database client, SQL execution or server query path. “SQL” in the skills list does not create an injection surface. |

## Findings and remediation

| Priority | Finding / evidence | Implemented change / result |
| --- | --- | --- |
| Low — hardening | No versioned deployment headers or inner-route rewrites at baseline. This did **not** establish that the live host lacked them. | Added `vercel.json`: restrictive CSP, `nosniff`, frame denial, no-referrer, capability restrictions, HSTS, and four explicit inner-route rewrites. `vite.config.ts` shares the header policy with production preview. Local response and CSP execution tests pass. **Live enforcement remains UNVERIFIED.** |
| Medium — test reliability | Baseline `scripts/qa.mjs:76` requested a nonexistent portrait URL and accepted Vite's 200 HTML fallback. | Correct path, image MIME and nontrivial body checks. At that gate, all 12 credential PDFs also had MIME/magic-byte checks and optimized previews had image MIME/size checks. In the final correction pass the PDFs were withdrawn, so the suite now checks WebP previews and requires 404 for every original path. No original assertion was removed. |
| Low — audit-tool reliability | Final review found blob-content deduplication could skip a historical `.env` filename if the same content was seen under a public path first. No such file exists in this portfolio's reviewed history. | Check every history path independently of deduplicated content. A disposable, hook-disabled Git fixture reproduces the false negative and protects the fix; portfolio history is unchanged. |
| Low — robustness | The old scroll integration converted anchors to CSS selectors and used cast-based library plumbing. Its removal was not a claim of exploitable XSS. | Removed Lenis/GSAP plumbing. Fragment decoding tolerates malformed input and looks up an ID directly. Route/hash/history regression tests pass. |
| Low — privacy/intent review | Public résumé includes contact information; certificates include legal name, dates, signatures and ITS verification codes. | Final policy: **all** certificate originals (12 PDFs + 12 JPG scans) are private; only 12 sanitized 1280px WebP previews are public. Signatures, the CCNA/Apply AI instructor name and ITS verification codes are painted out, and metadata is stripped. The originals remain in public GitHub history; no credential values are printed in reports. |

### Deployment policy

The CSP allows only same-origin scripts, styles, images and fonts; it denies connections, forms, objects, base overrides and framing. It contains no `unsafe-inline` or `unsafe-eval`. Technology colors moved from inline styles into CSS data-attribute rules. There are no remote font, analytics or third-party script requests required by the app.

`noreferrer` already protected existing new-tab links; adding explicit `noopener` makes the policy clear, not a claim that the old links were exploitable. All new-tab links pass the regression check.

Production source maps are explicitly disabled and absent from `dist/`. Vite development intentionally does not use the production CSP because HMR needs different permissions. Do not expose the development/preview servers as production hosting.

## OWASP Top 10:2025 mapping

| Category | Assessment |
| --- | --- |
| A01 Broken Access Control | No protected application resources; hosting/provider account access is UNVERIFIED. |
| A02 Security Misconfiguration | Repository policy implemented and locally tested; HTTPS, redirects and host overrides UNVERIFIED. |
| A03 Software Supply Chain Failures | `npm audit`: zero known advisories, before and after. Lockfile integrity and registry origins checked. This does not establish that every dependency is trustworthy. |
| A04 Cryptographic Failures | No application cryptography or secret storage. Live TLS UNVERIFIED; project copy about AES is outside this app's execution scope. |
| A05 Injection | React text rendering, no application HTML/eval sink, bounded URL/CSP regressions pass; SQL is inapplicable. |
| A06 Insecure Design | No confidential client-side workflows or transactional trust decisions; public-document privacy remains an owner decision. |
| A07 Authentication Failures | No authentication implementation. Provider/admin accounts are outside repository visibility. |
| A08 Software or Data Integrity Failures | Lockfile with integrity hashes; no dynamic remote code/content ingestion. CI/release permissions and compromise resistance UNVERIFIED. |
| A09 Security Logging and Alerting Failures | No server transaction/audit events to log. Host access logs/alerts UNVERIFIED; no tracking service added. |
| A10 Mishandling of Exceptional Conditions | Clipboard denial is announced without navigation; stale copy completions/timers are cleaned up; malformed fragments and unknown routes are handled. Browser suites report no unexpected runtime/console errors. |

## Dependency, history and asset evidence

- `npm audit --json`: **0 known vulnerabilities** in both baseline and final dependency graphs. No `npm audit fix --force` or unrelated upgrades.
- Removed four runtime packages (`@gsap/react`, `gsap`, `lenis`, `three`) and `@types/three`. Added pinned **dev-only** `@axe-core/playwright@4.14.1` and its `axe-core` dependency for repeatable accessibility checks. The final gate also removed two unused font packages (`@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`). Installs/removals used `--ignore-scripts`.
- All resolved lockfile packages use `https://registry.npmjs.org/` and have integrity hashes. The lockfile contains an optional `fsevents` install-script marker; lifecycle-script execution was disabled during this work. Registry auditing does not detect all malicious packages.
- `npm run audit:secrets` scans locally reachable/reflog Git history, current tracked/untracked files and `dist/`, emitting paths/rule names only. It skips binary and >1 MB contents. It does not cover remote-only/dangling objects, arbitrary secret formats, screenshots via OCR, deleted remote copies or provider dashboards. No gitleaks/trufflehog claim is made. If a real credential is later discovered, revoke/rotate it; deleting the file is insufficient.
- No environment files currently exist at the project root. `VITE_*` is public build input, never secret storage; no app code reads it. Git ignore rules do not prevent Vite from bundling a deliberately referenced value.
- All 24 certificate originals (12 PDFs + 12 JPGs) were copied to owner-only storage (`~/.local/share/jedvportfolio-private/`, directories `700`, files `600`), verified by SHA-256 against `HEAD`, and removed from `public/`. No private copy is inside the repository. The other original public media are unchanged. All 13 PDFs (12 removed certificate PDFs + the résumé) were inspected with `pdfinfo`, text extraction and active-content marker checks; no JavaScript, Launch or embedded-file markers observed. The three ITS `OpenAction` objects are page-view destination arrays, not executable actions.
- Raster metadata inspection found no EXIF/GPS. Local OCR of all 12 certificate scans found no email/phone/street-address terms. The published WebP previews are re-encoded without EXIF/ICC payloads and have hard-coded redactions over handwritten signatures, the CCNA/Apply AI private instructor name and the three ITS verification codes. OCR and marker scans are bounded checks, not complete document sanitization. The 12 private credential PDFs are untagged; the résumé is tagged, and the private originals retain author/producer/date metadata.

## Owner decisions and deployment follow-up

1. **Production origin:** `https://jedv.vercel.app` is the official owner-designated domain (Phase D). The sitemap, robots reference, initial canonical, Open Graph URL/image and route-specific client metadata use this origin.
2. **Preview hosting remains unverified.** In an authorized Vercel preview, verify TLS/redirects, the six headers, route refreshes, missing-asset 404s, WebP MIME types/caching and that certificate `.pdf`/`.jpg` paths are absent. The local preview now returns 404 for those originals. The repository contains no `.vercel` project link and the Vercel CLI identity check could not complete. Publish only `dist/`.
   Vercel documents long-lived immutable caching for hashed build assets and no default cache for files in `public/`; no custom cache header was added for mutable, unversioned PDFs or public assets. See [Vercel Cache-Control guidance](https://vercel.com/docs/caching/cache-control-headers). Actual response headers still require preview verification.
3. **Public GitHub history contains all originals.** The configured `origin` is `https://github.com/23-74173-cpu/portfolio.git`; GitHub's API confirmed the repository is public, remote `main` points at `1be068e`, and commit `47d9694` contains all 12 JPG **and** all 12 PDF paths. The uncommitted local removals do not alter GitHub. No history rewrite or push was performed. A normal deletion commit would remove them from the branch tip but not prior commits; removing historical copies would require separately authorized history rewriting. The owner-only cleanup plan is in `QA_REPORT.md`.
4. Only sanitized WebP previews remain public. They contain the legal name and dates, but signatures, the CCNA/Apply AI private instructor name and the three ITS verification codes are painted out, and metadata is stripped. The private originals retain signatures, codes and metadata and are not linked or served. Earlier local OCR found no email, phone-like or street-address text in the scans.
5. The résumé PDF remains unedited because no editable source is available. It still conflicts with the confirmed Raspberry Pi 5/completed LayRate and completed HILOM statuses and uses Microsoft branding for the IT Specialist credentials. Request editable source or separate explicit PDF-editing approval.

References: [OWASP 2025](https://owasp.org/Top10/2025/), [Vercel configuration](https://vercel.com/docs/project-configuration), `scripts/security.test.mjs`, `scripts/security-secrets.mjs`, `qa/release-gate/logs/regressions-chromium.json`, and `qa/release-gate/logs/regressions-firefox.json`.

## Final pre-push release gate (2026-12-11, this run)

Applied only after the branding, restored page transition and motion changes were complete. Fresh commands and logs are in `qa/release-gate/`.

### Revalidation of the 14 scenarios

| # | Scenario | Final status | Basis |
| --- | --- | --- | --- |
| 1 | Unauthorized administrative access | NOT APPLICABLE | No privileged routes, accounts or actions exist. |
| 2 | IDOR | NOT APPLICABLE | Project fragments are public document anchors; no user-owned objects or API. |
| 3 | Keys/credentials in browser assets | PASS | Built-artifact and redacted history scans: 0 matches, 0 sensitive paths. No `import.meta.env` or API client. |
| 4 | Client-side price manipulation | NOT APPLICABLE | No prices, cart, checkout or order state. |
| 5 | Negative quantity manipulation | NOT APPLICABLE | No quantity inputs or calculations. |
| 6 | Fake payment confirmation | NOT APPLICABLE | No payment flow. |
| 7 | Coupon/reward replay | NOT APPLICABLE | No redemption state or endpoint. |
| 8 | Registration privilege escalation | NOT APPLICABLE | No registration, roles or accounts. |
| 9 | Login brute force | NOT APPLICABLE | No login or credential verification. |
| 10 | AI prompt injection | NOT APPLICABLE | AI is project copy only; no model, agent, prompt or retrieval path. |
| 11 | Cross-site scripting | PASS | React text rendering; no HTML/eval sink; fragment decoding uses `getElementById`; crafted URL input is not parsed as markup; CSP rejects inline scripts/handlers in a live browser probe. |
| 12 | Unsafe file uploads | NOT APPLICABLE | No upload endpoint; PDFs/images are repository-owned static files. |
| 13 | Committed env files/secrets | PASS (bounded) | 6 local commits/reflog, 132 unique blobs, 234 text scans; no sensitive path or known-pattern match. Binary/large files and remote-only objects are out of scope. |
| 14 | SQL injection | NOT APPLICABLE | No database client or server query path. |

### Hardening recheck

- CSP is still same-origin only (`default-src 'none'`, no `unsafe-inline`, `unsafe-eval`, remote origins or `connect-src`). The new images/CSS/fonts are first-party and introduce no CSP violation; a deliberate inline-script/handler probe is blocked and reports zero normal-page console errors.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restrictions and HSTS are present in `vercel.json` and in local production-preview responses.
- Production source maps remain disabled and absent from `dist/`. `dist/` has **35 files / 1,759,793 bytes**: no `.env`, `.map`, certificate JPG/PDF, QA, script or internal-report artifacts. The only PDF is the approved résumé, and `dist/certs/` contains exactly 12 sanitized WebP previews.
- New-tab links retain `rel="noopener noreferrer"`; there is no unsafe HTML rendering or DOM injection sink.
- `npm audit --json`: **0** advisories. The dependency tree is clean and single-version.
- `git diff --check`: clean; no conflict markers or accidental staged content.

### Privacy recheck

- All 24 certificate originals (12 PDFs + 12 JPGs) are **not** in the working tree, production build or HTTP output: `/certs/*.pdf` and `/certs/*.jpg` return **404** from the production preview, including nonexistent names, rather than the SPA shell. They remain byte-for-byte in owner-only storage (`~/.local/share/jedvportfolio-private/`, `700`/`600`, 24 files, SHA-256 matched to `HEAD`).
- The public certificate surface is 12 sanitized 1280px WebP previews (596,230 bytes total) with the redactions and metadata handling described above. The résumé PDF remains public as approved. No credential values are printed here.
- **Historical exposure is real:** `git cat-file -e HEAD:public/certs/its-data-analytics.jpg` and the corresponding PDF both succeed, and commit `47d9694` introduced all 24 paths. A normal deletion commit does not remove them from prior commits. Purging history requires separate owner authorization; none was given.
- **Historical probe:** the prior configured production host returned 503 during the earlier audit. Phase D separately verified the official `https://jedv.vercel.app` host and its certificate-path responses.

### Residual security/privacy decisions

1. Authorize or decline a Git-history rewrite for all 24 historical certificate originals (12 PDFs + 12 JPGs) before pushing to the public remote. The full backup/rewrite/verify/force-push plan is in `QA_REPORT.md`; it was not executed.
2. Correct the résumé source/PDF (Raspberry Pi 4, HILOM development status, Microsoft branding) or explicitly accept the inconsistency. Only the résumé PDF is still published.
3. Verify live Vercel headers, route rewrites, WebP MIME/caching and certificate-original 404 behavior in an authorized preview; local preview is not proof of host behavior. The live site returned 503 during this audit.
4. WebKit/Safari remains unverified because `libicu74` is unavailable; do not report it as passing.

### Final correction-pass evidence

- Fresh build: JS **353.63 kB / 118.51 kB gzip**, CSS **32.64 kB / 6.88 kB gzip**. `dist/` = **35 files / 1,759,793 bytes**.
- `npm test` **13/13**; original QA **98/98**; Chromium regressions **137/137**; Firefox regressions **137/137**; axe A/AA zero violations on all 15 route/viewport combinations in each browser, plus **zero violations** on the open certificate modal at 1440×1000 and 390×844 in both browsers.
- `npm audit`: **0** vulnerabilities. Secret scan: 6 commits, 132 blobs, 234 text scans, 0 matches, 0 sensitive paths. `git diff --check`: clean.
- Certificate modal security: native `<dialog>`; explicit focus trap (Firefox leak closed), focus restore, scroll lock/restore, Escape/backdrop/close, route-change cleanup, reduced-motion path, no download/print/open-PDF action and no new dependency.
- No original certificate document is published or linked; local `.pdf`/`.jpg`/`.png` certificate probes return 404. No hidden-download or right-click/obfuscation technique is used.
- No staging, commit, push, deployment or history rewrite was performed.

**Verdict: CONDITIONAL GO — OWNER AUTHORIZATION REQUIRED.** The tree and deployable artifact satisfy the requested privacy controls; the existing public Git history (24 originals) and unverified live/WebKit behavior keep this from being an unconditional release.

## Targeted enhancement security recheck (2026-12-11)

- **GitHub boundary:** Node fetches only the fixed anonymous `github.com/users/23-74173-cpu/contributions` endpoint at build time, without an Authorization header, cookies or environment credentials. Redirects are rejected and retrieval is timed out. Only allowlisted dates/counts/intensity and source timestamps are emitted; source HTML is never rendered. Repository names, private activity details, tokens and raw HTML are not stored in the public snapshot.
- **Caching/failure:** 24-hour reuse, at most seven-day dated fallback after retrieval failure, otherwise an explicit unavailable state. The parser checks complete date coverage and agreement with GitHub's displayed total. No manufactured zero days or statistics. The static deployment changes only after rebuild/deployment; no CI/deployment permission or secret was added.
- **Browser boundary:** contribution data is imported locally. Browser tests recorded no off-origin request on Experience. `vercel.json` and CSP are byte-for-byte unchanged, including `connect-src 'none'`, no inline scripts/styles or remote icon allowance. Power BI is local inline SVG; Tableau comes from the existing icon dependency. No package dependency or lockfile change in this task.
- **Privacy preservation:** public and built certificate directories still contain only 12 sanitized WebPs. The original certificate PDFs/JPGs were not copied back. The résumé, certificate previews and existing branding match the starting SHA-256 inventory. The only production PDF is the unchanged résumé.
- **Fresh evidence:** 20/20 unit/render/artifact tests; original QA 98/98; Chromium 142/142; Firefox 142/142; axe zero violations on all five routes × three viewports in both engines and the focused chart sizes; dependency audit zero advisories; bounded secret scan no matches/sensitive paths; Git whitespace validation clean. Reports: `qa/release-gate/enhancements/verified/`.
- **Unresolved, unchanged:** all 24 certificate originals remain in existing public Git history. No rewrite/force-push was authorized or performed. Résumé inconsistencies remain. A fresh WebKit launch still fails on `libicu74`; no system changes. No Vercel deployment/live-host verification was performed in this task; earlier 503 probes are not current evidence.

**Verdict remains CONDITIONAL GO**, with owner authorization required for history remediation and the existing résumé/live-host/WebKit limitations.

## Git release preparation — new exposure findings

No application/configuration or private-backup content was changed, and no stage/commit/rewrite/push/deployment was performed. The preceding implementation checks remain applicable; the full audit was not repeated.

- All **24 originals / 5,748,039 bytes** were freshly SHA-256-matched against Git. Owner-only PDF/JPG directories remain outside the repository, `700` directories / `600` files.
- The complete local reference inspection found the five original-bearing commits already documented, main/origin-main/origin-HEAD, associated reflogs, a **non-commit codex checkpoint tree retaining 12 PDFs and older WebPs**, and six unreachable tree objects with original blobs. The owner-only inventory lists exact refs, paths and object IDs. The checkpoint and original checkout are not to be destroyed implicitly.
- **Separate public exposure confirmed:** `23-74173-cpu/JEDV_portfolio`, the read-only reference checkout's remote, is public and currently contains the exact same 24 document blob IDs at its default-branch tip. A rewrite of `23-74173-cpu/portfolio` alone will not close this exposure. Legacy repository remediation/access restriction needs separate owner authorization. Public metadata for the current release repository reports no PRs/forks, but that does not cover independent copies or GitHub caches.
- The prepared release allowlist has **138 paths**: 74 additions/updates, 46 already-approved deletions (including the 24 originals), and 18 index-only QA removals. `git rm --cached` is proposed for those 18 legacy QA paths, preserving every local artifact; all 357 untracked QA additions and planning/build/dependency/private files remain excluded. Nothing is staged.
- The recommended workflow creates an owner-only full checkout/`.git` archive, commits only the allowlist after approval, then uses a fresh `--no-local --single-branch --no-tags` publishing clone with `git-filter-repo --sensitive-data-removal --no-fetch` and the exact 24-path manifest. It verifies identical release-tree hash and absence of all 24 blob IDs. No in-place rewriting or automatic reflog expiry in the original checkout.
- A later, separately authorized push updates only main with an explicit `--force-with-lease=refs/heads/main:1be068edd2f04751f0c7947a00441f24b4697f4e`, never `--all`/`--mirror`. A connected Vercel production branch may auto-deploy on that push, so deployment implications must be included in the authorization. Provider caches and old deployment URLs require separate follow-up.
- Vercel requires no application environment variables or GitHub token; the existing public-calendar/cache/fallback implementation is unchanged. The repo pins Vite/build/dist/security policy, but project/root/install `npm ci`/Node/domain dashboard settings are not remotely confirmed. Keep the résumé unchanged as explicitly deferred by the owner.

Exact inventory, gated commands, risks and post-deployment verification are in `QA_REPORT.md`, section **Final Git and Vercel release preparation**. **Status: prepared, awaiting authorization; public-certificate exposure is not resolved.**

## Live contribution calendar refresh (2026-12-11)

The Experience page now fetches public contribution JSON at runtime from `https://github-contributions-api.jogruber.de/v4/23-74173-cpu?y=last`, in parallel with the existing validated build-time snapshot fallback.

- **CSP change:** only `connect-src` was relaxed, from `'none'` to `https://github-contributions-api.jogruber.de`. Every other directive is unchanged (`default-src 'none'`, same-origin script/style, etc.). No other security header was altered.
- **Request properties:** credential-free (`credentials: 'omit'`), `method: 'GET'`, `Accept: application/json`, `referrerPolicy: 'no-referrer'`, 10-second abort timeout, and cancellation via `AbortController`. Duplicate in-flight requests are deduplicated; successful responses are cached in memory for one hour.
- **Validation:** the JSON is checked before rendering — each entry must have a valid `YYYY-MM-DD` date, a non-negative safe-integer count, an intensity level 0–4 consistent with the count, and contiguous dates. Calendar padding outside the target window is trimmed; missing dates, invalid counts, or invalid levels reject the response. The existing build-time snapshot is shown on any failure, with its last successful update date displayed.
- **Third-party dependency & metadata disclosure:** the browser contacts `github-contributions-api.jogruber.de` directly. As with any third-party JSON API, the visitor's IP address and request timing are exposed to that service operator. Availability depends on that service; the snapshot fallback covers outages. Only public GitHub activity data (dates, counts, intensity) is retrieved — no tokens, cookies, repository names, or private activity.
- **No new infrastructure:** no GitHub Actions, Deploy Hooks, scheduled rebuilds, serverless functions, API tokens, environment variables, or additional dependencies were introduced. The build-time snapshot (`scripts/github-activity.mjs`, `src/data/github-activity.json`) remains as the offline fallback.
