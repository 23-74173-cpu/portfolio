# Design and animation audit

> The final targeted-enhancement section below supersedes the earlier inline-stack presentation. Approved branding, routes, single-font typography, five-panel transition and certificate modal are unchanged.

Date: 2026-12-11. Direction: refine an engineering portfolio, not replace it with a new brand or SaaS template.

## Preserved

JEDV mark, original portrait, paper/ink palette, backend/data/analytics positioning, all five routes, six featured project records, education, skills, credentials, résumé and contact destinations. Historical QA was not overwritten. The owner-approved unused JPG scans are preserved privately; public PDFs and optimized previews remain.

**Superseded by the final owner decisions:** the interface now uses one primary family, Instrument Sans 400/500. The earlier Instrument Serif pairing and decorative italic treatment were removed. The five-panel page-switching animation was subsequently restored (without GSAP) rather than left removed. The final-gate section below records the current evidence.

## Before → after → why

| Priority | Before | After / evidence | Why |
| --- | --- | --- | --- |
| Medium — access | ~1 second section reveals and a multi-panel route curtain hid content after navigation. | Immediate content and router links; `RouteNavigation.tsx` handles focus/fragments/history. Browser regression explicitly checks the destination is readable. | Navigation is a frequent task, not a branding intermission. |
| Medium — accessibility | Logo/certificate `aria-label`s did not contain the full visible label; 31 skill labels were tab stops solely for hover decoration. | Native visible link names; decorative skill items removed from Tab order. Axe passes all 15 route/viewport audits in Chromium and Firefox. | Speech-input labels must match visible text; keyboard stops must do something. |
| Medium — readability | Much supporting type was 8–13px, with excessive uppercase annotations and bordered technology tags. | 16px prose, larger secondary text, plain wrapping skill lists and recognizable brand marks only. See `src/styles/portfolio.css`. | Technical descriptions should be readable without zooming; no need to frame every word as a badge. |
| Medium — content | Generic promises, repeated numbered eyebrows, decorative coordinates and duplicate contact pitches. | Factual page headings, visible owner name, location text instead of coordinates, one smaller shared footer. | Establish identity and help readers find work, rather than making unsupported geographic/marketing claims. |
| Low — composition | Large repeated project-art boxes duplicated generic three-node diagrams. | Compact Home project rows; Projects keeps a sensor path/system-focus list with the actual project notes and adds a jump index. | Give more space to the problem and contribution. Lists of security features are not sequential architecture diagrams. |
| Low — decoration | Legacy `base.css` still added infinite grain, eyebrow glow and dark scrollbars underneath the active light theme; header used blur. | Single active token/reset/style set, opaque header, native scrollbars, no grain/glass/glow layer. | These effects contributed neither identity nor information. The final approved wordmark is pure monochrome; the legacy framed-J accent dot does not remain. |
| Medium — load cost | Credential thumbnails requested full-size JPG scans; image dimensions were implicit. | 320px WebP previews with explicit dimensions, lazy decoding/loading; original PDFs/scans preserved. | All 12 previews total 81,716 bytes versus 2,230,234 bytes of JPGs; about 96% less preview payload. |
| Medium — feedback | Clipboard denial launched a mail client; success changed the button width and had an unmanaged timeout. | Stable “Copy email” label, reserved live-status space, explicit failure text and timer/stale-completion cleanup. | Copy failure should not navigate; feedback should be available to assistive technology without moving controls. |

## Page review

