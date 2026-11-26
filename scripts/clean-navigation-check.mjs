// Production CDP regression. No browser-testing package is required.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const origin = process.env.QA_ORIGIN || 'http://localhost:3117';
const debuggerOrigin = process.env.CDP_ORIGIN || 'http://127.0.0.1:9450';
const mobileBreakpoint = 1024;
const drawer = '#navigation-drawer';
const drawerPanel = '.navigation-drawer-panel';
const drawerBackdrop = '.navigation-drawer-backdrop';
const toggle = '.menu-toggle';
const visibleNavigation = () =>
  viewportWidth < mobileBreakpoint
    ? '#mobile-navigation'
    : '#primary-navigation';
const visibleLanguage = () =>
  viewportWidth < mobileBreakpoint ? drawer : '.site-header';
let viewportWidth;
const sections = [
  'home',
  'work',
  'services',
  'process',
  'about',
  'faq',
  'contact',
];
const serviceCopy = [
  {
    title: 'Figma / Adobe XD to Code',
    description:
      'Turning existing layouts into responsive, interactive websites while preserving the original visual direction.',
  },
  {
    title: 'Responsive Website Development',
    description:
      'Building adaptable websites with polished interactions, reusable components, and attention to performance.',
  },
  {
    title: 'Website Design & Development',
    description:
      "Starting without a finished layout? I can help shape the interface and build the website, depending on the project's scope.",
  },
  {
    title: 'Website Interface Improvements',
    description:
      'Refining existing websites through better usability, layout consistency, responsiveness, and interaction details.',
  },
];
const href = (locale, id = 'home') =>
  (locale === 'ar' ? '/ar' : '') +
  (id === 'home' ? (locale === 'ar' ? '' : '/') : `/${id}`);
for (const locale of ['en', 'ar'])
  for (const id of sections) {
    const path = href(locale, id),
      response = await fetch(origin + path),
      html = await response.text();
    assert.equal(response.status, 200, path);
    for (const section of sections)
      assert.ok(
        html.includes(`id="${section}"`),
        `${path} renders full homepage`,
      );
    assert.match(html, new RegExp(`<html[^>]*lang="${locale}"`));
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(canonical);
    assert.equal(new URL(canonical[1], origin).pathname, href(locale));
  }
console.log(
  'All 14 server section entries render one complete homepage with locale-home canonicals.',
);
const tab = await (
  await fetch(debuggerOrigin + '/json/new?about:blank', { method: 'PUT' })
).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let sequence = 0;
const pending = new Map(),
  errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown')
    errors.push(m.params.exceptionDetails);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
    errors.push(m.params.args.map((a) => a.value || a.description));
  if (!m.id) return;
  const p = pending.get(m.id);
  if (!p) return;
  pending.delete(m.id);
  clearTimeout(p.timer);
  if (m.error) p.reject(Error(JSON.stringify(m.error)));
  else p.resolve(m.result);
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++sequence,
      timer = setTimeout(() => reject(Error(method)), 30000);
    pending.set(id, { resolve, reject, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression, userGesture = false) => {
  const r = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture,
  });
  if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const wait = async (expression) => {
  for (let n = 0; n < 150; n++) {
    if (await evaluate(expression)) return;
    await pause(100);
  }
  throw Error(
    `Failed: ${expression}; ${await evaluate('JSON.stringify({path:location.pathname,hash:location.hash,y:scrollY,active:document.querySelector("#primary-navigation [aria-current]")?.getAttribute("href")})')}`,
  );
};
const ready = (locale) =>
  wait(
    `document.readyState==='complete' && document.documentElement.lang==='${locale}' && !!document.querySelector('#contact') && !!document.querySelector('#faq summary[aria-expanded]') && !window.__previousDocument`,
  );
const navigate = async (path, locale) => {
  await evaluate('window.__previousDocument=true');
  await send('Page.navigate', { url: origin + path });
  await ready(locale);
  await evaluate('document.fonts.ready.then(()=>true)');
  await pause(120);
};
const target = (id) =>
  `Math.max(0,Math.min(document.getElementById('${id}').getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),document.documentElement.scrollHeight-innerHeight))`;
