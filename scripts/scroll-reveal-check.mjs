// Production-browser regression and descriptive timing capture. No dependencies.
// Start isolated Chrome with --remote-debugging-port=9437, then set QA_ORIGIN.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const origin = process.env.QA_ORIGIN || 'http://localhost:3102';
const baseline = process.env.REVEAL_BASELINE === '1';
const presence = process.env.REVEAL_PRESENCE === '1';
const groups = process.env.REVEAL_GROUPS === '1';
const sequenceMode = process.env.REVEAL_SEQUENCE === '1';
const captureName =
  process.env.REVEAL_CAPTURE || (baseline ? 'before' : 'after');
const tabs = await (
  await fetch(`${process.env.CDP_ORIGIN || 'http://127.0.0.1:9437'}/json/list`)
).json();
const ws = new WebSocket(
  tabs.find((tab) => tab.type === 'page').webSocketDebuggerUrl,
);
await new Promise((resolve) =>
  ws.addEventListener('open', resolve, { once: true }),
);
let sequence = 0;
let screencastFrames = [];
const pending = new Map();
const errors = [];
ws.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.method === 'Page.screencastFrame') {
    screencastFrames.push(message.params);
    ws.send(
      JSON.stringify({
        id: ++sequence,
        method: 'Page.screencastFrameAck',
        params: { sessionId: message.params.sessionId },
      }),
    );
  }
  if (message.method === 'Runtime.exceptionThrown')
    errors.push(message.params.exceptionDetails);
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  clearTimeout(request.timer);
  if (message.error) request.reject(new Error(JSON.stringify(message.error)));
  else request.resolve(message.result);
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(
      () => reject(new Error(`Timeout: ${method}`)),
      30000,
    );
    pending.set(id, { resolve, reject, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails)
    throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (expression) => {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate(expression)) return;
    await pause(100);
  }
  throw new Error(`Condition failed: ${expression}`);
};
const load = async (path) => {
  await send('Page.navigate', { url: `${origin}${path}` });
  await waitFor(
    "document.readyState==='complete' && !!document.querySelector('#contact')",
  );
  await evaluate('document.fonts.ready.then(()=>true)');
  await pause(900);
};
const visible =
  "[...document.querySelectorAll('[data-reveal]')].every(e=>getComputedStyle(e).opacity==='1')";
const results = [];
const injectedScripts = [];

