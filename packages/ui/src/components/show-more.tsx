"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ChevronDownIcon } from "../lib/icons.tsx";

export interface ShowMoreProps extends React.ComponentProps<"div"> {
  /** Lines shown while collapsed. Default 3. */
  lines?: number;
  /** Button text while collapsed. Default "Read more". */
  moreLabel?: string;
  /** Button text while expanded. Default "Show less". */
  lessLabel?: string;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}

/**
 * Long text clamped to a few lines with "Read more". The button only appears
 * when the text actually overflows, and focus stays on it when toggled.
 */
export function ShowMore({
  lines = 3,
  moreLabel = "Read more",
  lessLabel = "Show less",
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  className,
  children,
  ...props
}: ShowMoreProps) {
  const id = React.useId();
  const textRef = React.useRef<HTMLDivElement>(null);
  const [uncontrolled, setUncontrolled] = React.useState(defaultExpanded);
  const expanded = expandedProp ?? uncontrolled;
  const [overflows, setOverflows] = React.useState(false);

  React.useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const measure = () => {
      if (expanded) return; // keep the last measurement while open
      setOverflows(el.scrollHeight - el.clientHeight > 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded, lines, children]);

  const toggle = () => {
    const next = !expanded;
    if (expandedProp === undefined) setUncontrolled(next);
    onExpandedChange?.(next);
  };

  const clamped = !expanded;
  return (
    <div data-slot="show-more" data-state={expanded ? "expanded" : "collapsed"} className={cn("grid justify-items-start gap-1.5", className)} {...props}>
      <div
        ref={textRef}
        id={`${id}-text`}
        data-slot="show-more-content"
        className={cn("w-full text-pretty", clamped && "overflow-hidden", clamped && overflows && "[mask-image:linear-gradient(to_bottom,black_calc(100%-1.5lh),transparent)]")}
        style={clamped ? { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines } : undefined}
      >
        {children}
      </div>
      {overflows || expanded ? (
        <button
          type="button"
          data-slot="show-more-trigger"
          aria-expanded={expanded}
          aria-controls={`${id}-text`}
          onClick={toggle}
          className="inline-flex items-center gap-1 rounded-xs text-label text-foreground underline decoration-primary decoration-2 underline-offset-4 focus-ring hover:decoration-[3px]"
        >
          {expanded ? lessLabel : moreLabel}
          <ChevronDownIcon className={cn("size-3.5 transition-[rotate] motion-release", expanded && "rotate-180")} />
        </button>
      ) : null}
    </div>
  );
}
