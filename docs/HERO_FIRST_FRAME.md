# Confirmed first-frame homepage flash

## Reproduction and root cause

The previous fix did not eliminate the flash. Fresh, cache-disabled Chrome compositor recordings reproduced it in both development modes before this change:

| Recording                               | Completed hero captured | Centered artwork captured next | Flash interval |
| --------------------------------------- | ----------------------: | -----------------------------: | -------------: |
| Normal first entry                      |         1.089s, frame 1 |                1.122s, frame 2 |           33ms |
| Forced preview, previously seen session |         0.850s, frame 1 |                0.867s, frame 2 |           17ms |

Times are relative to the first compositor capture of each recording, not a fixed page-load promise. The full navbar, headline, buttons, and final-position hourglass are visible in the offending frames. This reproduces the reported one-to-two-frame defect.

The normal server-rendered page was visible by default. The body bootstrap only recorded eligibility; it did not establish an initial rendering state. The deferred head module then awaited decoding before applying `playing`. Its `blocking="render"`/async evaluation and paint-entry checks were not an atomic guarantee against an earlier composited frame. During that gap, normal CSS exposed the complete hero. No explicit controller reset was necessary to cause the flash: the initial unguarded state itself was enough.

The earlier automated first-paint observer read the current DOM after notification, which could already be the intro rather than the pixels previously displayed. Warm-entry retries and selected timeline screenshots also failed to examine the intervening compositor frame. Actual recordings, rather than those assertions, established the defect here.

## Exact change

- `src/app/[lang]/layout.tsx`: critical inline pending-state CSS and the synchronous eligibility bootstrap now live in the head, before any body markup. Eligible documents get `data-hero-entrance="pending"` before the hero can be parsed or painted. Only this conditional state hides the body; skip visits are never hidden. The CSS is already present when the bootstrap runs and does not depend on the external stylesheet arriving.
- `src/lib/hero-entrance.ts`: the head bootstrap owns eligibility, the pending gate, and event-driven cancellation. Startup keeps the gate continuously through image loading/decoding and construction of paused, zero-time animation tracks. It changes `pending` directly to `playing` in one synchronous activation; there is no intermediate unhide. The clock still begins at the centered scene's contentful paint. Image failure, missing markup, unsupported APIs, reduced motion, user/navigation interruption, or controller errors release the normal page. No arbitrary decode timeout remains.
- `src/components/ui/hero-entrance.tsx`: the module initializes the parsed scene without claiming render blocking or using top-level await as a visibility mechanism. The root's existing hydration acknowledgement covers the intentional pre-hydration attribute. No body attributes, DOM clones, or text content are mutated.
- Tests now cover a genuinely cold request, pending-state continuity, cancellation during decoding, invalid artwork, and the head-owned visibility state. Browser startup no longer retries until it finds a warm-cache intro.

There is no loading UI or fixed-duration wait. Only eligible first entries wait for their actual artwork request/decode. Failed requests show the normal page; input/navigation also releases pending work. No JavaScript means the head bootstrap never creates a pending state. A DOM-ready fallback releases the gate if the startup module did not execute.

All original artwork, three slogans and translations, geometry, keyframe offsets, easing, 1200ms centered hold, 1200–1700ms movement, 1700–2400ms reveal, session reservation, development-only preview override, native scroll restoration, and reduced-motion exclusions are preserved.

## Fresh visual verification

`scripts/hero-first-frame-check.mjs` uses a fresh isolated browser context and disabled HTTP cache for every case. It starts compositor recording before navigation, acknowledges every screencast frame, saves the raw JPEGs/timestamps, and exports a 60fps AVI playback plus a numbered filmstrip. Unchanged pictures are held according to their real compositor timestamps; the capture stream is event-driven and can drop frames under load, so the video grid is not a claim of guaranteed native 60Hz sampling. The same recorder caught both baseline flashes. No animation scrubbing or warm-entry retries are used.

All frames immediately preceding the artwork were inspected in the filmstrips. They contain only the initial browser/background state, never the completed hero. Pixel-region checks independently found zero pre-intro navbar/headline frames in all four after recordings.

| Fresh recording                             | Pre-intro completed-hero frames | First application visual | Completion observed after contentful paint |
| ------------------------------------------- | ------------------------------: | ------------------------ | -----------------------------------------: |
| Development normal                          |                               0 | Centered hourglass       |                                     2.403s |
| Development forced preview, seen session    |                               0 | Centered hourglass       |                                     2.420s |
| Production normal                           |                               0 | Centered hourglass       |                                     2.416s |
| Production `?previewIntro=1`, fresh session |                               0 | Centered hourglass       |                                     2.419s |

Production compiles out the preview override. Its fresh query-string test exercises ordinary first-entry playback; a separate previously seen production session with the same query skips and never enters pending. Reduced-motion first entry likewise skips without a hidden state. The 2400ms animation timeline is unchanged; observed cleanup includes callback/frame rounding.

Artifacts under ignored `test-results/first-frame/`:

- `before-dev-normal/` and `before-dev-preview/`: reproduced flashes.
- `after-dev-normal/`, `after-dev-preview/`, `after-prod-normal/`, `after-prod-preview/`: corrected startup.
- `after-prod-preview-seen/` and `after-dev-reduced/`: normal visible skips.
- Each folder contains `recording-60fps.avi`, `filmstrip.png`, numbered raw frames, and `report.json`.

Passed: 21 unit tests; project format/lint/type checks; production build; development and production EN/AR browser regressions at 1440/768/390px; production smoke. Browser checks include first-paint scene ownership, session/preview exclusions, reduced motion, resize, navigation interruption, section-scroll restoration, delayed and invalid artwork, and no runtime/hydration errors. The build initially could not fetch Google Fonts in the restricted environment; rerunning with network access passed. The existing unset-`metadataBase` warning remains.

Physical-device recording and Safari/Firefox are outside this local Chrome verification. No commit, push, merge, or deployment was performed. Existing unrelated working-tree changes were preserved.
