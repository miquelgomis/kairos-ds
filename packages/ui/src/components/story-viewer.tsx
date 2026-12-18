"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

import { AutoplayToggle, useAutoplay, type AutoplayState } from "./carousel-autoplay.tsx";

interface StoryViewerContextValue {
  index: number;
  count: number;
  setCount: (count: number) => void;
  goTo: (index: number) => void;
  prev: () => void;
  next: () => void;
  autoplay: AutoplayState;
  label: string;
  /** The last story has played out. */
  done: boolean;
  labels: StoryViewerLabels;
}

export interface StoryViewerLabels {
  carousel: string;
  slide: string;
  previous: string;
  next: string;
  /** A story's name; numbers are formatted in the locale. */
  position: (current: string, total: string) => string;
}

export const defaultStoryViewerLabels: StoryViewerLabels = {
  carousel: "carousel",
  slide: "slide",
  previous: "Previous story",
  next: "Next story",
  position: (current, total) => `${current} of ${total}`,
};

/** A button or link of the author's (header, footer), not one of the two tap zones. */
function isOwnControl(target: Element): boolean {
  const control = target.closest("button, a[href], [role=button], [role=link], summary");
  if (!control) return false;
  const slot = control.getAttribute("data-slot");
  return slot !== "story-viewer-previous" && slot !== "story-viewer-next";
}

const StoryViewerContext = React.createContext<StoryViewerContextValue | null>(null);
const StoryIndexContext = React.createContext(0);
/** The number of stories as StoryViewerContent counts them in render, so the server HTML agrees. */
const StoryCountContext = React.createContext<number | null>(null);

/** A whole index within 0…count-1; NaN and negatives read as 0. With count unknown (0), only the lower bound. */
function clampStory(requested: number, count: number): number {
  const whole = Number.isFinite(requested) ? Math.trunc(requested) : 0;
  return count > 0 ? Math.max(0, Math.min(count - 1, whole)) : Math.max(0, whole);
}

/**
 * Counts the stories in render by finding StoryViewerContent among the children (through
 * fragments and plain wrappers), so the first HTML already has the segments and "2 of 5".
 * Null when it can't be found (inside a custom component); the effect count fills in then.
 */
function countStories(children: React.ReactNode, depth = 0): number | null {
  if (depth > 6) return null;
  let found: number | null = null;
  React.Children.forEach(children, (child) => {
    if (found !== null || !React.isValidElement(child)) return;
    const childProps = child.props as { children?: React.ReactNode };
    if (child.type === StoryViewerContent) {
      found = React.Children.toArray(childProps.children).filter(React.isValidElement).length;
    } else if (childProps.children != null && typeof childProps.children !== "function") {
      found = countStories(childProps.children, depth + 1);
    }
  });
  return found;
}

function useStoryViewer() {
  const ctx = React.use(StoryViewerContext);
  if (!ctx) throw new Error("StoryViewer parts must be used within <StoryViewer>");
  return ctx;
}

export interface StoryViewerProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Accessible name, e.g. "Stories from Lena Ortiz". */
  label: string;
  /** Time on each story in ms. Default 5000. */
  duration?: number;
  /** Per-story durations, by index; falls back to `duration`. */
  durations?: readonly number[];
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Called when the last story has played out or Next is pressed on it. */
  onComplete?: () => void;
  playing?: boolean;
  defaultPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Every string, for translation; the parts read it. Defaults in defaultStoryViewerLabels. */
  labels?: Partial<StoryViewerLabels>;
}

/**
 * Stories, one after another: a segment per story fills with its time, a tap
 * on the right goes on, a tap on the left goes back, pressing and holding
 * pauses. The arrow keys move and Space pauses. Under reduced motion it
 * waits for the person instead of advancing on its own.
 */
