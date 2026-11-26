# Milestone 1.7.3: perceptible card row sequencing

November 10, 2026. Branch: `experiment/codex-ui`.

## Root cause, verified before parameter changes

The previous coordinator calculated ordered delays, but then deliberately removed them in two ordinary conditions: cards already inside the viewport received zero delay, and a separate visibility observer advanced waiting animations to their start as soon as they entered the viewport. A normal wheel step brought an entire row into view together, flattening the intended sequence. A 60ms desktop stagger was also subtle, but increasing that number alone would not have fixed its cancellation.

Baseline rendered-progress measurements confirmed this: the four Services and Process cards started within 0–1ms of one another in both English and Arabic. Work's two-card gaps were 50ms English and 67ms Arabic. These measurements observe the first positive eased animation progress on animation frames, rather than merely inspecting requested delay options.

The parent Section component reveals only heading/description siblings; it does not animate a wrapper around the cards. Project, service, process and contact cards animate as whole elements without nested text/image entrance effects. The card-group marker and direction-aware ordering helper were in use. CSS hover transitions did not override the entrances. The viewport safeguard was the primary cause, with independent per-card scheduling and early activation making it less reliable.

## Exact card behavior

| Setting                     | Previous pass                           | 1.7.3                                                    |
| --------------------------- | --------------------------------------- | -------------------------------------------------------- |
| Card duration               | 780ms                                   | 820ms                                                    |
| Upward travel               | 24px                                    | 28px                                                     |
| Desktop stagger             | 60ms, capped at 180ms                   | 160ms per member of the current rendered row             |
| Mobile stagger, below 768px | 45ms                                    | 105ms per member of the current rendered row             |
| Four-card desktop row       | Nominal 0/60/120/180ms, often collapsed | 0/160/320/480ms                                          |
| Three-card desktop row      | Nominal short sequence                  | 0/160/320ms                                              |
| Two-column mobile row       | Nominal 0/45ms                          | 0/105ms                                                  |
| Single-column stacks        | Individual entry                        | Each row starts at its own entry, in top-to-bottom order |
| Card trigger                | 96px early, threshold 0                 | 48px early, threshold 0                                  |
| Easing                      | `cubic-bezier(0.2, 0.65, 0.3, 1)`       | Unchanged                                                |

The first entering member activates the entire actual visual row. The coordinator measures pending cards in that group once, clusters their rendered rectangles into rows, and orders each row by computed LTR/RTL direction. It then unobserves and marks every member of the row before playing the row's sequence. Subsequent independent card notifications cannot reschedule or erase it. Separate rows restart at zero; there is no section-wide stagger chain or waiting for one animation to finish before another starts.

At 1440px the existing project group has two cards and Services/Process have four. No cards or content were added to manufacture a three-card example. The first three members of each four-card row follow the requested 0/160/320ms sequence.

## Exceptional-navigation safeguard

Ordinary viewport entry no longer cancels stagger. The pending-card observer instead watches the upper 55% reading area. It releases an unstarted wait only when the observed advance exceeds 20% of the viewport and its average speed exceeds 2.4px/ms (2400px/sec). This is a bounded observer-based velocity estimate, not a continuous scroll listener. Initial content already visible at hydration remains visible, and a row landed deep inside the viewport by a jump skips its entrance.

Hash navigation and locale-position restoration still cancel active entrance effects to reveal base content immediately. Keyboard focus into a card cancels that card's owned entrance effect. Reduced motion disconnects the observers and cancels entrances. Once-only tracking and cleanup remain in place. No hidden CSS class is required, so disabled JavaScript or missing animation APIs leave content readable.

The old generic assertion that every visible card must immediately lose its delay was removed: that assertion enforced the bug. Tests now distinguish ordinary stagger preservation from rapid release, and verify actual rendered onset differences.

## Visual and timing verification

The browser was scrolled from above Work, Services, Process and Contact at 1440px, 640px and 390px in English and Arabic. The onset-focused run uses 120px wheel steps about 100ms apart until entry, then continues with 60px reading steps while sampling progress. Browser/tool overhead adds cadence variation. Desktop and narrow-mobile Services filmstrips were captured with nonblocking Chrome screencasting so screenshot capture would not pause scrolling between animation phases.

Observed adjacent onsets in the screencast run:

| Layout / group  | English           | Arabic            |
| --------------- | ----------------- | ----------------- |
| 1440px Work     | 149ms             | 185ms             |
| 1440px Services | 167 / 167 / 150ms | 150 / 167 / 151ms |
| 1440px Process  | 150 / 166 / 150ms | 166 / 167 / 150ms |
| 640px Services  | 117ms             | 116ms             |
| 640px Process   | 135ms             | 134ms             |

The configured delays are exactly 160ms and 105ms. Observed onsets are quantized to animation-frame samples and include scheduling jitter; they are not precision timer measurements. At 390px, each visual row contains one card, so there is no artificial within-row gap; successive rows and contact stacks activate as scrolling reaches them.