const at = (id) =>
  id === 'home' ? 'scrollY<2' : `Math.abs(scrollY-(${target(id)}))<3`;
const committed = (locale, id) =>
  `document.querySelector('.language-switcher a[lang="${locale === 'ar' ? 'en' : 'ar'}"]')?.getAttribute('href')==='${href(locale === 'ar' ? 'en' : 'ar', id)}'`;
const click = async (selector) => {
  assert.ok(
    await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`),
    selector,
  );
  await evaluate(
    `document.querySelector(${JSON.stringify(selector)}).click()`,
    true,
  );
};
const openMenu = async () => {
  if (viewportWidth >= mobileBreakpoint) return;
  if (await evaluate(`document.querySelector('${drawer}').open`)) return;
  await click(toggle);
  await wait(`document.querySelector('${drawer}').open`);
};
const switchLocale = async (locale) => {
  await openMenu();
  await click(`${visibleLanguage()} .language-switcher a[lang="${locale}"]`);
};
const verifyLanguageMotion = async (locale, reduced = false) => {
  await openMenu();
  const mobile = viewportWidth < mobileBreakpoint;
  if (mobile) await waitForOpenMotion();
  const result = await evaluate(
    `(() => {
      const control = document.querySelector('${visibleLanguage()} .language-switcher');
      const highlight = control.querySelector('.language-highlight');
      const active = control.querySelector('[aria-current]');
      const target = control.querySelector('a[lang="${locale}"]');
      const dialog = document.querySelector('${drawer}');
      const panel = document.querySelector('${drawerPanel}');
      const sourceLocale = document.documentElement.lang;
      const matrixX = (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m41;
      const sample = () => {
        const rect = highlight.getBoundingClientRect();
        return {
          x: matrixX(highlight),
          colors: [getComputedStyle(active).color, getComputedStyle(target).color],
          drawerX: matrixX(panel),
          visible: rect.width > 0 && rect.right > 0 && rect.left < innerWidth,
          source: control.isConnected && document.documentElement.lang === sourceLocale,
          open: dialog.open,
        };
      };
      const initial = sample();
      const readAnimations = highlight.getAnimations.bind(highlight);
      // A missing animation snapshot must not bypass the mobile CSS transition.
      if (${mobile}) highlight.getAnimations = () => [];
      target.click();
      const slide = readAnimations().find((animation) => animation.transitionProperty === 'transform');
      if (!slide) return { duration: null, open: dialog.open };
      const frames = [];
      let frame;
      const record = () => {
        frames.push(sample());
        if (frames.length === 1) {
          target.click();
          active.click();
        }
        frame = requestAnimationFrame(record);
      };
      frame = requestAnimationFrame(record);
      const duration = slide.effect.getTiming().duration;
      return slide.finished.then(async () => {
        const final = sample();
        const slideFrameCount = frames.length;
        if (${mobile} && dialog.open)
          await new Promise((resolve) => dialog.addEventListener('close', resolve, { once: true }));
        cancelAnimationFrame(frame);
        return { initial, frames, duration, final, slideFrameCount, closed: !dialog.open };
      });
    })()`,
    true,
  );
  if (reduced) {
    assert.deepEqual(result, { duration: null, open: false });
    return;
  }
  const { initial, frames, duration, final, slideFrameCount, closed } = result;
  assert.ok(duration >= 250 && duration <= 300, `Slide duration ${duration}ms`);
  const delta = final.x - initial.x;
  assert.ok(
    locale === 'ar' ? delta > 40 : delta < -40,
    `Slide delta ${delta}px`,
  );
  const intermediate = frames.slice(0, slideFrameCount).filter((frame) => {
    const progress = (frame.x - initial.x) / delta;
    return progress > 0.05 && progress < 0.95;
  });
  assert.ok(
    intermediate.length >= 3,
    'Moves across successive animation frames',
  );
  assert.ok(
    intermediate.every((frame) => frame.source),
    'Keeps the outgoing selector mounted during motion',
  );
  for (const index of [0, 1])
    assert.ok(
      new Set(
        [initial, ...intermediate, final].map((frame) => frame.colors[index]),
      ).size >= 3,
      'Both label colors interpolate with the highlight',
    );
  if (mobile) {
    assert.ok(
      [...intermediate, final].every(
        (frame) =>
          frame.open &&
          frame.visible &&
          Math.abs(frame.drawerX - initial.drawerX) < 0.1,
      ),
      'Drawer stays still and fully visible through the end of the highlight slide',
    );
    const exit = frames
      .slice(slideFrameCount)
      .filter((frame) => Math.abs(frame.drawerX - initial.drawerX) > 1);
    assert.ok(exit.length >= 3, 'Drawer closes through successive frames');
    assert.ok(
      exit.every(
        (frame) =>
          frame.open && frame.source && Math.abs(frame.x - final.x) < 0.1,
      ),
      'Drawer exits with the highlight settled and the original locale still mounted',
    );
    assert.ok(closed, 'Drawer closes before navigation');
  }
  console.log(
    `Locale motion to ${locale}/${viewportWidth}: ${duration}ms, ${intermediate.length} intermediate frames, ${delta}px`,
  );
};
const go = async (locale, id) => {
  await openMenu();
  await click(`${visibleNavigation()} a[href="${href(locale, id)}"]`);
  await wait(
    `location.pathname==='${href(locale, id)}' && !location.hash && (${at(id)})`,
  );
  await pause(80);
  await wait(committed(locale, id));
};
const keypress = async (key, modifiers = 0) => {
  for (const type of ['keyDown', 'keyUp'])
    await send('Input.dispatchKeyEvent', {
      type,
      key,
      modifiers,
      windowsVirtualKeyCode: key === 'Tab' ? 9 : 27,
    });
};
const motionFor = (button, times) =>
  evaluate(
    `(() => {
  const dialog = document.querySelector('${drawer}');
  const panel = dialog.querySelector('${drawerPanel}');
  const backdrop = dialog.querySelector('${drawerBackdrop}');
  const content = panel.querySelector('.navigation-drawer-inner');
  const link = content.querySelector('#mobile-navigation a');
  document.querySelector('${button}').click();
  const [slide] = panel.getAnimations();
  const [fade] = backdrop.getAnimations();
  const animations = [slide, fade];
  animations.forEach(animation => animation.pause());
  const samples = ${JSON.stringify(times)}.map(time => {
    slide.currentTime = time;
    fade.currentTime = Math.min(time, 220);
    const rect = panel.getBoundingClientRect();
    return {
      x: rect.x, right: rect.right,
      linkOffset: link.getBoundingClientRect().x - rect.x,
      backdropOpacity: Number(getComputedStyle(backdrop).opacity),
      contentVisible: content.checkVisibility({opacityProperty: true}) && link.checkVisibility({opacityProperty: true}),
      modal: dialog.matches(':modal'),
    };
  });
  animations.forEach(animation => {
    animation.currentTime = 0;
    animation.play();
  });
  return {
    durations: animations.map(animation => animation.effect.getTiming().duration),
    samples,
  };
})()`,
    true,
  );
const assertCohesiveMotion = ({ samples }, direction) => {
  assert.ok(
    samples.every(
      (sample) =>
        sample.modal &&
        sample.contentVisible &&
        Math.abs(sample.linkOffset - samples[0].linkOffset) < 0.1,
    ),
    JSON.stringify(samples),
  );
  assert.ok(
    samples
      .slice(1)
      .every((sample, index) => (sample.x - samples[index].x) * direction > 0),
    JSON.stringify(samples),
  );
  assert.ok(
    samples.some(
      ({ backdropOpacity }) => backdropOpacity > 0 && backdropOpacity < 1,
    ),
  );
};
const waitForOpenMotion = () =>
  wait(`!document.querySelector('${drawerPanel}').getAnimations().length`);
const verifyHeader = async (locale, width) => {
  const mobile = width < mobileBreakpoint;
  const visible = (selector) =>
    `!!document.querySelector('${selector}').getClientRects().length`;
  assert.equal(await evaluate(visible(toggle)), mobile);
  assert.equal(
    await evaluate(visible('.site-header .language-switcher')),
    !mobile,
  );
  assert.equal(await evaluate(visible('#primary-navigation')), !mobile);
  assert.equal(await evaluate(visible(drawer)), false);
  await evaluate(`scrollTo(0, 140)`);
  await wait(
    `getComputedStyle(document.querySelector('.site-header')).backgroundColor === 'rgba(6, 8, 23, 0.99)'`,
  );
  const headerStyle = await evaluate(`(() => {
    const style = getComputedStyle(document.querySelector('.site-header'));
    return [style.backdropFilter, style.transitionProperty, style.transitionDuration, style.borderBottomWidth, style.boxShadow];
  })()`);
  assert.deepEqual(headerStyle, [
    'blur(16px)',
    'background-color',
    '0.3s',
    '0px',
    'none',
  ]);
  if (!mobile) {
    const layout = await evaluate(`(() => {
      const nodes = ['.site-header .brand', '#primary-navigation', '.header-tools']
        .map(selector => document.querySelector(selector).getBoundingClientRect())
        .sort((a, b) => a.left - b.left);
      return nodes.slice(1).map((node, index) => node.left - nodes[index].right);
    })()`);
    assert.ok(
      layout.every((gap) => gap >= 20),
      `Desktop header gaps: ${layout}`,
    );
    return;
  }
  await evaluate('scrollTo(0, 0)');
  const hitTest = () =>
    evaluate(`(() => {
      const button = document.querySelector('${toggle}');
      const rect = button.getBoundingClientRect();
      const y = rect.top + rect.height / 2;
      const target = document.elementFromPoint(rect.left + rect.width / 2, y);
      const gapTarget = document.elementFromPoint(innerWidth / 2, y);
      return {button: target?.closest('${toggle}') === button, headerOwnsGap: !!gapTarget?.closest('.site-header')};
    })()`);
  assert.deepEqual(await hitTest(), { button: true, headerOwnsGap: false });
  await evaluate(
    `scrollTo(0, 140); document.querySelector('${toggle}').focus({ preventScroll: true })`,
  );
  await wait(
    "document.querySelector('.site-header').classList.contains('is-scrolled')",
  );
  assert.deepEqual(await hitTest(), { button: true, headerOwnsGap: false });
  const headerWidth = await evaluate(
    "document.querySelector('.header-inner').getBoundingClientRect().width",
  );
  const rtl = locale === 'ar';
  const opening = await motionFor(toggle, [0, 80, 160, 379]);
  assert.deepEqual(opening.durations, [380, 220]);
  assertCohesiveMotion(opening, rtl ? 1 : -1);
  assert.ok(
    Math.abs(rtl ? opening.samples[0].right : opening.samples[0].x - width) < 1,
  );
  assert.equal(opening.samples[0].backdropOpacity, 0);
  assert.equal(opening.samples.at(-1).backdropOpacity, 1);
  await waitForOpenMotion();
  const geometry = await evaluate(`(() => {
    const dialog = document.querySelector('${drawer}');
    const rect = dialog.querySelector('${drawerPanel}').getBoundingClientRect();
    const close = dialog.querySelector('.drawer-close').getBoundingClientRect();
    const cta = dialog.querySelector('.nav-cta svg');
    const hero = document.querySelector('.hero-actions .button--secondary svg');
    return {
      width: rect.width, height: rect.height, left: rect.left, right: rect.right,
      viewport: [innerWidth, innerHeight],
      direction: getComputedStyle(dialog).direction,
      labels: [...dialog.querySelectorAll('#mobile-navigation a:not(.nav-cta)')].map(a => a.textContent),
      desktopLabels: [...document.querySelectorAll('#primary-navigation a:not(.nav-cta)')].map(a => a.textContent),
      closeSize: [close.width, close.height],
      sameArrow: cta.isEqualNode(hero) && getComputedStyle(cta).scale === getComputedStyle(hero).scale,
      activeLanguage: dialog.querySelector('.language-switcher a[aria-current]').lang,
      overflow: getComputedStyle(document.documentElement).overflow,
    };
  })()`);
  assert.equal(geometry.direction, locale === 'ar' ? 'rtl' : 'ltr');
  assert.ok(Math.abs(geometry.width - Math.min(width * 0.85, 340)) < 1);
  assert.equal(geometry.height, geometry.viewport[1]);
  assert.ok(
    Math.abs(
      locale === 'ar' ? geometry.left : geometry.right - geometry.viewport[0],
    ) < 1,
  );
  assert.deepEqual(geometry.labels, geometry.desktopLabels);
  assert.ok(geometry.closeSize.every((size) => size >= 44));
  assert.equal(geometry.sameArrow, true);
  assert.equal(geometry.activeLanguage, locale);
  assert.equal(geometry.overflow, 'hidden');
  assert.equal(
    await evaluate(
      "document.querySelector('.header-inner').getBoundingClientRect().width",
    ),
    headerWidth,
  );
  assert.ok(await evaluate("document.activeElement.matches('.drawer-close')"));
  await evaluate(`document.querySelector('${drawer} .brand').focus()`);
  await keypress('Tab', 8);
  assert.ok(
    await evaluate(
      `document.activeElement.matches('${drawer} .language-switcher a[lang="ar"]')`,
    ),
  );
  await keypress('Tab');
  assert.ok(
    await evaluate(`document.activeElement.matches('${drawer} .brand')`),
  );
  const outsideX = locale === 'ar' ? width - 10 : 10;
  await send('Input.dispatchMouseEvent', {
    type: 'mouseWheel',
    x: outsideX,
    y: 100,
    deltaX: 0,
    deltaY: 450,
  });
  await pause(100);
  assert.equal(await evaluate('scrollY'), 140);
  await keypress('Escape');
  await wait(`!document.querySelector('${drawer}').open`);
  assert.ok(await evaluate(`document.activeElement.matches('${toggle}')`));
  assert.equal(await evaluate('scrollY'), 140);
  assert.equal(
    await evaluate('getComputedStyle(document.documentElement).overflow'),
    'visible',
  );
  await openMenu();
  await waitForOpenMotion();
  for (const type of ['mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', {
      type,
      x: outsideX,
      y: 100,
      button: 'left',
      clickCount: 1,
    });
  await wait(`!document.querySelector('${drawer}').open`);
  assert.ok(await evaluate(`document.activeElement.matches('${toggle}')`));
  await openMenu();
  await waitForOpenMotion();
  const closing = await motionFor('.drawer-close', [0, 80, 170, 279]);
  assert.deepEqual(closing.durations, [280, 220]);
  assertCohesiveMotion(closing, rtl ? -1 : 1);
  const last = closing.samples.at(-1);
  assert.ok(Math.abs(rtl ? last.right : last.x - width) < 3);
  assert.equal(closing.samples[0].backdropOpacity, 1);
  assert.equal(last.backdropOpacity, 0);
  await wait(`!document.querySelector('${drawer}').open`);
  assert.ok(await evaluate(`document.activeElement.matches('${toggle}')`));
  if (width === 390) {
    const rapid = await evaluate(
      `(async () => {
      const dialog = document.querySelector('${drawer}');
      const panel = dialog.querySelector('${drawerPanel}');
      const opener = document.querySelector('${toggle}');
      const closer = dialog.querySelector('.drawer-close');
      opener.click();
      const [entry] = panel.getAnimations();
      entry.pause();
      entry.currentTime = 90;
      const before = panel.getBoundingClientRect().x;
      closer.click();
      const [exit] = panel.getAnimations();
      exit.pause();
      exit.currentTime = 0;
      const after = panel.getBoundingClientRect().x;
      closer.click();
      opener.click();
      const sameExit = panel.getAnimations()[0] === exit;
      const heldForPaint = exit.finished.then(() => new Promise(resolve => {
        requestAnimationFrame(() => resolve(dialog.matches(':modal')));
      }));
      exit.finish();
      return { noJump: Math.abs(before - after) < 0.1, sameExit, heldForPaint: await heldForPaint };
    })()`,
      true,
    );
    assert.deepEqual(rapid, {
      noJump: true,
      sameExit: true,
      heldForPaint: true,
    });
    await wait(`!document.querySelector('${drawer}').open`);
    await openMenu();
    await click('.drawer-close');
    await wait(`!document.querySelector('${drawer}').open`);
    assert.ok(await evaluate(`document.activeElement.matches('${toggle}')`));
  }
};
const measurements = [];
try {
  await mkdir('test-results', { recursive: true });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.bringToFront');
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
  for (const locale of (process.env.NAV_LOCALES || 'en,ar').split(','))
    for (const width of (process.env.NAV_WIDTHS || '320,390,768,1024,1440')
      .split(',')
      .map(Number)) {
      viewportWidth = width;
      await send('Emulation.setDeviceMetricsOverride', {
        width,
        height: 1000,
        deviceScaleFactor: 1,
        mobile: false,
      });
      for (const id of sections) {
        await navigate(href(locale, id), locale);
        await wait(at(id));
        assert.equal(
          await evaluate('document.documentElement.scrollWidth<=innerWidth'),
          true,
          `${locale}/${width}/${id} overflow`,
        );
        if (id !== 'home')
          await wait(
            `document.querySelector('#primary-navigation [aria-current]')?.getAttribute('href')==='${href(locale, id)}'`,
          );
      }
      console.log(`Direct clean entries passed: ${locale}/${width}`);
      await navigate(href(locale), locale);
      await verifyHeader(locale, width);
      console.log(`Responsive header passed: ${locale}/${width}`);
      await navigate(href(locale, 'services'), locale);
      for (const progress of [0, 0.5]) {
        await evaluate(
          `scrollTo({top:(${target('services')})+document.getElementById('services').offsetHeight*${progress},behavior:'instant'})`,
        );
        await pause(150);
        const y = await evaluate('scrollY');
        await evaluate('window.__previousDocument=true');
        await send('Page.reload');
        await ready(locale);
        await evaluate('document.fonts.ready.then(()=>true)');
        await wait(`Math.abs(scrollY-${y})<4`);
        assert.equal(await evaluate('history.scrollRestoration'), 'auto');
      }
      console.log(`Native refresh at start/middle passed: ${locale}/${width}`);
      await navigate(href(locale), locale);
      await evaluate(
        `window.__historyEvents=[];window.addEventListener('popstate',()=>window.__historyEvents.push({path:location.pathname,state:history.state}));window.__mainNode=document.querySelector('main');window.__faqNode=document.querySelector('#faq details');window.__faqNode.open=true;window.__motion=[];window.addEventListener('portfolio-navigation-start',()=>{window.__start=performance.now()});window.addEventListener('portfolio-navigation-end',()=>{if(window.__start)window.__motion.push(performance.now()-window.__start)})`,
      );
      for (const id of ['work', 'services', 'about']) {
        await go(locale, id);
        assert.equal(
          await evaluate(
            `window.__mainNode===document.querySelector('main') && window.__faqNode===document.querySelector('#faq details') && window.__faqNode.open`,
          ),
          true,
          'Section navigation preserves DOM/state',
        );
      }
      for (const id of ['services', 'work', 'home']) {
        await evaluate('history.back()');
        await wait(`location.pathname==='${href(locale, id)}' && (${at(id)})`);
        await wait(committed(locale, id));
      }
      for (const id of ['work', 'services', 'about']) {
        await evaluate('history.forward()');
        await wait(`location.pathname==='${href(locale, id)}' && (${at(id)})`);
        await wait(committed(locale, id));
      }
      const times = await evaluate('window.__motion');
      assert.ok(
        times.some((t) => t >= 330 && t <= 550),
        `420ms navigation: ${times}`,
      );
      measurements.push({ locale, width, times });
      const historyLength = await evaluate('history.length');
      await go(locale, 'about');
      assert.equal(
        await evaluate('history.length'),
        historyLength,
        'Same route does not duplicate history',
      );
      await go(locale, 'services');
      await evaluate(
        `scrollTo({top:(${target('about')})+document.getElementById('about').offsetHeight*.2,behavior:'instant'})`,
      );
      await wait(
        `document.querySelector('#primary-navigation [aria-current]')?.getAttribute('href')==='${href(locale, 'about')}'`,
      );
      assert.equal(
        await evaluate('location.pathname'),
        href(locale, 'services'),
        'Manual scroll never rewrites pathname',
      );
      const other = locale === 'en' ? 'ar' : 'en';
      const beforeSwitch = await send('Page.getNavigationHistory');
      const sourceEntry = beforeSwitch.entries[beforeSwitch.currentIndex].id;
      await verifyLanguageMotion(other);
      await wait(
        `document.documentElement.lang==='${other}' && location.pathname==='${href(other, 'services')}' && sessionStorage.getItem('portfolio-language-position')===null`,
      );
      const progress = await evaluate(
        `(scrollY-(${target('about')}))/document.getElementById('about').offsetHeight`,
      );
      assert.ok(
        Math.abs(progress - 0.2) < 0.04,
        `Locale reading position ${progress}`,
      );
      const afterSwitch = await send('Page.getNavigationHistory');
      assert.equal(
        afterSwitch.entries[afterSwitch.currentIndex - 1]?.id,
        sourceEntry,
        'Rapid repeat activation commits only one locale navigation',
      );
      await verifyLanguageMotion(locale);
      await wait(
        `document.documentElement.lang==='${locale}' && location.pathname==='${href(locale, 'services')}' && sessionStorage.getItem('portfolio-language-position')===null`,
      );
      if (width < mobileBreakpoint) {
        await openMenu();
        await waitForOpenMotion();
        await switchLocale(other);
        await click('.drawer-close');
        await wait(
          `!document.querySelector('${drawer}').open && !document.querySelector('${drawer} .language-switcher').hasAttribute('data-target-segment')`,
        );
        assert.equal(
          await evaluate('location.pathname'),
          href(locale, 'services'),
        );
      }
      await go(locale, 'work');
      const workY = await evaluate('scrollY');
      await click('.project-case-link');
      await wait(
        `location.pathname==='${href(locale, 'work')}/bon-marche-pos' && !!document.querySelector('.case-study') && scrollY<2`,
      );
      await evaluate('history.back()');
      await wait(
        `location.pathname==='${href(locale, 'work')}' && !!document.querySelector('#home') && Math.abs(scrollY-${workY})<4`,
      );
      await click('.project-case-link');
      await wait(`!!document.querySelector('.case-study') && scrollY<2`);
      await click('.case-back');
      await wait(
        `location.pathname==='${href(locale, 'work')}' && (${at('work')})`,
      );
      await go(locale, 'about');
      await click('.site-header .brand');
      await wait(
        `location.pathname==='${href(locale)}' && !location.hash && scrollY<2`,
      );
      await click('.hero-actions .button');
      await wait(
        `location.pathname==='${href(locale, 'work')}' && (${at('work')})`,
      );
      await click(`.footer-bottom a[href="${href(locale, 'contact')}"]`);
      await wait(
        `location.pathname==='${href(locale, 'contact')}' && (${at('contact')})`,
      );
      await click('.back-top');
      await wait(`location.pathname==='${href(locale)}' && scrollY<2`);
      if (width < mobileBreakpoint) {
        await openMenu();
        await wait(
          `document.querySelector('.menu-toggle').getAttribute('aria-expanded')==='true'`,
        );
        await go(locale, 'faq');
        assert.equal(
          await evaluate(
            `document.querySelector('.menu-toggle').getAttribute('aria-expanded')`,
          ),
          'false',
        );
        assert.equal(
          await evaluate(
            `document.querySelector('${visibleNavigation()} a[aria-current="location"]')?.getAttribute('href')`,
          ),
          href(locale, 'faq'),
        );
      }
      await evaluate(
        `document.querySelectorAll('#faq summary')[0].click();document.querySelectorAll('#faq summary')[1].click()`,
      );
      await pause(120);
      assert.equal(
        await evaluate(
          `document.querySelectorAll('#faq details[open]').length`,
        ),
        2,
        'Independent FAQ',
      );
      const cards = await evaluate(
        `[...document.querySelectorAll('#services .service-card')].map(e=>({title:e.querySelector('h3').textContent,description:e.querySelector('p').textContent}))`,
      );
      assert.equal(cards.length, 4);
      if (locale === 'en') assert.deepEqual(cards, serviceCopy);
      await evaluate(
        `document.querySelector('#services').scrollIntoView({behavior:'instant'})`,
      );
      await pause(1000);
      const screenshot = await send('Page.captureScreenshot', {
        format: 'png',
      });
      await writeFile(
        `test-results/clean-services-${locale}-${width}.png`,
        Buffer.from(screenshot.data, 'base64'),
      );
      await send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
      });
      if (width < mobileBreakpoint) {
        await openMenu();
        assert.equal(
          await evaluate(
            `document.querySelector('${drawer}').getAnimations({ subtree: true }).length`,
          ),
          0,
        );
      }
      await go(locale, 'services');
      assert.ok(await evaluate(at('services')));
      await verifyLanguageMotion(other, true);
      await wait(
        `document.documentElement.lang==='${other}' && location.pathname==='${href(other, 'services')}' && sessionStorage.getItem('portfolio-language-position')===null`,
      );
      await send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
      });
      await navigate(href(locale) + '#services', locale);
      await wait(
        `location.pathname==='${href(locale, 'services')}' && !location.hash && (${at('services')})`,
      );
      console.log(
        `History/state, manual spy, locale position, case/back, CTAs/logo/footer, FAQ, Services, mobile and reduced motion passed: ${locale}/${width}`,
      );
    }
  for (const locale of ['en', 'ar']) {
    const other = locale === 'en' ? 'ar' : 'en';
    await send('Page.navigate', {
      url: origin + href(locale, 'work') + '/bon-marche-pos',
    });
    await wait(
      `document.readyState==='complete' && document.documentElement.lang==='${locale}' && !!document.querySelector('.case-study')`,
    );
    await evaluate('document.fonts.ready.then(()=>true)');
    await pause(250);
    await evaluate(
      `scrollTo({top:(${target('overview')})+document.getElementById('overview').offsetHeight*.2,behavior:'instant'})`,
    );
    await switchLocale(other);
    await wait(
      `document.documentElement.lang==='${other}' && location.pathname==='${href(other, 'work')}/bon-marche-pos' && sessionStorage.getItem('portfolio-language-position')===null`,
    );
    const progress = await evaluate(
      `(scrollY-(${target('overview')}))/document.getElementById('overview').offsetHeight`,
    );
    assert.ok(
      Math.abs(progress - 0.2) < 0.04,
      'Case-study locale reading position',
    );
    await click('.site-header .brand');
    await wait(
      `location.pathname==='${href(other)}' && !!document.querySelector('#home') && scrollY<2`,
    );
    console.log(
      `Case-study locale progress and localized logo-to-hero passed: ${locale}`,
    );
  }
  assert.deepEqual(errors, [], 'No browser runtime/hydration errors');
  await writeFile(
    'test-results/clean-navigation.json',
    JSON.stringify(measurements, null, 2),
  );
} catch (error) {
  const history = await send('Page.getNavigationHistory');
  const details = await evaluate(
    '({events:window.__historyEvents,state:history.state,length:history.length})',
  );
  await writeFile(
    'test-results/history-failure.json',
    JSON.stringify({ history, details }, null, 2),
  );
  console.log(
    'History diagnostic',
    JSON.stringify({
      index: history.currentIndex,
      entries: history.entries.slice(-8).map((e) => e.url),
      events: details.events?.map((e) => e.path),
      length: details.length,
    }),
  );
  throw error;
} finally {
  ws.close();
  await fetch(debuggerOrigin + '/json/close/' + tab.id);
}
