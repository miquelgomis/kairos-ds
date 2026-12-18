"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { exitNonModalOnTab } from "../lib/popover-tab.ts";
import { OctagonAlertIcon, TriangleAlertIcon } from "../lib/icons.tsx";
import { omit } from "../lib/omit.ts";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface ContextSegment {
  id: string;
  /** "System", "Files", "Conversation", "Tools"… */
  label: string;
  /** Tokens used by this category. */
  value: number;
}

/**
 * Tones for up to six categories, from ink to the agent green. Distinct by
 * lightness so they read in greyscale, and never pink: a full context is a
 * warning, not a human moment.
 */
const tones = ["bg-foreground", "bg-ai", "bg-muted-foreground", "bg-foreground/45", "bg-ai/45", "bg-muted-foreground/45"];

const compactIn = (locale: string) => (n: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);

export interface ContextWindowLabels {
  /** Heading when no label is given. */
  title: string;
  /** Spoken value of the meter: "48K of 200K tokens, 24%". */
  value: (used: string, max: string, percent: number) => string;
  warn: string;
  full: string;
  reserved: string;
  fullHint: string;
  warnHint: (free: string) => string;
  compactNow: string;
  /** Name of the compact button: "Context: 48K of 200K tokens, 24%. Show details". */
  details: (title: string, value: string) => string;
  /** Name of the compact variant's popover. */
  popover: (title: string) => string;
}

export const defaultContextWindowLabels: ContextWindowLabels = {
  title: "Context",
  value: (used, max, percent) => `${used} of ${max} tokens, ${percent}%`,
  warn: ", nearly full",
  full: ", full",
  reserved: "Reserved for reply",
  fullHint: "The context is full. The oldest turns will be dropped from what the model sees.",
  warnHint: (free) => `${free} tokens left. Compacting summarises older turns so the conversation can continue.`,
  compactNow: "Compact now",
  details: (title, value) => `${title}: ${value}. Show details`,
  popover: (title) => `${title} usage`,
};

export interface ContextWindowProps extends Omit<React.ComponentProps<"div">, "children"> {
  segments: readonly ContextSegment[];
  /** Window size in tokens. */
  max: number;
  /** Tokens held back for the reply. Drawn as reserved space. */
  reserved?: number;
  /** Fraction (0–1) from which compaction is suggested. Default 0.8. */
  compactAt?: number;
  /** Shows a "Compact now" control in the hint. */
  onCompact?: () => void;
  /** How to print token counts. Default: compact ("48K") in the nearest LocaleProvider's locale. */
  format?: (n: number) => string;
  /** Heading. Default labels.title ("Context"). */
  label?: string;
  /** Every string, for translation. */
  labels?: Partial<ContextWindowLabels>;
  /** BCP 47 locale of the default format. Default: the nearest LocaleProvider. */
  locale?: string;
  /**
   * "full" shows the bar, legend and hint inline. "compact" is a small
   * button for a prompt toolbar that opens the same detail in a popover.
   */
  variant?: "full" | "compact";
}

/**
 * How much of the model's context is in use, and by what: system prompt,
 * files, conversation. Near the limit it says what will happen and offers
 * to compact, before the model starts forgetting silently.
 */
export function ContextWindow({ variant = "full", className, ...rest }: ContextWindowProps) {
  // NaN, Infinity or negative counts would print "NaN" or a negative share: count them as 0.
  const props = {
    ...rest,
    segments: (rest.segments ?? []).map((s) => ({ ...s, value: tokenCount(s.value) })),
    max: tokenCount(rest.max),
    reserved: rest.reserved === undefined ? undefined : tokenCount(rest.reserved),
    compactAt: rest.compactAt !== undefined && Number.isFinite(rest.compactAt) ? rest.compactAt : undefined,
  };
  if (variant === "compact") return <ContextWindowCompact className={className} {...props} />;
  return <ContextWindowDetail className={className} {...props} />;
}

const tokenCount = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

function useLevels({ segments, max, reserved = 0, compactAt = 0.8 }: Pick<ContextWindowProps, "segments" | "max" | "reserved" | "compactAt">) {
  const used = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const ratio = max > 0 ? (used + reserved) / max : 0;
  const level: "ok" | "warn" | "full" = ratio >= 1 ? "full" : ratio >= compactAt ? "warn" : "ok";
  return { used, ratio, level, percent: Math.round(Math.min(1, used / Math.max(1, max)) * 100) };
}

