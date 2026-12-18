"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { formatNumber } from "../lib/format.ts";
import { useFieldControl, useLabelledBy } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface RatingProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Highest value: the number of stars, or the top of a numeric scale. Default 5 (stars) or 10 (numeric). */
  max?: number;
  /** Lowest value a numeric scale offers: 0 for NPS-style 0–10, 1 for 1–10. Default 0. Stars always start at 0 (no rating). */
  min?: number;
  /** 1 for whole stars, 0.5 for halves. Default 1. Numeric scales always use whole steps when giving a score. */
  step?: 0.5 | 1;
  /**
   * "stars" (default), "numeric" (a 0–10 score: a score tile read-only, a row of numbers interactive) or
   * "emoji": a row of faces, one per value, for "Was this helpful?" and CSAT. Only the chosen face lights up.
   */
  variant?: "stars" | "numeric" | "emoji";
  /**
   * Emoji variant: the faces, lowest first. Their number sets `max`. Default 😞 🙁 😐 🙂 😍 (5) or
   * 🙁 😐 😍 when max is 3. Any ReactNode works too (an <img>, a custom SVG face).
   */
  emojis?: readonly React.ReactNode[];
  /** Display only: no focus, no input, read as an image with its value. */
  readOnly?: boolean;
  disabled?: boolean;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  /** Filled colour. Default: accent (pink) when the person is giving a rating, ink when it is displayed. */
  tone?: "ink" | "accent";
  /** Prints the value next to the stars, e.g. "4.5". */
  showValue?: boolean;
  /** How many ratings the value summarises, printed as "(128)". */
  count?: number;
  /**
   * A word for each whole value, lowest first: ["Terrible", "Poor", "Okay", "Good", "Excellent"] for 1–5 stars,
   * or one per number of a numeric scale starting at `min`. Read aloud with the value and shown with `showLabel`.
   */
  labels?: readonly string[];
  /** Print the label of the current (or hovered) value next to the control. */
  showLabel?: boolean;
  /** Spoken value. Default messages.valueText: "4.5 out of 5 stars" (plus the label when `labels` is set). */
  getValueText?: (value: number, max: number) => string;
  /**
   * Every built-in string, for translation (`labels` is taken by the value words). Numbers arrive
   * formatted in the locale.
   */
  messages?: Partial<Omit<RatingMessages, "pick">> & { pick?: Partial<RatingMessages["pick"]> };
  /** Name for a hidden input, for native form posts. */
  name?: string;
  /** A rating is needed before the form can be sent. Sets aria-required. */
  required?: boolean;
  /**
   * Your own glyph instead of the star (a heart, a tooth, an icon font span). Any ReactNode: it is drawn
   * twice, faint for the empty mark and solid, clipped to the fill, for the value.
   */
  icon?: React.ReactNode;
}

const starPath =
  "M8 1.6l1.98 4 4.42.66-3.2 3.12.76 4.4L8 11.7l-3.96 2.08.76-4.4L1.6 6.26l4.42-.65z";

const sizes = { xs: "size-3", sm: "size-3.5", md: "size-4.5", lg: "size-6", xl: "size-8" } as const;
const numericSizes = { xs: "h-7 text-caption", sm: "h-8 text-caption", md: "h-9 text-body-sm", lg: "h-11 text-body", xl: "h-12 text-body-lg" } as const;
const tileSizes = {
  xs: "h-5 min-w-7 rounded-xs px-1 text-caption",
  sm: "h-6 min-w-8 rounded-sm px-1.5 text-caption",
  md: "h-8 min-w-10 rounded-md px-2 text-body-sm",
  lg: "h-10 min-w-12 rounded-lg px-2.5 text-heading-4",
  xl: "h-14 min-w-16 rounded-xl px-3 text-heading-2",
} as const;

