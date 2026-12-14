"use client";

import { Button } from "@kairos-ds/ui";
import { useState } from "react";

export interface SpringRow {
  name: string;
  easing: string;
  duration: number;
  peak: number;
  stiffness: number;
  damping: number;
  usedBy: string;
}

function points(easing: string): number[] {
  return easing.replace(/^linear\(|\)$/g, "").split(",").map((v) => Number.parseFloat(v));
}

/** Plots each spring's curve and lets you play it. */
export function SpringLab({ springs }: { springs: SpringRow[] }) {
  const [on, setOn] = useState(false);
  return (
    <div className="grid gap-4">
      <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border">
        {springs.map((s) => {
          const p = points(s.easing);
          const max = Math.max(1.2, ...p);
          const path = p.map((v, i) => `${i === 0 ? "M" : "L"}${(i / (p.length - 1)) * 100},${40 - (v / max) * 36}`).join(" ");
          return (
            <div key={s.name} className="grid items-center gap-4 bg-background p-5 sm:grid-cols-[9rem_7rem_1fr]">
              <div className="font-mono text-overline">
                <p className="uppercase text-foreground">spring-{s.name}</p>
                <p className="mt-1 tabular-nums">
                  k {s.stiffness} · c {s.damping}
                </p>
                <p className="tabular-nums">
                  {s.duration} ms · peak {s.peak.toFixed(2)}
                </p>
              </div>
              <svg viewBox="0 0 100 42" className="h-12 w-28 overflow-visible" aria-hidden="true">
                <line x1="0" x2="100" y1={40 - (1 / max) * 36} y2={40 - (1 / max) * 36} className="stroke-border" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
                <path d={path} fill="none" className="stroke-ai" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="relative h-8 rounded-full bg-muted" aria-hidden="true">
                <span
                  className="absolute top-1 size-6 rounded-full bg-foreground motion-reduce:transition-none! in-data-[motion=off]:transition-none!"
                  style={{
                    left: on ? "calc(100% - 1.75rem)" : "0.25rem",
                    transitionProperty: "left",
                    transitionDuration: `${s.duration}ms`,
                    transitionTimingFunction: s.easing,
                  }}
                />
              </div>
              <p className="text-body-sm sm:col-span-3">{s.usedBy}</p>
            </div>
          );
        })}
      </div>
      <div>
        <Button variant="outline" size="sm" onClick={() => setOn((o) => !o)} aria-pressed={on}>
          {on ? "Return" : "Play the springs"}
        </Button>
      </div>
    </div>
  );
}
