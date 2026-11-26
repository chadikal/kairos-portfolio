declare global {
  interface Window {
    __heroEntranceEligible?: boolean;
    __heroEntranceStatus?: string;
    __heroEntranceAbort?: AbortController;
  }
}

// Runs synchronously in <head>, before application markup can be parsed/painted.
// Reserve this tab's first document entry, including section/case-study entries.
// The preview branch is compiled out of production builds.
export const heroEntranceBootstrap = `(()=>{
  try {
    const preview=${process.env.NODE_ENV === 'development' ? "new URLSearchParams(location.search).get('previewIntro')==='1'" : 'false'};
    const key='kairos-entrance-seen';
    let seen=true;
    try {
      seen=sessionStorage.getItem(key);
      sessionStorage.setItem(key,'1');
    } catch { if(!preview)return; }
    const navigation=performance.getEntriesByType('navigation')[0];
    if((!preview&&(seen||navigation?.type!=='navigate'))||
      !['/','/ar','/ar/'].includes(location.pathname)||location.hash||
      matchMedia('(prefers-reduced-motion: reduce)').matches||
      !('animate' in Element.prototype)||!('AbortController' in window)||
      !('decode' in HTMLImageElement.prototype)||
      typeof PerformanceObserver==='undefined'||
      !PerformanceObserver.supportedEntryTypes.includes('paint'))return;
    const abort=new AbortController();
    const root=document.documentElement;
    window.__heroEntranceAbort=abort;
    const cancel=()=>abort.abort();
    abort.signal.addEventListener('abort',()=>{
      window.__heroEntranceEligible=false;
      if(root.dataset.heroEntrance==='pending'){
        delete root.dataset.heroEntrance;
        window.__heroEntranceStatus='cancelled-before-start';
      }
    },{once:true});
    for(const event of ['pointerdown','keydown','wheel','touchstart','scroll','popstate','pagehide','portfolio-top-navigation','error','unhandledrejection'])
      window.addEventListener(event,cancel,{capture:true,passive:true,signal:abort.signal});
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',cancel,{signal:abort.signal});
    document.addEventListener('DOMContentLoaded',()=>{
      if(!window.__heroEntranceStatus)cancel();
    },{once:true,signal:abort.signal});
    window.__heroEntranceEligible=true;
    root.dataset.heroEntrance='pending';
  } catch {}
})();`;

