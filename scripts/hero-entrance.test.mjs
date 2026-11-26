import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
const code = ts.transpileModule(
  readFileSync(new URL('../src/lib/hero-entrance.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText;
function scene({
  seen = false,
  env = 'development',
  search = '',
  type = 'navigate',
  path = '/',
  reduced = false,
  complete = true,
  fonts = 'loaded',
  painted = false,
  failAnimation = false,
  failDecode = false,
  decodeResult,
} = {}) {
  const animations = [],
    listeners = new Set(),
    frames = [];
  const element = () => ({
    style: {},
    classList: { contains: () => false },
    animate(keyframes, options) {
      if (failAnimation && animations.length === 1) throw Error('failed');
      const animation = {
        keyframes,
        options,
        cancelled: false,
        pause() {},
        play() {},
        cancel() {
          this.cancelled = true;
        },
      };
      animations.push(animation);
      return animation;
    },
  });
  const image = {
    ...element(),
    complete,
    naturalWidth: complete ? 1536 : 0,
    decode: () =>
      failDecode
        ? Promise.reject(Error('decode failed'))
        : (decodeResult ?? Promise.resolve()),
    getBoundingClientRect: () => ({
      left: 800,
      top: 100,
      width: 560,
      height: 373,
    }),
  };
  const caption = element(),
    backdrop = element(),
    root = { dataset: {} };
  const host = {
    addEventListener: (event, handler, options) => {
      if (!listeners.has(handler) && options?.signal)
        options.signal.addEventListener(
          'abort',
          () => listeners.delete(handler),
          { once: true },
        );
      listeners.add(handler);
    },
    removeEventListener: (event, handler) => listeners.delete(handler),
  };
  const window = { ...host, visualViewport: host, AbortController };
  const context = {
    exports: {},
    process: { env: { NODE_ENV: env } },
    window,
    document: {
      ...host,
      documentElement: root,
      fonts: { status: fonts, ready: Promise.resolve() },
      querySelector: (selector) =>
        selector === '.hero-symbol'
          ? image
          : selector === '.hero-entrance-slogan'
            ? caption
            : backdrop,
      querySelectorAll: () => [element()],
    },
    location: { pathname: path, hash: '', search },
    sessionStorage: { getItem: () => (seen ? '1' : null), setItem() {} },
    performance: {
      getEntriesByType: (kind) =>
        kind === 'paint'
          ? painted
            ? [{ name: 'first-contentful-paint' }]
            : []
          : [{ type }],
    },
    matchMedia: () => ({ ...host, matches: reduced }),
    Element: { prototype: { animate() {} } },
    HTMLImageElement: { prototype: { decode() {} } },
    AbortController,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    PerformanceObserver: class {
      static supportedEntryTypes = ['paint'];
      constructor(callback) {
        frames.push(callback);
      }
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: (callback) => {
      frames.push(callback);
      return frames.length;
    },
    cancelAnimationFrame() {},
    innerWidth: 1440,
    innerHeight: 900,
    scrollY: 0,
    getComputedStyle: () => ({ getPropertyValue: () => '0.22' }),
  };
  runInNewContext(code, context);
  runInNewContext(context.exports.heroEntranceBootstrap, context);
  return {
    ...context.exports,
    root,
    image,
    window,
    animations,
    frames,
    listeners,
  };
}

test('eligibility preserves session, route, locale, history and reduced-motion exclusions', () => {
  assert.equal(scene().window.__heroEntranceEligible, true);
  assert.equal(scene({ path: '/ar' }).window.__heroEntranceEligible, true);
  for (const options of [
    { seen: true },
    { type: 'reload' },
    { type: 'back_forward' },
    { path: '/services' },
    { reduced: true },
  ])
    assert.equal(scene(options).window.__heroEntranceEligible, undefined);
  assert.equal(scene().root.dataset.heroEntrance, 'pending');
  for (const options of [
    { seen: true },
    { reduced: true },
    { path: '/services' },
  ])
    assert.deepEqual(scene(options).root.dataset, {});
});
test('preview overrides session only in development', () => {
  const options = { seen: true, search: '?previewIntro=1', type: 'reload' };
  assert.equal(scene(options).window.__heroEntranceEligible, true);
  assert.equal(
    scene({ ...options, env: 'production' }).window.__heroEntranceEligible,
    undefined,
  );
});
test('failed artwork releases the initial gate without activating the scene', async () => {
  const current = scene({ failDecode: true });
  await current.startHeroEntrance();
  assert.deepEqual(current.root.dataset, {});
  assert.equal(current.animations.length, 0);
});
test('decoded scene waits at zero until visible paint, preserving the timeline and slogan', async () => {
  const current = scene();
  const startup = current.startHeroEntrance();
  assert.equal(current.animations.length, 0, 'no animation before decoding');
  await startup;
  assert.equal(current.root.dataset.heroEntrance, 'playing');
  const [image, slogan] = current.animations;
  assert.ok(current.animations.every((a) => a.currentTime === 0));
  assert.ok(current.animations.every((a) => a.startTime === undefined));
  current.frames[0]({
    getEntries: () => [{ name: 'first-contentful-paint', startTime: 1750 }],
  });
  assert.ok(current.animations.every((a) => a.startTime === 1750));
  assert.equal(image.options.duration, 2400);
  assert.match(
    image.keyframes[0].transform,
    /translate\(-360px, 163.5px\) scale\(/,
  );
  assert.equal(image.keyframes[2].offset, 1200 / 2400);
  assert.equal(image.keyframes[2].easing, 'cubic-bezier(0.45, 0, 0.2, 1)');
  assert.equal(image.keyframes[3].offset, 1700 / 2400);
  assert.ok(slogan.keyframes.every((frame) => !('transform' in frame)));
  assert.equal(slogan.keyframes[3].offset, 900 / 2400);
  assert.equal(slogan.keyframes[4].offset, 1200 / 2400);
  await current.startHeroEntrance();
  assert.equal(current.animations.length, 4, 'cannot replay on hydration');
  image.onfinish();
  assert.deepEqual(current.root.dataset, {});
  assert.ok(current.animations.every((animation) => animation.cancelled));
  assert.equal(current.listeners.size, 0);
});
test('partial animation construction failure immediately leaves normal homepage', async () => {
  const current = scene({ failAnimation: true });
  await current.startHeroEntrance();
  assert.deepEqual(current.root.dataset, {});
  assert.ok(current.animations.every((animation) => animation.cancelled));
});

test('decode latency consumes no animation time in either eligibility mode', async () => {
  for (const options of [{}, { seen: true, search: '?previewIntro=1' }]) {
    let resolveDecode;
    const decodeResult = new Promise((resolve) => {
      resolveDecode = resolve;
    });
    const current = scene({ ...options, decodeResult });
    const startup = current.startHeroEntrance();
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.equal(current.animations.length, 0);
    assert.equal(current.root.dataset.heroEntrance, 'pending');
    resolveDecode();
    await startup;
    assert.ok(
      current.animations.every((animation) => animation.currentTime === 0),
    );
  }
});

test('cancellation during stalled decoding releases the gate and prevents late activation', async () => {
  let resolveDecode;
  const decodeResult = new Promise((resolve) => {
    resolveDecode = resolve;
  });
  const current = scene({ decodeResult });
  const startup = current.startHeroEntrance();
  current.window.__heroEntranceAbort.abort();
  await startup;
  assert.equal(current.window.__heroEntranceStatus, 'decode-unavailable');
  resolveDecode();
  await Promise.resolve();
  assert.deepEqual(current.root.dataset, {});
  assert.equal(current.animations.length, 0);
});

test('cold artwork waits behind the head gate and becomes the first visible scene', async () => {
  let resolveDecode;
  const decodeResult = new Promise((resolve) => {
    resolveDecode = resolve;
  });
  const current = scene({ complete: false, painted: true, decodeResult });
  const startup = current.startHeroEntrance();
  assert.equal(current.root.dataset.heroEntrance, 'pending');
  current.image.complete = true;
  current.image.naturalWidth = 1536;
  resolveDecode();
  await startup;
  assert.equal(current.root.dataset.heroEntrance, 'playing');
  assert.ok(current.animations.every((a) => a.currentTime === 0));
});