export function StoryViewer({
  label,
  duration = 5000,
  durations,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  onComplete,
  playing,
  defaultPlaying = true,
  onPlayingChange,
  labels: labelsProp,
  className,
  children,
  onKeyDown,
  ...props
}: StoryViewerProps) {
  const labels = { ...defaultStoryViewerLabels, ...labelsProp };
  const ref = React.useRef<HTMLElement>(null);
  const [internal, setInternal] = React.useState(defaultIndex);
  const [reportedCount, setCount] = React.useState<number | null>(null);
  // Counted in render where possible (server HTML included); Content's report wins once it arrives.
  const count = reportedCount ?? countStories(children) ?? 0;
  // A stale or out-of-range index (the list shrank, a NaN) shows the nearest story, never none.
  const requested = indexProp ?? internal;
  const index = clampStory(requested, count);
  const [done, setDone] = React.useState(false);
  // onComplete fires once per arrival at the end; moving to another story arms it again.
  const completed = React.useRef(false);
  React.useEffect(() => {
    completed.current = false;
  }, [index]);
  const complete = React.useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    onComplete?.();
  }, [onComplete]);

  const goTo = React.useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(Math.max(count - 1, 0), target));
      if (indexProp === undefined) setInternal(next);
      onIndexChange?.(next);
    },
    [count, indexProp, onIndexChange],
  );

  const next = React.useCallback(() => {
    if (index >= count - 1) complete();
    else goTo(index + 1);
  }, [index, count, goTo, complete]);
  const prev = React.useCallback(() => goTo(index - 1), [goTo, index]);

  const storyDuration = durations?.[index];
  const fallbackDuration = Number.isFinite(duration) && duration > 0 ? duration : 5000;
  const autoplay = useAutoplay({
    // 0 or NaN would race through the stories or stall them: use the default time instead
    delay: storyDuration !== undefined && Number.isFinite(storyDuration) && storyDuration > 0 ? storyDuration : fallbackDuration,
    playing,
    defaultPlaying,
    onPlayingChange,
    stopOnFocus: false,
    pauseOnHover: false,
    scopeRef: ref,
    onAdvance: () => {
      if (index >= count - 1) {
        setDone(true);
        autoplay.setPlaying(false);
        complete();
      } else goTo(index + 1);
    },
  });
  const { reset } = autoplay;
  React.useEffect(() => reset(), [index, reset]);
  // Playing again, or another slide, clears the finished state.
  const playKey = `${autoplay.playing}|${index}`;
  const [prevPlayKey, setPrevPlayKey] = React.useState(playKey);
  if (playKey !== prevPlayKey) {
    setPrevPlayKey(playKey);
    if (autoplay.playing) setDone(false);
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as Element;
    // A reply field in the footer types its own spaces, letters and arrows.
    if (target.closest("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      event.preventDefault();
      prev();
    } else if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      event.preventDefault();
      next();
    } else if (event.key === " " && isOwnControl(target)) {
      // Space activates a link or button in the header or footer; the tap zones still pause
      return;
    } else if ((event.key === " " || event.key === "k") && !target.closest("[data-autoplay-toggle]")) {
      event.preventDefault();
      autoplay.toggle();
    }
  };

  return (
    <StoryViewerContext value={{ index, count, setCount, goTo, prev, next, autoplay, label, done, labels }}>
      <section
        ref={ref}
        data-slot="story-viewer"
        data-state={autoplay.running ? "playing" : "paused"}
        aria-roledescription={labels.carousel}
        aria-label={label}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative isolate flex aspect-[9/16] w-full max-w-sm flex-col overflow-hidden rounded-3xl bg-raised text-foreground select-none",
          className,
        )}
        {...props}
      >
        {children}
      </section>
    </StoryViewerContext>
  );
}

/** Segments along the top: done ones full, the current one filling, the rest empty. Decorative; the slide names carry the position. */
export function StoryViewerProgress({ className, ...props }: React.ComponentProps<"div">) {
  const { index, count, autoplay, done } = useStoryViewer();
  return (
    <div
      aria-hidden="true"
      data-slot="story-viewer-progress"
      className={cn("absolute inset-x-3 top-3 z-30 flex gap-1", className)}
      {...props}
    >
      {Array.from({ length: count }, (_, i) => {
        const state = i === index ? "active" : i < index ? "past" : "future";
        return (
          <span key={i} data-slot="story-viewer-segment" data-state={state} className="relative h-1 flex-1 overflow-hidden rounded-full bg-foreground/25">
            <span
              ref={state === "active" ? autoplay.progressRef : undefined}
              className={cn(
                "absolute inset-0 origin-left rounded-full bg-foreground rtl:origin-right",
                state === "past" && "scale-x-100",
                state === "future" && "scale-x-0",
                state === "active" && (done ? "scale-x-100" : "[scale:var(--kairos-autoplay,0)_1]"),
              )}
            />
          </span>
        );
      })}
    </div>
  );
}

/** Author, time and the Pause button, under the segments. */
export function StoryViewerHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="story-viewer-header" className={cn("absolute inset-x-3 top-6 z-30 flex items-center gap-2.5", className)} {...props}>
      {children}
    </div>
  );
}

