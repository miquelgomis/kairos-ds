"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@kairos-ds/ui";
import { useEffect, useId, useState } from "react";

const groups = {
  theme: { label: "Theme", options: ["dark", "light", "system"] },
  motion: { label: "Motion", options: ["system", "full", "reduced", "off"] },
  intensity: { label: "Intensity", options: ["calm", "subtle", "expressive"] },
} as const;

type Key = keyof typeof groups;
type Settings = { [K in Key]: (typeof groups)[K]["options"][number] };

export const STORAGE_KEY = "kairos-display";
const defaults: Settings = { theme: "dark", motion: "system", intensity: "subtle" };

export function applyDisplay(s: Settings) {
  const root = document.documentElement;
  root.dataset.theme = s.theme;
  root.dataset.intensity = s.intensity;
  if (s.motion === "system") delete root.dataset.motion;
  else root.dataset.motion = s.motion;
}

/** Display preferences as native radio groups: keyboard and screen-reader behaviour for free. */
export function DisplaySettings({ compact = false }: { compact?: boolean }) {
  const [settings, setSettings] = useState<Settings>(defaults);
  const id = useId();

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Settings> | null;
      if (saved) setSettings({ ...defaults, ...saved });
    } catch {}
  }, []);

  function update<K extends Key>(key: K, value: Settings[K]) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    applyDisplay(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }

  return (
    <div className="grid gap-3">
      {(Object.keys(groups) as Key[]).map((key) => (
        <fieldset key={key} className={compact ? "grid gap-1.5" : "grid grid-cols-[5.5rem_auto] items-center gap-3"}>
          <legend className={`${compact ? "mb-1.5 " : "float-left "}text-caption font-semibold text-muted-foreground`}>{groups[key].label}</legend>
          <div className={compact ? "-ml-1 flex flex-wrap gap-1" : "flex flex-wrap gap-1"}>
            {groups[key].options.map((option) => (
              <label
                key={option}
                className="cursor-pointer rounded-full px-2.5 py-1 text-caption font-medium text-muted-foreground transition-colors motion-hover hover:bg-accent hover:text-foreground has-checked:bg-highlight has-checked:text-highlight-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
              >
                <input
                  type="radio"
                  name={`${id}-${key}`}
                  value={option}
                  checked={settings[key] === option}
                  onChange={() => update(key, option as Settings[typeof key])}
                  className="sr-only"
                />
                {option[0]!.toUpperCase() + option.slice(1)}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** The display settings behind a header button, so they are one click away from every page. */
export function DisplayMenu() {
  return (
    <Popover>
      <PopoverTrigger
        aria-label="Display settings"
        title="Display settings"
        className="grid size-9 place-items-center rounded-full border border-border text-foreground pressable focus-ring hover:border-foreground data-[state=open]:border-foreground"
      >
        <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M3 6h8M15 6h2M3 14h2M9 14h8" />
          <circle cx="13" cy="6" r="2" />
          <circle cx="7" cy="14" r="2" />
        </svg>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <p className="mb-3 font-display text-body-lg font-bold">Display</p>
        <DisplaySettings compact />
      </PopoverContent>
    </Popover>
  );
}

/** Inline script for <head>: applies saved preferences before first paint (no flash). */
export const displayBootScript = `try{var s=JSON.parse(localStorage.getItem("${"kairos-display"}")||"null");if(s){var r=document.documentElement;if(s.theme)r.dataset.theme=s.theme;if(s.intensity)r.dataset.intensity=s.intensity;if(s.motion&&s.motion!=="system")r.dataset.motion=s.motion}}catch(e){}`;
