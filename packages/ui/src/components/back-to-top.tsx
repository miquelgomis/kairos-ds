"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ArrowUpIcon } from "../lib/icons.tsx";

export interface BackToTopProps extends Omit<React.ComponentProps<"button">, "children"> {
  /** Distance scrolled, in px, before it appears. Defaults to one viewport (or container) height. */
  threshold?: number;
  /** Scroll element to watch and scroll instead of the window. */
  scrollContainer?: React.RefObject<HTMLElement | null>;
  /** Draw how far through the page the reader is, as a ring around the arrow. Default true. */
  showProgress?: boolean;
  /** Accessible name. Default "Back to top". */
  label?: string;
  /** Element to focus once at the top, as a CSS selector. Default: the main landmark, else the body. */
  focusTarget?: string;
  /** fixed: pinned bottom-right of the viewport. inline: in the flow, e.g. at the end of an article. */
  position?: "fixed" | "inline";
  /** Replace the arrow with an icon from any set (an SVG, an icon-font span with data-icon, an <img>). Decorative. */
  icon?: React.ReactNode;
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  const tier = document.documentElement.getAttribute("data-motion");
  if (tier === "off" || tier === "reduced") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Returns to the top of a long page. Appears once the reader is a screen
 * down, shows how far through they are, scrolls smoothly (instantly under
 * reduced motion), and moves focus to the top so the keyboard follows the eye.
 */
export function BackToTop({
  threshold,
  scrollContainer,
  showProgress = true,
  label = "Back to top",
  focusTarget,
  position = "fixed",
  icon,
  className,
  onClick,
  ...props
}: BackToTopProps) {
  const [state, setState] = React.useState({ visible: false, progress: 0 });

  React.useEffect(() => {
    const container = scrollContainer?.current ?? null;
    const target: HTMLElement | Window = container ?? window;
    let frame = 0;
    const update = () => {
      const top = container ? container.scrollTop : window.scrollY;
      const viewport = container ? container.clientHeight : window.innerHeight;
      const height = container ? container.scrollHeight : document.documentElement.scrollHeight;
      const max = Math.max(1, height - viewport);
      setState({ visible: top > (threshold ?? viewport), progress: Math.min(1, top / max) });
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [scrollContainer, threshold]);

  const goTop = () => {
    const container = scrollContainer?.current ?? null;
    const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
    (container ?? window).scrollTo({ top: 0, behavior });
    const root: ParentNode = container ?? document;
    const el = (focusTarget ? root.querySelector<HTMLElement>(focusTarget) : root.querySelector<HTMLElement>("main, [role=main]")) ??
      (container ?? document.body);
    if (!el.hasAttribute("tabindex")) {
      el.setAttribute("tabindex", "-1");
      el.addEventListener("blur", () => el.removeAttribute("tabindex"), { once: true });
    }
    el.focus({ preventScroll: true });
  };

  const hidden = !state.visible;
  const circumference = 2 * Math.PI * 17;

  return (
    <button
      type="button"
      data-slot="back-to-top"
      data-state={hidden ? "hidden" : "visible"}
      aria-label={label}
      // hidden means gone: out of the tab order and the accessibility tree
      inert={hidden}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) goTop();
      }}
      className={cn(
        "pressable focus-ring relative z-header grid size-11 place-content-center rounded-full border border-border bg-popover text-foreground shadow-md",
        "hover:bg-accent",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
        "transition-[opacity,translate,scale,background-color] motion-enter-popover",
        "data-[state=hidden]:pointer-events-none data-[state=hidden]:translate-y-2 data-[state=hidden]:opacity-0",
        position === "fixed" && "fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))]",
        className,
      )}
      {...props}
    >
      {icon ? (
        <span aria-hidden="true" className="grid place-content-center [&_svg:not([class*='size-'])]:size-4">
          {icon}
        </span>
      ) : (
        <ArrowUpIcon className="size-4" />
      )}
      {showProgress ? (
        <svg aria-hidden="true" viewBox="0 0 40 40" className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] -rotate-90">
          <circle
            data-slot="back-to-top-progress"
            cx="20"
            cy="20"
            r="17"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - state.progress)}
            className="opacity-60"
          />
        </svg>
      ) : null}
    </button>
  );
}
