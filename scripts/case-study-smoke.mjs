import assert from 'node:assert/strict';

const origin = process.env.SMOKE_ORIGIN || 'http://localhost:3102';
for (const locale of ['en', 'ar']) {
  const home = locale === 'ar' ? '/ar' : '/';
  const path = `${locale === 'ar' ? '/ar' : ''}/work/bon-marche-pos`;
  const response = await fetch(new URL(path, origin));
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, new RegExp(`<html[^>]+lang="${locale}"`));
  assert.match(html, /<title>Bon Marché POS/);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.equal((html.match(/class="case-placeholder"/g) || []).length, 0);
  assert.equal((html.match(/class="case-image-trigger"/g) || []).length, 6);
  for (const file of [
    'pos-checkout',
    'dashboard',
    'inventory',
    'orders',
    'order-receipt',
    'accounting',
  ]) {
    const asset = `/projects/bon-marche-pos/${file}.png`;
    assert.ok(html.includes(asset), `Missing screenshot: ${file}`);
    assert.equal((await fetch(new URL(asset, origin))).status, 200);
  }
  for (const tech of ['React', 'Electron', 'NestJS', 'PostgreSQL'])
    assert.ok(html.includes(tech));
  for (const section of [
    'work',
    'services',
    'process',
    'about',
    'faq',
    'contact',
  ])
    assert.ok(
      html.includes(`href="${locale === 'ar' ? '/ar' : ''}/${section}"`),
    );
  assert.ok(html.includes('href="/work/bon-marche-pos"'));
  assert.ok(html.includes('href="/ar/work/bon-marche-pos"'));
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
  assert.ok(canonical, 'Canonical metadata must be present');
  assert.equal(new URL(canonical[1], origin).pathname, path);
  const homepage = await (await fetch(new URL(home, origin))).text();
  assert.equal((homepage.match(/class="project-case-link"/g) || []).length, 1);
  assert.ok(homepage.includes(`href="${path}"`));
  const missing = await fetch(
    new URL(`${home === '/' ? '' : home}/work/unknown-project`, origin),
  );
  assert.equal(missing.status, 404);
}
console.log(
  'Case-study smoke checks passed: localized routes, metadata, six screenshot assets, stack, homepage integration, navigation, and missing-project 404s.',
);
