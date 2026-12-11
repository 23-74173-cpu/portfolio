# Original Portfolio Asset Migration Report

Audit date: 2026-12-11

Source: `/home/joed/portfolio`

Destination: `/home/joed/portfolio_V1`

The original project was inspected across `public/`, `src/`, `src/components/`, stylesheets, package metadata, and `sandbox/backgrounds/`. It contains 75 tracked/unignored project files and has no `src/assets/` directory. All source files were left unchanged. Shared public files below were compared by SHA-256; every reused file is byte-identical.

## Assets and migration status

| Asset | Original location | New location | Status |
|---|---|---|---|
| JEDV personal mark (J in framed tile) | `public/jedv-mark.svg` | `public/jedv-mark.svg`; `src/components/ui/Logo.tsx` | Source SVG is byte-identical and remains the favicon/social asset. The navbar and page curtain draw its same geometry inline so the curtain can use a reversed palette. |
| Portrait, AVIF | `public/PixProfilePic.avif` | `public/PixProfilePic.avif` | Reused byte-identically; preferred source in the responsive `<picture>`. |
| Portrait, WebP | `public/PixProfilePic.webp` | `public/PixProfilePic.webp` | Reused byte-identically as the responsive fallback. |
| Portrait, PNG | `public/PixProfilePic.png` | `public/PixProfilePic.png` | Reused byte-identically as the final fallback. |
| Résumé PDF | `public/resume/Joed_De_Villa_Resume.pdf` | `public/resume/Joed_De_Villa_Resume.pdf` | Reused byte-identically; linked from the home, footer, and contact flows. |
| Microsoft IT Specialist: Data Analytics scan/PDF | `public/certs/its-data-analytics.{jpg,pdf}` | `public/certs/its-data-analytics.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Microsoft IT Specialist: Databases scan/PDF | `public/certs/its-databases.{jpg,pdf}` | `public/certs/its-databases.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Microsoft IT Specialist: Device Configuration and Management scan/PDF | `public/certs/its-device-configuration.{jpg,pdf}` | `public/certs/its-device-configuration.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco CCNA: Switching, Routing, and Wireless Essentials scan/PDF | `public/certs/cisco-ccna.{jpg,pdf}` | `public/certs/cisco-ccna.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco Data Analytics Essentials scan/PDF | `public/certs/cisco-data-analytics-essentials.{jpg,pdf}` | `public/certs/cisco-data-analytics-essentials.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco Introduction to Data Science scan/PDF | `public/certs/cisco-data-science.{jpg,pdf}` | `public/certs/cisco-data-science.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco AI Fundamentals with IBM SkillsBuild scan/PDF | `public/certs/cisco-ai-fundamentals-ibm.{jpg,pdf}` | `public/certs/cisco-ai-fundamentals-ibm.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco Introduction to Modern AI scan/PDF | `public/certs/cisco-modern-ai.{jpg,pdf}` | `public/certs/cisco-modern-ai.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco Introduction to Packet Tracer scan/PDF | `public/certs/cisco-packet-tracer.{jpg,pdf}` | `public/certs/cisco-packet-tracer.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco Apply AI: Analyze Customer Reviews scan/PDF | `public/certs/cisco-apply-ai-reviews.{jpg,pdf}` | `public/certs/cisco-apply-ai-reviews.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco English for IT 1 scan/PDF | `public/certs/cisco-english-it-1.{jpg,pdf}` | `public/certs/cisco-english-it-1.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Cisco English for IT 2 scan/PDF | `public/certs/cisco-english-it-2.{jpg,pdf}` | `public/certs/cisco-english-it-2.{jpg,pdf}` | Both files reused byte-identically; scan shown on About and card opens its PDF. |
| Technology marks | `src/App.tsx` (`SkillIcon`, `react-icons/si`, `react-icons/fa`); palette in `src/data.ts` | `src/components/ui/TechnologyIcon.tsx`; brand colors from the source palette | Integrated as small inline SVGs with neutral defaults and source-aligned brand colors on hover/focus. Added the same `react-icons` package family already used by the source. |
| Raspberry Pi and Arduino marks | `src/App.tsx` icon fallback; names in `src/data.ts` | `src/components/ui/TechnologyIcon.tsx` | Integrated using their Simple Icons vector marks. Hover colors use Raspberry Pi's published brand red and Arduino's familiar teal; Arduino's community logo guidance treats its palette as suggested rather than a mandatory official hex. |
| Project screenshots/thumbnails | No separate project image files in original `public/` or `src/`; project visuals are inline SVG/CSS in `src/App.tsx` | No source screenshots copied; existing portfolio project diagrams retained | No missing original project screenshots were found to migrate. Current diagrams are labeled as diagrams rather than presented as photographs of deployed products. |
| Original social preview PNG | `public/og-image.png` | Replaced at `public/og-image.png` | Original pixels deliberately not reused: the source graphic contains “7 systems shipped” and “5 clients served” claims that are not verified for this portfolio. A new 1200×630 PNG was generated from the identity-matched SVG. |
| Social-preview SVG master | No original equivalent; new vector artwork | `public/og-image.svg` | Retained as the editable master. It includes the original JEDV mark and verified name/focus only. |
| Original font files | None found in `public/`, `src/`, or `src/assets/`; original CSS uses system font stacks | No original font files copied | The current portfolio uses its existing locally bundled Instrument Sans, Instrument Serif, and JetBrains Mono `@fontsource` packages; no remote font request is required. |
| Original background textures/illustrations | `sandbox/backgrounds/` contains experimental JavaScript background demos; no raster/SVG texture assets were found | Not migrated | These demos are not imported by the original app entry point or the new app. No app-used original decorative asset was omitted. |
| Original social/utility metadata files | `public/llms.txt`, `public/robots.txt`, `public/sitemap.xml` | Same paths | Reused byte-identically. |

### Technology logo coverage

The visible Experience & Skills groups now render marks for Node.js, Express, Laravel, PHP, Python, Power BI, Tableau, MySQL, MariaDB, SQLite, Docker, Linux, GitHub, Raspberry Pi, Arduino, JavaScript, TypeScript, Java, C#, React, HTML, and CSS. The original implementation used generic category glyphs for Power BI, Tableau, analytics methods, and concepts without official marks; those remain generic, labeled glyphs instead of being misrepresented as official logos. Bootstrap is not listed in the original skill or project content and was not added. The Raspberry Pi red follows its style guide (`#C51D4A`); Arduino teal uses the suggested community palette (`#00878F`), which Arduino describes as suggested rather than mandatory: [Raspberry Pi Bits style guide](https://bits.raspberrypi.org/), [Arduino Community Logo colors](https://www.arduino.cc/en/trademark/community-logo).

