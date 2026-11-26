/** Shared CSS clearance also governs native hash links and locale restoration. */
export function navigationClearance() {
  return (
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  );
}

export function navigationTargetTop(target: HTMLElement) {
  return target.getBoundingClientRect().top + scrollY - navigationClearance();
}

/** Explicit navigation only: ordinary wheel/touch scrolling remains native. */
export function animateNavigationScroll(
  destination: () => number,
  complete: () => void,
  immediate = false,
) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const start = scrollY;
  const started = performance.now();
  const duration = 420;
  let frame = 0;
  let stopped = false;
  const target = () =>
    Math.max(
      0,
      Math.min(
        destination(),
        document.documentElement.scrollHeight - innerHeight,
      ),
    );
  const finish = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    motion.removeEventListener('change', finish);
    window.scrollTo({ top: target(), behavior: 'instant' });
    complete();
  };
  const step = (now: number) => {
    const progress = Math.min(1, (now - started) / duration);
    if (progress === 1) return finish();
    const eased = 1 - (1 - progress) ** 3;
    const end = target();
    const next = start + (end - start) * eased;
    // Do not leave a final frame queued after browser rounding reaches the
    // destination: a reader may already have started another scroll action.
    if (Math.abs(end - next) <= 1) return finish();
    window.scrollTo({
      top: next,
      behavior: 'instant',
    });
    frame = requestAnimationFrame(step);
  };
  if (immediate || motion.matches || Math.abs(target() - start) < 1) finish();
  else {
    motion.addEventListener('change', finish, { once: true });
    frame = requestAnimationFrame(step);
  }
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    motion.removeEventListener('change', finish);
  };
}
