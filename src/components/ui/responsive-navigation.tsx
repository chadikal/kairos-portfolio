'use client';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { navigationSection } from '@/lib/section-routes';
import { Arrow } from './arrow';
import { LanguageDrawerDismissal } from './language-switcher';
// Keep in sync with the mobile navigation media query in globals.css.
const mobileNavigationQuery = '(width < 1024px)';
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const drawerRestingTransform = 'translate3d(0, 0, 0)';

function drawerOffset() {
  const offset = document.documentElement.dir === 'rtl' ? '-100%' : '100%';
  return `translate3d(${offset}, 0, 0)`;
}

function clearScrollbarPadding() {
  document.body.style.removeProperty('--navigation-scrollbar-left');
  document.body.style.removeProperty('--navigation-scrollbar-right');
}

export type NavigationItem = { label: string; href: string };
type NavigationProps = {
  brand: ReactNode;
  items: readonly NavigationItem[];
  action: NavigationItem;
  languageSwitcher: ReactNode;
  labels: { menu: string; close: string; primary: string };
  sectionIds: readonly string[];
};
export function ResponsiveNavigation({
  brand,
  items,
  action,
  languageSwitcher,
  labels,
  sectionIds,
}: NavigationProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scrollport = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const animations = useRef<Animation[]>([]);
  const closeFrame = useRef(0);
  const closing = useRef(false);
  const hasOpened = useRef(false);
  const cancelDrawerMotion = useCallback(() => {
    cancelAnimationFrame(closeFrame.current);
    closeFrame.current = 0;
    animations.current.forEach((animation) => animation.cancel());
    animations.current = [];
  }, []);
  const closeDrawer = useCallback(() => {
    if (!drawer.current?.open) return;
    drawer.current.close();
    cancelDrawerMotion();
    closing.current = false;
    clearScrollbarPadding();
    setOpen(false);
    const trigger = toggle.current;
    const returnTarget = trigger?.getClientRects().length
      ? trigger
      : trigger?.closest('header')?.querySelector<HTMLElement>('.brand');
    returnTarget?.focus({ preventScroll: true });
  }, [cancelDrawerMotion]);
  const dismissDrawer = () => {
    const surface = panel.current;
    const overlay = backdrop.current;
    if (!drawer.current?.open || !surface || !overlay || closing.current)
      return;
    if (window.matchMedia(reducedMotionQuery).matches) {
      closeDrawer();
      return;
    }
    const transform = getComputedStyle(surface).transform;
    const opacity = getComputedStyle(overlay).opacity;
    cancelDrawerMotion();
    closing.current = true;
    const slide = surface.animate(
      [{ transform }, { transform: drawerOffset() }],
      { duration: 280, easing: 'ease-in', fill: 'both' },
    );
    const fade = overlay.animate([{ opacity }, { opacity: 0 }], {
      duration: 220,
      easing: 'ease',
      fill: 'both',
    });
    animations.current = [slide, fade];
    // Keep the filled, off-screen surface in the top layer through a paint.
    void slide.finished.then(
      () => {
        closeFrame.current = requestAnimationFrame(() => {
          closeFrame.current = requestAnimationFrame(closeDrawer);
        });
      },
      () => {},
    );
  };
  const dismissDrawerForLanguage = (signal: AbortSignal) => {
    const dialog = drawer.current;
    if (!dialog?.open || closing.current || signal.aborted) return false;

    dismissDrawer();
    if (!dialog.open) return true;
    if (!closing.current) return false;

    return new Promise<boolean>((resolve) => {
      const finish = () => {
        dialog.removeEventListener('close', finish);
        signal.removeEventListener('abort', finish);
        resolve(!signal.aborted && !dialog.open);
      };
      dialog.addEventListener('close', finish);
      signal.addEventListener('abort', finish);
    });
  };
  useEffect(() => {
    const sections = items
      .map((item) =>
        document.getElementById(navigationSection(item.href) || ''),
      )
      .filter((section): section is HTMLElement => section !== null);
    const observedSections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    let navigationTarget: string | null = null;
    const updateActive = () => {
      if (navigationTarget) {
        setActive(navigationTarget);
        return;
      }
      const atEnd =
        window.scrollY + innerHeight >=
        document.documentElement.scrollHeight - 2;
      const current = atEnd
        ? sections.at(-1)
        : sections.findLast(
            (section) =>
              section.getBoundingClientRect().top <= innerHeight * 0.36,
          );
      setActive(
        current
          ? items.find((item) => navigationSection(item.href) === current.id)
              ?.href || ''
          : '',
      );
    };
    const onNavigationStart = (event: Event) => {
      const id = (event as CustomEvent<{ id: string | null }>).detail.id;
      navigationTarget = sections.some((section) => section.id === id)
        ? items.find((item) => navigationSection(item.href) === id)?.href ||
          null
        : null;
      updateActive();
    };
    const onNavigationEnd = () => {
      navigationTarget = null;
      updateActive();
    };
    let observer: IntersectionObserver | undefined;
    const observeSections = () => {
      observer?.disconnect();
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(updateActive, {
          // Pixel margins follow viewport height; percentage IO margins use width.
          rootMargin: `-${innerHeight * 0.35}px 0px -${innerHeight * 0.64}px 0px`,
        });
        observedSections.forEach((section) => observer?.observe(section));
      }
      updateActive();
    };
    let wasAtEnd = false;
    let wasScrolled = false;
    const onScroll = () => {
      const nextScrolled = window.scrollY > 24;
      if (nextScrolled !== wasScrolled) setScrolled(nextScrolled);
      wasScrolled = nextScrolled;
      // Short final sections may never reach the activation band.
      const atEnd =
        window.scrollY + innerHeight >=
        document.documentElement.scrollHeight - 2;
      if (atEnd !== wasAtEnd) updateActive();
      wasAtEnd = atEnd;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', observeSections);
    window.addEventListener('portfolio-position-restored', updateActive);
    window.addEventListener('portfolio-navigation-start', onNavigationStart);
    window.addEventListener('portfolio-navigation-end', onNavigationEnd);
    observeSections();
    onScroll();
    updateActive();
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', observeSections);
      window.removeEventListener('portfolio-position-restored', updateActive);
      window.removeEventListener(
        'portfolio-navigation-start',
        onNavigationStart,
      );
      window.removeEventListener('portfolio-navigation-end', onNavigationEnd);
    };
  }, [items, sectionIds]);
  useEffect(() => {
    const nav = navigation.current;
    const line = indicator.current;
    if (!nav || !line) return;
    const positionIndicator = () => {
      const link = nav.querySelector<HTMLElement>('a[aria-current="location"]');
      line.style.opacity = link ? '1' : '0';
      if (!link) return;
      line.style.width = `${link.offsetWidth}px`;
      line.style.transform = `translateX(${link.offsetLeft}px)`;
    };
    const resize = new ResizeObserver(positionIndicator);
    resize.observe(nav);
    positionIndicator();
    return () => resize.disconnect();
  }, [active]);
  useEffect(() => {
    const mobile = window.matchMedia(mobileNavigationQuery);
    const reducedMotion = window.matchMedia(reducedMotionQuery);
    const onResize = () => {
      if (!mobile.matches) closeDrawer();
    };
    const onMotionChange = () => {
      if (!reducedMotion.matches) return;
      if (closing.current) closeDrawer();
      else cancelDrawerMotion();
    };
    // Release the modal before the navigation controller scrolls or moves focus.
    window.addEventListener('portfolio-top-navigation', closeDrawer);
    window.addEventListener('popstate', closeDrawer);
    mobile.addEventListener('change', onResize);
    reducedMotion.addEventListener('change', onMotionChange);
    return () => {
      window.removeEventListener('portfolio-top-navigation', closeDrawer);
      window.removeEventListener('popstate', closeDrawer);
      mobile.removeEventListener('change', onResize);
      reducedMotion.removeEventListener('change', onMotionChange);
      cancelDrawerMotion();
      clearScrollbarPadding();
    };
  }, [cancelDrawerMotion, closeDrawer]);
  const openDrawer = () => {
    const dialog = drawer.current;
    const surface = panel.current;
    const overlay = backdrop.current;
    if (!dialog || dialog.open || !surface || !overlay) return;
    // Keep the page at its current width when the viewport scrollbar disappears.
    const root = document.documentElement;
    const scrollbarWidth = window.innerWidth - root.clientWidth;
    const scrollbarLeft = root.clientLeft;
    document.body.style.setProperty(
      '--navigation-scrollbar-left',
      `${scrollbarLeft}px`,
    );
    document.body.style.setProperty(
      '--navigation-scrollbar-right',
      `${scrollbarWidth - scrollbarLeft}px`,
    );
    dialog.showModal();
    // A new scrollport already starts at the top.
    if (hasOpened.current && scrollport.current)
      scrollport.current.scrollTop = 0;
    hasOpened.current = true;
    closeButton.current?.focus({ preventScroll: true });
    if (!window.matchMedia(reducedMotionQuery).matches) {
      animations.current = [
        surface.animate(
          [
            { transform: drawerOffset() },
            { transform: drawerRestingTransform },
          ],
          {
            duration: 380,
            easing: 'cubic-bezier(0.22, 0.68, 0.24, 1)',
            fill: 'backwards',
          },
        ),
        overlay.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 220,
          easing: 'ease-out',
          fill: 'backwards',
        }),
      ];
    }
    setOpen(true);
  };
  const trapFocus = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const controls = event.currentTarget.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled])',
    );
    const first = controls[0];
    const last = controls[controls.length - 1];
    const boundary = event.shiftKey ? first : last;
    if (document.activeElement !== boundary) return;
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  };
  const links = items.map((item) => (
    <a
      key={item.href}
      href={item.href}
      aria-current={active === item.href ? 'location' : undefined}
    >
      {item.label}
    </a>
  ));
  const actionLink = (
    <a className="nav-cta" href={action.href}>
      {action.label}
      <span aria-hidden="true">↗</span>
    </a>
  );
  return (
    <>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container header-inner">
          {brand}
          <div className="header-tools">{languageSwitcher}</div>
          <button
            ref={toggle}
            className="menu-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="navigation-drawer"
            aria-haspopup="dialog"
            aria-label={labels.menu}
            onClick={openDrawer}
          >
            <span className="menu-icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
          <nav
            ref={navigation}
            id="primary-navigation"
            aria-label={labels.primary}
            className="primary-navigation"
          >
            <span
              ref={indicator}
              className="navigation-indicator"
              aria-hidden="true"
            />
            {links}
            {actionLink}
          </nav>
        </div>
      </header>
      <dialog
        ref={drawer}
        id="navigation-drawer"
        className="navigation-drawer"
        aria-label={labels.menu}
        onCancel={(event) => {
          event.preventDefault();
          dismissDrawer();
        }}
        onClick={(event) => {
          if (event.target === backdrop.current) dismissDrawer();
        }}
        onKeyDown={trapFocus}
      >
        <div
          ref={backdrop}
          className="navigation-drawer-backdrop"
          aria-hidden="true"
        />
        <div ref={panel} className="navigation-drawer-panel">
          <div ref={scrollport} className="navigation-drawer-scroll">
            <div className="navigation-drawer-inner">
              <div className="navigation-drawer-header">
                {brand}
                <button
                  ref={closeButton}
                  className="drawer-close"
                  type="button"
                  aria-label={labels.close}
                  onClick={dismissDrawer}
                >
                  <span className="menu-icon" aria-hidden="true">
                    <span />
                    <span />
                  </span>
                </button>
              </div>
              <nav
                id="mobile-navigation"
                className="mobile-navigation"
                aria-label={labels.primary}
              >
                {links}
                <a className="nav-cta" href={action.href}>
                  {action.label}
                  <Arrow diagonal />
                </a>
              </nav>
              <LanguageDrawerDismissal.Provider
                value={dismissDrawerForLanguage}
              >
                {languageSwitcher}
              </LanguageDrawerDismissal.Provider>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
