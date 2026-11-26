'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import {
  animateNavigationScroll,
  navigationTargetTop,
} from '@/lib/navigation-scroll';
import {
  parseSectionRoute,
  isHomepageSection,
  sectionHref,
  languagePositionKey,
} from '@/lib/section-routes';
import { parsePosition, restoredScroll } from '@/lib/section-position';

// Explicit links reset to the top; history restores each entry's reading place.
// Language links continue to use their existing section/progress restoration.
type Destination = {
  pathname: string;
  hash: string;
  top: boolean;
  immediate: boolean;
};
let pendingDestination: Destination | null = null;
let entrySequence = 0;
const positions = new Map<string, number>();
const storagePrefix = 'portfolio-scroll:';
let pendingHistory: { href: string; top: number | undefined } | null = null;

function entryKey() {
  const state = history.state as Record<string, unknown> | null;
  if (typeof state?.portfolioScrollKey === 'string')
    return state.portfolioScrollKey;
  const key = `${Date.now()}-${++entrySequence}`;
  history.replaceState(
    { ...state, portfolioScrollKey: key },
    '',
    location.href,
  );
  return key;
}

function savePosition(key: string, top: number, persist = false) {
  positions.set(key, top);
  if (persist) {
    try {
      sessionStorage.setItem(storagePrefix + key, String(top));
    } catch {
      // In-memory history restoration still works when storage is unavailable.
    }
  }
}

function readPosition(key: string) {
  const saved = positions.get(key);
  if (saved !== undefined) return saved;
  try {
    const raw = sessionStorage.getItem(storagePrefix + key);
    const top = raw === null ? NaN : Number(raw);
    if (Number.isFinite(top) && top >= 0) return top;
  } catch {
    // Fall back to the entry's section hash or the top.
  }
}

function rememberPosition(persist = false) {
  const key = entryKey();
  savePosition(key, scrollY, persist);
  return key;
}