The technology item labels remain visible. Pointer hover is limited to hover-capable devices; keyboard focus gets the same brand treatment and a focus ring; touch users retain the default neutral icon and readable label. Color and glow changes do not alter layout. Spatial scale is removed for reduced-motion users.

## Existing logo review

The source JEDV mark is a bold J letterform inside a square frame, with a small lime dot. It is legible as a J at navbar/favicon scale, works as a one-color silhouette except for its intentional accent dot, and suits a compact framed navbar mark. The square tile and high contrast work at 32 px; at 16 px the J and dot are still visible, while the tiny internal frame inset loses some separation. It is less suitable as a full social-preview lockup by itself, so the new preview pairs it with the full name and focus text. The page curtain uses an inverse ivory-tile/dark-J version with the same lime accent against charcoal panels.

The SVG passed the logo skill's structural audit at 99/100. The SVG's title says “JEDV” while its visible mark is the letter J; that is a minor naming mismatch, not a reason to replace the owned mark. The new project's former inline N-shaped glyph and separate JD text favicon were inconsistent with the original identity; the original mark now replaces both. No new logo was designed or implemented.

| Dimension | Score | Evidence |
|---|---:|---|
| Idea | 4/5 | A personal J monogram is clear and relevant; the file's “JEDV” title describes the brand rather than the visible letter. |
| Simplicity | 4/5 | One letter, frame, and accent dot; the frame inset is the first detail to soften at 16 px. |
| Distinction | 3/5 | The boxed J is familiar, while the small lime dot is its identifying cue. |
| Memorability | 3/5 | The J silhouette reads quickly; the accent dot helps recall. |
| Relevance / tone | 4/5 | Compact, technical, monochrome framing fits the site's quiet engineering tone. |
| Craft | 4/5 | Clean vector geometry and a 99/100 structural audit; the SVG repeats the same dot twice at identical coordinates, which does not change its visible result. |
| Versatility | 4/5 | It works on the light navbar, dark tile, favicon, and as a small social identifier; the full name improves social-preview recognition. |
| Longevity | 4/5 | Flat letterform and framing avoid trend-driven effects. |
| Color | 4/5 | High-contrast ivory/black plus a restrained lime accent; the accent can be omitted in a one-color reproduction. |
| Typography | 3/5 | The mark has no wordmark; the portfolio supplies a separate JEDV text lockup. |

Total: **37/50**. The strongest improvement was restoring the existing source mark consistently rather than drawing a replacement.

## Production availability

Vite's production output includes the portrait formats, all 12 credential scans and 12 PDFs, the résumé, JEDV mark, and the current social preview. The icon SVGs are emitted inline by the application bundle and do not require a network request per technology. `index.html` points Open Graph and Twitter cards to the 1200×630 PNG.

## Verification and visual evidence

- `npm run build`: passed; the assets above are present in `dist/`.
- `npm run lint`: exited successfully with four existing advisory warnings in `useMedia.ts`, `Counter.tsx`, `PageTransition.tsx`, and `CipherPortrait.tsx`.
- `npm run qa`: 98/98 checks passed across all five routes at desktop, tablet, and mobile sizes; zero runtime errors.
- Targeted browser checks: 31 skill items present; all 22 brand-colored logo mappings produced their configured color on hover. MySQL changed to `#4479A1` with a 4 px soft glow and 1.08 icon-only scale; dimensions of the item stayed unchanged. Keyboard focus produced the same brand treatment and a visible outline. Touch/reduced-motion mode kept neutral icons and readable text with no horizontal overflow (390 px document width).
- Original JEDV SVG: `svg_audit.py` scored 99/100. Rendered and reviewed at 16, 24, and 32 px; no redesign was warranted.
- Social preview: reviewed the generated PNG at 1200×630; it displays the original mark and verified portfolio identity without the source PNG's unverified count claims.

Screenshots: `qa/portfolio/experience-brand-desktop.png`, `qa/portfolio/experience-brand-mobile.png`, `qa/portfolio/experience-brand-hover.png`, and `qa/portfolio/page-transition-brand.png`. Full route captures and test detail are in `qa/portfolio/` and `qa/portfolio/report.json`.
