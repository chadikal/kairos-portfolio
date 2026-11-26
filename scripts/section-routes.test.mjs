import assert from 'node:assert/strict';
import test from 'node:test';
import {
  homepageSections,
  sectionHref,
  parseSectionRoute,
  navigationSection,
} from '../src/lib/section-routes.ts';

test('clean section links round-trip in both locales', () => {
  for (const locale of ['en', 'ar'])
    for (const section of homepageSections) {
      const href = sectionHref(locale, section);
      assert.deepEqual(parseSectionRoute(href), { locale, section });
      assert.equal(href.includes('#'), false);
      assert.equal(navigationSection(href), section);
    }
});
test('case studies, assets and unknown paths are never treated as homepage entries', () => {
  for (const path of [
    '/work/bon-marche-pos',
    '/ar/work/bon-marche-pos',
    '/unknown',
    '/brand/image.png',
    '/api/contact',
  ])
    assert.equal(parseSectionRoute(path), null);
});
test('legacy section identifiers and trailing slashes remain recognizable', () => {
  assert.equal(navigationSection('/ar/#services'), 'services');
  assert.deepEqual(parseSectionRoute('/ar/about/'), {
    locale: 'ar',
    section: 'about',
  });
  assert.deepEqual(parseSectionRoute('/en'), { locale: 'en', section: 'home' });
});
