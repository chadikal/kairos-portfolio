# KAIROS | Interface Tech

The official portfolio foundation for Chadi's independent frontend development brand.

**Every great idea has its moment.**

KAIROS turns client-provided Figma and Adobe XD designs into responsive, interactive websites. This first milestone establishes the brand, homepage, reusable UI, and independent development workflow. No deployment is configured or performed.

## Development

Use Node.js **22.20.0** (see `.nvmrc`) and npm **10.9.3**. The project is independent of the Kairos Frontend Toolkit.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000>. On Windows, use `npm.cmd` if PowerShell blocks the npm script shim. Do not change the global Node selection just for this project.

```sh
npm run check     # Prettier, ESLint, strict TypeScript and generated route types
npm run build     # Optimized production build
npm start        # Serve the production build locally
npm test         # Contact, routes, reading position, reveal order and hero entrance
npm run verify:smoke # HTTP checks for both languages
```

No environment variables are required for local use. Copy `.env.example` to `.env.local` and set `SITE_URL` to the confirmed production origin before a future deployment. Until then, Next.js resolves social image URLs against localhost. Indexing is intentionally disabled in `src/app/[lang]/layout.tsx`; enable it only when the content and domain are ready. Do not commit local environment files.

## Homepage

- Responsive navigation and footer with the supplied silver KAIROS / INTERFACE TECH bitmap wordmark, mobile menu, contact CTA, and skip link.
- Hero with the existing crisp transparent hourglass K, contact-point ground lighting, and both primary actions.
- Selected Work: the bilingual Bon Marché case study, an unnamed project, and a future-project slot. The unnamed client must remain private until publication is approved.
- Four focused frontend services.
- About section with a supplied portrait, personal introduction, direct client communication, and the meaning of KAIROS.
- Four-step How I Work section and a native keyboard-accessible FAQ.
- Confirmed Instagram, WhatsApp, and email contact links.
- English at `/` (also `/en`) and Arabic at `/ar`, with localized metadata and RTL layout.
- Footer navigation and copyright.

The Bon Marché case study includes approved fictional demo screenshots. The remaining project placeholders are noninteractive. Contact destinations confirmed by the owner are in `src/content/contact.ts`. Blank or invalid values render noninteractive placeholders. Navigation and hero actions link to real homepage sections.

## Structure

```text
src/app/[lang]/           Localized server-rendered routes, root layout and metadata
src/app/                  Metadata images, brand tokens and styles
src/components/ui/        Navigation, buttons, sections, FAQ, scroll reveals and arrow
src/components/           Shared portfolio page and presentation components
src/content/site.ts       Projects and English service data
src/content/dictionaries.ts English and Arabic interface content
src/content/contact.ts    Confirmed contact configuration and URL validation
public/brand/             Original supplied assets, unchanged; edited hero in derived/
TOOLKIT_CANDIDATES.md      Proposed future extractions (no toolkit changes)
docs/                     Provenance, asset inventory, and verification report
```

The App Router prerenders English and Arabic on the server. Rewrites serve clean paths such as `/services` and `/ar/services`. The language switcher transfers the current section, relative position and open FAQ answer through a short-lived session record, then restores reading position after font layout settles. See [localized routes and scroll behavior](docs/CLEAN_SECTION_ROUTES.md).

The mobile navigation is a native dialog drawer. It contains focus while open and returns focus to the menu toggle on close. The language highlight completes its slide before the drawer closes and locale navigation begins. Reduced-motion preferences skip the slide and drawer animation. The [hourglass entrance](docs/HERO_FIRST_FRAME.md) also respects reduced motion and uses a conditional first-paint gate for eligible desktop visits.

## Assets and ownership

See [asset inventory](docs/ASSETS.md) for source roles and preservation details. KAIROS artwork and branding remain the owner's assets. This public repository does not grant a license to reuse the brand, assets, or code. Preserve third-party package licenses. See [toolkit provenance](docs/TOOLKIT_PROVENANCE.md) for the copied starter origin.

## Verification and next milestone

See [verification notes](docs/VERIFICATION.md) for current commands and historical results. Physical-device and screen-reader review remain separate from the automated checks.

To repeat browser coverage, start the production server with `npm run start -- --port 3117` and isolated Chrome with `--remote-debugging-port=9450`, then run `npm run verify:browser`. Use `QA_ORIGIN` and `CDP_ORIGIN` to override those addresses. The regression covers localized routes, reading position, navigation, drawers, language switching, FAQ and reduced motion. It writes evidence to ignored `test-results/`.
