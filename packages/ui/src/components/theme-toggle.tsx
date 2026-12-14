"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { MonitorIcon, MoonIcon, SunIcon } from "../lib/icons.tsx";

export type ThemePreference = "light" | "dark" | "system";

const themes: readonly ThemePreference[] = ["light", "dark", "system"];
const CHANGE_EVENT = "kairos-theme-change";
const DEFAULT_KEY = "kairos-theme";

const isTheme = (value: unknown): value is ThemePreference => typeof value === "string" && (themes as readonly string[]).includes(value);

/** Sets `data-theme` on <html> (the Kairos convention), stores it, and tells every ThemeToggle on the page. */
export function setTheme(theme: ThemePreference, storageKey: string | null = DEFAULT_KEY): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  if (storageKey) {
    try {
      localStorage.setItem(storageKey, theme);
    } catch {}
  }
  window.dispatchEvent(new CustomEvent<ThemePreference>(CHANGE_EVENT, { detail: theme }));
}

/**
 * An inline script for <head> that applies the stored theme before first
 * paint, so there is no flash: `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />`.
 */
export function themeScript(storageKey: string = DEFAULT_KEY, fallback: ThemePreference = "system"): string {
  return `try{var t=localStorage.getItem(${JSON.stringify(storageKey)});document.documentElement.dataset.theme=(t==="light"||t==="dark"||t==="system")?t:(document.documentElement.dataset.theme||${JSON.stringify(fallback)})}catch(e){}`;
}

/** The current preference, kept in sync with every ThemeToggle and other tabs. */
export function useTheme(storageKey: string | null = DEFAULT_KEY, fallback: ThemePreference = "system") {
  const [theme, setState] = React.useState<ThemePreference>(fallback);
  React.useEffect(() => {
    let stored: string | null = null;
    try {
      stored = storageKey ? localStorage.getItem(storageKey) : null;
    } catch {}
    const fromDom = document.documentElement.dataset.theme;
    setState(isTheme(stored) ? stored : isTheme(fromDom) ? fromDom : fallback);
    const onChange = (event: Event) => {
      const next = (event as CustomEvent<ThemePreference>).detail;
      if (isTheme(next)) setState(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey && isTheme(event.newValue)) {
        document.documentElement.dataset.theme = event.newValue;
        setState(event.newValue);
      }
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [storageKey, fallback]);
  const update = React.useCallback((next: ThemePreference) => setTheme(next, storageKey), [storageKey]);
  return [theme, update] as const;
}

const icons: Record<ThemePreference, React.ComponentType<React.ComponentProps<"svg">>> = { light: SunIcon, dark: MoonIcon, system: MonitorIcon };
const defaultLabels: Record<ThemePreference, string> = { light: "Light", dark: "Dark", system: "System" };

export interface ThemeToggleProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /**
   * "segmented": three options in a radio group (settings, footers).
   * "cycle": one button that steps light → dark → system (headers).
   */
  variant?: "segmented" | "cycle";
  /** Controlled preference. Without it the toggle manages <html data-theme> and storage itself. */
  value?: ThemePreference;
  onValueChange?: (theme: ThemePreference) => void;
  /** localStorage key; null to not persist. Default "kairos-theme". */
  storageKey?: string | null;
  /** Used until a stored or current preference is read. Default "system". */
  defaultValue?: ThemePreference;
  /** Show text labels next to the icons (segmented). Default false. */
  showLabels?: boolean;
  /** Translated labels. */
  labels?: Partial<Record<ThemePreference, string>>;
  size?: "sm" | "md";
}

/**
 * Switches between light, dark and the system theme by setting `data-theme`
 * on <html>. Pair with themeScript() in <head> to avoid a flash on load.
 */
export function ThemeToggle({
  variant = "segmented",
  value,
  onValueChange,
  storageKey = DEFAULT_KEY,
  defaultValue = "system",
  showLabels = false,
  labels: labelsProp,
  size = "md",
  className,
  ...props
}: ThemeToggleProps) {
  const [internal, setInternal] = useTheme(storageKey, defaultValue);
  const theme = value ?? internal;
  const labels = { ...defaultLabels, ...labelsProp };
  const name = React.useId();

  const choose = (next: ThemePreference) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  if (variant === "cycle") {
    const next = themes[(themes.indexOf(theme) + 1) % themes.length] as ThemePreference;
    const Glyph = icons[theme];
    return (
      <div data-slot="theme-toggle" data-variant="cycle" data-theme-value={theme} className={cn("inline-flex", className)} {...props}>
        <button
          type="button"
          data-slot="theme-toggle-button"
          onClick={() => choose(next)}
          aria-label={`Theme: ${labels[theme]}. Switch to ${labels[next]}`}
          className={cn(
            "grid place-content-center rounded-md text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring",
            size === "sm" ? "size-8" : "size-9",
          )}
        >
          <Glyph key={theme} className="size-4 animate-fade-in" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      data-slot="theme-toggle"
      data-variant="segmented"
      data-theme-value={theme}
      className={cn("inline-flex items-center gap-0.5 rounded-lg border border-border p-0.5", className)}
      {...props}
    >
      {themes.map((option) => {
        const Glyph = icons[option];
        return (
          <label
            key={option}
            data-slot="theme-toggle-option"
            data-state={theme === option ? "checked" : "unchecked"}
            title={showLabels ? undefined : labels[option]}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md text-muted-foreground transition-colors motion-hover",
              "hover:text-foreground has-checked:bg-accent has-checked:text-foreground",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
              size === "sm" ? "h-7 text-caption" : "h-8 text-body-sm",
              showLabels ? "px-2.5" : size === "sm" ? "w-7" : "w-8",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={theme === option}
              onChange={() => choose(option)}
              className="sr-only"
              aria-label={showLabels ? undefined : labels[option]}
            />
            <Glyph className="size-4" />
            {showLabels ? <span>{labels[option]}</span> : null}
          </label>
        );
      })}
    </div>
  );
}
