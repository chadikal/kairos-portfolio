'use client';

import { useEffect, useRef } from 'react';
import { revealRows } from '@/lib/reveal-order';

const revealProfiles = {
  standard: { duration: 860, distance: 28 },
  prominent: { duration: 920, distance: 32 },
  card: { duration: 820, distance: 28 },
  small: { duration: 740, distance: 24 },
};

export function ScrollReveal({ contentKey }: { contentKey: string }) {
  const revealed = useRef(new WeakSet<Element>());
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (
      !('IntersectionObserver' in window) ||
      !('animate' in Element.prototype) ||
      motion.matches
    )
      return;
    const narrow = matchMedia('(max-width: 767px)');
    const initial = new WeakSet<Element>();
    const running = new Set<Animation>();
    const waiting = new Map<
      Element,
      { animation: Animation; delay: number; top: number; startedAt: number }
    >();
    // Entering the viewport is ordinary scrolling, not a reason to erase the
    // sequence. Only a rapid advance into the reading area releases a wait.
    const rapid = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const pending = waiting.get(entry.target);
          if (pending) {
            const travel =
              pending.top +
              revealProfiles.card.distance -
              entry.boundingClientRect.top;
            const elapsed = Math.max(1, entry.time - pending.startedAt);
            if (
              travel > innerHeight * 0.2 &&
              travel / elapsed > 2.4 &&
              Number(pending.animation.currentTime) < pending.delay
            )
              pending.animation.currentTime = pending.delay;
          }
          waiting.delete(entry.target);
          rapid.unobserve(entry.target);
        }
      },
      {
        rootMargin: `0px 0px -${Math.round(innerHeight * 0.45)}px 0px`,
        threshold: 0,
      },
    );
    const finishReveals = () => {
      rapid.disconnect();
      waiting.clear();
      running.forEach((animation) => animation.cancel());
      running.clear();
    };
    const play = (element: HTMLElement, delay: number, top: number) => {
      const kind = element.dataset.revealKind;
      const profile =
        kind === 'prominent' || kind === 'card' || kind === 'small'
          ? revealProfiles[kind]
          : revealProfiles.standard;
      const startedAt = performance.now();
      const animation = element.animate(
        [
          { opacity: 0, transform: `translateY(${profile.distance}px)` },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        {
          duration: profile.duration,
          delay,
          easing: 'cubic-bezier(0.2, 0.65, 0.3, 1)',
          fill: 'backwards',
        },
      );
      running.add(animation);
      const release = () => {
        running.delete(animation);
        waiting.delete(element);
        rapid.unobserve(element);
      };
      animation.onfinish = release;
      animation.oncancel = release;
      if (kind === 'card' && delay > 0) {
        waiting.set(element, { animation, delay, top, startedAt });
        rapid.observe(element);
      }
    };
    // Text uses the original 1.7.1 profiles, trigger and visible-content guard.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const first = initial.delete(entry.target);
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          if (revealed.current.has(entry.target)) continue;
          revealed.current.add(entry.target);
          if (
            motion.matches ||
            !(entry.target instanceof HTMLElement) ||
            entry.boundingClientRect.top <
              innerHeight - (first ? 0 : Math.min(240, innerHeight * 0.25))
          )
            continue;
          const delay = narrow.matches
            ? 0
            : Math.max(
                0,
                Math.min(Number(entry.target.dataset.revealDelay) || 0, 200),
              );
          play(entry.target, delay, entry.boundingClientRect.top);
        }
      },
      { threshold: 0, rootMargin: `0px 0px ${narrow.matches ? 24 : 32}px 0px` },
    );

    const cards = new IntersectionObserver(
      (entries) => {
        const triggers = new Map<Element, IntersectionObserverEntry[]>();
        for (const entry of entries) {
          const first = initial.delete(entry.target);
          if (!entry.isIntersecting || revealed.current.has(entry.target))
            continue;
          if (
            motion.matches ||
            (first && entry.boundingClientRect.top < innerHeight)
          ) {
            revealed.current.add(entry.target);
            cards.unobserve(entry.target);
            continue;
          }
          const group =
            entry.target.closest('[data-reveal-group]') || entry.target;
          const batch = triggers.get(group) || [];
          batch.push(entry);
          triggers.set(group, batch);
        }
        // Measure pending cards once per activated group, before any writes.
        // This makes an entire visual row share one trigger even if IO reports
        // only one member first; separate rows never inherit an earlier row's wait.
        const batches = [...triggers].flatMap(([group, entries]) => {
          const elements = group.matches('[data-reveal-kind="card"]')
            ? [group]
            : [...group.querySelectorAll('[data-reveal-kind="card"]')];
          const items = elements
            .filter(
              (element): element is HTMLElement =>
                element instanceof HTMLElement &&
                !revealed.current.has(element),
            )
            .map((element) => ({
              element,
              bounds: element.getBoundingClientRect(),
            }));
          return revealRows(
            items,
            getComputedStyle(group).direction === 'rtl' ? 'rtl' : 'ltr',
          ).filter((row) =>
            row.some((item) =>
              entries.some((entry) => entry.target === item.element),
            ),
          );
        });
        for (const row of batches) {
          const skip =
            motion.matches ||
            row[0].bounds.top < innerHeight - Math.min(240, innerHeight * 0.25);
          row.forEach(({ element, bounds }, index) => {
            if (revealed.current.has(element)) return;
            revealed.current.add(element);
            cards.unobserve(element);
            if (!skip)
              play(element, index * (narrow.matches ? 105 : 160), bounds.top);
          });
        }
      },
      { threshold: 0, rootMargin: '0px 0px 48px 0px' },
    );
    document.querySelectorAll('[data-reveal]').forEach((element) => {
      if (revealed.current.has(element)) return;
      initial.add(element);
      (element.getAttribute('data-reveal-kind') === 'card'
        ? cards
        : observer
      ).observe(element);
    });
    const stopMotion = () => {
      if (motion.matches) {
        observer.disconnect();
        cards.disconnect();
        finishReveals();
      }
    };
    const onFocus = (event: FocusEvent) => {
      const card =
        event.target instanceof Element
          ? event.target.closest('[data-reveal-kind="card"]')
          : null;
      card
        ?.getAnimations()
        .filter((animation) => running.has(animation))
        .forEach((animation) => animation.cancel());
    };
    motion.addEventListener('change', stopMotion);
    window.addEventListener('portfolio-position-restored', finishReveals);
    window.addEventListener('hashchange', finishReveals);
    document.addEventListener('focusin', onFocus);
    return () => {
      observer.disconnect();
      cards.disconnect();
      finishReveals();
      motion.removeEventListener('change', stopMotion);
      window.removeEventListener('portfolio-position-restored', finishReveals);
      window.removeEventListener('hashchange', finishReveals);
      document.removeEventListener('focusin', onFocus);
    };
  }, [contentKey]);
  return null;
}
