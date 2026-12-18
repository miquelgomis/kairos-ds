"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";

export type Politeness = "polite" | "assertive";

/** The shared announcer as a hook: `const say = useAnnounce(); say("3 results")`. */
export function useAnnounce(): (message: string, politeness?: Politeness) => void {
  return React.useCallback((message: string, politeness: Politeness = "polite") => announce(message, politeness), []);
}

export interface AnnouncerProps {
  /** Spoken whenever it changes (and is not empty). The same text after an empty one (null, "") is spoken again. */
  message: string | null | undefined;
  /** "assertive" interrupts; keep it for errors the person must hear now. Default "polite". */
  politeness?: Politeness;
  /** ms to wait for the value to settle (typing, filtering) before speaking. Default 0. */
  debounce?: number;
}

/**
 * Speaks a message through Kairos's single shared live region when it
 * changes. Renders nothing. Use it for state the screen doesn't move focus
 * to: "3 results", "Saved", "Item removed".
 */
export function Announcer({ message, politeness = "polite", debounce = 0 }: AnnouncerProps) {
  const last = React.useRef<string | null | undefined>(undefined);
  React.useEffect(() => {
    // Cleared by an empty message, so "Saved" → null → "Saved" (a second save) is spoken again.
    if (!message) {
      last.current = undefined;
      return;
    }
    if (message === last.current) return;
    const timer = setTimeout(() => {
      last.current = message;
      announce(message, politeness);
    }, debounce);
    return () => clearTimeout(timer);
  }, [message, politeness, debounce]);
  return null;
}

export interface LiveRegionProps extends React.ComponentProps<"div"> {
  /** Default "polite". */
  politeness?: Politeness;
  /** Read the whole region on any change, not only what changed. Default true. */
  atomic?: boolean;
  /** Keep it visible (a result count) or hide it from sight (screen readers only). Default false. */
  visuallyHidden?: boolean;
}

/**
 * A visible live region: its text is read when it changes ("Showing 12 of
 * 48 orders"). Render it from the start, empty if need be: regions that
 * appear and speak at the same moment are often skipped.
 */
export function LiveRegion({ politeness = "polite", atomic = true, visuallyHidden = false, className, ...props }: LiveRegionProps) {
  return (
    <div
      data-slot="live-region"
      role={politeness === "assertive" ? "alert" : "status"}
      aria-live={politeness}
      aria-atomic={atomic}
      className={cn(visuallyHidden && "sr-only", className)}
      {...props}
    />
  );
}