const iconHost =
  "[&_svg]:pointer-events-none [&_svg]:size-full [&_svg]:shrink-0 [&_[data-icon]]:flex [&_[data-icon]]:size-full [&_[data-icon]]:items-center [&_[data-icon]]:justify-center [&_img]:size-full [&_img]:object-contain";

function Star({ fill, className, icon }: { fill: number; className: string; icon?: React.ReactNode }) {
  return (
    <span
      data-slot="rating-star"
      data-fill={fill >= 1 ? "full" : fill > 0 ? "half" : "empty"}
      className={cn("relative inline-block shrink-0", className)}
    >
      {icon ? (
        <span aria-hidden="true" className={cn("absolute inset-0 opacity-30", iconHost)}>
          {icon}
        </span>
      ) : (
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="absolute inset-0 size-full">
          {/* the empty mark: an inactive outline, visible on card in both themes */}
          <path d={starPath} fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinejoin="round" className="text-foreground/30 group-data-invalid/rating:text-destructive" />
        </svg>
      )}
      {fill > 0 && (
        <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${Math.min(1, fill) * 100}%` }}>
          {icon ? (
            <span aria-hidden="true" className={cn("block h-full max-w-none", className, iconHost)}>
              {icon}
            </span>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className={cn("h-full max-w-none", className)}>
              <path d={starPath} fill="currentColor" stroke="currentColor" strokeWidth={1.25} strokeLinejoin="round" />
            </svg>
          )}
        </span>
      )}
    </span>
  );
}

const defaultEmojis = { 3: ["🙁", "😐", "😍"], 5: ["😞", "🙁", "😐", "🙂", "😍"] } as const;
const defaultEmojiLabels = { 3: ["Not helpful", "Okay", "Very helpful"], 5: ["Very unhappy", "Unhappy", "Neutral", "Happy", "Very happy"] } as const;
const emojiFont =
  "[font-family:var(--font-kairos-emoji,'Apple_Color_Emoji','Segoe_UI_Emoji','Noto_Color_Emoji','Twemoji_Mozilla',sans-serif)]";
const emojiSizes = {
  xs: "size-7 text-body-sm",
  sm: "size-8 text-body",
  md: "size-10 text-heading-3",
  lg: "size-12 text-heading-2",
  xl: "size-16 text-heading-1",
} as const;

export interface RatingMessages {
  /** Spoken value of the stars: "4.5 out of 5 stars". */
  valueText: (value: string, max: string, maxCount: number) => string;
  /** Spoken value of numeric and emoji scales: "7 out of 10". */
  scoreText: (value: string, max: string) => string;
  /** Spoken value plus its word: "4 out of 5 stars, Good". */
  withWord: (text: string, word: string) => string;
  /** Spoken before anything is chosen. */
  noScore: string;
  noRating: string;
  noStars: (max: string, maxCount: number) => string;
  /** Hint next to the control with showLabel, before a choice. */
  pick: Record<"stars" | "numeric" | "emoji", string>;
  /** Read with the description when `required`. */
  required: string;
  /** A read-only rating with its own name: "Rate your stay: 4.5 out of 5 stars". */
  named: (name: string, value: string) => string;
}

export const defaultRatingMessages: RatingMessages = {
  valueText: (value, max, n) => `${value} out of ${max} ${n === 1 ? "star" : "stars"}`,
  scoreText: (value, max) => `${value} out of ${max}`,
  withWord: (text, word) => `${text}, ${word}`,
  noScore: "No score",
  noRating: "No rating",
  noStars: (max) => `No rating, out of ${max} stars`,
  pick: { stars: "Tap a star", numeric: "Pick a number", emoji: "Pick a face" },
  required: "Required.",
  named: (name, value) => `${name}: ${value}`,
};

/** The label for a value: labels[0] is the lowest whole value (1 star, or `min` on a numeric scale). */
function labelFor(labels: readonly string[] | undefined, value: number, base: number) {
  if (!labels || value < base) return undefined;
  return labels[Math.round(value) - base];
}

/**
 * Stars (or a 0–10 score) to give or to show. As an input it is a slider:
 * arrows move by a step, Home and End clear and fill, digits jump; the
 * pointer previews before it commits. Read-only it is one image with its
 * value as the text alternative.
 */
export function Rating({
  value: valueProp,
  defaultValue,
  onValueChange,
  variant = "stars",
  emojis: emojisProp,
  max: maxProp,
  min = 0,
  step = 1,
  readOnly = false,
  disabled = false,
  size = "md",
  tone,
  showValue = false,
  count,
  labels: labelsProp,
  showLabel = false,
  getValueText,
  messages: messagesProp,
  name,
  required,
  icon,
  className,
  onKeyDown,
  ...props
}: RatingProps) {
  const numeric = variant === "numeric";
  const isEmoji = variant === "emoji";
  const faces: readonly React.ReactNode[] | undefined = isEmoji
    ? (emojisProp ?? (maxProp === 3 ? defaultEmojis[3] : defaultEmojis[5]))
    : undefined;
  const max = faces ? faces.length : (maxProp ?? (numeric ? 10 : 5));
  const labels =
    labelsProp ?? (isEmoji && !emojisProp ? (max === 3 ? defaultEmojiLabels[3] : defaultEmojiLabels[5]) : undefined);
  const floor = numeric ? min : 0;
  const field = useFieldControl(props);
  const { locale } = useLocale();
  const [internal, setInternal] = React.useState(defaultValue ?? (numeric ? -1 : 0));
  // A value past the scale ("99 out of 5", Infinity) is held to max; NaN is no rating at all, never "NaN out of 5".
  const rawValue = valueProp ?? internal;
  const unknown = typeof rawValue !== "number" || Number.isNaN(rawValue) || rawValue === -Infinity;
  const value = unknown ? (numeric ? -1 : 0) : Math.min(max, rawValue);
  const hasValue = numeric ? value >= floor : value > 0;
  const labelId = useLabelledBy(field.id, !props["aria-label"] && !props["aria-labelledby"]);
  const requiredId = React.useId();
  const valueId = React.useId();
  const [hover, setHover] = React.useState<number | null>(null);
  const shown = hover ?? value;
  const interactive = !readOnly && !disabled;
  const fillTone = (tone ?? (interactive ? "accent" : "ink")) === "accent" ? "text-primary" : "text-foreground";
  const stepSize = (numeric && interactive) || isEmoji ? 1 : step;
  const invalid = field["aria-invalid"] === true || field["aria-invalid"] === "true" || props["aria-invalid"] === true || props["aria-invalid"] === "true";

  // A form reset brings an uncontrolled rating back to defaultValue.
  const resetRef = useFormReset(() => {
    if (valueProp === undefined) setInternal(defaultValue ?? (numeric ? -1 : 0));
  });

  const set = (next: number) => {
    const clamped = Math.min(max, Math.max(floor, Math.round(next / stepSize) * stepSize));
    if (valueProp === undefined) setInternal(clamped);
    if (clamped !== value) onValueChange?.(clamped);
  };

  const fromPointer = (event: React.PointerEvent<HTMLElement>, index: number) => {
    if (step === 1) return index + 1;
    const rect = event.currentTarget.getBoundingClientRect();
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const x = rtl ? rect.right - event.clientX : event.clientX - rect.left;
    return index + (x < rect.width / 2 ? 0.5 : 1);
  };

  const format = (n: number) =>
    formatNumber(n, locale, { minimumFractionDigits: numeric || step < 1 || !Number.isInteger(n) ? 1 : 0, maximumFractionDigits: 1 });
  const m = { ...defaultRatingMessages, ...messagesProp, pick: { ...defaultRatingMessages.pick, ...messagesProp?.pick } };
  const spoken = (n: number) => formatNumber(n, locale, { maximumFractionDigits: 1 });
  const word = labelFor(labels, value, numeric ? floor : 1);
  const shownValue = Math.max(value, 0);
  const baseText = getValueText
    ? getValueText(shownValue, max)
    : numeric || isEmoji
      ? m.scoreText(spoken(shownValue), spoken(max))
      : m.valueText(spoken(shownValue), spoken(max), max);
  const label = !hasValue && (interactive || unknown) ? (numeric ? m.noScore : isEmoji ? m.noRating : m.noStars(spoken(max), max)) : word && !getValueText ? m.withWord(baseText, word) : baseText;
  const shownWord = labelFor(labels, shown, numeric ? floor : 1);

  const onKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const from = hasValue ? value : isEmoji ? 0 : floor - stepSize;
    let next: number | undefined;
    if (event.key === forward || event.key === "ArrowUp") next = from + stepSize;
    else if (event.key === back || event.key === "ArrowDown") next = from - stepSize;
    else if (event.key === "Home") next = floor;
    else if (event.key === "End") next = max;
    else if (/^\d$/.test(event.key) && Number(event.key) <= max) next = Number(event.key);
    if (next === undefined) return;
    event.preventDefault();
    set(next);
  };

  let marks: React.ReactNode;
  if (faces) {
    marks = faces.map((face, i) => {
      const n = i + 1;
      const selected = hasValue && n === value;
      const previewed = interactive && hover === n;
      return (
        <span
          key={n}
          data-slot="rating-item"
          data-state={selected ? "on" : "off"}
          onPointerEnter={interactive ? () => setHover(n) : undefined}
          onPointerDown={
            interactive
              ? (event) => {
                  event.preventDefault();
                  (event.currentTarget.parentElement as HTMLElement | null)?.focus();
                  // Picking the chosen face again clears it.
                  set(n === value ? 0 : n);
                }
              : undefined
          }
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full leading-none select-none",
            emojiFont,
            emojiSizes[size],
            "[&_img]:size-[1em] [&_img]:object-contain [&_svg]:size-[1em]",
            "transition-[scale,filter,opacity,background-color] motion-hover",
            interactive && "cursor-pointer motion-press active:scale-90",
            // the chosen face is the person's selection: the highlight disc, in full colour
            selected
              ? "bg-highlight scale-110"
              : previewed
                ? "bg-accent"
                : hasValue || !interactive
                  ? "opacity-45 grayscale"
                  : "opacity-80 grayscale-[0.6]",
            invalid && !hasValue && "ring-1 ring-destructive",
          )}
        >
          <span aria-hidden="true" className={cn("transition-[scale] motion-hover", previewed && !selected && "scale-115")}>
            {face}
          </span>
        </span>
      );
    });
  } else if (numeric && interactive) {
    marks = Array.from({ length: max - floor + 1 }, (_, i) => {
      const n = floor + i;
      const selected = hasValue && n === value;
      const previewed = hover === n;
      return (
        <span
          key={n}
          data-slot="rating-item"
          data-state={selected ? "on" : "off"}
          onPointerEnter={() => setHover(n)}
          onPointerDown={(event) => {
            event.preventDefault();
            (event.currentTarget.parentElement as HTMLElement | null)?.focus();
            set(n);
          }}
          className={cn(
            "flex min-w-0 flex-1 cursor-pointer items-center justify-center rounded-full border border-input font-mono tabular-nums",
            "transition-[scale,background-color,border-color] motion-press active:scale-90",
            numericSizes[size],
            selected
              ? "border-primary bg-primary text-primary-foreground"
              : previewed
                ? "border-foreground bg-accent text-accent-foreground"
                : "text-foreground",
            invalid && !selected && "border-destructive",
          )}
        >
          {formatNumber(n, locale)}
        </span>
      );
    });
  } else if (numeric) {
    marks = (
      <span
        data-slot="rating-score"
        className={cn(
          "inline-flex items-center justify-center bg-foreground font-display font-bold text-background tabular-nums",
          tileSizes[size],
        )}
      >
        {hasValue ? format(value) : "–"}
      </span>
    );
  } else {
    const starClass = cn(sizes[size], fillTone);
    marks = Array.from({ length: max }, (_, i) => {
      const fill = Math.min(1, Math.max(0, shown - i));
      return interactive ? (
        <span
          key={i}
          data-slot="rating-item"
          className="cursor-pointer p-0.5 transition-[scale] motion-press active:scale-90"
          onPointerMove={(event) => setHover(fromPointer(event, i))}
          onPointerDown={(event) => {
            event.preventDefault();
            (event.currentTarget.parentElement as HTMLElement | null)?.focus();
            const next = fromPointer(event, i);
            // Clicking the current value again clears it.
            set(next === value ? 0 : next);
          }}
        >
          <Star fill={fill} className={starClass} icon={icon} />
        </span>
      ) : (
        <span key={i} data-slot="rating-item" className="p-px">
          <Star fill={fill} className={starClass} icon={icon} />
        </span>
      );
    });
  }

  // Read-only and disabled ratings are display content: render phrasing elements (spans) so a
  // rating can sit inside a <p>, a <button> or a sentence without invalid nesting.
  const Root = (interactive ? "div" : "span") as "div";
  return (
    <Root
      data-slot="rating"
      data-variant={variant}
      data-invalid={invalid || undefined}
      className={cn("group/rating inline-flex items-center gap-2", numeric && interactive && "flex w-full max-w-md flex-wrap", disabled && "opacity-50", className)}
    >
      {interactive ? (
        <div
          role="slider"
          tabIndex={0}
          aria-valuemin={floor}
          aria-valuemax={max}
          aria-valuenow={hasValue ? value : floor}
          aria-valuetext={label}
          aria-labelledby={labelId}
          data-slot="rating-control"
          data-state={hover !== null ? "previewing" : "idle"}
          onPointerLeave={() => setHover(null)}
          onKeyDown={onKey}
          className={cn(
            "inline-flex items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
            numeric ? "w-full gap-1" : isEmoji ? "gap-1" : "-m-0.5",
          )}
          {...props}
          {...field}
          // A slider can't be aria-required: "Required." is part of its description instead.
          aria-describedby={[field["aria-describedby"] ?? props["aria-describedby"], required && requiredId].filter(Boolean).join(" ") || undefined}
        >
          {marks}
        </div>
      ) : (
        // The image's name keeps the value: a consumer aria-label is composed with it, and aria-labelledby gets it appended.
        <Root
          role="img"
          data-slot="rating-control"
          className={cn("inline-flex items-center", isEmoji && "gap-1")}
          {...props}
          aria-label={props["aria-label"] ? m.named(props["aria-label"], label) : label}
          aria-labelledby={props["aria-labelledby"] ? `${props["aria-labelledby"]} ${valueId}` : undefined}
        >
          {marks}
        </Root>
      )}
      {(showValue || count !== undefined) && (
        <span data-slot="rating-value" aria-hidden={interactive || undefined} className="text-label text-muted-foreground tabular-nums">
          {showValue && !(numeric && !interactive) && <span className="font-display font-bold text-foreground">{hasValue ? format(value) : "–"}</span>}
          {count !== undefined && ` (${formatNumber(count, locale)})`}
        </span>
      )}
      {showLabel && (
        <span data-slot="rating-label" aria-hidden={interactive || undefined} className="text-label text-foreground">
          {shownWord ?? (interactive ? <span className="text-muted-foreground">{m.pick[variant]}</span> : null)}
        </span>
      )}
      {interactive && required ? <span id={requiredId} hidden>{m.required}</span> : null}
      {!interactive && props["aria-labelledby"] ? <span id={valueId} hidden>{label}</span> : null}
      {name && <input ref={resetRef} type="hidden" name={name} value={hasValue ? value : ""} disabled={disabled} />}
    </Root>
  );
}