function ContextWindowDetail({
  segments,
  max,
  reserved = 0,
  compactAt = 0.8,
  onCompact,
  format: formatProp,
  label: labelProp,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: Omit<ContextWindowProps, "variant">) {
  const { locale } = useLocale(localeProp);
  const format = formatProp ?? compactIn(locale);
  const labels = { ...defaultContextWindowLabels, ...labelsProp };
  const label = labelProp ?? labels.title;
  const { used, level, percent } = useLevels({ segments, max, reserved, compactAt });
  const id = React.useId();
  const free = Math.max(0, max - used - reserved);
  return (
    <div data-slot="context-window" data-level={level} className={cn("grid gap-3", className)} {...props}>
      <div className="flex items-baseline justify-between gap-3">
        <span id={id} className="text-label text-foreground">{label}</span>
        <span className={cn("font-mono text-caption tabular-nums text-foreground", level === "full" && "text-destructive")}>
          {format(used)} <span className="text-muted-foreground">/ {format(max)} · {percent}%</span>
        </span>
      </div>
      <div
        role="meter"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(used, max)}
        aria-valuetext={`${labels.value(format(used), format(max), percent)}${level === "warn" ? labels.warn : level === "full" ? labels.full : ""}`}
        data-slot="context-window-bar"
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-foreground/15"
      >
        {segments.map((s, i) =>
          s.value > 0 ? (
            <span
              key={s.id}
              data-segment={s.id}
              className={cn("h-full transition-[flex-grow] motion-layout", tones[i % tones.length])}
              style={{ flexGrow: s.value, flexBasis: 0 }}
            />
          ) : null,
        )}
        {reserved > 0 ? (
          <span
            data-segment="reserved"
            className="h-full rounded-full border border-dashed border-foreground/50 transition-[flex-grow] motion-layout"
            style={{ flexGrow: reserved, flexBasis: 0 }}
          />
        ) : null}
        {free > 0 ? <span aria-hidden="true" className="h-full" style={{ flexGrow: free, flexBasis: 0 }} /> : null}
      </div>
      <dl data-slot="context-window-legend" className="grid grid-cols-[1fr_auto_auto] items-center gap-x-2 gap-y-1 text-body-sm">
        {segments.map((s, i) => (
          <React.Fragment key={s.id}>
            <dt className="flex items-center gap-2 text-muted-foreground">
              <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", tones[i % tones.length])} />
              {s.label}
            </dt>
            <dd className="text-right font-mono text-overline tabular-nums text-foreground">{format(s.value)}</dd>
            <dd className="w-10 text-right font-mono text-overline tabular-nums text-muted-foreground">
              {Math.round((s.value / Math.max(1, max)) * 100)}%
            </dd>
          </React.Fragment>
        ))}
        {reserved > 0 ? (
          <>
            <dt className="flex items-center gap-2 text-muted-foreground">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full border border-dashed border-foreground/60" />
              {labels.reserved}
            </dt>
            <dd className="text-right font-mono text-overline tabular-nums text-foreground">{format(reserved)}</dd>
            <dd className="w-10 text-right font-mono text-overline tabular-nums text-muted-foreground">
              {Math.round((reserved / Math.max(1, max)) * 100)}%
            </dd>
          </>
        ) : null}
      </dl>
      {level !== "ok" ? (
        <div
          data-slot="context-window-hint"
          className={cn(
            "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-xl border bg-raised px-3 py-2.5 text-body-sm text-foreground animate-snap-in",
            level === "full" ? "border-destructive/50" : "border-warning/60",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "grid size-6 shrink-0 place-content-center self-start rounded-full",
              level === "full" ? "bg-destructive text-destructive-foreground" : "bg-warning text-warning-foreground",
            )}
          >
            {level === "full" ? <OctagonAlertIcon className="size-3.5" /> : <TriangleAlertIcon className="size-3.5" />}
          </span>
          <p className="min-w-0 text-pretty">
            {level === "full" ? labels.fullHint : labels.warnHint(format(free))}
          </p>
          {onCompact ? (
            <Button type="button" size="sm" variant="secondary" data-slot="context-window-compact" onClick={onCompact} className="col-start-2 justify-self-start">
              {labels.compactNow}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ContextWindowCompact({ className, ...props }: Omit<ContextWindowProps, "variant">) {
  const { segments, max, reserved, compactAt, labels: labelsProp, locale: localeProp } = props;
  const { locale } = useLocale(localeProp);
  const format = props.format ?? compactIn(locale);
  const labels = { ...defaultContextWindowLabels, ...labelsProp };
  const label = props.label ?? labels.title;
  const { used, level, percent } = useLevels({ segments, max, reserved, compactAt });
  const rest = omit(props, ["onCompact", "format", "label", "compactAt", "reserved", "segments", "max", "labels", "locale"]);
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          data-slot="context-window"
          data-variant="compact"
          data-level={level}
          aria-label={labels.details(label, labels.value(format(used), format(max), percent))}
          className={cn(
            "inline-flex h-8 items-center gap-2 rounded-full px-3 font-mono text-caption tabular-nums text-muted-foreground",
            "pressable hover:bg-accent hover:text-foreground data-[state=open]:bg-accent focus-ring",
            level === "warn" && "text-foreground",
            level === "full" && "text-destructive",
            className,
          )}
          {...(rest as React.ComponentProps<"button">)}
        >
          <span aria-hidden="true" className="relative h-1.5 w-8 overflow-hidden rounded-full bg-foreground/15">
            <span
              className={cn(
                "absolute inset-0 origin-left rounded-full transition-[scale] motion-layout rtl:origin-right",
                level === "ok" ? "bg-foreground/60" : level === "warn" ? "bg-warning" : "bg-destructive",
              )}
              style={{ scale: `${Math.min(100, percent) / 100} 1` }}
            />
          </span>
          <span aria-hidden="true">{percent}%</span>
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          data-slot="context-window-popover"
          onKeyDownCapture={exitNonModalOnTab}
          aria-label={labels.popover(label)}
          sideOffset={6}
          align="end"
          className={cn(popoverSurface, anchoredMotion, "w-[min(20rem,calc(100vw-2rem))] p-4")}
        >
          <ContextWindowDetail
            segments={segments}
            max={max}
            reserved={reserved}
            compactAt={compactAt}
            onCompact={props.onCompact}
            format={format}
            label={label}
            labels={labelsProp}
            locale={locale}
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
