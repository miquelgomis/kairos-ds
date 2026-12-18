"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { PauseIcon, PlayIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { useCarousel } from "./carousel.tsx";

/* -------------------------------------------------------------------------- */
/* Motion tier                                                                */
/* -------------------------------------------------------------------------- */

function readReducedMotion(node: Element | null): boolean {
  if (typeof window === "undefined") return false;
  const scoped = (node ?? document.documentElement).closest("[data-motion]");
  const tier = scoped?.getAttribute("data-motion");
  if (tier === "reduced" || tier === "off") return true;
  if (tier === "full") return false;
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/**
 * True when the person asked for less motion: `data-motion="reduced"|"off"`
 * on an ancestor (or the root), or the OS setting when no tier is chosen.
 * `data-motion="full"` overrides the OS. Pass a ref to read a scoped tier.
 */
export function useReducedMotion(ref?: React.RefObject<Element | null>): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const read = () => setReduced(readReducedMotion(ref?.current ?? null));
    read();
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    query?.addEventListener?.("change", read);
    const observer = typeof MutationObserver === "undefined" ? null : new MutationObserver(read);
    observer?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"], subtree: true });
    return () => {
      query?.removeEventListener?.("change", read);
      observer?.disconnect();
    };
  }, [ref]);
  return reduced;
}

/* -------------------------------------------------------------------------- */
/* Autoplay clock                                                             */
/* -------------------------------------------------------------------------- */

export interface UseAutoplayOptions {
  /** Time on each slide, in milliseconds. */
  delay: number;
  /** Called when the time on a slide runs out. */
  onAdvance: () => void;
  /** Start playing. Default true; under reduced motion it starts paused until the person presses Play. */
  defaultPlaying?: boolean;
  /** Controlled playing state. */
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Keyboard focus inside the root stops rotation for good (WAI-ARIA carousel pattern). Default true. */
  stopOnFocus?: boolean;
  /** A pointer resting on the root suspends rotation until it leaves. Default true. */
  pauseOnHover?: boolean;
  /** Freeze the clock without changing `playing`, e.g. while a slide is being dragged. */
  suspended?: boolean;
  /** Read the motion tier from this element. */
  scopeRef?: React.RefObject<Element | null>;
}

export interface AutoplayState {
  /** The person wants rotation (the Play/Pause button's state). */
  playing: boolean;
  /** Rotation is actually advancing right now (playing and not hovered, held or hidden). */
  running: boolean;
  setPlaying: (playing: boolean) => void;
  toggle: () => void;
  /** Restart the time on the current slide, e.g. after manual navigation. */
  reset: () => void;
  /** Hold the clock (press-and-hold on a story). */
  setHeld: (held: boolean) => void;
  /** Attach to any element that draws the time: it receives `--kairos-autoplay` (0–1). */
  progressRef: (node: HTMLElement | null) => () => void;
  /** Spread on the root: hover suspends, keyboard focus stops. */
  rootProps: {
    onPointerEnter: (event: React.PointerEvent) => void;
    onPointerLeave: (event: React.PointerEvent) => void;
    onFocus: (event: React.FocusEvent) => void;
  };
}

function isKeyboardFocus(target: Element): boolean {
  try {
    return target.matches(":focus-visible");
  } catch {
    return true;
  }
}

/**
 * The clock behind every rotating Kairos carousel. Time is counted only while
 * it runs, so pausing keeps the elapsed time and resuming continues the same
 * slide. The visual progress is written to a CSS variable, never to state, so
 * a running slideshow does not re-render.
 */
