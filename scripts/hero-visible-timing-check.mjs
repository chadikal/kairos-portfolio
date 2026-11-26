import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const origin = process.env.QA_ORIGIN || 'http://localhost:3117';
const label = process.env.TIMING_LABEL || 'after';
const tab = await (
  await fetch('http://127.0.0.1:9450/json/new?about:blank', { method: 'PUT' })
).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) p.reject(Error(JSON.stringify(m.error)));
    else p.resolve(m.result);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const reports = [];
try {
  await mkdir('test-results', { recursive: true });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
    window.__timing={frames:[],decode:[],animations:[]};
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(...args){const a=animate.apply(this,args);if(this.matches('.hero-symbol'))window.__timing.animations.push({at:performance.now(),complete:this.complete,width:this.naturalWidth});return a;};
    const decode=HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode=function(){const d={start:performance.now()};window.__timing.decode.push(d);return decode.call(this).then(()=>{d.end=performance.now();});};
    requestAnimationFrame(function sample(){
      const i=document.querySelector('.hero-symbol'), a=i?.getAnimations()[0];
      if(i){const b=i.getBoundingClientRect();window.__timing.frames.push({at:performance.now(),state:document.documentElement.dataset.heroEntrance||null,time:a?.currentTime??null,complete:i.complete,x:b.x+b.width/2,y:b.y+b.height/2,opacity:getComputedStyle(i).opacity,copy:getComputedStyle(document.querySelector('.hero-copy h1')).opacity});}
      if(performance.now()<15000)requestAnimationFrame(sample);
    });`,
  });
  await send('Page.navigate', { url: origin + '/' });
  await pause(5000);
  for (const mode of ['normal', 'preview']) {
    let report;
    for (let attempt = 0; attempt < 8; attempt++) {
      await evaluate("sessionStorage.removeItem('kairos-entrance-seen')");
      await send('Page.navigate', {
        url: origin + (mode === 'preview' ? '/?previewIntro=1' : '/'),
      });
      await pause(3000);
      report = await evaluate(
        `({...window.__timing,status:window.__heroEntranceStatus,paints:performance.getEntriesByType('paint').map(e=>({name:e.name,at:e.startTime})),resources:performance.getEntriesByType('resource').filter(e=>e.name.includes('hourglass')).map(e=>({name:e.name,start:e.startTime,end:e.responseEnd}))})`,
      );
      if (report.animations.length) break;
    }
    assert.ok(report.animations.length, mode + ' starts');
    reports.push({ mode, ...report });
    const firstPaint = report.paints.find(
      (p) => p.name === 'first-contentful-paint',
    ).at;
    const first = report.frames.find((f) => f.state === 'playing');
    const movement = report.frames.find(
      (f) => f.state === 'playing' && f.time > 1200,
    );
    const end = report.frames.find((f) => f.at > first.at && f.state === null);
    const measurements = {
      mode,
      init: report.animations[0].at,
      decode: report.decode[0],
      firstPaint,
      movement: movement.at,
      end: end.at,
      visibleHold: movement.at - firstPaint,
      visibleTotal: end.at - firstPaint,
    };
    console.log(JSON.stringify(measurements));
    if (label === 'after') {
      assert.ok(
        measurements.visibleHold >= 1190 && measurements.visibleHold < 1300,
      );
      assert.ok(
        measurements.visibleTotal >= 2390 && measurements.visibleTotal < 2500,
      );
    }
    // Replay each mode and capture its actual live frames without scrubbing.
    await evaluate("sessionStorage.removeItem('kairos-entrance-seen')");
    await send('Page.navigate', {
      url: origin + (mode === 'preview' ? '/?previewIntro=1' : '/'),
    });
    for (const time of [0, 700, 1450, 1900, 2450]) {
      for (let n = 0; n < 250; n++) {
        const ready = await evaluate(
          `performance.getEntriesByType('paint').some(p=>p.name==='first-contentful-paint'&&performance.now()-p.startTime>=${time})`,
        );
        if (ready) break;
        await pause(15);
      }
      const shot = await send('Page.captureScreenshot');
      await writeFile(
        `test-results/visible-${label}-${mode}-${time}.png`,
        Buffer.from(shot.data, 'base64'),
      );
    }
  }
  await writeFile(
    'test-results/hero-visible-' + label + '.json',
    JSON.stringify(reports, null, 2),
  );
} finally {
  ws.close();
  await fetch('http://127.0.0.1:9450/json/close/' + tab.id);
}
