"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { AutoplayToggle, useReducedMotion } from "./carousel-autoplay.tsx";

export interface LogoMarqueeProps extends React.ComponentProps<"section"> {
  /** Accessible name, e.g. "Customers" or "What teams say". */
  label: string;
  /** Speed in pixels per second. Default 40: slow enough to read. */
  speed?: number;
  /** Travel towards the reading end ("forward") or back. Follows the reading direction. Default "forward". */
  direction?: "forward" | "backward";
  /** A pointer resting on the row slows it to a stop. Default true. */
  pauseOnHover?: boolean;
  /** Fade the row's ends into the background. Default true. */
  fade?: boolean;
  /** Space between items. Default "lg". */
  gap?: "md" | "lg" | "xl";
  /** Show the Pause/Play button (WCAG 2.2.2: anything moving for more than 5 s must be pausable). Default true. */
  controls?: boolean;
  /** Where the button sits. Default "end". */
  controlsPosition?: "start" | "end";
  playing?: boolean;
  defaultPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
}

const gaps = { md: "gap-6", lg: "gap-10", xl: "gap-16" } as const;
const padEnd = { md: "pe-6", lg: "pe-10", xl: "pe-16" } as const;

const noopSubscribe = () => () => {};
/**
 * A slow, continuous row of logos or quotes. It is one list for assistive
 * technology (the loop copy is hidden and inert), pausable with a visible
 * button, slowed to a stop under the pointer, held while focus is inside, and
 * a still, wrapped list under reduced motion.
 */
export function LogoMarquee({
  label,
  speed = 40,
  direction = "forward",
  pauseOnHover = true,
  fade = true,
  gap = "lg",
  controls = true,
  controlsPosition = "end",
  playing: playingProp,
  defaultPlaying = true,
  onPlayingChange,
  className,
  children,
  ...props
}: LogoMarqueeProps) {
  const rootRef = React.useRef<HTMLElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const animation = React.useRef<Animation | null>(null);
  const reduced = useReducedMotion(rootRef);
  const [internal, setInternal] = React.useState(defaultPlaying);
  const playing = playingProp ?? internal;
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  // Feature-detected after hydration, so the server and the hydrating render show the still row.
  const canAnimate = React.useSyncExternalStore(noopSubscribe, () => typeof Element.prototype.animate === "function", () => false);
  const still = reduced || !canAnimate;
  const running = playing && !(pauseOnHover && hovered) && !focused;
  const runningRef = React.useRef(running);
  React.useLayoutEffect(() => {
    runningRef.current = running;
  });

  const setPlaying = (next: boolean) => {
    if (playingProp === undefined) setInternal(next);
    onPlayingChange?.(next);
  };

  // Build the loop: one copy's width per cycle, at `speed` px/s. Rebuilt when the size changes.
  React.useEffect(() => {
    const track = trackRef.current;
    const list = listRef.current;
    if (still || !track || !list) return;
    const build = () => {
      const width = list.getBoundingClientRect().width || list.offsetWidth;
      if (!width) return;
      const rtl = getComputedStyle(track).direction === "rtl";
      const sign = (direction === "forward" ? -1 : 1) * (rtl ? -1 : 1);
      const progress = animation.current?.effect?.getComputedTiming().progress ?? 0;
      animation.current?.cancel();
      const from = direction === "forward" ? 0 : sign * -width;
      const to = direction === "forward" ? sign * width : 0;
      animation.current = track.animate(
        [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration: (width / speed) * 1000, iterations: Infinity },
      );
      if (animation.current.effect && progress) {
        animation.current.currentTime = progress * (width / speed) * 1000;
      }
      if (!runningRef.current) animation.current.pause();
    };
    build();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(build);
    observer?.observe(list);
    return () => {
      observer?.disconnect();
      animation.current?.cancel();
      animation.current = null;
    };
  }, [still, speed, direction]);


  // Ease the playback rate rather than stopping dead.
  React.useEffect(() => {
    const anim = animation.current;
    if (!anim) return;
    if (running) {
      anim.play();
      anim.updatePlaybackRate?.(1);
      return;
    }
    if (!playing || focused) {
      anim.pause();
      return;
    }
    let frame = 0;
    const ease = () => {
      const rate = anim.playbackRate * 0.86;
      if (rate < 0.04) {
        anim.pause();
        anim.playbackRate = 1;
        return;
      }
      anim.playbackRate = rate;
      frame = requestAnimationFrame(ease);
    };
    frame = requestAnimationFrame(ease);
    return () => cancelAnimationFrame(frame);
  }, [running, playing, focused]);

  const items = React.Children.toArray(children);

  const toggle = controls && !still ? (
    <AutoplayToggle
      data-slot="logo-marquee-toggle"
      playing={playing}
      onPlayingChange={setPlaying}
      pauseLabel="Pause scrolling"
      playLabel="Play scrolling"
      className="shrink-0"
    />
  ) : null;

  return (
    <section
      ref={rootRef}
      data-slot="logo-marquee"
      data-state={still ? "static" : running ? "running" : "paused"}
      aria-label={label}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={(e) => setFocused(!(e.target as Element).closest("[data-autoplay-toggle]"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      className={cn("flex w-full min-w-0 max-w-full items-center gap-3", controlsPosition === "start" && "flex-row-reverse", className)}
      {...props}
    >
      <div
        data-slot="logo-marquee-viewport"
        className={cn(
          "relative min-w-0 flex-1",
          still ? "overflow-visible" : "overflow-hidden",
          !still && fade && "[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]",
        )}
      >
        <div ref={trackRef} data-slot="logo-marquee-track" className={cn("flex w-max", still && "w-full")}>
          <ul
            ref={listRef}
            data-slot="logo-marquee-list"
            className={cn(
              "flex shrink-0 items-center",
              gaps[gap],
              still ? "w-full flex-wrap justify-center gap-y-6" : padEnd[gap],
            )}
          >
            {items.map((child, i) => (
              <li key={i} data-slot="logo-marquee-item" className="flex shrink-0 items-center">
                {child}
              </li>
            ))}
          </ul>
          {still ? null : (
            <ul aria-hidden="true" inert data-slot="logo-marquee-list" data-copy="" className={cn("flex shrink-0 items-center", gaps[gap], padEnd[gap])}>
              {items.map((child, i) => (
                <li key={i} data-slot="logo-marquee-item" className="flex shrink-0 items-center">
                  {child}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {toggle}
    </section>
  );
}

/** A logo cell: keeps marks at one optical height, in ink, never in the brand's colours. */
export function LogoMarqueeLogo({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="logo-marquee-logo"
      className={cn(
        "inline-flex h-8 items-center text-muted-foreground transition-colors motion-hover hover:text-foreground [&>img]:h-full [&>img]:w-auto [&>svg]:h-full [&>svg]:w-auto [&>[data-icon]]:text-[2rem] [&>[data-icon]]:leading-none",
        className,
      )}
      {...props}
    />
  );
}