The captured frames were visually inspected. English shows the leftmost card first, then progressively later cards to its right. Arabic shows that progression from right to left. The early frames show a first visible card with later cards still transparent; later frames show distinct fade/rise stages, followed by the whole row settled. Narrow-mobile English/Arabic frames show the stacked entrance. This conclusion is based on rendered frames and measured progress, not solely the ordering helper.

Representative frames from the actual scrolling screencast:

- English: [250ms](visual/m173-filmstrip-en-1440-t250.jpg), [410ms](visual/m173-filmstrip-en-1440-t410.jpg), [570ms](visual/m173-filmstrip-en-1440-t570.jpg).
- Arabic: [250ms](visual/m173-filmstrip-ar-1440-t250.jpg), [410ms](visual/m173-filmstrip-ar-1440-t410.jpg), [570ms](visual/m173-filmstrip-ar-1440-t570.jpg).

Names indicate target elapsed times; exact nearest-frame timestamps are recorded in the `filmstrip` entries of `docs/visual/scroll-reveal-m173-filmstrip.json`. Earlier direct screenshot samples are in `scroll-reveal-m173-after.json`; the nonblocking screencast is the stronger visual evidence. Baseline measurements are in `scroll-reveal-m173-before.json`.

## Files changed

- `src/components/ui/scroll-reveal.tsx`: shared row activation, exact row stagger, revised rapid-reading-area release, focused-card visibility, and retained text/lifecycle safeguards.
- `src/lib/reveal-order.ts`: expose rendered rows while preserving the existing flat-order helper.
- `scripts/reveal-order.test.mjs`: add responsive row-boundary coverage; ten total project unit tests.
- `scripts/scroll-reveal-check.mjs`: actual eased-progress onset sampling, nonblocking screencast frames, and corrected ordinary-versus-rapid assertions. Instrumentation is injected only into isolated QA browser sessions and removed at cleanup; no production debugging instrumentation was added.
- This report and `docs/visual/m173-*` / `scroll-reveal-m173-*` evidence.

No card markup, text reveal profile, hero, buttons, navbar, CSS, typography, spacing, background, card design, content, locale-switching implementation, dependency or package script changed in this pass. Text remains standard 860ms/28px, prominent 920ms/32px and supporting 740ms/24px, with its existing easing, delays, margins and guards.

## Verification and limitations

Formatting, lint, strict TypeScript/Next route type generation, all ten unit tests and the production build passed. Existing metadataBase and Node module-type warnings remain unrelated. The onset matrix and CSS-reordered-row checks distinguish normal entry from rapid jumps; accessibility checks cover reduced motion initially and during an entrance, no JavaScript and absent animation APIs.

All 18 full-page wheel combinations and all six viewport/language regressions passed: slow, ordinary, fast and upward scrolling, all six navbar anchors, header clearance, language scroll restoration, direct bottom anchors, overflow and runtime errors at 1440px, 640px and 390px in both languages. All 24 reordered-group checks passed ordinary stagger preservation, rapid release and focused-card keyboard visibility. The headless browser uses foreground focus emulation so native focus events are dispatched. Reduced motion, disabled JavaScript and missing-API fallbacks passed.

No main-thread long tasks were recorded during the settled wheel samples. Maximum sampled layout shift was approximately 0.0000313, comparable to earlier Arabic desktop captures; other viewport/language samples remained zero. Maximum requested card delay was the intended 480ms. No controlled GPU frame-rate or dropped-frame improvement is claimed. Raw full-page results are `scroll-reveal-m173-wheel.json`, `scroll-reveal-m173-rows.json` and `scroll-reveal-m173-regression.json` under `docs/visual`.

Reproduction uses the existing QA script with `QA_ORIGIN` and `CDP_ORIGIN` pointing to an isolated production preview/browser. Set `REVEAL_SEQUENCE=1` for actual onset measurements and screencast frames; `REVEAL_GROUPS=1` for reordered rows, ordinary/rapid behavior and focus; or `REVEAL_PRESENCE=1` for the full slow/normal/fast wheel matrix. Leave those modes unset for navigation/locale regressions. `REVEAL_WIDTHS=1440,640,390` selects the tested sizes and `REVEAL_CAPTURE` selects a unique artifact prefix. Set only one mode at a time.

This verifies rendered behavior in headless Chrome with emulated mobile sizes. Physical mouse/touch feel, lower-powered phones, Safari/Firefox, screen-reader operation and controlled GPU dropped-frame measurements remain unverified. A layout resize during a running row does not replay/reorder that already-started entrance; later rows use fresh geometry. Ordinary scrolling intentionally retains up to 480ms of overlapping stagger for a four-card row. The rapid-motion estimate has practical thresholds rather than universal device guarantees.

No commit, push, merge or deployment. Existing unrelated working-tree edits were preserved.