- **Home:** owner name is visible before the headline. Backend/data focus and original portrait remain prominent; selected work is a readable list rather than repeated decorative panels. The duplicate closing CTA was removed.
- **Projects:** all six projects and their technical descriptions remain. A jump index reaches each fragment. LayRate is marked completed with the confirmed Raspberry Pi 5, one sensor slot/manual logging distinction, local Pi/Arduino stack and forecasting capabilities; HILOM is marked completed and private. No adoption or commercial outcomes are implied. HILOM's schema/encryption/audit work and CHS SC · UIM's access/approval workflows remain intact.
- **Experience:** contributions are full-width readable rows on mobile; skills are grouped text with restrained official technology marks, not proficiency percentages or focusable badges.
- **About:** clearer identity and education hierarchy; all 12 certificates remain linked. The three ITS labels now match the supplied **IT Specialist** certificates, not “Microsoft IT Specialist.” [Certiport's official overview](https://certiport.pearsonvue.com/Certifications/ITSpecialist/Certification/Overview) identifies it as Pearson IT Specialist and lists Microsoft separately. Credential validity was not queried through individual verification codes.
- **Contact:** email, copy action, phone, GitHub, LinkedIn and résumé remain. No fake form or unimplemented submission success state was introduced.

`public/llms.txt` no longer repeats unsupported client/shipping/pilot claims, reflects the confirmed completed project statuses, and uses real route/fragment links. Other existing project names and the Japan opportunity preference remain. `public/sitemap.xml` lists the five actual routes on the owner-confirmed domain. The conflicting résumé is preserved for owner correction, not silently edited.

## Animation decisions

| Surface / driver | Verdict | Reason and lifecycle result |
| --- | --- | --- |
| Five-panel route curtain | Restored, without GSAP | Owner required the recognizable page-switching animation. `RouteTransition.tsx` uses the native View Transitions API with a five-panel CSS curtain fallback: 420ms panels, 24ms stagger, 540ms safety reset. Reduced-motion users get a short static/fade path. Navigation still commits immediately; no artificial loading delay, queued target or orphaned overlay remains. |
| GSAP ScrollTrigger rise/clip/scale/stagger | Removed | Repeated decoration hid readable content and could be encountered while tabbing/fast scrolling. Removed data attributes and hooks together. |
| Lenis wheel/anchor interpolation | Removed | No pinned narrative or explanatory scroll interaction to justify overriding native scrolling. Removed ticker, global instance and cast-based cleanup. |
| JS scroll-progress indicator | Removed | Nonessential scroll listener/resize work on short document pages. |
| CSS animated grain / icon glow / hover scale | Removed | Persistent decoration and paint/filter work without meaningful feedback. Dead WebGL/cursor/counter components were also removed, not represented as live baseline costs. |
| Color/border feedback | Kept, 150ms `ease` | Indicates hover/press affordance; explicit properties, no layout animation and no timer-dependent unmount. Pointer-only icon color is optional decoration; labels carry meaning. |
| Primary button press | Kept, 150ms custom ease-out, scale .98, centered origin | Small direct pointer feedback only. Enabled under fine-pointer/hover **and** no-reduced-motion media conditions; not a keyboard navigation delay. |
| Mobile disclosure | Instant | Native button semantics, `aria-expanded`, ordinary Tab order, Escape/focus return. It is not an application menu or modal and does not trap focus. |
| History/hash/focus | Instant | Route and fragment navigation never waits for an animation; malformed fragments cannot become selectors. URL-qualified scroll keys avoid native fragment collisions. |

Reduced motion defaults to static content and removes spatial press feedback. Color feedback remains; there is no global `0.01ms` animation hack, persistent loop or hidden-until-JS content.

## Screenshots and measured comparison

Full-page captures: `qa/audit/before/{home,projects,experience,about,contact}-{desktop,mobile}.png`; final captures: `qa/audit/after/{page}-{desktop,tablet,mobile}.png`. All five pages were visually reviewed at each final size. Final captures wait for lazy credential images to decode; historical baseline captures used the original runner's lazy-image behavior.

At 1440px, Home height fell from **5,185px to 3,052px** and Contact from **2,063px to 1,542px**, without removing project records or contact functions. These are layout measurements, not user-performance claims.

## Release-final owner decisions

The confirmed production domain and LayRate/HILOM completion statuses are applied to metadata and portfolio content. **Final policy:** all 24 certificate originals (12 PDFs + 12 JPG scans) are private and excluded from the production output; 12 sanitized WebP previews are published through an in-page modal. The originals remain in public GitHub history because no rewrite was authorized. See `QA_REPORT.md` for the cleanup plan.

## Remaining validation

WCAG 2.2 AA automated checks, minimum target geometry, 320px reflow, 200% text resizing, keyboard interactions, and both motion preferences pass locally. This is not a claim of complete WCAG conformance. Real screen-reader sessions, physical touch devices, Safari/WebKit (missing system dependency) and field performance remain unverified. The untagged certificate PDFs are private; the published WebP previews carry app-supplied alt text, but document-level accessibility is still not claimed.

## Final pre-push release gate (2026-12-11, this run)

This section is new evidence from a full re-verification of the working tree, not a restatement of the earlier audit. Commands, counts and logs are in `qa/release-gate/`.

### Typography

- **Final family:** `Instrument Sans`, weights 400 and 500 only. Token: `--font-primary: 'Instrument Sans', Arial, sans-serif`; body `1rem / 1.6`; headings `1.08` line height; labels `0.08em` tracking; headings `-0.055em`.
- Browser-computed styles on 25 route/viewport samples returned `"Instrument Sans", Arial, sans-serif` for `body`, `h1`, paragraphs, links, buttons and section labels. The font face reports `loaded`, so there is no silent Arial fallback.
- No `font-style: italic` declaration, serif pairing, decorative italic heading or random italic word remains in `src/` or `index.html`.
- Removed the two genuinely unused font packages, `@fontsource/instrument-serif` and `@fontsource/jetbrains-mono`, from `package.json`/`package-lock.json`. Only two WOFF2 faces (34,092 bytes) are fetched; the two WOFF fallbacks (42,892 bytes) are emitted but not requested by modern browsers.

### Restored page-switching animation

- `src/components/layout/RouteTransition.tsx` restores the recognizable five-panel curtain using `document.startViewTransition` when available and a CSS panel sweep when it is not. The header stays mounted, so the logo entrance does not replay.
- Timing: 420ms panels, 24ms stagger, 540ms reset guard, `cubic-bezier(.77, 0, .175, 1)`; route content 360ms in / 420ms out; reduced motion uses a 170ms fade and hides the curtain.
- Verified through real clicks, keyboard, rapid repeated navigation, browser back/forward and the CSS fallback. The destination heading is readable during the transition, focus lands on it, and no white flash, blank screen, stuck overlay, scroll jump or history failure was observed.
- The historical GSAP timeline was not reintroduced. The same recognizable panel curtain is now platform-native plus CSS, with no animation library.

### Additional motion

- Hero entrance: 320–420ms staggered groups (55/100/145/190ms delays).
- Logo: 480ms first-entry opacity/translate reveal; 180ms pointer-only hover; static under reduced motion.
- Active navigation indicator: 200ms underline scale; nav indicator participates in the route transition for 280ms.
- Project previews: 200ms arrow translation and underline on hover; no card scaling or parallax.
- Buttons: 120ms color transition; 180ms press scale `.98`; disabled under reduced motion.
- Mobile menu: 180ms disclosure entrance; no modal focus trap; Escape returns focus.
- Certificate cards: 200ms image hover scale and 120ms press scale (`.985`), pointer-only; the card title underlines on hover.
- Clipboard confirmation: stable label, reserved live region, 2s reset, stale-attempt cancellation.
- No infinite animations, scroll hijacking, artificial delays or new animation dependency were found.

### Technology stack and certificate modal (final correction pass)

- **Stack:** seven groups and 50 verified technologies/methods, each with a monochrome icon. Brand marks are used where available; Power BI, Tableau, SQL, REST APIs, authentication, data modeling, encryption, networking and forecasting use restrained semantic glyphs. Java uses `FaJava` rather than the Linux mark; Figma uses an inline SVG. Icons share a 15px optical size, baseline and muted ink, with 0.5rem gaps and wrapping at narrow widths. Desktop and 390px captures show no duplicates, overlaps, clipped labels or horizontal overflow.
- **Modal:** native `<dialog>`, 1020px maximum width on desktop and 96vw on mobile, dark charcoal (`#141513`) panel, white JEDV wordmark, low-opacity geometric line accent, 44px close button, title/issuer row and a large centered preview in a thin-bordered charcoal figure. Instrument Sans is inherited; all colors are tokenized. The preview is a 1280px WebP with signatures, the CCNA/Apply AI instructor name and ITS verification codes painted out.
- **Modal motion:** 220ms opacity + 10px/0.99 transform with `@starting-style`/`allow-discrete`, and a 220ms backdrop fade from 0 to 72% black. Reduced motion uses a 1ms transition and no transform. The panel is centered with `margin:auto`; no layout width/height animation, parallax or decorative loop.
- **Modal interaction:** thumbnail or “View certificate” opens; Escape, backdrop click and close dismiss; focus is trapped and restored; scroll locks/restores; route change closes the dialog. Firefox required an explicit Tab cycle; both browsers pass the same checks.
- **Evidence:** `qa/release-gate/final/technology-stack-{desktop,mobile}.png` and `certificate-modal-{desktop,mobile}.png`. The mobile stack evidence temporarily hides the sticky header/skip link for the element capture; the app itself is unchanged.

### Branding and favicon

- The approved wordmark is published as `public/logo-white.png` and `public/logo-black.png`: 1290×278, pure `#fff`/`#000`, true transparency, same alpha geometry in both tones. The silhouette test measures **>99.5% overlap** with the supplied source, so the approved letterforms were not redrawn.
- Visual inspection at large size confirms the continuous upper J–E–D stroke, separate lower E and D strokes, and a distinct V. No blue accent, gradient, shadow, outline or joined lower E/D stroke is present.
- The wordmark is used in the desktop/mobile header, mobile menu, footer, homepage hero card, route curtain and social preview.
- The favicon is the separate JD monogram, not the wordmark: `favicon.png`, `favicon.ico` (16/32/48/64/128/256), `favicon-16x16.png`, `favicon-32x32.png`, `favicon-48x48.png`, and `apple-touch-icon.png` (180×180). The JD artwork is white on an opaque black tile, centered at every size, so it remains visible in light and dark browser chrome.

### Responsive visual review

- All five routes were captured and reviewed at **1920×1080, 1440×1000, 768×1024, 390×844 and 375×812** (25 route/viewport samples) plus the mobile menu and desktop footer.
- **Zero horizontal overflow** in every sample; no clipped headings, broken grids or inconsistent header heights.
- The layout remains editorial and project-led: no generic dashboard cards, repeated badge rows, gradient headlines, decorative italics or invented statistics were observed.
- Contact sheets: `qa/release-gate/visual/routes-{desktop,tablet,mobile}.png`; footer and menu: `qa/release-gate/visual/{footer-desktop,mobile-menu}.png`; logo on contrasting backgrounds: `qa/release-gate/visual/logo-{black,white}.png`.

### Remaining visual issues

None found that block release. The final stack and modal captures were reviewed at 1440×1000 and 390×844; the modal shows the complete certificate, title, issuer and close control without clipping. The résumé PDF conflict is a document-content issue, not a site design issue. Safari/WebKit rendering remains unverified because the host lacks `libicu74`.

## Targeted design enhancements (2026-12-11)

| Before | After | Why |
| --- | --- | --- |
| Crowded 16px inline skills | Seven editorial category groups with a responsive icon-and-label grid; 34px desktop / 28px mobile icons, 14.5px labels | All 50 skills remain, with clearer recognition and spacing; no pill/card backgrounds or extra item borders |
| Power BI/Tableau generic chart glyphs | Local Power BI product silhouette and installed Ionicons Tableau mark | The read-only older portfolio had no appropriate assets; recognizable marks need no new icon package or external request |
| One stroke width applied to every SVG | 1.6 stroke only on Lucide concept icons; filled marks retain their own geometry | Preserves PHP/Next.js/CSS and other brand cutouts rather than filling them in |
| No activity section | Custom dated public GitHub heatmap after the stack | Real contribution history, restrained olive/charcoal intensity, month/week labels and a profile link; not a stats/trophy widget |
| Mobile heatmaps often shrink labels/cells | Full-sized cells in a local scroll region, fixed weekday labels, recent dates visible first | Chart remains readable at 320px without horizontal page overflow |
| Hover-only values | Persistent date/count inspector, native keyboard slider, Escape-dismissable hoverable tooltip and semantic daily-data disclosure | No hundreds of tab stops; data is not communicated by color alone |

The chart entrance is once per mount when it enters the viewport: existing `--motion-page` (360ms), `--ease-out` and 8px distance, at container level only. Keyboard/date values do not animate; reduced motion is static. Stack hover feedback is a restrained 2px icon lift under fine-pointer/no-reduced-motion media queries, with monochrome color retained. Instrument Sans remains the sole interface font; no decorative italic text, gradients, new marks or animation dependency.

LayRate's role is now **Project Lead & Web Application Developer**. Its individual contribution and overall system capabilities are visually separate. The system retains all verified hardware/monitoring/forecasting facts and Completed status.

Fresh desktop/mobile chart and stack captures were reviewed in **both Chromium and Firefox**: `qa/release-gate/enhancements/verified/{chromium,firefox}/screenshots/`. No clipping, awkward label overflow or broken alignment found. Both engines pass **142/142** checks, including focused chart accessibility/reduced-motion/responsive geometry and all 50 icon sizes. WebKit remains unverified (`libicu74`), and real assistive-technology/physical-device testing is still not claimed.
