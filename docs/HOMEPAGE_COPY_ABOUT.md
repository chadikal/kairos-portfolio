# Homepage copy and About refinement

Updated the English Work, Services, Process and Contact copy to the supplied
wording, with equivalent Modern Standard Arabic. The hero, project descriptions,
process steps and primary contact destinations stay unchanged. The first FAQ
answer now avoids repeating the question's wording; the other practical answers
retain their existing scope and claims.

## About and portrait

The existing About grid now pairs a portrait with the supplied three-paragraph
biography, an introduction, professional links and the revised Why KAIROS text.
The obsolete repeated slogan was removed from both dictionaries and the markup.

- Source: user-supplied `../Profile.png` in the shared workspace.
- Repository asset: `public/profile/Profile.png`, copied byte-for-byte. SHA-256
  comparison confirms that the original image was not edited or recreated.
- Static Next Image import supplies intrinsic dimensions and responsive optimized
  variants. Width is bounded at 380px on larger screens and 280px below the
  existing 768px breakpoint. Automatic height preserves the complete portrait.
- The frame uses the existing border and corner-radius tokens. No added lighting,
  filters, motion or hover effects. Existing reveal attributes are reused.
- The two-column grid follows reading direction; mobile stacks the portrait above
  the biography. The photograph itself is never mirrored.
- GitHub and LinkedIn use the existing secondary button classes, small inline SVG
  icons and isolated Latin labels. Native links have `target="_blank"`,
  `rel="noopener noreferrer"` and localized accessible new-tab labels.
- URLs are exactly the supplied `https://github.com/chadikal` and
  `https://www.linkedin.com/in/chadi-kalousdian-594b3a289`.

The source remains a Server Component. No packages or client-side image code were
added. Existing navbar, hero lighting, gradients, reveal controller, navigation,
project cards, case studies and viewer functionality were not edited.

## Verification

- `npm run check`: formatting, ESLint and generated-route TypeScript checks passed.
- `npm run build`: passed; existing missing `metadataBase` warning remains.
- `npm test`: all 10 contact, reveal-order and section-position tests passed.
  Existing Node module-type warnings remain.
- Production Chromium: both languages at 320, 390, 768 and 1440px passed image
  loading, intrinsic aspect ratio, optimized image URL, direction, column order,
  mobile stacking, overflow, three biography paragraphs, link attributes,
  keyboard focus and minimum target-height checks. No runtime exceptions.
- Both profile links emitted native new-tab opening events with the supplied URLs.
  External account availability/content was not independently verified.
- Existing navigation/interaction regression passed for English and Arabic at
  390, 768 and 1440px: smooth section navigation, active state, cancellation,
  browser history, language switching, project top resets, focus, CTA feedback
  and reduced motion. Production smoke checks also passed.

## About screenshots

| Language | Mobile                                | Tablet                                | Desktop                                 |
| -------- | ------------------------------------- | ------------------------------------- | --------------------------------------- |
| English  | [390px](visual/about-copy-en-390.png) | [768px](visual/about-copy-en-768.png) | [1440px](visual/about-copy-en-1440.png) |
| Arabic   | [390px](visual/about-copy-ar-390.png) | [768px](visual/about-copy-ar-768.png) | [1440px](visual/about-copy-ar-1440.png) |