export function useAutoplay({
  delay: delayProp,
  onAdvance,
  defaultPlaying = true,
  playing: playingProp,
  onPlayingChange,
  stopOnFocus = true,
  pauseOnHover = true,
  suspended = false,
  scopeRef,
}: UseAutoplayOptions): AutoplayState {
  // 0 would advance every frame and NaN never: fall back to the carousel's default time
  const delay = Number.isFinite(delayProp) && delayProp > 0 ? delayProp : 6000;
  const reduced = useReducedMotion(scopeRef);
  const [internal, setInternal] = React.useState(defaultPlaying);
  const playing = playingProp ?? internal;
  const chosen = React.useRef(false);
  const [hovered, setHovered] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);

  const setPlaying = React.useCallback(
    (next: boolean) => {
      if (playingProp === undefined) setInternal(next);
      onPlayingChange?.(next);
    },
    [playingProp, onPlayingChange],
  );

  // Reduced motion: never start rotating on its own.
  React.useEffect(() => {
    if (reduced && !chosen.current && playingProp === undefined) setInternal(false);
  }, [reduced, playingProp]);

  React.useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const elapsed = React.useRef(0);
  const nodes = React.useRef(new Set<HTMLElement>());
  const write = React.useCallback((value: number) => {
    for (const node of nodes.current) node.style.setProperty("--kairos-autoplay", String(value));
  }, []);

  const advance = React.useRef(onAdvance);
  React.useLayoutEffect(() => {
    advance.current = onAdvance;
  });

  const running = playing && !hovered && !held && !hidden && !suspended;

  React.useEffect(() => {
    if (!running) return;
    let last = Date.now();
    let frame = 0;
    const step = () => {
      const now = Date.now();
      elapsed.current += now - last;
      last = now;
      if (elapsed.current >= delay) {
        elapsed.current = 0;
        write(0);
        advance.current();
      } else {
        write(elapsed.current / delay);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [running, delay, write]);

  const reset = React.useCallback(() => {
    elapsed.current = 0;
    write(0);
  }, [write]);

  const progressRef = React.useCallback(
    (node: HTMLElement | null) => {
      if (!node) return () => {};
      nodes.current.add(node);
      node.style.setProperty("--kairos-autoplay", String(elapsed.current / delay));
      return () => {
        nodes.current.delete(node);
      };
    },
    [delay],
  );

  const toggle = React.useCallback(() => {
    chosen.current = true;
    setPlaying(!playing);
  }, [playing, setPlaying]);

  const rootProps = {
    onPointerEnter: (event: React.PointerEvent) => {
      if (pauseOnHover && event.pointerType === "mouse") setHovered(true);
    },
    onPointerLeave: () => setHovered(false),
    onFocus: (event: React.FocusEvent) => {
      if (!stopOnFocus || !playing) return;
      const target = event.target as Element;
      if (target.closest("[data-autoplay-toggle]")) return;
      if (isKeyboardFocus(target)) setPlaying(false);
    },
  };

  return { playing, running, setPlaying, toggle, reset, setHeld, progressRef, rootProps };
}

/* -------------------------------------------------------------------------- */
/* Play / Pause                                                               */
/* -------------------------------------------------------------------------- */

export interface AutoplayToggleLabels {
  /** Name while playing. */
  pause: string;
  /** Name while paused. */
  play: string;
  /** Visible words with showLabel. */
  pauseShort: string;
  playShort: string;
}

export const defaultAutoplayToggleLabels: AutoplayToggleLabels = {
  pause: "Pause slideshow",
  play: "Play slideshow",
  pauseShort: "Pause",
  playShort: "Play",
};

export interface AutoplayToggleProps extends Omit<React.ComponentProps<typeof Button>, "onClick" | "children"> {
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  /** Name while playing. Default "Pause slideshow". */
  pauseLabel?: string;
  /** Name while paused. Default "Play slideshow". */
  playLabel?: string;
  /** Show the label next to the icon. Default false (icon button with an accessible name). */
  showLabel?: boolean;
  /** Replace the pause glyph with any icon (lucide, inline SVG, a [data-icon] span, an <img>). */
  pauseIcon?: React.ReactNode;
  /** Replace the play glyph. */
  playIcon?: React.ReactNode;
  /** Every string, for translation (pauseLabel / playLabel win). Defaults in defaultAutoplayToggleLabels. */
  labels?: Partial<AutoplayToggleLabels>;
}

/**
 * The visible control WCAG 2.2.2 asks for. Its name says what pressing it
 * does ("Pause slideshow"), so it is a plain button, not a toggle.
 */
export function AutoplayToggle({
  playing,
  onPlayingChange,
  pauseLabel,
  playLabel,
  showLabel = false,
  pauseIcon,
  playIcon,
  labels: labelsProp,
  variant = "outline",
  size,
  className,
  ...props
}: AutoplayToggleProps) {
  const labels = { ...defaultAutoplayToggleLabels, ...labelsProp };
  const label = playing ? (pauseLabel ?? labels.pause) : (playLabel ?? labels.play);
  return (
    <Button
      type="button"
      data-slot="autoplay-toggle"
      data-autoplay-toggle=""
      data-state={playing ? "playing" : "paused"}
      variant={variant}
      size={size ?? (showLabel ? "sm" : "icon")}
      aria-label={showLabel ? undefined : label}
      onClick={() => onPlayingChange(!playing)}
      className={cn(!showLabel && "size-8 rounded-full", className)}
      {...props}
    >
      {playing ? (pauseIcon ?? <PauseIcon />) : (playIcon ?? <PlayIcon />)}
      {showLabel ? <span>{playing ? labels.pauseShort : labels.playShort}</span> : null}
    </Button>
  );
}

/* -------------------------------------------------------------------------- */
/* Autoplay for <Carousel>                                                     */
/* -------------------------------------------------------------------------- */

export interface CarouselAutoplayProps extends React.ComponentProps<"div"> {
  /** Time on each slide in ms. Default 6000. */
  delay?: number;
  defaultPlaying?: boolean;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Draw the time left on the slide as a thin track under the button. Default true. */
  showProgress?: boolean;
  /** Words of the Play/Pause button, for translation. Defaults in defaultAutoplayToggleLabels. */
  labels?: Partial<AutoplayToggleLabels>;
}

/**
 * Adds rotation to a `<Carousel>`: a Play/Pause button and, under it, a
 * thin track that fills with the time spent on the slide. Hover suspends,
 * keyboard focus stops, and the carousel's counter stops announcing while
 * slides rotate by themselves (it speaks again when paused).
 */
export function CarouselAutoplay({
  delay = 6000,
  defaultPlaying,
  playing: playingProp,
  onPlayingChange,
  showProgress = true,
  labels,
  className,
  ...props
}: CarouselAutoplayProps) {
  const { api } = useCarousel();
  const ref = React.useRef<HTMLDivElement>(null);
  const autoplay = useAutoplay({
    delay,
    defaultPlaying,
    playing: playingProp,
    onPlayingChange,
    scopeRef: ref,
    onAdvance: () => {
      if (!api) return;
      if (api.canScrollNext()) api.scrollNext();
      else api.scrollTo(0);
    },
  });
  const { reset, playing, running, rootProps, progressRef } = autoplay;

  // Manual navigation restarts the clock; hover and focus on the whole carousel count.
  React.useEffect(() => {
    if (!api) return;
    const onSelect = () => reset();
    api.on("select", onSelect);
    api.on("pointerDown", onSelect);
    return () => {
      api.off("select", onSelect);
      api.off("pointerDown", onSelect);
    };
  }, [api, reset]);

  const handlers = React.useRef(rootProps);
  React.useLayoutEffect(() => {
    handlers.current = rootProps;
  });
  React.useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-slot='carousel']");
    if (!root) return;
    const enter = (e: PointerEvent) => handlers.current.onPointerEnter(e as unknown as React.PointerEvent);
    const leave = (e: PointerEvent) => handlers.current.onPointerLeave(e as unknown as React.PointerEvent);
    const focus = (e: FocusEvent) => handlers.current.onFocus(e as unknown as React.FocusEvent);
    root.addEventListener("pointerenter", enter);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("focusin", focus);
    return () => {
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("focusin", focus);
    };
  }, []);

  // Live announcements only when the person is driving.
  React.useEffect(() => {
    const root = ref.current?.closest("[data-slot='carousel']");
    root?.querySelectorAll("[data-slot='carousel-counter']").forEach((el) => el.setAttribute("aria-live", playing ? "off" : "polite"));
    root?.setAttribute("data-autoplay", playing ? "playing" : "paused");
  }, [playing]);

  return (
    <div
      ref={ref}
      data-slot="carousel-autoplay"
      data-state={running ? "running" : playing ? "suspended" : "paused"}
      className={cn("relative inline-flex", className)}
      {...props}
    >
      <AutoplayToggle playing={playing} labels={labels} onPlayingChange={(next) => (next === playing ? undefined : autoplay.toggle())} />
      {showProgress ? (
        <span
          aria-hidden="true"
          ref={progressRef}
          data-slot="carousel-autoplay-progress"
          className="pointer-events-none absolute inset-x-2 -bottom-2 h-1 overflow-hidden rounded-full bg-foreground/15"
        >
          <span className="block h-full origin-left rounded-full bg-foreground [scale:var(--kairos-autoplay,0)_1] rtl:origin-right" />
        </span>
      ) : null}
    </div>
  );
}
