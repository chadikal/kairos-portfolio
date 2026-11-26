# Clean section routes and Services refinement

## Architecture

`src/lib/section-routes.ts` defines the shared whitelist and locale-aware link
helpers. `next.config.ts` rewrites `/work`, `/services`, `/process`, `/about`,
`/faq` and `/contact` to the existing English homepage, and their `/ar/...`
equivalents to the existing Arabic homepage. The root routes and standalone
`/work/bon-marche-pos` routes retain their existing implementations.

Each entry serves the complete, existing `PortfolioPage`; no duplicate pages or
section-only designs were created. Same-locale section clicks use Next.js's
documented native History API integration and the existing 420ms ease-out
scroll controller. The server rewrites make those URLs valid for direct requests,
refresh, sharing and opening in new tabs. Section changes preserve the actual
DOM nodes and open FAQ state instead of remounting the homepage.

External `pushState` calls pass only the portfolio's own entry key. Next copies
its private router state itself; copying its private flags from `history.state`
would bypass pathname synchronization. The browser regression explicitly checks
the committed locale-link pathname as well as the address bar and scroll position.

Cross-page and language navigation still use App Router. Rewritten section entries
inherit the locale homepage's title, metadata and canonical; standalone case
studies retain their unique metadata and canonicals. `SITE_URL` remains the
existing deployment configuration for absolute URLs, and the existing no-index
setting is preserved.

## Scrolling and history

- All navbar, hero CTA, discovery, footer, logo and case-study return links now
  use clean localized paths. The skip-to-main accessibility fragment and local
  case-study controls remain local anchors.
- A small parser-executed `SectionEntry` server component positions fresh section
  entries after their markup is available, before hydration where possible, then
  settles against loaded font metrics. It cancels if the reader interacts.
  Known incoming homepage hashes are normalized with replacement history.
- Reload and browser history entries use `history.scrollRestoration = 'auto'`.
  Reloads are not forced back to the section start. Same-document Back/Forward
  uses the browser's per-entry reading positions.
- The existing per-entry memory/session fallback remains for App Router transitions
  where a case study and homepage must exchange their document contents. A clean
  section start is the fallback if an entry has no recorded position.
- Explicit navigation retains the existing sticky-header clearance, 420ms easing,
  focus transfer, user interruption, reduced motion and temporary active-link lock.
  Global CSS smooth scrolling is disabled to avoid a second animation system.
- Manual scrolling changes only the active underline, never the pathname/history.
- Language changes preserve the current section pathname while independently
  restoring the visible section and its relative reading progress. Thus a reader
  who manually scrolls from `/services` to About switches to `/ar/services` while
  remaining in About. The existing FAQ-answer restoration is retained.
- Locale restoration moved out of `LanguageSwitcher` into `NavigationScroll` so
  one hydrated controller owns explicit navigation and restoration. The switcher
  captures position and derives clean links using a hydration-safe pathname read.

There is no permanent localStorage persistence and no routing dependency.

## Services

The four existing cards now use the exact supplied English copy, with natural
Arabic equivalents. Figma/Adobe XD implementation stays first. Card 03 becomes
Website Design & Development, explicitly conditional on scope. The small note is
now “Your vision. Thoughtfully developed.” The heading, description, technical
label, grid, numbering, icons and hover styles remain unchanged. FAQ copy and its
independent accordion behavior are preserved.

## Files

- `next.config.ts`: explicit section-entry rewrites.
- `src/lib/section-routes.ts`: shared route/section helpers.
- `src/components/ui/section-entry.tsx` and `src/app/[lang]/layout.tsx`: early entry positioning.
- `src/components/ui/top-navigation-link.tsx`: unified clean navigation/history/locale controller.
- `src/components/ui/language-switcher.tsx`: clean locale destinations and position capture.
- `src/components/ui/responsive-navigation.tsx`: pathname-aware scrollspy targets.
- `src/components/portfolio-page.tsx`, `src/components/case-study.tsx` and
  `src/components/site-footer.tsx`: update section link destinations only.
- `src/app/globals.css`: change only global `scroll-behavior` from smooth to auto.
- `src/content/site.ts`, `src/content/dictionaries.ts`: Services copy only.
- `scripts/clean-navigation-check.mjs`, `scripts/section-routes.test.mjs`,
  `scripts/case-study-smoke.mjs` and `package.json`: current route regression checks.

`npm run verify:browser` now runs the clean-route regression. Older milestone/hash
QA scripts are retained as historical checks, not the current navigation contract.

## Verification and limits

Final results: formatting, lint, TypeScript, production build, all 13 unit tests,
both smoke suites and all six English/Arabic browser profiles passed. Additional
case-study locale/logo, FAQ, social-button and preservation checks passed. The
scroll controller remains configured at 420ms; measured completion across the
final headless run was 379–614ms, with frame scheduling under load extending some
end events beyond the configured duration.

Run `npm run check`, `npm test`, `npm run build`, then `npm run start -- --port 3117`.
With isolated Chromium exposing CDP on port 9450, `npm run verify:browser` checks
both languages at 390, 768 and 1440px. It verifies all 14 direct server entries,
canonical metadata, refresh at the start and middle of Services, history traversal,
420ms motion, DOM/FAQ-state preservation, manual scrollspy, locale reading progress,
case-study Back/return, logo/hero/footer controls, mobile menus, independent FAQ,
Services copy, reduced motion, legacy incoming hashes and runtime/hydration errors.
Results are written to ignored `test-results/clean-navigation.json`.

Additional checks cover route helper round-trips, non-homepage exclusion, HTTP
smoke/assets, case-study canonicals/screenshots and unchanged profile-button
hover/focus/spacing. Source snapshots verify that non-Services copy, projects,
hero lighting, service icons and protected components are unchanged.

First-paint positioning is best effort with streamed HTML and late font metrics;
the early script avoids a hydration-triggered hero-to-section animation. Browser
restoration remains subject to the browser's own history retention. Verification
uses Chromium; Safari/Firefox and physical-device testing were not performed.
The existing missing `metadataBase` and Node module-type warnings remain. The
production build requires access to the existing Google Fonts when its font cache
is cold; no fonts, artwork or dependencies were replaced to work around that.

No commit, push, merge or deployment was performed.
