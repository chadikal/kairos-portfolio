import assert from 'node:assert/strict';
import test from 'node:test';
import { contactHref } from '../src/content/contact.ts';

test('normalizes an international WhatsApp number', () => {
  assert.equal(
    contactHref('whatsapp', '+961 76 783 031'),
    'https://wa.me/96176783031',
  );
  assert.equal(
    contactHref('whatsapp', 'https://wa.me/96176783031'),
    'https://wa.me/96176783031',
  );
});
test('preserves a confirmed profile URL and encodes email as mailto', () => {
  assert.equal(
    contactHref('instagram', 'https://www.instagram.com/example?utm_source=qr'),
    'https://www.instagram.com/example?utm_source=qr',
  );
  assert.equal(
    contactHref('email', ' hello@example.com '),
    'mailto:hello@example.com',
  );
});
test('missing and unsafe destinations stay unavailable', () => {
  for (const kind of ['instagram', 'whatsapp', 'email'])
    assert.equal(contactHref(kind, ''), undefined);
  for (const url of [
    'javascript:alert(1)',
    'http://instagram.com/example',
    'https://instagram.com.evil.test/example',
    'https://user:password@instagram.com/example',
    'https://instagram.com/',
  ]) {
    assert.equal(contactHref('instagram', url), undefined);
  }
  assert.equal(contactHref('whatsapp', '123'), undefined);
  assert.equal(
    contactHref('email', 'hello@example.com?subject=injected'),
    undefined,
  );
});