function restoreHistory() {
  const position = pendingHistory;
  if (!position || position.href !== location.href) return;
  pendingHistory = null;
  const restore = () => {
    if (position.href !== location.href) return;
    if (position.top !== undefined) {
      window.scrollTo({ top: position.top, behavior: 'instant' });
    } else {
      // Entries opened before hydration may not yet have a saved position.
      const target = document.getElementById(
        location.hash.slice(1) ||
          parseSectionRoute(location.pathname)?.section ||
          'home',
      );
      if (target) target.scrollIntoView({ behavior: 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    }
    rememberPosition();
    window.dispatchEvent(new Event('portfolio-position-restored'));
  };
  restore();
  // Restore against the committed layout, after scroll anchoring has settled.
  requestAnimationFrame(restore);
}

export function TopNavigationLink({
  href,
  className,
  label,
  children,
  immediate = false,
}: {
  href: string;
  className?: string;
  label?: string;
  children: ReactNode;
  immediate?: boolean;
}) {
  return (
    <Link
      href={href}
      className={className}
      aria-label={label}
      scroll={false}
      data-navigation-top
      data-navigation-immediate={immediate || undefined}
    >
      {children}
    </Link>
  );
}

/** One controller for explicit anchors, route readiness and history restoration. */
export function NavigationScroll() {
  const pathname = usePathname();
  const router = useRouter();
  const activePath = useRef(pathname);
  const activeEntry = useRef<string | null>(null);
  const resolveDestination = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = 'auto';
    let generation = 0;
    let readyFrame = 0;
    let observer: MutationObserver | null = null;
    let cancelAnimation: (() => void) | null = null;
    let navigating = false;
    let releaseFocus = () => {};
    const end = () => {
      if (!navigating) return;
      navigating = false;
      window.dispatchEvent(new Event('portfolio-navigation-end'));
    };
    const cancel = () => {
      generation++;
      cancelAnimationFrame(readyFrame);
      observer?.disconnect();
      observer = null;
      cancelAnimation?.();
      cancelAnimation = null;
      end();
    };
    const focusDestination = (element: HTMLElement) => {
      releaseFocus();
      const temporary = !element.hasAttribute('tabindex');
      if (temporary) element.setAttribute('tabindex', '-1');
      releaseFocus = () => {
        element.removeEventListener('blur', releaseFocus);
        if (temporary) element.removeAttribute('tabindex');
      };
      element.addEventListener('blur', releaseFocus, { once: true });
      element.focus({ preventScroll: true });
    };
    const resolve = () => {
      // Locale transfers share this controller; they never start a second
      // section animation or compete with an incoming pathname entry.
      let languagePosition = null;
      try {
        languagePosition = parsePosition(
          sessionStorage.getItem(languagePositionKey),
          location.pathname,
          Date.now(),
        );
      } catch {
        /* Storage-free links still enter their destination section. */
      }
      if (languagePosition) {
        const section = document.getElementById(languagePosition.sectionId);
        if (!section) return;
        const state = languagePosition;
        if (state.faqIndex !== null) {
          const answer =
            document.querySelectorAll<HTMLDetailsElement>('#faq details')[
              state.faqIndex
            ];
          if (answer) {
            answer.dataset.restoring = 'true';
            answer.open = true;
          }
        }
        const restore = () => {
          if (state.destination !== location.pathname || !section.isConnected)
            return;
          window.scrollTo({
            top: restoredScroll(
              section.getBoundingClientRect().top + scrollY,
              section.offsetHeight,
              state.progress,
              parseFloat(
                getComputedStyle(document.documentElement).scrollPaddingTop,
              ) || 0,
              document.documentElement.scrollHeight - innerHeight,
            ),
            behavior: 'instant',
          });
          window.dispatchEvent(new Event('portfolio-position-restored'));
          activeEntry.current = rememberPosition();
        };
        restore();
        const token = ++generation;
        void document.fonts.ready.then(() => {
          if (token !== generation) return;
          readyFrame = requestAnimationFrame(() => {
            restore();
            try {
              sessionStorage.removeItem(languagePositionKey);
            } catch {}
            document
              .querySelectorAll('[data-restoring]')
              .forEach((element) => element.removeAttribute('data-restoring'));
          });
        });
        return;
      }
      const destination = pendingDestination;
      if (!destination || destination.pathname !== location.pathname) return;
      const token = ++generation;
      observer?.disconnect();
      const findTarget = () => {
        const id = destination.top
          ? destination.hash || 'main'
          : destination.hash;
        return document.getElementById(id);
      };
      const ready = () => {
        const target = findTarget();
        if (!target) return;
        observer?.disconnect();
        observer = null;
        const start = () => {
          if (
            token !== generation ||
            destination.pathname !== location.pathname ||
            !target.isConnected
          )
            return;
          pendingDestination = null;
          navigating = true;
          window.dispatchEvent(
            new CustomEvent('portfolio-navigation-start', {
              detail: { id: destination.top ? null : target.id },
            }),
          );
          cancelAnimation = animateNavigationScroll(
            () => (destination.top ? 0 : navigationTargetTop(target)),
            () => {
              cancelAnimation = null;
              activeEntry.current = rememberPosition();
              focusDestination(
                destination.top
                  ? document.getElementById('main') || target
                  : target,
              );
              end();
            },
            destination.immediate,
          );
        };
        // Zero is independent of font metrics. Commit immediate project resets
        // and already-at-top navigation before a reader can start scrolling.
        if (destination.top && (destination.immediate || scrollY === 0))
          start();
        else {
          // Route commits and font readiness replace arbitrary navigation delays.
          void document.fonts.ready.then(() => {
            if (token === generation) readyFrame = requestAnimationFrame(start);
          });
        }
      };
      if (findTarget()) ready();
      else {
        observer = new MutationObserver(ready);
        observer.observe(document.body, { childList: true, subtree: true });
      }
    };
    resolveDestination.current = resolve;
    const remember = () => {
      if (!pendingHistory && activePath.current === location.pathname)
        activeEntry.current = rememberPosition();
    };
    const beforeLink = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[href]')
          : null;
      if (
        !link ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.hasAttribute('download') ||
        (link.target && link.target !== '_self')
      )
        return;
      activeEntry.current = rememberPosition(true);
      cancel();
      pendingDestination = null;
      if (link.closest('.language-switcher') || link.matches('.skip-link'))
        return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      const route = parseSectionRoute(url.pathname);
      let top = link.hasAttribute('data-navigation-top');
      if (!route && !url.hash && !top) return;
      let hash: string;
      try {
        hash = decodeURIComponent(url.hash.slice(1));
      } catch {
        return;
      }
      if (route) {
        const section = isHomepageSection(hash) ? hash : route.section;
        hash = section;
        top = section === 'home';
        url.pathname = sectionHref(route.locale, section);
        url.hash = '';
      }
      if (
        url.pathname === location.pathname &&
        !top &&
        !document.getElementById(hash)
      )
        return;
      event.preventDefault();
      pendingHistory = null;
      pendingDestination = {
        pathname: url.pathname,
        hash,
        top,
        immediate: link.hasAttribute('data-navigation-immediate'),
      };
      window.dispatchEvent(new Event('portfolio-top-navigation'));
      const currentRoute = parseSectionRoute(location.pathname);
      const sameHomepage =
        !!route &&
        !!currentRoute &&
        route.locale === currentRoute.locale &&
        !!document.getElementById('home');
      if (url.pathname === location.pathname || sameHomepage) {
        if (url.href !== location.href) {
          history.pushState(
            {
              // Next copies its own tree into external History API calls.
              // Copying its private __NA flag here would bypass that adapter
              // and leave usePathname/canonical history state out of sync.
              portfolioScrollKey: `${Date.now()}-${++entrySequence}`,
            },
            '',
            url.href,
          );
        }
        activePath.current = location.pathname;
        activeEntry.current = rememberPosition();
        resolve();
      } else {
        router.push(url.pathname + url.search + url.hash, { scroll: false });
      }
    };
    const onPopState = () => {
      // Read synchronously: a just-completed instant scroll may not have
      // dispatched its scroll event before the browser's Back/Forward action.
      if (activeEntry.current) savePosition(activeEntry.current, scrollY, true);
      cancel();
      pendingDestination = null;
      const state = history.state as Record<string, unknown> | null;
      const key = state?.portfolioScrollKey;
      const previousRoute = parseSectionRoute(activePath.current);
      const nextRoute = parseSectionRoute(location.pathname);
      if (
        previousRoute &&
        nextRoute &&
        previousRoute.locale === nextRoute.locale &&
        document.getElementById('home')
      ) {
        // Native same-document restoration preserves each history entry's
        // position. Manual scrolling never adds or changes an entry.
        pendingHistory = null;
        activePath.current = location.pathname;
        activeEntry.current = typeof key === 'string' ? key : null;
        readyFrame = requestAnimationFrame(() =>
          window.dispatchEvent(new Event('portfolio-position-restored')),
        );
        return;
      }
      pendingHistory = {
        href: location.href,
        top: typeof key === 'string' ? readPosition(key) : undefined,
      };
      activeEntry.current = typeof key === 'string' ? key : null;
      if (activePath.current === location.pathname)
        requestAnimationFrame(restoreHistory);
    };
    const onPageHide = () => {
      if (activeEntry.current) savePosition(activeEntry.current, scrollY, true);
    };
    const interrupt = () => {
      cancel();
      pendingDestination = null;
    };
    const onKey = (event: KeyboardEvent) => {
      if (
        [
          'ArrowUp',
          'ArrowDown',
          'PageUp',
          'PageDown',
          'Home',
          'End',
          ' ',
          'Escape',
        ].includes(event.key)
      )
        interrupt();
    };
    window.addEventListener('scroll', remember, { passive: true });
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('click', beforeLink, true);
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', interrupt, { passive: true });
    window.addEventListener('pointerdown', interrupt, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      cancel();
      releaseFocus();
      history.scrollRestoration = previousRestoration;
      window.removeEventListener('scroll', remember);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('click', beforeLink, true);
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt);
      window.removeEventListener('pointerdown', interrupt);
      window.removeEventListener('keydown', onKey);
    };
  }, [router]);
  useLayoutEffect(() => {
    activePath.current = location.pathname;
    if (pendingDestination?.pathname === location.pathname) {
      resolveDestination.current();
    } else if (pendingHistory) {
      restoreHistory();
    } else {
      resolveDestination.current();
    }
    activeEntry.current = rememberPosition();
  }, [pathname]);
  return null;
}
