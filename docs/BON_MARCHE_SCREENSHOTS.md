# Bon Marché screenshot integration

## Summary

The owner confirmed that the six supplied captures use fictional demo data and approved their publication in the portfolio and its GitHub repository.

Integrated six supplied application captures. Checkout appears once in the hero; Dashboard/Inventory and Orders/Receipt form two supporting pairs; Accounting closes at a larger width. Existing editorial content and translations are preserved. Only receipt/accounting screenshot labels, descriptions and alt text were added in both languages.

## Files Changed

- `src/content/case-studies.ts`: ordered localized screenshot records and intrinsic dimensions.
- `src/components/case-study.tsx`: reused frame chrome; exclude the hero from supporting screenshots.
- `src/components/ui/screenshot-viewer.tsx`: accessible enlargement.
- `src/app/globals.css`: scoped screenshot/modal styling and tablet stacking.
- `scripts/case-study-smoke.mjs`, `scripts/case-study-check.mjs`: update asset and interaction checks.
- `public/projects/bon-marche-pos/`: six original PNGs below.
- This report and `docs/visual/case-screens-*.png`: verification evidence.

| Asset filename      | Supplied capture time | Placement           |
| ------------------- | --------------------- | ------------------- |
| `pos-checkout.png`  | 16:57:16              | Hero                |
| `dashboard.png`     | 16:56:14              | First pair, first   |
| `inventory.png`     | 16:57:57              | First pair, second  |
| `orders.png`        | 16:57:35              | Second pair, first  |
| `order-receipt.png` | 16:57:43              | Second pair, second |
| `accounting.png`    | 16:59:56              | Closing image       |

All paths are under `public/projects/bon-marche-pos/`. Original 1366 × 768 PNGs total 1,070,797 bytes. Retaining the already compact lossless assets avoids degradation of dense interface text. Images lazy load except the preloaded hero; enlargement reuses the cached original. No generated, substituted, cropped or mirrored imagery. The original capture itself cuts off content below its viewport; no further crop is applied.

## Components Reused

`ScreenshotFrame`, `ScrollReveal`, navigation, language switcher, footer, existing tokens and browser chrome. No unrelated homepage source changes.

## New Components

`ScreenshotViewer` is an original repository-local pattern (revision: this milestone; no copied third-party source or additional license). Use through `ScreenshotFrame` with `ProjectScreen`, `locale` and optional `hero`. Dependencies are existing React/Next Image. It uses a native dialog for focus containment/Escape, restores trigger focus and page scroll, and provides a keyboard-scrollable original-size image region. Labels support English and Arabic. Touch targets are at least 44px. No modal animation is introduced.

## Dependencies

None added, removed or updated.

## Tests and Verification

Passed: `npm run check` (repository formatting, ESLint, generated route types and TypeScript), `npm run build`, `node scripts/case-study-smoke.mjs` and `node scripts/case-study-check.mjs` against the final production build. Asset hashes match all six supplied originals byte for byte.

Browser checks passed for 14 locale/width combinations (320, 390, 640, 768, 1024, 1366, 1440), source order, loaded intrinsic dimensions, rendered aspect ratios, no mirroring/overflow, reduced motion, dialog keyboard/focus/zoom, emulated touch opening, language switching, history, mobile navigation and visible reveal content. No browser runtime errors. Desktop/mobile captures for both languages are retained in `docs/visual/case-screens-*.png` and visually inspected. Full-page captures show all six images, captions, technical content and footer.

The production build retains its pre-existing metadataBase fallback warning. No new test failures or integration issues remain. Historical milestone layout-comparison scripts were not rerun because their placeholder counts and old aspect-ratio baselines describe the earlier milestone.

## Functionality

All six supplied captures are available on both language routes. Supporting screens stack below 1024px; desktop pairs follow locale reading direction. Images retain their LTR pixels. Original-size mode scrolls inside the modal without widening the page. No backend behavior or application claims were added.

## Manual Review

Review the final visual balance and localized screenshot labels. Screen-reader and physical-device review remain useful; browser mobile/touch emulation is not physical-device testing. Production publication metadata still needs a configured `SITE_URL` (pre-existing build warning).

## Learning Notes

Intrinsic dimensions reserve image space. Pairing related screens saves scrolling, while native dialog enlargement keeps dense desktop interfaces inspectable on narrow screens with no dependency.

## Toolkit Improvements

None made or proposed.

## Git Status

Branch `experiment/codex-ui`, starting HEAD `ebc3fc2`. Existing tracked/untracked work was preserved. No commit, push, merge or deployment. Changes are limited to the portfolio repository.
