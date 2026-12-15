"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { MonitorIcon, MoonIcon, SunIcon } from "../lib/icons.tsx";

export type ThemePreference = "light" | "dark" | "system";

const themes: readonly ThemePreference[] = ["light", "dark", "system"];
const CHANGE_EVENT = "kairos-theme-change";
const DEFAULT_KEY = "kairos-theme";

const noopSubscribe = () => () => {};
const isTheme = (value: unknown): value is ThemePreference => typeof value === "string" && (themes as readonly string[]).includes(value);

/** Read a stored preference: a bare string, or one field of a JSON object when `field` is set. */
function readStored(storageKey: string | null, field?: string): string | null {
  if (!storageKey) return null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null || !field) return raw;
    const parsed: unknown = JSON.parse(raw);
    const value = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>)[field] : null;
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

function writeStored(storageKey: string | null, theme: ThemePreference, field?: string) {
  if (!storageKey) return;
  try {
    if (!field) {
      localStorage.setItem(storageKey, theme);
      return;
    }
    // merge into the object so the other settings stored beside the theme survive
    let current: Record<string, unknown> = {};
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
      if (parsed && typeof parsed === "object") current = parsed as Record<string, unknown>;
    } catch {}
    localStorage.setItem(storageKey, JSON.stringify({ ...current, [field]: theme }));
  } catch {}
}

/**
 * Sets `data-theme` on <html> (the Kairos convention), stores it, and tells every ThemeToggle on the page.
 * With `storageField`, the theme is one field of a JSON object under `storageKey` (e.g. a display-settings blob).
 */
export function setTheme(theme: ThemePreference, storageKey: string | null = DEFAULT_KEY, storageField?: string): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  writeStored(storageKey, theme, storageField);
  window.dispatchEvent(new CustomEvent<ThemePreference>(CHANGE_EVENT, { detail: theme }));
}

/** A JSON value safe inside an inline <script>: "<" is escaped, so "</script>" in a value can't close it. */
const scriptValue = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * An inline script for <head> that applies the stored theme before first
 * paint, so there is no flash: `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />`.
 */
export function themeScript(storageKey: string = DEFAULT_KEY, fallback: ThemePreference = "system", storageField?: string): string {
  const read = storageField
    ? `var t=(JSON.parse(localStorage.getItem(${scriptValue(storageKey)})||"{}")||{})[${scriptValue(storageField)}];`
    : `var t=localStorage.getItem(${scriptValue(storageKey)});`;
  return `try{${read}document.documentElement.dataset.theme=(t==="light"||t==="dark"||t==="system")?t:(document.documentElement.dataset.theme||${scriptValue(fallback)})}catch(e){}`;
}

/** The current preference, kept in sync with every ThemeToggle and other tabs. */
export function useTheme(storageKey: string | null = DEFAULT_KEY, fallback: ThemePreference = "system", storageField?: string) {
  const [theme, setState] = React.useState<ThemePreference>(fallback);
  // Read storage and <html> after hydration (the server renders the fallback), and again when the source changes.
  const hydrated = React.useSyncExternalStore(noopSubscribe, () => true, () => false);
  const source = hydrated ? JSON.stringify([storageKey, storageField ?? null, fallback]) : null;
  const [readFrom, setReadFrom] = React.useState<string | null>(null);
  if (source !== null && source !== readFrom) {
    setReadFrom(source);
    const stored = readStored(storageKey, storageField);
    const fromDom = document.documentElement.dataset.theme;
    setState(isTheme(stored) ? stored : isTheme(fromDom) ? fromDom : fallback);
  }
  React.useEffect(() => {
    const onChange = (event: Event) => {
      const next = (event as CustomEvent<ThemePreference>).detail;
      if (isTheme(next)) setState(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      const next = readStored(storageKey, storageField);
      if (isTheme(next)) {
        document.documentElement.dataset.theme = next;
        setState(next);
      }
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [storageKey, fallback, storageField]);
  const update = React.useCallback((next: ThemePreference) => setTheme(next, storageKey, storageField), [storageKey, storageField]);
  return [theme, update] as const;
}

const icons: Record<ThemePreference, React.ComponentType<React.ComponentProps<"svg">>> = { light: SunIcon, dark: MoonIcon, system: MonitorIcon };
export interface ThemeToggleLabels extends Record<ThemePreference, string> {
  /** Name of the group, and of the single button. */
  theme: string;
  /** The single button's name: current and next, already worded. */
  cycle: (current: string, next: string) => string;
}

export const defaultThemeToggleLabels: ThemeToggleLabels = {
  light: "Light",
  dark: "Dark",
  system: "System",
  theme: "Theme",
  cycle: (current, next) => `Theme: ${current}. Switch to ${next}`,
};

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
  /**
   * Store the theme as one field of a JSON object under storageKey instead of
   * as a bare string, merging with what is there. E.g. the Kairos docs keep
   * `{ theme, motion, intensity }` under "kairos-display": storageKey="kairos-display" storageField="theme".
   */
  storageField?: string;
  /** Replace the glyphs with icons from any set (SVG, an icon-font span with data-icon, an <img>). Decorative. */
  icons?: Partial<Record<ThemePreference, React.ReactNode>>;
  /** Used until a stored or current preference is read. Default "system". */
  defaultValue?: ThemePreference;
  /** Show text labels next to the icons (segmented). Default false. */
  showLabels?: boolean;
  /** Translated labels. */
  labels?: Partial<ThemeToggleLabels>;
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
  storageField,
  icons: iconsProp,
  defaultValue = "system",
  showLabels = false,
  labels: labelsProp,
  size = "md",
  className,
  ...props
}: ThemeToggleProps) {
  const [internal, setInternal] = useTheme(storageKey, defaultValue, storageField);
  const glyph = (option: ThemePreference, className: string) => {
    if (iconsProp?.[option]) {
      return (
        <span aria-hidden="true" className={cn("grid place-content-center [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4", className)}>
          {iconsProp[option]}
        </span>
      );
    }
    const Glyph = icons[option];
    return <Glyph className={cn("size-4", className)} />;
  };
  const theme = value ?? internal;
  const labels = { ...defaultThemeToggleLabels, ...labelsProp };
  const name = React.useId();

  const choose = (next: ThemePreference) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  if (variant === "cycle") {
    const next = themes[(themes.indexOf(theme) + 1) % themes.length] as ThemePreference;
    return (
      <div data-slot="theme-toggle" data-variant="cycle" data-theme-value={theme} className={cn("inline-flex", className)} {...props}>
        <button
          type="button"
          data-slot="theme-toggle-button"
          onClick={() => choose(next)}
          aria-label={labels.cycle(labels[theme], labels[next])}
          className={cn(
            "grid place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring",
            size === "sm" ? "size-8" : "size-9",
          )}
        >
          <React.Fragment key={theme}>{glyph(theme, "animate-fade-in")}</React.Fragment>
        </button>
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={labels.theme}
      data-slot="theme-toggle"
      data-variant="segmented"
      data-theme-value={theme}
      className={cn("inline-flex items-center gap-0.5 rounded-full border border-input p-0.5", className)}
      {...props}
    >
      {themes.map((option) => {
        return (
          <label
            key={option}
            data-slot="theme-toggle-option"
            data-state={theme === option ? "checked" : "unchecked"}
            title={showLabels ? undefined : labels[option]}
            className={cn(
              "pressable inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full font-medium text-muted-foreground",
              "hover:text-foreground has-checked:bg-foreground has-checked:text-background",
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
            {glyph(option, "")}
            {showLabels ? <span>{labels[option]}</span> : null}
          </label>
        );
      })}
    </div>
  );
}