export function StoryViewerPlayPause({ className, ...props }: Omit<React.ComponentProps<typeof AutoplayToggle>, "playing" | "onPlayingChange">) {
  const { autoplay } = useStoryViewer();
  return (
    <AutoplayToggle
      data-slot="story-viewer-play-pause"
      playing={autoplay.playing}
      onPlayingChange={() => autoplay.toggle()}
      pauseLabel="Pause stories"
      playLabel="Play stories"
      variant="ghost"
      className={cn("ms-auto size-9 rounded-full bg-card/90 shadow-sm hover:bg-card", className)}
      {...props}
    />
  );
}

/** Tap runs `action`; press and hold pauses (via `setHeld`) and swallows the click that follows. */
function usePressAndHold(setHeld: (held: boolean) => void) {
  const hold = React.useRef<{ timer?: ReturnType<typeof setTimeout>; held: boolean }>({ held: false });
  return (action: () => void) => ({
    onPointerDown: (event: React.PointerEvent) => {
      if (event.button !== 0) return;
      hold.current.held = false;
      clearTimeout(hold.current.timer);
      hold.current.timer = setTimeout(() => {
        hold.current.held = true;
        setHeld(true);
      }, 220);
    },
    onPointerUp: () => {
      clearTimeout(hold.current.timer);
      if (hold.current.held) setHeld(false);
    },
    onPointerCancel: () => {
      clearTimeout(hold.current.timer);
      hold.current.held = false;
      setHeld(false);
    },
    onPointerLeave: () => {
      clearTimeout(hold.current.timer);
      if (hold.current.held) setHeld(false);
    },
    onClick: () => {
      // a long press was a pause, not a tap
      if (hold.current.held) {
        hold.current.held = false;
        return;
      }
      action();
    },
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  });
}

/**
 * Holds the stories and the two tap zones. The zones are real buttons
 * ("Previous story", "Next story"), so a keyboard or switch user gets the
 * same moves a thumb does. Press and hold either zone to pause.
 */
export function StoryViewerContent({ className, children, ...props }: React.ComponentProps<"div">) {
  const { index: rootIndex, setCount, prev, next, autoplay, labels } = useStoryViewer();
  const items = React.Children.toArray(children).filter(React.isValidElement);
  React.useLayoutEffect(() => setCount(items.length), [items.length, setCount]);
  const index = clampStory(rootIndex, items.length);

  const pressHandlers = usePressAndHold(autoplay.setHeld);

  const zone =
    "absolute inset-y-0 z-20 cursor-pointer outline-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-4 focus-visible:outline-ring";

  return (
    <div
      data-slot="story-viewer-content"
      aria-live={autoplay.running ? "off" : "polite"}
      className={cn("relative grid flex-1", className)}
      {...props}
    >
      <StoryCountContext value={items.length}>
        {items.map((item, i) => (
          <StoryIndexContext key={item.key ?? i} value={i}>
            {item}
          </StoryIndexContext>
        ))}
      </StoryCountContext>
      <button
        type="button"
        data-slot="story-viewer-previous"
        aria-label={labels.previous}
        aria-disabled={index === 0 || undefined}
        className={cn(zone, "start-0 w-1/3")}
        {...pressHandlers(prev)}
      />
      <button
        type="button"
        data-slot="story-viewer-next"
        aria-label={labels.next}
        className={cn(zone, "end-0 w-2/3")}
        {...pressHandlers(next)}
      />
    </div>
  );
}

/** One story. Only the current one is rendered visible; the others are inert. */
export function StoryViewerItem({ className, ...props }: React.ComponentProps<"div">) {
  const ctx = useStoryViewer();
  const { labels } = ctx;
  // The count Content derived in render, so "2 of 5" and the visible story are right before any effect.
  const count = React.use(StoryCountContext) ?? ctx.count;
  const index = clampStory(ctx.index, count);
  const { locale } = useLocale();
  const i = React.use(StoryIndexContext);
  const current = i === index;
  return (
    <div
      role="group"
      aria-roledescription={labels.slide}
      aria-label={labels.position(formatNumber(i + 1, locale), formatNumber(count, locale))}
      data-slot="story-viewer-item"
      data-state={current ? "active" : "inactive"}
      inert={!current}
      hidden={!current}
      className={cn("relative isolate [grid-area:1/1] overflow-hidden data-[state=active]:animate-fade-in", className)}
      {...props}
    />
  );
}

/** Interactive content (a link, a reply field) placed above the tap zones. */
export function StoryViewerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="story-viewer-footer" className={cn("absolute inset-x-3 bottom-3 z-30", className)} {...props} />;
}
