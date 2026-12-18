"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { CloseIcon } from "../lib/icons.tsx";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";
import { formatNumber } from "../lib/format.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface TourLabels {
  next: string;
  back: string;
  done: string;
  skip: string;
  /** "2 of 5"; the third argument formats a number in the locale. */
  progress: (current: number, total: number, fmt: (n: number) => string) => string;
}

export const defaultTourLabels: TourLabels = {
  next: "Next",
  back: "Back",
  done: "Done",
  skip: "Skip tour",
  progress: (c, t, f) => `${f(c)} of ${f(t)}`,
};

export interface TourStep {
  /** The element to point at: a CSS selector, an element, or a function that finds it. Leave out for a centred step. */
  target?: string | Element | null | (() => Element | null);
  title: React.ReactNode;
  content?: React.ReactNode;
  /** Side of the target. Default "bottom". */
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
}

export interface TourProps {
  steps: readonly TourStep[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** Called when the last step's Done is pressed. */
  onFinish?: () => void;
  /** Remember completion (or skipping) in localStorage under this key, and do not open again. */
  storageKey?: string;
  /** Dim the page and cut out the target. Default true. */
  spotlight?: boolean;
  labels?: Partial<TourLabels>;
}

const noopSubscribe = () => () => {};

function resolve(target: TourStep["target"]): Element | null {
  if (!target || typeof document === "undefined") return null;
  if (typeof target === "string") {
    // A malformed selector (an unescaped id from a CMS, say) throws: treat it like a missing target.
    try {
      return document.querySelector(target);
    } catch {
      return null;
    }
  }
  if (typeof target === "function") return target();
  return target;
}

function useRect(el: Element | null, active: boolean) {
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  React.useLayoutEffect(() => {
    if (!active || !el) return;
    const update = () => setRect(el.getBoundingClientRect());
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      ro?.disconnect();
    };
  }, [el, active]);
  return active && el ? rect : null;
}

// Storage can be blocked (private mode, sandboxed iframes, cookie settings) and then throws: the
// tour just counts as not dismissed and doesn't remember, instead of taking the page down.
function readStorage(key: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key: string, value: string) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  } catch {
    // Not remembered; nothing else to do.
  }
}

/**
 * An onboarding tour: anchored step popovers with "2 of 5", a spotlight on
 * the target, Back / Next / Done and Skip. Focus moves into each step and
 * returns where it was when the tour ends.
 */
