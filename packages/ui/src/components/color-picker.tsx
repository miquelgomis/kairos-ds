"use client";

import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { CheckIcon } from "../lib/icons.tsx";
import { controlClasses } from "./input.tsx";

/* ---------- colour maths: hex ⇄ OKLCH (sRGB gamut) ---------- */

export interface Oklch {
  l: number; // 0–1
  c: number; // 0–~0.4
  h: number; // degrees
}

/** "#abc", "#aabbcc" or "aabbcc" → "#aabbcc", or null. */
export function normalizeHex(input: string): string | null {
  const m = input.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(m)) return `#${m[0]}${m[0]}${m[1]}${m[1]}${m[2]}${m[2]}`;
  if (/^[0-9a-f]{6}$/.test(m)) return `#${m}`;
  return null;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToOklch(hex: string): Oklch | null {
  const h = normalizeHex(hex);
  if (!h) return null;
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(h.slice(i, i + 2), 16) / 255)) as [number, number, number];
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.sqrt(A * A + B * B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C < 1e-4 ? 0 : C, h: C < 1e-4 ? 0 : H };
}

function oklchToLinear({ l, c, h }: Oklch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** OKLCH → "#rrggbb". Out-of-gamut colours keep lightness and hue and lose chroma until they fit. */
export function oklchToHex(color: Oklch): string {
  const inGamut = (v: number[]) => v.every((x) => x >= -1e-4 && x <= 1 + 1e-4);
  let rgb = oklchToLinear(color);
  if (!inGamut(rgb)) {
    // Bisect chroma: the closest in-gamut colour with the same lightness and hue.
    let lo = 0;
    let hi = color.c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear({ ...color, c: mid }))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToLinear({ ...color, c: lo });
  }
  return `#${rgb.map((x) => Math.round(toGamma(Math.min(1, Math.max(0, x))) * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** "oklch(62.8% 0.2 29.2)" or "oklch(0.628 0.2 29.2)" → Oklch, or null. */
export function parseOklch(input: string): Oklch | null {
  const m = input.trim().match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*[\d.%]+\s*)?\)$/i);
  if (!m) return null;
  const l = m[2] ? Number(m[1]) / 100 : Number(m[1]);
  const c = Number(m[3]);
  const h = Number(m[4]);
  if (![l, c, h].every(Number.isFinite) || l < 0 || l > 1) return null;
  return { l, c, h: h % 360 };
}

export function formatOklch({ l, c, h }: Oklch): string {
  return `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${h.toFixed(1)})`;
}

/** WCAG relative luminance of a hex colour, for picking a readable check mark. */
function luminance(hex: string): number {
  const h = normalizeHex(hex) ?? "#000000";
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(h.slice(i, i + 2), 16) / 255)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/* ---------- component ---------- */

export interface ColorSwatch {
  value: string;
  /** Spoken name: "Raspberry". Swatches without names are read as their hex code. */
  name?: string;
}

export type ColorFormat = "hex" | "oklch";

export interface ColorPickerLabels {
  /** Names the control group. The label prop wins. */
  label: string;
  presets: (label: string) => string;
  /** A named swatch: "Raspberry (#b71971)". */
  swatch: (name: string, hex: string) => string;
  /** The text input's name. */
  input: (label: string, format: ColorFormat) => string;
  format: string;
  /** Format names in the switch. */
  formats: Record<ColorFormat, string>;
  eyedropper: string;
  hint: Record<ColorFormat, string>;
}

export const defaultColorPickerLabels: ColorPickerLabels = {
  label: "Colour",
  presets: (label) => `${label} presets`,
  swatch: (name, hex) => `${name} (${hex})`,
  input: (label, format) => `${label} as ${format === "hex" ? "hex code" : "OKLCH"}`,
  format: "Colour format",
  formats: { hex: "Hex", oklch: "OKLCH" },
  eyedropper: "Pick a colour from the screen",
  hint: { hex: "Use a hex code like #b71971.", oklch: "Use OKLCH like oklch(55% 0.2 350)." },
};

export interface ColorPickerProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  /** "#rrggbb". */
  value?: string;
  defaultValue?: string;
  onValueChange?: (hex: string) => void;
  /** Preset swatches. */
  swatches?: readonly (string | ColorSwatch)[];
  /** Text formats offered in the input. Default ["hex", "oklch"]. */
  formats?: readonly ("hex" | "oklch")[];
  /** Offer the browser's eyedropper where supported. Default true. */
  eyedropper?: boolean;
  /** Names the control group. Default "Colour". */
  label?: string;
  disabled?: boolean;
  /** Every string, for translation. label still wins. Defaults in defaultColorPickerLabels. */
  labels?: Partial<ColorPickerLabels>;
}

const noopSubscribe = () => () => {};

interface EyeDropperLike {
  open: () => Promise<{ sRGBHex: string }>;
}

/**
 * Pick a colour from named swatches or type it as hex or OKLCH, with a live
 * preview and the browser's eyedropper where available. Values are hex.
 */
export function ColorPicker({
  value: valueProp,
  defaultValue = "#0c2d21",
  onValueChange,
  swatches = [],
  formats = ["hex", "oklch"],
  eyedropper = true,
  label: labelProp,
  disabled = false,
  labels: labelsProp,
  className,
  ...props
}: ColorPickerProps) {
  const t = { ...defaultColorPickerLabels, ...labelsProp };
  const label = labelProp ?? t.label;
  const id = React.useId();
  const [uncontrolled, setUncontrolled] = React.useState(normalizeHex(defaultValue) ?? "#000000");
  const value = normalizeHex(valueProp ?? "") ?? uncontrolled;
  const [format, setFormat] = React.useState<"hex" | "oklch">(formats[0] ?? "hex");
  const display = (hex: string, f: "hex" | "oklch") => (f === "hex" ? hex : formatOklch(hexToOklch(hex) ?? { l: 0, c: 0, h: 0 }));
  const [text, setText] = React.useState(display(value, format));
  const [invalid, setInvalid] = React.useState(false);
  // True while the person is typing in the field: their text is left as typed until blur or Enter.
  const [editing, setEditing] = React.useState(false);
  // Feature-detected after hydration, so server and client agree.
  const hasEyeDropper = React.useSyncExternalStore(noopSubscribe, () => "EyeDropper" in window, () => false);
  const canDrop = eyedropper && hasEyeDropper;

  const commit = (hex: string) => {
    if (valueProp === undefined) setUncontrolled(hex);
    onValueChange?.(hex);
  };
  // Keep the text in step with outside changes, unless the person is typing (their text is normalised on blur or Enter).
  const [synced, setSynced] = React.useState({ value, format });
  if (synced.value !== value || synced.format !== format) {
    setSynced({ value, format });
    if (!invalid && !editing) setText(display(value, format));
  }
  const normalizeText = () => {
    setEditing(false);
    if (!invalid) setText(display(value, format));
  };

  const parse = (input: string): string | null => {
    const hex = normalizeHex(input);
    if (hex) return hex;
    const ok = parseOklch(input);
    return ok ? oklchToHex(ok) : null;
  };

  const items = swatches.map((s) => (typeof s === "string" ? { value: normalizeHex(s) ?? s, name: undefined } : { value: normalizeHex(s.value) ?? s.value, name: s.name }));
  const matched = items.find((s) => s.value === value)?.value ?? "";

  return (
    <div data-slot="color-picker" role="group" aria-label={label} data-disabled={disabled || undefined} className={cn("grid w-full max-w-sm gap-3", className)} {...props}>
      {items.length > 0 ? (
        <RadioGroupPrimitive.Root
          data-slot="color-picker-swatches"
          aria-label={t.presets(label)}
          value={matched}
          onValueChange={(v) => {
            setInvalid(false);
            commit(v);
          }}
          disabled={disabled}
          orientation="horizontal"
          className="flex flex-wrap gap-2"
        >
          {items.map((s) => {
            const light = luminance(s.value) > 0.4;
            return (
              <RadioGroupPrimitive.Item
                key={s.value}
                value={s.value}
                aria-label={s.name ? t.swatch(s.name, s.value) : s.value}
                title={s.name ?? s.value}
                data-slot="color-picker-swatch"
                className={cn(
                  "group/swatch grid size-8 place-items-center rounded-full border border-foreground/20 pressable focus-ring",
                  "data-[state=checked]:ring-2 data-[state=checked]:ring-foreground data-[state=checked]:ring-offset-2 data-[state=checked]:ring-offset-background",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                )}
                style={{ backgroundColor: s.value }}
              >
                {/* The mark sits on the person's colour, not on a token: pick black or white by luminance. */}
                <CheckIcon className="hidden size-4 group-data-[state=checked]/swatch:block group-data-[state=checked]/swatch:animate-snap-in" style={{ color: light ? "black" : "white" }} />
              </RadioGroupPrimitive.Item>
            );
          })}
        </RadioGroupPrimitive.Root>
      ) : null}

      <div className="flex items-center gap-2">
        <span
          data-slot="color-picker-preview"
          aria-hidden="true"
          className="size-9 shrink-0 rounded-lg border border-foreground/20 shadow-xs"
          style={{ backgroundColor: value }}
        />
        <div className="relative flex min-w-0 flex-1">
          <label htmlFor={`${id}-input`} className="sr-only">
            {t.input(label, format)}
          </label>
          <input
            id={`${id}-input`}
            data-slot="color-picker-input"
            value={text}
            disabled={disabled}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
            onChange={(e) => {
              setEditing(true);
              setText(e.target.value);
              const hex = parse(e.target.value);
              setInvalid(!hex);
              if (hex) commit(hex);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") normalizeText();
            }}
            onBlur={normalizeText}
            className={cn(controlClasses, "h-9 px-3 font-mono text-code", formats.length > 1 && "pe-20")}
          />
          {formats.length > 1 ? (
            <select
              aria-label={t.format}
              data-slot="color-picker-format"
              value={format}
              disabled={disabled}
              onChange={(e) => {
                const f = e.target.value as "hex" | "oklch";
                setFormat(f);
                setInvalid(false);
                setText(display(value, f));
              }}
              className="absolute inset-y-1 end-1 rounded-md bg-transparent px-2 text-caption font-semibold text-muted-foreground outline-none hover:bg-accent focus-ring"
            >
              {formats.map((f) => (
                <option key={f} value={f}>
                  {t.formats[f]}
                </option>
              ))}
            </select>
          ) : null}
        </div>
        {canDrop ? (
          <button
            type="button"
            data-slot="color-picker-eyedropper"
            aria-label={t.eyedropper}
            disabled={disabled}
            onClick={async () => {
              try {
                const result = await (new (window as unknown as { EyeDropper: new () => EyeDropperLike }).EyeDropper()).open();
                const hex = normalizeHex(result.sRGBHex);
                if (hex) {
                  setInvalid(false);
                  commit(hex);
                }
              } catch {
                // cancelled
              }
            }}
            className="grid size-9 shrink-0 place-items-center rounded-full border border-input text-foreground pressable hover:bg-accent focus-ring"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
              <path d="M10.5 2.75l2.75 2.75-1.5 1.5-2.75-2.75zM9.25 4.5L3.5 10.25V12.5h2.25l5.75-5.75M3.5 12.5l-1 1" />
            </svg>
          </button>
        ) : null}
      </div>
      {invalid ? (
        <p id={`${id}-error`} data-slot="color-picker-error" className="flex items-center gap-1.5 text-body-sm font-medium text-destructive before:size-1.5 before:shrink-0 before:rounded-full before:bg-destructive before:content-['']">
          {t.hint[format]}

        </p>
      ) : null}
    </div>
  );
}
