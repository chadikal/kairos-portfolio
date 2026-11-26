'use client';

import Image from 'next/image';
import { createPortal } from 'react-dom';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ProjectScreen } from '@/content/case-studies';
import type { Locale } from '@/content/dictionaries';

type Point = { x: number; y: number };
type View = Point & { zoom: number };
const initialView: View = { zoom: 1, x: 0, y: 0 };
const maxZoom = 6;

/** Fit-relative zoom, bounded pointer pan and native dialog focus containment. */
export function ScreenshotViewer({
  screen,
  locale,
  hero = false,
}: {
  screen: ProjectScreen;
  locale: Locale;
  hero?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  // Pointer/wheel events can arrive before React commits the displayed view.
  const currentView = useRef<View>(initialView);
  const titleId = useId();
  const helpId = useId();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>(initialView);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const fit = Math.min(size.width / screen.width, size.height / screen.height);
  const width = screen.width * fit;
  const height = screen.height * fit;
  const ar = locale === 'ar';
  const enlarge = ar ? 'تكبير لقطة الشاشة' : 'Enlarge screenshot';

  const reset = () => {
    currentView.current = initialView;
    setView(initialView);
  };
  const commit = useCallback(
    (next: View) => {
      const boundX = Math.max(0, (width * next.zoom - size.width) / 2);
      const boundY = Math.max(0, (height * next.zoom - size.height) / 2);
      const bounded = {
        zoom: next.zoom,
        x: Math.max(-boundX, Math.min(boundX, next.x)),
        y: Math.max(-boundY, Math.min(boundY, next.y)),
      };
      currentView.current = bounded;
      setView(bounded);
    },
    [width, height, size],
  );
  const zoomTo = useCallback(
    (requested: number, point: Point = { x: 0, y: 0 }, origin = point) => {
      const previous = currentView.current;
      const zoom = Math.max(1, Math.min(maxZoom, requested));
      const ratio = zoom / previous.zoom;
      commit({
        zoom,
        x: point.x - (origin.x - previous.x) * ratio,
        y: point.y - (origin.y - previous.y) * ratio,
      });
    },
    [commit],
  );
  const localPoint = (point: Point): Point => {
    const bounds = viewport.current!.getBoundingClientRect();
    return {
      x: point.x - bounds.left - bounds.width / 2,
      y: point.y - bounds.top - bounds.height / 2,
    };
  };

  useEffect(() => {
    if (!open || !viewport.current) return;
    dialog.current?.showModal();
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const previousGutter = root.style.scrollbarGutter;
    root.style.scrollbarGutter = 'stable';
    root.style.overflow = 'hidden';
    const observer = new ResizeObserver(([entry]) => {
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
      currentView.current = initialView;
      setView(initialView);
    });
    observer.observe(viewport.current);
    return () => {
      observer.disconnect();
      root.style.overflow = previousOverflow;
      root.style.scrollbarGutter = previousGutter;
    };
  }, [open]);

  useEffect(() => {
    const stage = viewport.current;
    if (!open || !stage) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const bounds = stage.getBoundingClientRect();
      const delta =
        event.deltaY *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? bounds.height
            : 1);
      zoomTo(
        currentView.current.zoom *
          Math.exp(-Math.max(-100, Math.min(100, delta)) * 0.008),
        {
          x: event.clientX - bounds.left - bounds.width / 2,
          y: event.clientY - bounds.top - bounds.height / 2,
        },
      );
    };
    stage.addEventListener('wheel', wheel, { passive: false });
    return () => stage.removeEventListener('wheel', wheel);
  }, [open, zoomTo]);

  if (!screen.src) return null;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="case-image-trigger"
        aria-label={`${enlarge}: ${screen.title}`}
        aria-haspopup="dialog"
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        <span
          className="case-window-bar"
          dir={ar ? 'rtl' : 'ltr'}
          aria-hidden="true"
        >
          <span className="case-window-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="case-window-title">{screen.title}</span>
          <span className="case-image-enlarge">
            {ar ? 'تكبير' : 'Enlarge'}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
            </svg>
          </span>
        </span>
        <Image
          src={screen.src}
          alt={screen.alt}
          width={screen.width}
          height={screen.height}
          unoptimized
          preload={hero}
        />
      </button>
      {open &&
        createPortal(
          <dialog
            ref={dialog}
            className="case-image-dialog"
            aria-labelledby={titleId}
            onKeyDown={(event) => {
              if (event.key !== 'Tab') return;
              const controls =
                event.currentTarget.querySelectorAll<HTMLElement>(
                  'button:not(:disabled), [tabindex="0"]',
                );
              const first = controls[0];
              const last = controls[controls.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
              }
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget) dialog.current?.close();
            }}
            onClose={() => {
              setOpen(false);
              reset();
              pointers.current.clear();
              trigger.current?.focus({ preventScroll: true });
            }}
          >
            <div className="case-image-toolbar">
              <p id={titleId}>{screen.title}</p>
              <div
                className="case-image-controls"
                role="group"
                aria-label={ar ? 'التحكم بالتكبير' : 'Zoom controls'}
              >
                <button
                  type="button"
                  data-zoom="out"
                  aria-label={ar ? 'تصغير' : 'Zoom out'}
                  disabled={view.zoom <= 1}
                  onClick={() => zoomTo(view.zoom / 1.5)}
                >
                  −
                </button>
                <output
                  aria-live="polite"
                  aria-label={
                    ar
                      ? 'نسبة التكبير بالنسبة لحجم العرض'
                      : 'Zoom relative to fit'
                  }
                >
                  <bdi dir="ltr">{Math.round(view.zoom * 100)}%</bdi>
                </output>
                <button
                  type="button"
                  data-zoom="in"
                  aria-label={ar ? 'تكبير' : 'Zoom in'}
                  disabled={view.zoom >= maxZoom}
                  onClick={() => zoomTo(view.zoom * 1.5)}
                >
                  +
                </button>
                <button type="button" data-zoom="reset" onClick={reset}>
                  {ar ? 'ملاءمة الشاشة' : 'Reset / Fit'}
                </button>
              </div>
              <button
                type="button"
                className="case-image-close"
                onClick={() => dialog.current?.close()}
              >
                {ar ? 'إغلاق' : 'Close'} ×
              </button>
            </div>
            {open && (
              <div
                ref={viewport}
                className="case-image-viewport"
                data-zoomed={view.zoom > 1}
                tabIndex={0}
                role="region"
                aria-label={ar ? 'عارض لقطة الشاشة' : 'Screenshot viewer'}
                aria-describedby={helpId}
                dir="ltr"
                onKeyDown={(event) => {
                  const previous = currentView.current;
                  if (event.key === '+' || event.key === '=')
                    zoomTo(previous.zoom * 1.5);
                  else if (event.key === '-') zoomTo(previous.zoom / 1.5);
                  else if (event.key === '0' || event.key === 'Home') reset();
                  else if (event.key.startsWith('Arrow'))
                    commit({
                      ...previous,
                      x:
                        previous.x +
                        (event.key === 'ArrowLeft'
                          ? 48
                          : event.key === 'ArrowRight'
                            ? -48
                            : 0),
                      y:
                        previous.y +
                        (event.key === 'ArrowUp'
                          ? 48
                          : event.key === 'ArrowDown'
                            ? -48
                            : 0),
                    });
                  else return;
                  event.preventDefault();
                }}
                onPointerDown={(event) => {
                  if (event.pointerType === 'mouse' && event.button !== 0)
                    return;
                  event.preventDefault();
                  event.currentTarget.focus({ preventScroll: true });
                  event.currentTarget.setPointerCapture(event.pointerId);
                  pointers.current.set(event.pointerId, {
                    x: event.clientX,
                    y: event.clientY,
                  });
                }}
                onPointerMove={(event) => {
                  const previous = pointers.current.get(event.pointerId);
                  if (!previous) return;
                  const next = { x: event.clientX, y: event.clientY };
                  const other = [...pointers.current.entries()].find(
                    ([id]) => id !== event.pointerId,
                  )?.[1];
                  pointers.current.set(event.pointerId, next);
                  if (other) {
                    const before = Math.hypot(
                      previous.x - other.x,
                      previous.y - other.y,
                    );
                    const after = Math.hypot(
                      next.x - other.x,
                      next.y - other.y,
                    );
                    if (before > 0)
                      zoomTo(
                        (currentView.current.zoom * after) / before,
                        localPoint({
                          x: (next.x + other.x) / 2,
                          y: (next.y + other.y) / 2,
                        }),
                        localPoint({
                          x: (previous.x + other.x) / 2,
                          y: (previous.y + other.y) / 2,
                        }),
                      );
                  } else
                    commit({
                      ...currentView.current,
                      x: currentView.current.x + next.x - previous.x,
                      y: currentView.current.y + next.y - previous.y,
                    });
                }}
                onPointerUp={(event) =>
                  pointers.current.delete(event.pointerId)
                }
                onPointerCancel={(event) =>
                  pointers.current.delete(event.pointerId)
                }
                onLostPointerCapture={(event) =>
                  pointers.current.delete(event.pointerId)
                }
              >
                <Image
                  src={screen.src}
                  alt={screen.alt}
                  width={screen.width}
                  height={screen.height}
                  unoptimized
                  draggable={false}
                  style={{
                    width,
                    height,
                    transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
                  }}
                />
              </div>
            )}
            <p id={helpId} className="case-image-help">
              {ar
                ? 'استخدم العجلة أو إصبعين للتكبير، واسحب لتحريك الصورة. لوحة المفاتيح: + و − للتكبير والتصغير، الأسهم للتحريك، 0 للملاءمة، و Escape للإغلاق.'
                : 'Wheel or pinch to zoom; drag to pan. Keyboard: + / − to zoom, arrows to pan, 0 to fit, Escape to close.'}
            </p>
          </dialog>,
          document.body,
        )}
    </>
  );
}