try {
  await send('Page.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Runtime.discardConsoleEntries');
  await send('Runtime.enable');
  // Instrument before hydration. Measurements belong only to this QA session.
  const instrumentation = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.reveals=[]; window.longTasks=[]; window.shifts=[];
      const original=Element.prototype.animate;
      Element.prototype.animate=function(frames,options){
        if(this.hasAttribute('data-reveal')) {
          const r=this.getBoundingClientRect();
          const record={section:this.closest('section')?.id,kind:this.dataset.revealKind||'standard',top:r.top,bottom:r.bottom,viewport:innerHeight,delay:options.delay,duration:options.duration,distance:parseFloat(frames[0].transform.replace('translateY(','')),easing:options.easing};
          const group=this.closest('[data-reveal-group]');
          if(group) Object.assign(record,{group:group.closest('section').id,domIndex:[...group.querySelectorAll('[data-reveal-kind="card"]')].indexOf(this),left:r.left,right:r.right});
          window.reveals.push(record);
          const startScroll=scrollY;
          const animation=original.call(this,frames,options);
          record.requestedAt=performance.now();
          const onset=()=>{
            if(animation.playState==='idle')return;
            if((animation.effect.getComputedTiming().progress||0)>0){record.actualStart=performance.now();record.actualEpoch=performance.timeOrigin+record.actualStart;}
            else requestAnimationFrame(onset);
          };
          requestAnimationFrame(onset);
          const sample=()=>{
            const top=record.top+startScroll-scrollY;
            if(top<=innerHeight-24){
              const progress=animation.effect.getComputedTiming().progress ?? (animation.currentTime>=options.delay+options.duration?1:0);
              record.firstVisible={opacity:progress,translation:record.distance*(1-progress),remainingMs:Math.max(0,options.delay+options.duration-(animation.currentTime||0))};
              setTimeout(()=>{record.firstVisible.waitAfterEntryMs=Math.max(0,options.delay-Number(animation.currentTime));},50);
            }else requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
          return animation;
        }
        return original.call(this,frames,options);
      };
      new PerformanceObserver(list=>window.longTasks.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask',buffered:true});
      new PerformanceObserver(list=>window.shifts.push(...list.getEntries().filter(e=>!e.hadRecentInput).map(e=>({start:e.startTime,value:e.value})))).observe({type:'layout-shift',buffered:true});
    `,
  });
  injectedScripts.push(instrumentation.identifier);
  for (const width of (process.env.REVEAL_WIDTHS || '1440,390')
    .split(',')
    .map(Number)) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: groups || sequenceMode ? 700 : width < 768 ? 844 : 1000,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    for (const locale of ['en', 'ar']) {
      const path = locale === 'ar' ? '/ar' : '/';
      await load(path);
      assert.equal(
        await evaluate('document.documentElement.dir'),
        locale === 'ar' ? 'rtl' : 'ltr',
      );
      if (sequenceMode) {
        for (const section of ['work', 'services', 'process', 'contact']) {
          await load(path);
          const recordFrames =
            section === 'services' && (width === 1440 || width === 390);
          if (recordFrames) {
            screencastFrames = [];
            await send('Page.startScreencast', {
              format: 'jpeg',
              quality: 70,
              maxWidth: 1440,
              maxHeight: 700,
              everyNthFrame: 1,
            });
          }
          await evaluate(
            `document.documentElement.style.scrollBehavior='auto';const group=document.querySelector('#${section} [data-reveal-group]');window.scrollTo({top:group.getBoundingClientRect().top+scrollY-innerHeight-220,behavior:'instant'})`,
          );
          for (let step = 0; step < 10; step++) {
            await send('Input.dispatchMouseEvent', {
              type: 'mouseWheel',
              x: width / 2,
              y: 400,
              deltaX: 0,
              deltaY: 120,
            });
            await pause(100);
            if (
              await evaluate(
                `window.reveals.some(item=>item.group==='${section}')`,
              )
            )
              break;
          }
          const frames = [];
          for (let frame = 0; frame < 7; frame++) {
            const state = await evaluate(
              `({time:performance.now(),cards:[...document.querySelectorAll('#${section} [data-reveal-kind=card]')].map(element=>({opacity:Number(getComputedStyle(element).opacity),transform:getComputedStyle(element).transform,top:element.getBoundingClientRect().top}))})`,
            );
            frames.push(state);
            if (frame < 3)
              await send('Input.dispatchMouseEvent', {
                type: 'mouseWheel',
                x: width / 2,
                y: 400,
                deltaX: 0,
                deltaY: 60,
              });
            await pause(100);
          }
          await pause(600);
          const records = await evaluate(
            `window.reveals.filter(item=>item.group==='${section}')`,
          );
          const filmstrip = [];
          if (recordFrames) {
            await send('Page.stopScreencast');
            await mkdir('docs/visual', { recursive: true });
            for (const target of [90, 250, 410, 570, 730]) {
              const shot = screencastFrames.reduce((best, current) =>
                Math.abs(
                  current.metadata.timestamp * 1000 -
                    records[0].actualEpoch -
                    target,
                ) <
                Math.abs(
                  best.metadata.timestamp * 1000 -
                    records[0].actualEpoch -
                    target,
                )
                  ? current
                  : best,
              );
              const path =
                'docs/visual/' +
                captureName +
                '-' +
                locale +
                '-' +
                width +
                '-t' +
                target +
                '.jpg';
              await writeFile(path, Buffer.from(shot.data, 'base64'));
              filmstrip.push({
                path,
                elapsed:
                  shot.metadata.timestamp * 1000 - records[0].actualEpoch,
              });
            }
          }
          const sameRow = records.filter(
            (item) => Math.abs(item.top - records[0]?.top) < 8,
          );
          const differences = sameRow
            .slice(1)
            .map((item, index) =>
              Math.round(item.actualStart - sameRow[index].actualStart),
            );
          if (!baseline && sameRow.length > 1)
            assert.ok(
              differences.every(
                (value) =>
                  value >= (width < 768 ? 75 : 125) &&
                  value <= (width < 768 ? 140 : 200),
              ),
              'Rendered animation onsets retain the intended stagger during ordinary scrolling',
            );
          results.push({
            width,
            locale,
            section,
            differences,
            records,
            frames,
            filmstrip,
          });
          console.log(
            `${locale} ${width} ${section}: observed onset gaps ${differences.join(',') || 'single card'}ms`,
          );
        }
        continue;
      }
      if (groups) {
        for (const section of ['work', 'services', 'process', 'contact']) {
          await load(path);
          const expected = await evaluate(`(() => {
            const group=document.querySelector('#${section} [data-reveal-group]');
            [...group.children].forEach((child,index)=>child.style.order=String(group.children.length-index));
            const items=[...group.querySelectorAll('[data-reveal-kind="card"]')].map((element,index)=>({index,rect:element.getBoundingClientRect()}));
            const rtl=getComputedStyle(group).direction==='rtl';
            items.sort((a,b)=>Math.abs(a.rect.top-b.rect.top)>8?a.rect.top-b.rect.top:rtl?b.rect.right-a.rect.right:a.rect.left-b.rect.left);
            const top=group.getBoundingClientRect().top+scrollY-innerHeight-24;
            window.scrollTo({top,behavior:'instant'});
            return items.map(item=>item.index);
          })()`);
          await pause(40);
          const started = await evaluate(
            `window.reveals.filter(item=>item.group==='${section}')`,
          );
          assert.ok(
            started.length,
            `${locale} ${width} ${section}: group begins in early region`,
          );
          assert.deepEqual(
            started.map((item) => item.domIndex),
            expected.filter((index) =>
              started.some((item) => item.domIndex === index),
            ),
            'CSS-reordered cards follow rendered reading order',
          );
          assert.equal(
            started[0].delay,
            0,
            'First eligible card starts promptly',
          );
          if (started.length > 1)
            assert.ok(
              started
                .slice(1)
                .every((item, index) => item.delay > started[index].delay),
              'Same-row/group cards have distinct stagger slots',
            );
          // Ordinary entry must preserve the stagger, rather than erase it.
          await evaluate("window.scrollBy({top:130,behavior:'instant'})");
          await pause(20);
          if (started.length > 1)
            assert.ok(
              await evaluate(
                `(() => {const row=window.reveals.filter(item=>item.group==='${section}');return row.slice(1).every(item=>item.actualStart===undefined || item.actualStart-row[0].actualStart>=item.delay-35)})()`,
              ),
              'Normal viewport entry preserves pending sequence slots',
            );
          // A rapid jump into the reading area is an exceptional release.
          await evaluate("window.scrollBy({top:720,behavior:'instant'})");
          await pause(70);
          assert.ok(
            await evaluate(
              `[...document.querySelectorAll('#${section} [data-reveal-kind=card]')].every(element=>{const r=element.getBoundingClientRect();return r.top>=innerHeight || r.bottom<=0 || element.getAnimations().every(animation=>Number(animation.currentTime)>=animation.effect.getTiming().delay)})`,
            ),
            'Rapid jumps release visible pending cards',
          );
          const focusCheck = await evaluate(`(() => {
            const card=document.querySelectorAll('#${section} [data-reveal-kind=card]')[${started.at(-1).domIndex}];
            card.tabIndex=0;
            card.focus({preventScroll:true});
            const animations=card.getAnimations();
            return {ok:animations.every(animation=>animation.playState==='idle'||!animation.effect.getKeyframes().some(frame=>'opacity' in frame && 'transform' in frame)),focused:document.activeElement===card,animations:animations.map(a=>({type:a.constructor.name,state:a.playState,time:a.currentTime,frames:a.effect.getKeyframes()}))};
          })()`);
          assert.ok(
            focusCheck.ok,
            'Keyboard focus: ' + JSON.stringify(focusCheck),
          );
          results.push({ width, locale, section, expected, started });
        }
        console.log(
          `${locale} ${width}: CSS-reordered rows, stagger, rapid release and keyboard focus passed`,
        );
        continue;
      }
      if (presence) {
        for (const mode of (process.env.WHEEL_MODES || 'slow,wheel,fast').split(
          ',',
        )) {
          await load(path);
          await evaluate(
            "document.documentElement.style.scrollBehavior='auto';window.sampleStart=performance.now()",
          );
          const deltaY = mode === 'slow' ? 60 : mode === 'wheel' ? 180 : 720;
          for (let step = 0; step < 500; step++) {
            await send('Input.dispatchMouseEvent', {
              type: 'mouseWheel',
              x: width / 2,
              y: 400,
              deltaX: 0,
              deltaY,
            });
            await pause(mode === 'fast' ? 80 : 120);
            if (
              await evaluate(
                'scrollY+innerHeight>=document.documentElement.scrollHeight-2',
              )
            )
              break;
            assert.ok(step < 499, 'Wheel scrolling reaches every section');
          }
          await pause(1200);
          const sample = await evaluate(
            '({reveals:window.reveals,longTasks:window.longTasks.filter(e=>e.start>=window.sampleStart),layoutShift:window.shifts.filter(e=>e.start>=window.sampleStart).reduce((sum,e)=>sum+e.value,0)})',
          );
          assert.ok(
            await evaluate(visible),
            'Wheel pass settles all content visible',
          );
          assert.ok(
            sample.reveals.length,
            'Real wheel input activates entrances',
          );
          if (!baseline && mode !== 'fast') {
            for (const section of [
              'services',
              'process',
              'about',
              'faq',
              'contact',
            ])
              assert.ok(
                sample.reveals.some((item) => item.section === section),
                `${mode}: ${section} has an entrance opportunity`,
              );
            const noticeable = sample.reveals.filter(
              (item) => item.firstVisible?.translation >= 6,
            );
            assert.ok(
              noticeable.length >= sample.reveals.length / 2,
              'Most entrances retain visible travel during ordinary scrolling',
            );
          }
          results.push({ width, locale, mode, ...sample });
          console.log(
            `${locale} ${width} ${mode}: wheel-scrolled whole page; ${sample.reveals.filter((item) => item.firstVisible?.remainingMs > 200).length}/${sample.reveals.length} entrances retain >200ms when 24px inside viewport`,
          );
          const count = await evaluate('window.reveals.length');
          await evaluate("window.scrollTo({top:0,behavior:'instant'})");
          await pause(100);
          assert.equal(
            await evaluate('window.reveals.length'),
            count,
            'No replay upward',
          );
        }
        continue;
      }
      // Sample slow downward scrolling after assets/fonts have settled.
      const metrics = await evaluate(`new Promise(resolve=>{
        document.documentElement.style.scrollBehavior='auto';
        const start=performance.now(), intervals=[]; let previous=start;
        const step=now=>{
          intervals.push(now-previous);previous=now;
          window.scrollTo(0,(now-start)*1.8);
          if(scrollY+innerHeight<document.documentElement.scrollHeight-2) requestAnimationFrame(step);
          else setTimeout(()=>{
            const sorted=intervals.slice(1).sort((a,b)=>a-b);
            resolve({frames:sorted.length,p95FrameMs:sorted[Math.floor(sorted.length*.95)],maxFrameMs:Math.max(...sorted),longTasks:window.longTasks.filter(e=>e.start>=start),layoutShift:window.shifts.filter(e=>e.start>=start).reduce((sum,e)=>sum+e.value,0),reveals:window.reveals});
          },1000);
        };requestAnimationFrame(step);
      })`);
      const count = await evaluate('window.reveals.length');
      // Rapid upward/downward reversals must not replay ordinary content.
      await evaluate(`new Promise(resolve=>{
        let step=0;const tick=()=>{
          window.scrollTo(0,step%2===0?0:document.documentElement.scrollHeight);
          if(++step<8)setTimeout(tick,80);else setTimeout(resolve,800);
        };tick();
      })`);
      assert.equal(
        await evaluate('window.reveals.length'),
        count,
        'No replay on direction changes',
      );
      assert.ok(
        await evaluate(visible),
        'All bottom-of-page content settles visible',
      );
      assert.ok(
        await evaluate('document.documentElement.scrollWidth<=innerWidth'),
        'No horizontal overflow',
      );
      if (!baseline) {
        assert.ok(
          metrics.reveals.every(
            (item) => item.delay <= (item.kind === 'card' ? 480 : 200),
          ),
          'Bounded stagger',
        );
        assert.ok(
          metrics.reveals.some((item) => item.top >= item.viewport),
          'Reveal starts before viewport entry',
        );
      }
      results.push({ width, locale, ...metrics });
      console.log(
        `${locale} ${width}: slow scroll, rapid reversals, once-only reveals, overflow passed`,
      );
      for (const section of [
        'work',
        'services',
        'process',
        'about',
        'faq',
        'contact',
      ]) {
        if (width < 1200)
          await evaluate("document.querySelector('.menu-toggle').click()");
        await evaluate(
          `document.querySelector('#primary-navigation a[href="#${section}"]').click()`,
        );
        await waitFor(
          `document.querySelector('#primary-navigation [aria-current]')?.getAttribute('href')==='#${section}'`,
        );
        await waitFor(
          `document.getElementById('${section}').getBoundingClientRect().top>=document.querySelector('.site-header').offsetHeight-1`,
        );
      }
      console.log(
        `${locale} ${width}: all six navbar anchors activate and clear the sticky header`,
      );
      // Switch languages while reading; the new locale must not fade content out.
      await evaluate(
        "document.querySelector('#services').scrollIntoView({behavior:'instant'})",
      );
      await pause(800);
      const destination = locale === 'en' ? '/ar' : '/';
      await evaluate(
        `document.querySelector('.language-switcher a[href="${destination}"]').click()`,
      );
      await waitFor(
        `document.documentElement.lang==='${locale === 'en' ? 'ar' : 'en'}' && sessionStorage.getItem('portfolio-language-position')===null`,
      );
      await pause(200);
      if (!baseline) {
        assert.equal(
          await evaluate(
            "document.getAnimations().filter(a=>a.effect?.target?.hasAttribute('data-reveal')).length",
          ),
          0,
          'Locale restoration has no reveal flash',
        );
      }
      await load(`${path}#contact`);
      await waitFor(visible);
      assert.ok(await evaluate(visible), 'Direct bottom anchor readable');
    }
  }
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await load('/');
  await evaluate(
    "document.querySelector('#contact').scrollIntoView({behavior:'instant'})",
  );
  await pause(100);
  assert.equal(
    await evaluate('window.reveals.length'),
    0,
    'Reduced motion skips WAAPI reveals',
  );
  assert.ok(await evaluate(visible));
  await send('Emulation.setScriptExecutionDisabled', { value: true });
  await load('/ar');
  assert.ok(await evaluate(visible), 'No-JS content visible');
  await send('Emulation.setScriptExecutionDisabled', { value: false });
  await send('Emulation.setEmulatedMedia', { features: [] });
  await load('/');
  await evaluate(
    "const card=document.querySelector('#process .service-card');window.scrollTo({top:card.getBoundingClientRect().top+scrollY-innerHeight-16,behavior:'instant'})",
  );
  await waitFor(
    "document.getAnimations().some(a=>a.effect?.target?.hasAttribute('data-reveal'))",
  );
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await waitFor(
    "!document.getAnimations().some(a=>a.effect?.target?.hasAttribute('data-reveal'))",
  );
  assert.ok(
    await evaluate(visible),
    'Live motion preference cancels running entrances',
  );
  await send('Emulation.setEmulatedMedia', { features: [] });
  const fallback = await send('Page.addScriptToEvaluateOnNewDocument', {
    source:
      'delete window.IntersectionObserver; delete Element.prototype.animate;',
  });
  injectedScripts.push(fallback.identifier);
  await load('/');
  assert.ok(
    await evaluate(visible),
    'Missing animation APIs leave content visible',
  );
  await send('Page.removeScriptToEvaluateOnNewDocument', {
    identifier: fallback.identifier,
  });
  injectedScripts.pop();
  assert.deepEqual(
    errors,
    [],
    'No runtime exceptions, including unsupported APIs',
  );
  console.log(
    'Reduced motion (initial/live), direct anchors, no-JS and missing-API content passed',
  );
  await mkdir('docs/visual', { recursive: true });
  await writeFile(
    `docs/visual/scroll-reveal-${captureName}.json`,
    `${JSON.stringify(results, null, 2)}\n`,
  );
} finally {
  await send('Emulation.setFocusEmulationEnabled', { enabled: false });
  for (const identifier of injectedScripts)
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await send('Emulation.setScriptExecutionDisabled', { value: false });
  await send('Emulation.setEmulatedMedia', { features: [] });
  await send('Page.navigate', { url: 'about:blank' });
  await send('Runtime.discardConsoleEntries');
  ws.close();
}
