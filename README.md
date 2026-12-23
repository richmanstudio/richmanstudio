# Danila Kapshuk · portfolio
Static bilingual personal portfolio deployed by GitHub Pages from main. The Russian homepage is at / and the English page is at /en/. No build step, no analytics, no external scripts or font CDN. A tiny progressive enhancement closes mobile disclosure navigation; navigation works without JavaScript.

## Sources and assets
The ROSTER case links to the actual public staging environment in each locale, not a commercial production release. The product screenshots in assets/ are real guest staging captures, not generated illustrations. See assets/roster-stage.source.txt and assets/roster-provenance.json for provenance. Onest is the official Google Fonts open-source typeface under the SIL OFL in assets/onest-OFL.txt, self-hosted as WOFF2.

## Quality gate
CI tests desktop and mobile in RU/EN with Playwright, confirms actual image loading and correct guest links, no horizontal overflow, keyboard skip, menu, Telegram destination, localization, no-JS navigation and axe WCAG AA. The optional Lighthouse check reports measured scores separately, not simulated metrics.

The two additional cases SREZ and KROMKA are user-approved self-initiated design concepts, not commissioned client work. Their publicly accessible demos contain the source/licence information for the licensed photography, video, type and 3D textures. The portfolio previews are real browser captures of those working sites; no stock mockup source files are distributed.