/** Self-contained: serialized into a parser script; no imported runtime values. */
export async function startHeroEntrance() {
  const eligible = window.__heroEntranceEligible;
  window.__heroEntranceStatus = eligible ? 'checking' : 'not-eligible';
  window.__heroEntranceEligible = false;
  if (!eligible) return;
  const root = document.documentElement;
  const abort = window.__heroEntranceAbort;
  const skip = (status: string) => {
    abort?.abort();
    delete root.dataset.heroEntrance;
    window.__heroEntranceStatus = status;
  };
  const image = document.querySelector<HTMLImageElement>('.hero-symbol');
  const backdrop = document.querySelector<HTMLElement>(
    '.hero-entrance-backdrop',
  );
  const caption = document.querySelector<HTMLElement>('.hero-entrance-slogan');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // The head gate already owns visibility. It is never lifted during decoding.
  window.__heroEntranceStatus = 'not-ready';
  if (
    !image ||
    !backdrop ||
    !caption ||
    typeof PerformanceObserver === 'undefined' ||
    !PerformanceObserver.supportedEntryTypes.includes('paint') ||
    motion.matches ||
    scrollY > 1 ||
    abort?.signal.aborted ||
    root.dataset.heroEntrance !== 'pending'
  ) {
    skip('not-ready');
    return;
  }
  // Decode also waits for an in-flight image request. Failure or user/navigation
  // cancellation releases the ordinary page; no timer guesses asset readiness.
  let cancelDecode: (() => void) | undefined;
  try {
    await Promise.race([
      image.decode(),
      new Promise<never>((_, reject) => {
        cancelDecode = () => reject(new Error('entrance cancelled'));
        abort?.signal.addEventListener('abort', cancelDecode, { once: true });
      }),
    ]);
  } catch {
    skip('decode-unavailable');
    return;
  } finally {
    if (cancelDecode) abort?.signal.removeEventListener('abort', cancelDecode);
  }
  if (
    motion.matches ||
    scrollY > 1 ||
    !image.naturalWidth ||
    abort?.signal.aborted
  ) {
    skip('cancelled-before-start');
    return;
  }
  const animations: Animation[] = [];
  let paintObserver: PerformanceObserver | undefined;
  let running = true;
  const viewportWidth = innerWidth;
  const viewportHeight = innerHeight;
  const viewportScale = window.visualViewport?.scale;
  const onResize = () => {
    if (
      innerWidth !== viewportWidth ||
      innerHeight !== viewportHeight ||
      window.visualViewport?.scale !== viewportScale
    )
      finish();
  };
  const events = [
    'pointerdown',
    'keydown',
    'wheel',
    'touchstart',
    'scroll',
    'popstate',
    'pagehide',
    'portfolio-top-navigation',
  ];
  const finish = (event?: Event) => {
    if (!running) return;
    running = false;
    abort?.abort();
    paintObserver?.disconnect();
    window.__heroEntranceStatus = `finished:${event?.type || 'cleanup'}`;
    delete root.dataset.heroEntrance;
    animations.forEach((animation) => animation.cancel());
    events.forEach((event) => window.removeEventListener(event, finish, true));
    motion.removeEventListener('change', finish);
    window.removeEventListener('resize', onResize);
    window.visualViewport?.removeEventListener('resize', onResize);
  };
  try {
    const box = image.getBoundingClientRect();
    if (!box.width || !box.height) {
      skip('no-layout');
      return;
    }
    const width = Math.max(
      box.width * 1.08,
      Math.min(innerWidth * 0.86, innerHeight * 0.72, 620),
    );
    const scale = width / box.width;
    const transform = `translate(${innerWidth / 2 - (box.left + box.width / 2)}px, ${innerHeight / 2 - (box.top + box.height / 2)}px) scale(${scale})`;
    const animate = (element: Element, frames: Keyframe[]) => {
      const animation = element.animate(frames, {
        duration: 2400,
        fill: 'both',
        easing: 'linear',
      });
      animation.pause();
      animation.currentTime = 0;
      animations.push(animation);
      return animation;
    };
    const symbolFrames: Keyframe[] = [
      { opacity: 0.9, transform, offset: 0 },
      { opacity: 1, transform, offset: 300 / 2400 },
      {
        opacity: 1,
        transform,
        offset: 1200 / 2400,
        easing: 'cubic-bezier(0.45, 0, 0.2, 1)',
      },
      { opacity: 1, transform: 'none', offset: 1700 / 2400 },
      { opacity: 1, transform: 'none' },
    ];
    animate(image, symbolFrames);
    // The original 1536×1024 PNG has transparent padding: its visible lower
    // edge is at row 810. Space from that optical edge, not the image box.
    const artworkBottom = 811 / 1024;
    const sloganTop = `${innerHeight / 2 + box.height * scale * (artworkBottom - 0.5) + 26}px`;
    // Independent fixed position and opacity: the slogan never travels.
    animate(
      caption,
      [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 300 / 2400 },
        { opacity: 1, offset: 500 / 2400 },
        { opacity: 1, offset: 900 / 2400 },
        { opacity: 0, offset: 1200 / 2400 },
        { opacity: 0 },
      ].map((keyframe) => ({ ...keyframe, top: sloganTop })),
    );
    animate(backdrop, [
      { opacity: 1, offset: 0 },
      { opacity: 1, offset: 1200 / 2400 },
      { opacity: 0, offset: 1700 / 2400 },
      { opacity: 0 },
    ]);
    document
      .querySelectorAll<HTMLElement>(
        '.site-header, .hero-copy > *, .hero-baseline, .artwork-caption, .hero-lighting, .hero-reflection',
      )
      .forEach((element, index) => {
        const opacity = element.classList.contains('hero-reflection')
          ? getComputedStyle(element).getPropertyValue('--reflection-opacity')
          : '1';
        // Let the existing headline rise/fade overlap the last 200ms of the
        // landing, while preserving all other reveal tracks and keyframes.
        const start =
          element.tagName === 'H1'
            ? 1500 / 2400
            : (1700 + Math.min(index * 22, 160)) / 2400;
        animate(element, [
          { opacity: 0, transform: 'translateY(24px)', offset: 0 },
          {
            opacity: 0,
            transform: 'translateY(24px)',
            offset: start,
            easing: 'cubic-bezier(0.2, 0.65, 0.3, 1)',
          },
          { opacity, transform: 'none' },
        ]);
      });
    events.forEach((event) =>
      window.addEventListener(event, finish, { passive: true, capture: true }),
    );
    motion.addEventListener('change', finish);
    abort?.signal.addEventListener('abort', finish, { once: true });
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    animations[0].onfinish = finish;
    root.dataset.heroEntrance = 'playing';
    window.__heroEntranceStatus = 'playing';
    // rAF runs BEFORE paint, which can itself be expensive on a cold visit.
    // Keep zero applied until the centered scene has actually painted, then
    // anchor every track to that paint's timestamp (the document time origin).
    paintObserver = new PerformanceObserver((list) => {
      const paint = list
        .getEntries()
        .find((entry) => entry.name === 'first-contentful-paint');
      if (!paint || !running) return;
      paintObserver?.disconnect();
      animations.forEach((animation) => {
        animation.play();
        animation.startTime = paint.startTime;
      });
    });
    paintObserver.observe({ type: 'paint', buffered: true });
    // Fonts can settle after the initial layout measurement. Rebase the inverse
    // transform while the object is held centered, before its movement starts.
    // Measure the in-flow stage, never the currently transformed image.
    void document.fonts?.ready.then(() => {
      if (!running || Number(animations[0].currentTime) >= 1200) return;
      const settled = image.parentElement?.getBoundingClientRect();
      if (!settled?.width || !settled.height) return;
      const settledWidth = Math.max(
        settled.width * 1.08,
        Math.min(innerWidth * 0.86, innerHeight * 0.72, 620),
      );
      const settledScale = settledWidth / settled.width;
      const centered = `translate(${innerWidth / 2 - (settled.left + settled.width / 2)}px, ${innerHeight / 2 - (settled.top + settled.height / 2)}px) scale(${settledScale})`;
      (animations[0].effect as KeyframeEffect).setKeyframes(
        symbolFrames.map((keyframe) =>
          keyframe.transform && keyframe.transform !== 'none'
            ? { ...keyframe, transform: centered }
            : keyframe,
        ),
      );
    });
  } catch {
    window.__heroEntranceStatus = 'initialization-failed';
    finish();
  }
}
