// Browser regression: INTRO_DEV=1 also expects development-only preview replay.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const origin = process.env.QA_ORIGIN || 'http://localhost:3117';
const cdp = process.env.CDP_ORIGIN || 'http://127.0.0.1:9450';
const development = process.env.INTRO_DEV === '1';
const tab = await (
  await fetch(cdp + '/json/new?about:blank', { method: 'PUT' })
).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve) =>
  ws.addEventListener('open', resolve, { once: true }),
);
let sequence = 0;
const pending = new Map();
const errors = [];
let artworkFailure = false;
ws.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.method === 'Fetch.requestPaused') {
    if (artworkFailure) {
      void send('Fetch.fulfillRequest', {
        requestId: message.params.requestId,
        responseCode: 200,
        responseHeaders: [{ name: 'Content-Type', value: 'image/png' }],
        body: '',
      });
      return;
    }
    setTimeout(() => {
      void send('Fetch.continueRequest', {
        requestId: message.params.requestId,
      });
    }, 2200);
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params);
  if (
    message.method === 'Runtime.consoleAPICalled' &&
    message.params.type === 'error'
  )
    errors.push(message.params);
  if (!message.id) return;
  const task = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) task.reject(Error(JSON.stringify(message.error)));
  else task.resolve(message.result);
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails)
    throw Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const wait = async (expression) => {
  for (let i = 0; i < 160; i++) {
    if (await evaluate(expression)) return;
    await pause(25);
  }
  throw Error(
    'Timed out: ' +
      expression +
      '; ' +
      JSON.stringify(
        await evaluate(
          `({status:window.__heroEntranceStatus,path:location.pathname,visibility:document.visibilityState,animations:document.querySelector('.hero-symbol')?.getAnimations().map(a=>({time:a.currentTime,state:a.playState,pending:a.pending}))})`,
        ),
      ),
  );
};
const navigate = async (path, fresh = false) => {
  if (fresh) await evaluate('sessionStorage.clear()');
  await evaluate('window.__previousDocument=true');
  await send('Page.navigate', { url: origin + path });
  await wait(
    '!window.__previousDocument && document.readyState === "complete" && !!document.querySelector(".hero-symbol")',
  );
};
const active = 'document.documentElement?.dataset.heroEntrance';
const intro = async (path, fresh = true) => {
  await navigate(path, fresh);
  await wait(`${active} === 'playing'`);
};
const report = [];
try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.bringToFront');
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
    window.__introFrames=[];
    new PerformanceObserver(list=>{
      if(!list.getEntries().some(e=>e.name==='first-contentful-paint'))return;
      const image=document.querySelector('.hero-symbol');
      if(image)window.__introFirstPaint={state:document.documentElement.dataset.heroEntrance,
        opacity:getComputedStyle(image).opacity,copy:getComputedStyle(document.querySelector('.hero-copy h1')).opacity};
    }).observe({type:'paint',buffered:true});
    requestAnimationFrame(function sample(){
      const image=document.querySelector('.hero-symbol');
      if(image)window.__introFrames.push({state:document.documentElement.dataset.heroEntrance,
        opacity:getComputedStyle(image).opacity,copy:getComputedStyle(document.querySelector('.hero-copy h1')).opacity});
      if(window.__introFrames.length<8)requestAnimationFrame(sample);
    });
  `,
  });
  await send('Page.navigate', { url: origin + '/services' });
  await wait(
    'document.readyState === "complete" && !!document.querySelector(".hero-symbol")',
  );
  assert.equal(await evaluate(active), undefined, 'direct section skips');
  await navigate('/');
  assert.equal(
    await evaluate(active),
    undefined,
    'section-first tab skips later homepage entry',
  );
  for (const mode of development ? ['normal', 'preview'] : ['normal'])
    for (const width of [1440, 768, 390, 320])
      for (const path of ['/', '/ar']) {
        await send('Emulation.setDeviceMetricsOverride', {
          width,
          height: 900,
          deviceScaleFactor: width === 390 ? 3 : 1,
          mobile: false,
        });
        await intro(
          path + (mode === 'preview' ? '?previewIntro=1' : ''),
          mode === 'normal',
        );
        await wait('!!window.__introFirstPaint');
        const firstFrame = await evaluate('window.__introFirstPaint');
        assert.equal(
          firstFrame.state,
          'playing',
          'intro owns the first content frame',
        );
        assert.ok(
          Number(firstFrame.opacity) >= 0.9,
          'no empty dark first frame',
        );
        assert.equal(firstFrame.copy, '0', 'no completed-homepage flash');
        await evaluate(
          `document.getAnimations().forEach(a => { a.pause(); a.currentTime = 700; })`,
        );
        await evaluate('document.fonts.ready.then(()=>true)');
        const sample = await evaluate(
          `(()=>{const i=document.querySelector('.hero-symbol'),r=i.getBoundingClientRect(),s=document.querySelector('.hero-entrance-slogan'),b=s.getBoundingClientRect(),c=getComputedStyle(s);return {count:document.querySelectorAll('.hero-symbol').length,x:r.x+r.width/2,y:r.y+r.height/2,opacity:getComputedStyle(i).opacity,slogan:c.opacity,fontSize:parseFloat(c.fontSize),weight:c.fontWeight,color:c.color,font:c.fontFamily,gap:b.top-(r.top+r.height*811/1024),lines:b.height/parseFloat(c.lineHeight),fits:s.scrollWidth<=s.clientWidth};})()`,
        );
        assert.equal(sample.count, 1);
        assert.ok(Math.abs(sample.x - width / 2) < 1, JSON.stringify(sample));
        assert.ok(Math.abs(sample.y - 450) < 1, JSON.stringify(sample));
        assert.equal(sample.opacity, '1');
        assert.equal(sample.slogan, '1');
        assert.equal(sample.weight, '400');
        assert.ok(
          sample.fits && sample.lines < 1.1,
          'one readable slogan line',
        );
        assert.ok(Math.abs(sample.gap - 26) < 1, JSON.stringify(sample));
        assert.ok(sample.fontSize >= 16 && sample.fontSize <= 22);
        await mkdir('test-results', { recursive: true });
        const screenshot = await send('Page.captureScreenshot');
        await writeFile(
          `test-results/entrance-${mode}-${path === '/' ? 'en' : 'ar'}-${width}.png`,
          Buffer.from(screenshot.data, 'base64'),
        );
        await evaluate(
          'document.getAnimations().forEach(a=>{a.pause();a.currentTime=1700})',
        );
        const headline = await evaluate(
          'getComputedStyle(document.querySelector(".hero-copy h1")).opacity',
        );
        assert.ok(
          Number(headline) > 0.3 && Number(headline) < 1,
          'headline fades visibly through the landing',
        );
        const landing = await send('Page.captureScreenshot');
        await writeFile(
          `test-results/entrance-landing-${mode}-${path === '/' ? 'en' : 'ar'}-${width}.png`,
          Buffer.from(landing.data, 'base64'),
        );
        if (
          (width === 1440 && path === '/') ||
          (width === 390 && path === '/ar')
        ) {
          for (const time of [0, 1100, 1450, 1900]) {
            await evaluate(
              `document.getAnimations().forEach(a => { a.pause(); a.currentTime = ${time}; })`,
            );
            const frame = await send('Page.captureScreenshot');
            await writeFile(
              `test-results/entrance-timeline-${path === '/' ? 'en' : 'ar'}-${time}.png`,
              Buffer.from(frame.data, 'base64'),
            );
          }
        }
        await evaluate(
          'document.getAnimations().forEach(a => { a.currentTime = 2399; a.play(); })',
        );
        await wait(`!${active}`);
        assert.equal(
          await evaluate(
            'getComputedStyle(document.querySelector(".hero-symbol")).transform',
          ),
          'none',
        );
        const final = await send('Page.captureScreenshot');
        await writeFile(
          `test-results/entrance-final-${path === '/' ? 'en' : 'ar'}-${width}.png`,
          Buffer.from(final.data, 'base64'),
        );
        if (mode === 'normal') {
          await evaluate('window.__previousDocument=true');
          await send('Page.reload');
          await wait(
            '!window.__previousDocument && document.readyState === "complete"',
          );
          assert.equal(await evaluate(active), undefined, 'reload skips');
        }
        report.push({
          mode,
          path,
          width,
          headlineAtLanding: headline,
          ...sample,
        });
      }
  // Same tab already has session state. Preview must replay only in development,
  // including refresh, and must have no effect on production visitors.
  for (const reload of [false, true]) {
    if (reload) await send('Page.reload');
    else if (development) await intro('/?previewIntro=1');
    else await navigate('/?previewIntro=1');
    if (development) {
      await wait(`${active} === 'playing'`);
      await wait(`!${active}`);
    } else {
      await pause(500);
      assert.equal(
        await evaluate(active),
        undefined,
        'production ignores preview',
      );
    }
  }
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await navigate('/', true);
  assert.equal(await evaluate(active), undefined, 'reduced motion skips');
  await send('Emulation.setEmulatedMedia', { features: [] });
  await intro('/');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 420,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await wait(`!${active}`);
  await intro('/');
  await evaluate(`document.querySelector('.hero-actions a').click()`);
  await wait(`location.pathname === '/work' && !${active}`);
  await pause(700);
  assert.ok(
    await evaluate('scrollY > 100'),
    'navigation completes during intro',
  );
  await evaluate('window.__previousDocument=true');
  await send('Page.reload');
  await wait(
    '!window.__previousDocument && document.readyState === "complete"',
  );
  await wait('scrollY > 100');
  assert.equal(await evaluate(active), undefined);
  assert.ok(
    await evaluate('scrollY > 100'),
    'refresh preserves section scroll',
  );
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*hourglass*' }] });
  await evaluate('sessionStorage.clear()');
  await evaluate('window.__previousDocument=true');
  await send('Page.navigate', { url: origin + '/' });
  await wait(
    '!window.__previousDocument && !!document.querySelector(".hero-symbol")',
  );
  await pause(200);
  assert.equal(
    await evaluate(active),
    'pending',
    'cold artwork retains head gate',
  );
  assert.equal(
    await evaluate(
      'getComputedStyle(document.querySelector(".hero-entrance")).display',
    ),
    'none',
  );
  assert.equal(await evaluate('getComputedStyle(document.body).opacity'), '0');
  await wait(`${active} === 'playing'`);
  assert.equal(await evaluate('getComputedStyle(document.body).opacity'), '1');
  await wait(`!${active}`);
  artworkFailure = true;
  await navigate('/', true);
  await wait(`!${active}`);
  assert.equal(
    await evaluate('getComputedStyle(document.body).opacity'),
    '1',
    'failed artwork releases gate',
  );
  assert.equal(
    await evaluate(
      'getComputedStyle(document.querySelector(".hero-copy h1")).opacity',
    ),
    '1',
  );
  await send('Fetch.disable');
  assert.deepEqual(errors, [], 'no runtime/hydration errors');
  await writeFile(
    'test-results/hero-entrance.json',
    JSON.stringify(report, null, 2),
  );
  console.log(
    `Passed: ${report.length} EN/AR normal/preview responsive samples, readable single-line slogans and landing overlap, reload, direct route, reduced motion, resize, navigation interruption, scrolled refresh, runtime/hydration checks.`,
  );
} finally {
  ws.close();
  await fetch(cdp + '/json/close/' + tab.id);
}
