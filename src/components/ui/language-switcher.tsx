'use client';
import {
  parseSectionRoute,
  sectionHref,
  languagePositionKey,
} from '@/lib/section-routes';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  useTransition,
  type MouseEvent,
} from 'react';
import { relativeProgress, type SectionPosition } from '@/lib/section-position';

type Language = { locale: string; label: string; href: string };
type LanguageSwitcherProps = {
  locale: string;
  label: string;
  languages: readonly [Language, Language];
  sectionIds: readonly string[];
};
const storageKey = languagePositionKey;
const subscribe = () => () => {};
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
export const LanguageDrawerDismissal = createContext<
  ((signal: AbortSignal) => boolean | Promise<boolean>) | null
>(null);
const clearance = () =>
  (document.querySelector<HTMLElement>('.site-header')?.offsetHeight || 0) +
  (parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--anchor-gap'),
  ) || 16);

function slideDrawerHighlight(
  control: HTMLElement,
  slider: HTMLSpanElement,
  index: number,
  signal: AbortSignal,
) {
  const drawer = control.closest('dialog');
  if (!drawer?.open) return false;

  const reducedMotion = window.matchMedia(reducedMotionQuery);
  if (reducedMotion.matches) {
    control.dataset.targetSegment = String(index);
    return true;
  }

  return new Promise<boolean>((resolve) => {
    let frame = 0;
    const finish = (completed: boolean) => {
      cancelAnimationFrame(frame);
      slider.removeEventListener('transitionend', onTransition);
      slider.removeEventListener('transitioncancel', onTransition);
      drawer.removeEventListener('close', onAbort);
      signal.removeEventListener('abort', onAbort);
      resolve(completed);
    };
    const onAbort = () => finish(false);
    const onTransition = (event: TransitionEvent) => {
      if (event.target !== slider || event.propertyName !== 'transform') return;
      if (event.type === 'transitioncancel') {
        finish(reducedMotion.matches);
        return;
      }
      // Give the settled highlight a paint on the stationary drawer.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => finish(true));
      });
    };
    slider.addEventListener('transitionend', onTransition);
    slider.addEventListener('transitioncancel', onTransition);
    drawer.addEventListener('close', onAbort);
    signal.addEventListener('abort', onAbort);

    // Establish the visible starting style, including when the drawer just opened.
    slider.getBoundingClientRect();
    control.dataset.targetSegment = String(index);
  });
}

export function LanguageSwitcher({
  locale,
  label,
  languages,
  sectionIds,
}: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const dismissDrawer = useContext(LanguageDrawerDismissal);
  const switcher = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const motion = useRef<AbortController | null>(null);
  const [isNavigating, startNavigation] = useTransition();
  useEffect(() => () => motion.current?.abort(), []);
  useEffect(() => {
    if (!isNavigating && !motion.current)
      switcher.current?.removeAttribute('data-target-segment');
  }, [isNavigating, locale]);
  // Rewrites can differ from the server pathname. Hydrate the stable fallback
  // first, then derive links from Next's live pathname subscription.
  const clientPathname = useSyncExternalStore(
    subscribe,
    () => pathname,
    () => null,
  );
  const routeSection =
    sectionIds.includes('home') && clientPathname
      ? parseSectionRoute(clientPathname)?.section || 'home'
      : null;

  const navigate = (language: Language) => {
    startNavigation(() => {
      const sections = sectionIds
        .map((id) => document.getElementById(id))
        .filter((section): section is HTMLElement => section !== null);
      const offset = clearance();
      const section =
        sections.findLast(
          (element) => element.getBoundingClientRect().top <= offset + 2,
        ) || sections[0];
      if (!section) return router.push(language.href);
      const state: SectionPosition = {
        sectionId: section.id,
        progress: relativeProgress(
          section.getBoundingClientRect().top + scrollY,
          section.offsetHeight,
          scrollY,
          offset,
        ),
        faqIndex: [
          ...document.querySelectorAll<HTMLDetailsElement>('#faq details'),
        ].findIndex((item) => item.open),
        destination: sectionIds.includes('home')
          ? sectionHref(
              language.locale,
              parseSectionRoute(location.pathname)?.section || 'home',
            )
          : language.href,
        createdAt: Date.now(),
      };
      if (state.faqIndex === -1) state.faqIndex = null;
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(state));
      } catch {
        /* The clean section entry remains a usable storage-free fallback. */
      }
      window.dispatchEvent(new Event('portfolio-top-navigation'));
      router.push(state.destination, { scroll: false });
    });
  };

  const switchLanguage = async (
    event: MouseEvent<HTMLAnchorElement>,
    language: Language,
    index: number,
  ) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (locale === language.locale || motion.current || isNavigating) return;

    const control = switcher.current;
    const slider = highlight.current;
    if (!control || !slider) return;
    const source = location.href;
    const request = new AbortController();
    const stillCurrent = () =>
      !request.signal.aborted &&
      control.isConnected &&
      location.href === source;
    motion.current = request;
    const cancel = () => request.abort();
    const options = { signal: request.signal };
    window.addEventListener('popstate', cancel, options);
    window.addEventListener('portfolio-top-navigation', cancel, options);

    let canNavigate: boolean;
    if (dismissDrawer) {
      const settled = slideDrawerHighlight(
        control,
        slider,
        index,
        request.signal,
      );
      canNavigate =
        (settled === true || (await settled)) &&
        stillCurrent() &&
        (await dismissDrawer(request.signal)) &&
        stillCurrent();
    } else {
      slider.getAnimations();
      control.dataset.targetSegment = String(index);
      const slide = slider
        .getAnimations()
        .find(
          (animation) =>
            'transitionProperty' in animation &&
            animation.transitionProperty === 'transform',
        );
      if (slide) await slide.finished.catch(() => {});
      canNavigate = stillCurrent();
    }
    request.abort();
    motion.current = null;
    if (canNavigate) navigate(language);
    else control.removeAttribute('data-target-segment');
  };

  return (
    <nav
      ref={switcher}
      className="language-switcher"
      aria-label={label}
      dir="ltr"
    >
      {languages.map((language, index) => (
        <Link
          key={language.locale}
          href={
            routeSection
              ? sectionHref(language.locale, routeSection)
              : language.href
          }
          lang={language.locale}
          dir="auto"
          hrefLang={language.locale}
          scroll={false}
          aria-current={locale === language.locale ? 'page' : undefined}
          onClick={(event) => void switchLanguage(event, language, index)}
        >
          {language.label}
        </Link>
      ))}
      <span ref={highlight} className="language-highlight" aria-hidden="true" />
    </nav>
  );
}
