# Danila Kapshuk · portfolio
Static bilingual personal portfolio deployed by GitHub Pages from main. The Russian homepage is at / and the English page is at /en/. No build step, no analytics, no external scripts or font CDN. A tiny progressive enhancement closes mobile disclosure navigation; navigation works without JavaScript.

## Sources and assets
The ROSTER case links to the actual public staging environment in each locale, not a commercial production release. The guest staging captures (`roster-tournaments*`, `roster-event*`, `roster-stage*`, `roster-mobile*`) show the actual product; the `roster-arena-*` images are approved design-prototype captures, not the current staging build. See assets/roster-stage.source.txt and assets/roster-provenance.json for provenance. Onest is the official Google Fonts open-source typeface under the SIL OFL in assets/onest-OFL.txt, self-hosted as WOFF2.

## Quality gate
CI tests desktop and mobile in RU/EN with Playwright, confirms actual image loading and correct guest links, no horizontal overflow, keyboard skip, menu, Telegram destination, localization, no-JS navigation and axe WCAG AA. The optional Lighthouse check reports measured scores separately, not simulated metrics.

The two additional cases SREZ and KROMKA are user-approved self-initiated design concepts, not commissioned client work. Their publicly accessible demos contain the source/licence information for the licensed photography, video, type and 3D textures. The portfolio previews are real browser captures of those working sites; no stock mockup source files are distributed.

## Commercial scope (indicative, not a quotation)
The listed services are scoped estimates: 5k RUB / 3.9h without external costs, 8k / 6h, landing page 27k / 20h, company site 47k / 35h, agency module 13k / 10h. Confirm the final brief, cash terms and external costs before contracting. The cases remain honestly labeled as an owned product and two self-initiated concepts.

## Portfolio art direction v3
A project-first editorial composition gives the real product work a full-width stage, brings the two approved demonstrations forward, and separates the service estimates into a distinct navy section. The homepage uses a standalone, self-hosted `home.css`; legally approved routes retain their original stylesheet and content. Motion is deliberately limited to the evidence frame, press/hover feedback and native disclosure navigation, with reduced-motion and forced-colors support. No third-party analytics, external scripts, tracking or new dependencies have been introduced.

## Portfolio art direction v4 — Fold
The studio mark uses a single geometric folded shape, in independent forest/ivory tones. The home page leads with design, code, and outcome; a keyboard-operable project selector shows three real browser captures plus a separately labeled switch between the ROSTER design concept and currently deployed guest staging, with accurate links and project status. No-JS retains ROSTER and separate links to all projects. The SREZ and KROMKA case layouts are deliberately different, and the mobile hero shows portfolio work before the fold. A short cancellable Web Animation API transition acknowledges a pointer-driven selection; keyboard and reduced-motion choices remain immediate. No additional dependency or scroll interception is required. Legal pages, public contact information, scope and pricing are unchanged.