export function Tour({
  steps,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onFinish,
  storageKey,
  spotlight = true,
  labels = {},
}: TourProps) {
  const { next, back, done, skip, progress } = { ...defaultTourLabels, ...labels };
  const { locale } = useLocale();
  const fmt = (n: number) => formatNumber(n, locale);
  const [openState, setOpenState] = React.useState(defaultOpen);
  const [stepState, setStepState] = React.useState(defaultStep);
  // Read after hydration, so the server and the hydrating render agree.
  const dismissed = React.useSyncExternalStore(
    noopSubscribe,
    () => Boolean(storageKey && readStorage(storageKey)),
    () => false,
  );

  const open = (openProp ?? openState) && !(openProp === undefined && dismissed) && steps.length > 0;
  // A step that is not a finite number (NaN from a parse, say) starts at the first step.
  const rawStep = stepProp ?? stepState;
  const index = Math.max(0, Math.min(Number.isFinite(rawStep) ? Math.trunc(rawStep) : 0, steps.length - 1));
  const current = steps[index];
  const returnFocus = React.useRef<HTMLElement | null>(null);
  const titleId = React.useId();

  const setOpen = (value: boolean) => {
    if (openProp === undefined) setOpenState(value);
    onOpenChange?.(value);
  };
  const setStep = (value: number) => {
    if (stepProp === undefined) setStepState(value);
    onStepChange?.(value);
  };
  const end = (finished: boolean) => {
    if (storageKey) writeStorage(storageKey, finished ? "done" : "skipped");
    setOpen(false);
    if (finished) onFinish?.();
    returnFocus.current?.focus?.();
  };

  React.useEffect(() => {
    if (open && !returnFocus.current && typeof document !== "undefined") returnFocus.current = document.activeElement as HTMLElement | null;
    if (!open) returnFocus.current = null;
  }, [open]);

  // The step's element, looked up in the document (again after commit, if it mounted with the tour).
  const target = React.useSyncExternalStore(
    noopSubscribe,
    () => (open && current ? resolve(current.target) : null),
    () => null,
  );
  React.useLayoutEffect(() => {
    if (open && current) target?.scrollIntoView?.({ block: "center", inline: "nearest", behavior: "smooth" });
  }, [open, current, target]);
  const rect = useRect(target, open);
  // A new anchor object per rect, so the popover repositions when the target moves.
  const virtualAnchor = React.useMemo(
    () => ({
      current: {
        getBoundingClientRect: () =>
          rect ?? (typeof window !== "undefined" ? new DOMRect(window.innerWidth / 2, window.innerHeight / 2, 0, 0) : new DOMRect()),
      },
    }),
    [rect],
  );

  if (!open || !current) return null;
  const last = index === steps.length - 1;
  const pad = 6;
  const centred = !target;

  return (
    <PopoverPrimitive.Root open modal={false}>
      {spotlight ? (
        <svg data-slot="tour-spotlight" aria-hidden="true" className="pointer-events-none fixed inset-0 z-overlay size-full fill-ink/55 animate-scrim-in">
          <path
            fillRule="evenodd"
            d={
              `M0 0H${typeof window !== "undefined" ? window.innerWidth : 0}V${typeof window !== "undefined" ? window.innerHeight : 0}H0Z` +
              (rect
                ? (() => {
                    const x = rect.left - pad, y = rect.top - pad, w = rect.width + pad * 2, h = rect.height + pad * 2, r = 12;
                    return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
                  })()
                : "")
            }
          />
        </svg>
      ) : null}
      {rect ? (
        <div
          data-slot="tour-target-ring"
          aria-hidden="true"
          className="pointer-events-none fixed z-modal rounded-xl outline-2 outline-offset-2 outline-ring"
          style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
        />
      ) : null}
      <PopoverPrimitive.Anchor virtualRef={virtualAnchor} />
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          key={index}
          data-slot="tour-step"
          role="dialog"
          aria-labelledby={titleId}
          side={centred ? "bottom" : (current.side ?? "bottom")}
          align={centred ? "center" : (current.align ?? "center")}
          sideOffset={centred ? -80 : 14}
          collisionPadding={12}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("[data-slot=tour-title]")?.focus();
          }}
          onEscapeKeyDown={() => end(false)}
          onInteractOutside={(event) => event.preventDefault()}
          className={cn(popoverSurface, anchoredMotion, "z-popover grid w-[min(22rem,calc(100vw-1.5rem))] gap-3 p-5")}
        >
          <div className="flex items-start justify-between gap-3">
            <p data-slot="tour-progress" className="text-caption font-semibold text-muted-foreground tabular-nums">
              {progress(index + 1, steps.length, fmt)}
            </p>
            <button
              type="button"
              data-slot="tour-skip"
              aria-label={skip}
              onClick={() => end(false)}
              className="-me-2 -mt-2 grid size-8 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-accent-foreground focus-ring"
            >
              <CloseIcon className="size-4" />
            </button>
          </div>
          <h2 id={titleId} data-slot="tour-title" tabIndex={-1} className="font-display text-heading-4 text-balance outline-none">
            {current.title}
          </h2>
          {current.content ? <div data-slot="tour-content" className="text-body-sm text-pretty text-muted-foreground">{current.content}</div> : null}
          <div className="mt-1 flex items-center justify-between gap-3">
            <div aria-hidden="true" className="flex gap-1">
              {steps.map((_, i) => (
                <span key={i} className={cn("h-1.5 rounded-full transition-[width,background-color] motion-layout", i === index ? "w-4 bg-foreground" : "w-1.5 bg-foreground/25")} />
              ))}
            </div>
            <div className="flex gap-2">
              {index > 0 ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep(index - 1)}>
                  {back}
                </Button>
              ) : null}
              <Button type="button" size="sm" onClick={() => (last ? end(true) : setStep(index + 1))}>
                {last ? done : next}
              </Button>
            </div>
          </div>
          <PopoverPrimitive.Arrow className={cn("fill-popover", centred && "hidden")} width={14} height={7} />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
