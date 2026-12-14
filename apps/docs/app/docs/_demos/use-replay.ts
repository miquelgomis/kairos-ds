"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A clock for demos shown "in time": returns ms since start, ticking until
 * `length`, plus a replay function. Under reduced motion the clock jumps
 * straight to the end so the final state is shown without animation.
 */
export function useReplay(length: number) {
  const [t, setT] = useState(0);
  const [run, setRun] = useState(0);
  const start = useRef(0);

  useEffect(() => {
    const reduced =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.motion === "off";
    if (reduced) {
      setT(length);
      return;
    }
    start.current = performance.now();
    setT(0);
    let frame = 0;
    const tick = () => {
      const elapsed = performance.now() - start.current;
      setT(Math.min(elapsed, length));
      if (elapsed < length) frame = window.setTimeout(tick, 100);
    };
    frame = window.setTimeout(tick, 100);
    return () => window.clearTimeout(frame);
  }, [length, run]);

  const replay = useCallback(() => setRun((r) => r + 1), []);
  return { t, done: t >= length, replay, run };
}
