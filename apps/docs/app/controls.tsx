"use client";

import { useEffect, useState } from "react";

const settings = {
  theme: ["dark", "light", "system"],
  motion: ["system", "full", "reduced", "off"],
  intensity: ["calm", "subtle", "expressive"],
} as const;

type Settings = { [K in keyof typeof settings]: (typeof settings)[K][number] };

/** Writes Kairos's runtime switches as data attributes on <html>. */
export function Controls() {
  const [state, setState] = useState<Settings>({ theme: "dark", motion: "system", intensity: "subtle" });

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.theme;
    root.dataset.intensity = state.intensity;
    if (state.motion === "system") delete root.dataset.motion;
    else root.dataset.motion = state.motion;
  }, [state]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(settings) as Array<keyof Settings>).map((key) => (
        <div
          key={key}
          role="radiogroup"
          aria-label={key}
          className="flex items-center gap-0.5 rounded-lg border border-border bg-card p-1"
        >
          <span className="px-2 text-overline uppercase text-muted-foreground">{key}</span>
          {settings[key].map((option) => {
            const on = state[key] === option;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={on}
                data-state={on ? "on" : "off"}
                onClick={() => setState((s) => ({ ...s, [key]: option }))}
                className="rounded-md px-2.5 py-1 text-body-sm capitalize text-muted-foreground transition-colors motion-hover hover:bg-accent hover:text-accent-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                {option}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
