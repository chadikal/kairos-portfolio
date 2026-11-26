// Real compositor captures from fresh browser contexts; no warm-entry retries.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const cdp = process.env.CDP_ORIGIN || 'http://127.0.0.1:9450';
const label = process.env.CAPTURE_LABEL || 'after';
const output = process.env.CAPTURE_OUTPUT || 'test-results/first-frame';
const development = process.env.DEV_ORIGIN || 'http://localhost:3117';
const production = process.env.PROD_ORIGIN || 'http://localhost:3119';
const seconds = Number(process.env.CAPTURE_SECONDS || 6);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function connect(url) {
  const ws = new WebSocket(url),
    pending = new Map();
  let id = 0;
  const opened = new Promise((resolve) =>
    ws.addEventListener('open', resolve, { once: true }),
  );
  const listeners = [];
  ws.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (!m.id) {
      for (const listener of listeners) listener(m);
      return;
    }
    const p = pending.get(m.id);
    pending.delete(m.id);
    clearTimeout(p.timer);
    if (m.error) p.reject(Error(JSON.stringify(m.error)));
    else p.resolve(m.result);
  });
  return {
    opened,
    listeners,
    close: () => ws.close(),
    send: (method, params = {}) =>
      new Promise((resolve, reject) => {
        const key = ++id,
          timer = setTimeout(
            () => reject(Error('CDP timeout: ' + method)),
            30000,
          );
        pending.set(key, { resolve, reject, timer });
        ws.send(JSON.stringify({ id: key, method, params }));
      }),
  };
}
function chunk(name, data) {
  const header = Buffer.alloc(8);
  header.write(name);
  header.writeUInt32LE(data.length, 4);
  return Buffer.concat([
    header,
    data,
    ...(data.length % 2 ? [Buffer.alloc(1)] : []),
  ]);
}
function avi(frames, width, height) {
  // Compositor timestamps are preserved on a 60fps playback grid by holding
  // unchanged frames. This is a recording, never a scrubbed animation replay.
  const start = frames[0].at,
    duration = frames.at(-1).at - start + 0.25;
  const count = Math.ceil(duration * 60),
    avih = Buffer.alloc(56),
    strh = Buffer.alloc(56),
    strf = Buffer.alloc(40);
  avih.writeUInt32LE(Math.round(1e6 / 60), 0);
  avih.writeUInt32LE(count, 16);
  avih.writeUInt32LE(1, 24);
  avih.writeUInt32LE(width, 32);
  avih.writeUInt32LE(height, 36);
  strh.write('vids', 0);
  strh.write('MJPG', 4);
  strh.writeUInt32LE(1, 20);
  strh.writeUInt32LE(60, 24);
  strh.writeUInt32LE(count, 32);
  strh.writeUInt32LE(0xffffffff, 40);
  strh.writeInt16LE(width, 52);
  strh.writeInt16LE(height, 54);
  strf.writeUInt32LE(40, 0);
  strf.writeInt32LE(width, 4);
  strf.writeInt32LE(height, 8);
  strf.writeUInt16LE(1, 12);
  strf.writeUInt16LE(24, 14);
  strf.write('MJPG', 16);
  strf.writeUInt32LE(width * height * 3, 20);
  const movie = [];
  let source = 0;
  for (let n = 0; n < count; n++) {
    while (
      source + 1 < frames.length &&
      frames[source + 1].at - start <= n / 60
    )
      source++;
    movie.push(chunk('00dc', frames[source].jpeg));
  }
  return chunk(
    'RIFF',
    Buffer.concat([
      Buffer.from('AVI '),
      chunk(
        'LIST',
        Buffer.concat([
          Buffer.from('hdrl'),
          chunk('avih', avih),
          chunk(
            'LIST',
            Buffer.concat([
              Buffer.from('strl'),
              chunk('strh', strh),
              chunk('strf', strf),
            ]),
          ),
        ]),
      ),
      chunk('LIST', Buffer.concat([Buffer.from('movi'), ...movie])),
    ]),
  );
}
const browser = connect(
  (await (await fetch(cdp + '/json/version')).json()).webSocketDebuggerUrl,
);
await browser.opened;
const scenarios = [
  {
    name: 'dev-normal',
    origin: development,
    path: '/',
    intro: true,
  },
  { name: 'dev-ar', origin: development, path: '/ar', intro: true },
  {
    name: 'dev-preview',
    origin: development,
    path: '/?previewIntro=1',
    seen: true,
    intro: true,
  },
  { name: 'prod-ar', origin: production, path: '/ar', intro: true },
  {
    name: 'prod-normal',
    origin: production,
    path: '/',
    intro: true,
  },
  {
    name: 'prod-preview',
    origin: production,
    path: '/?previewIntro=1',
    intro: true,
  },
  {
    name: 'prod-preview-seen',
    origin: production,
    path: '/?previewIntro=1',
    seen: true,
    intro: false,
  },
  {
    name: 'dev-reduced',
    origin: development,
    path: '/',
    reduced: true,
    intro: false,
  },
].filter(
  (s) =>
    !process.env.CAPTURE_FILTER || s.name.match(process.env.CAPTURE_FILTER),
);
await mkdir('test-results/first-frame', { recursive: true });
try {
  for (const scenario of scenarios) {
    const { browserContextId } = await browser.send(
      'Target.createBrowserContext',
    );
    const { targetId } = await browser.send('Target.createTarget', {
      url: 'about:blank',
      browserContextId,
    });
    const targets = await (await fetch(cdp + '/json/list')).json();
    const page = connect(
      targets.find((t) => t.id === targetId).webSocketDebuggerUrl,
    );
    await page.opened;
    const captured = [],
      errors = [];
    page.listeners.push((m) => {
      if (m.method === 'Page.screencastFrame') {
        captured.push({
          at: m.params.metadata.timestamp,
          jpeg: Buffer.from(m.params.data, 'base64'),
        });
        void page.send('Page.screencastFrameAck', {
          sessionId: m.params.sessionId,
        });
      }
      if (
        m.method === 'Runtime.exceptionThrown' ||
        (m.method === 'Runtime.consoleAPICalled' &&
          ['error', 'warning'].includes(m.params.type))
      )
        errors.push(m.params);
    });
    const evaluate = async (expression) => {
      const r = await page.send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
      return r.result.value;
    };
    try {
      await page.send('Page.enable');
      await page.send('Runtime.enable');
      await page.send('Network.enable');
      await page.send('Network.setCacheDisabled', { cacheDisabled: true });
      await page.send('Emulation.setDeviceMetricsOverride', {
        width: 1200,
        height: 750,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await page.send('Emulation.setEmulatedMedia', {
        features: [
          {
            name: 'prefers-reduced-motion',
            value: scenario.reduced ? 'reduce' : 'no-preference',
          },
        ],
      });
      await page.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `
        ${scenario.seen ? "try{sessionStorage.setItem('kairos-entrance-seen','1')}catch{}" : ''}
        window.__frames=[];window.__states=[];window.__bootstrapRuns=[];
        const setItem=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,value){
          if(key==='kairos-entrance-seen')window.__bootstrapRuns.push({
            script:document.currentScript?.id,bodyPresent:!!document.body,ready:document.readyState
          });
          return setItem.call(this,key,value);
        };
        new MutationObserver(()=>window.__states.push({at:performance.now(),state:document.documentElement.dataset.heroEntrance||null})).observe(document,{subtree:true,attributes:true,attributeFilter:['data-hero-entrance']});
        requestAnimationFrame(function sample(){const i=document.querySelector('.hero-symbol'),h=document.querySelector('.hero-copy h1');if(i&&h){const b=i.getBoundingClientRect();window.__frames.push({at:performance.now(),state:document.documentElement.dataset.heroEntrance||null,body:getComputedStyle(document.body).opacity,headline:getComputedStyle(h).opacity,image:getComputedStyle(i).opacity,complete:i.complete,x:b.x+b.width/2,y:b.y+b.height/2,time:i.getAnimations()[0]?.currentTime??null});}if(performance.now()<20000)requestAnimationFrame(sample)});
      `,
      });
      await page.send('Page.startScreencast', {
        format: 'jpeg',
        quality: 85,
        everyNthFrame: 1,
        maxWidth: 1200,
        maxHeight: 750,
      });
      await page.send('Page.navigate', {
        url: scenario.origin + scenario.path,
      });
      await pause(seconds * 1000);
      await page.send('Page.stopScreencast');
      const report = await evaluate(
        `({status:window.__heroEntranceStatus,bootstrapRuns:window.__bootstrapRuns,states:window.__states,frames:window.__frames,paints:performance.getEntriesByType('paint').map(e=>({name:e.name,at:e.startTime})),ready:document.readyState,timeOrigin:performance.timeOrigin})`,
      );
      const folder = `${output}/${label}-${scenario.name}`;
      await mkdir(folder, { recursive: true });
      const analysis = [];
      const rtl = scenario.path === '/ar';
      for (let n = 0; n < captured.length; n++) {
        const f = captured[n];
        await writeFile(`${folder}/${String(n).padStart(3, '0')}.jpg`, f.jpeg);
        const { data, info } = await sharp(f.jpeg)
          .raw()
          .toBuffer({ resolveWithObject: true });
        let header = 0,
          copy = 0,
          center = 0;
        for (let y = 0; y < 500; y += 2)
          for (let x = 0; x < 1180; x += 2) {
            const p = (y * info.width + x) * info.channels,
              r = data[p],
              g = data[p + 1],
              b = data[p + 2];
            if (r > 100 && g > 100 && b > 100) {
              if (y < 75) header++;
              if ((rtl ? x > 610 : x < 570) && y > 120) copy++;
            }
            if (
              x > 400 &&
              x < 800 &&
              y > 230 &&
              y < 500 &&
              Math.max(r, g, b) - Math.min(r, g, b) > 65 &&
              Math.max(r, g, b) > 140
            )
              center++;
          }
        analysis.push({
          frame: n,
          seconds: f.at - captured[0].at,
          header,
          copy,
          center,
        });
      }
      const firstCenter = analysis.find((f) => f.center > 500 && f.header < 25);
      const prior = firstCenter
        ? analysis.filter((f) => f.frame < firstCenter.frame)
        : [];
      // Screencasting starts on about:blank, before the new document's paints.
      const flashes = prior.filter(
        (f) =>
          captured[f.frame].at * 1000 >= report.timeOrigin &&
          f.header > 100 &&
          f.header < 20000 &&
          f.copy > 300,
      );
      const selected = [
        ...new Set([
          ...analysis.slice(0, 12).map((f) => f.frame),
          ...(firstCenter
            ? [
                firstCenter.frame - 2,
                firstCenter.frame - 1,
                firstCenter.frame,
                firstCenter.frame + 1,
                firstCenter.frame + 2,
              ]
            : []),
          ...analysis.filter((_, n) => n % 15 === 0).map((f) => f.frame),
          captured.length - 1,
        ]),
      ]
        .filter((n) => n >= 0 && n < captured.length)
        .sort((a, b) => a - b);
      const thumbs = [];
      for (let index = 0; index < selected.length; index++) {
        const n = selected[index],
          png = await sharp(captured[n].jpeg)
            .resize(360, 225)
            .extend({ bottom: 28, background: '#ffffff' })
            .composite([
              {
                input: Buffer.from(
                  `<svg width="360" height="28"><text x="8" y="19" font-size="15">frame ${n} | ${analysis[n].seconds.toFixed(3)}s</text></svg>`,
                ),
                top: 225,
                left: 0,
              },
            ])
            .png()
            .toBuffer();
        thumbs.push({
          input: png,
          left: (index % 3) * 360,
          top: Math.floor(index / 3) * 253,
        });
      }
      await sharp({
        create: {
          width: 1080,
          height: Math.ceil(selected.length / 3) * 253,
          channels: 3,
          background: '#ffffff',
        },
      })
        .composite(thumbs)
        .png()
        .toFile(folder + '/filmstrip.png');
      await writeFile(
        folder + '/recording-60fps.avi',
        avi(captured, 1200, 750),
      );
      await writeFile(
        folder + '/report.json',
        JSON.stringify(
          {
            ...scenario,
            ...report,
            errors,
            captures: analysis,
            firstCenter,
            flashes,
          },
          null,
          2,
        ),
      );
      console.log(
        JSON.stringify({
          scenario: scenario.name,
          status: report.status,
          uniqueFrames: captured.length,
          firstCenter,
          flashes: flashes.length,
          states: report.states,
        }),
      );
      if (label === 'after') {
        const unexpected = errors.filter(
          (event) =>
            !(
              scenario.origin === development &&
              event.type === 'warning' &&
              event.args.some((arg) =>
                /^Image with src "[^"]*kairos-hourglass-crisp[^"]*" was detected as the Largest Contentful Paint/.test(
                  arg.value,
                ),
              )
            ),
        );
        assert.deepEqual(
          unexpected,
          [],
          'unexpected browser errors or warnings',
        );
        assert.deepEqual(report.bootstrapRuns, [
          {
            script: 'hero-entrance-bootstrap',
            bodyPresent: false,
            ready: 'loading',
          },
        ]);
        assert.equal(
          flashes.length,
          0,
          'no completed-hero compositor frame before centered artwork',
        );
        if (scenario.intro) {
          assert.ok(firstCenter, 'centered entrance captured');
          assert.ok(report.states.some((s) => s.state === 'pending'));
          assert.ok(report.states.some((s) => s.state === 'playing'));
        } else assert.equal(report.states.length, 0, 'skips never hidden');
      }
    } finally {
      page.close();
      await browser.send('Target.disposeBrowserContext', { browserContextId });
    }
  }
} finally {
  browser.close();
}
