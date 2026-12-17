"use client";

import * as React from "react";
import { DayPicker, type ChevronProps, type DayButtonProps, type DayPickerProps, type Modifiers } from "react-day-picker";
import { cn } from "../lib/cn.ts";
import { toValidDate, usableTimeZone } from "../lib/format.ts";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon } from "../lib/icons.tsx";
import { omit } from "../lib/omit.ts";
import { buttonVariants } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrated } from "./relative-time.tsx";

export type { DateRange, Matcher, Modifiers } from "react-day-picker";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type CalendarProps = DistributiveOmit<DayPickerProps, "locale"> & {
  /**
   * BCP 47 locale for month and weekday names, digits, the first day of the
   * week and week numbering. Default: the nearest LocaleProvider.
   */
  locale?: string;
  /**
   * Extra content under each day number: a price per night, a dot, a
   * min-stay hint. Keep it to one short line; it is part of the day's name
   * only if you also pass `labels.labelDayButton`.
   */
  dayContent?: (date: Date, modifiers: Modifiers) => React.ReactNode;
  /** Cell size. "md" 36px (default), "lg" 48px for days that carry content. */
  size?: "md" | "lg";
  /**
   * The words of the built-in aria labels, for translation (navigation, week
   * numbers, the day states read after a date). `labels` (react-day-picker's)
   * still wins for whole functions. Defaults in defaultCalendarMessages.
   */
  messages?: Partial<CalendarMessages>;
};

export interface CalendarMessages {
  nextMonth: string;
  previousMonth: string;
  monthNavigation: string;
  /** `n` is the formatted week number. */
  week: (n: string) => string;
  weekNumber: string;
  /** Read after a day's date: "Friday, January 1, 2027, today, selected". */
  today: string;
  selected: string;
  unavailable: string;
  checkinOnly: string;
  checkoutOnly: string;
}

export const defaultCalendarMessages: CalendarMessages = {
  nextMonth: "Next month",
  previousMonth: "Previous month",
  monthNavigation: "Month navigation",
  week: (n) => `Week ${n}`,
  weekNumber: "Week number",
  today: "today",
  selected: "selected",
  unavailable: "unavailable",
  checkinOnly: "check-in only",
  checkoutOnly: "check-out only",
};

/**
 * Modifier names the day button understands besides react-day-picker's own.
 * Pass them through `modifiers`, e.g. `modifiers={{ blocked: [...], checkin_only: isFriday }}`.
 * - `blocked`: booked or closed; the number is struck through.
 * - `checkin_only` / `checkout_only`: a half-tick marks the day; the label says it.
 * - `rare`: a cheaper or notable day, marked with a small dot.
 */
export const calendarDayModifiers = ["blocked", "checkin_only", "checkout_only", "rare"] as const;

const DayContentContext = React.createContext<CalendarProps["dayContent"]>(undefined);

/** Intl-based formatters and labels, so any BCP 47 locale works without date-fns locale files. */
function useIntlCalendar(locale: string, timeZone: string | undefined) {
  return React.useMemo(() => {
    const tz = timeZone ? { timeZone } : {};
    const caption = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", ...tz });
    const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: "short", ...tz });
    const weekdayLong = new Intl.DateTimeFormat(locale, { weekday: "long", ...tz });
    const weekdayNarrow = new Intl.DateTimeFormat(locale, { weekday: "narrow", ...tz });
    const day = new Intl.DateTimeFormat(locale, { day: "numeric", ...tz });
    const month = new Intl.DateTimeFormat(locale, { month: "long", ...tz });
    const year = new Intl.DateTimeFormat(locale, { year: "numeric", ...tz });
    const full = new Intl.DateTimeFormat(locale, { dateStyle: "full", ...tz });
    const number = new Intl.NumberFormat(locale);
    return {
      full,
      number,
      caption,
      weekdayLong,
      formatters: {
        formatCaption: (d: Date) => caption.format(d),
        // Short names longer than a cell (Arabic "الأربعاء") fall back to narrow ones; the full name is the label.
        formatWeekdayName: (d: Date) => (weekdayShort.format(new Date(2026, 0, 7)).length > 4 ? weekdayNarrow : weekdayShort).format(d),
        formatDay: (d: Date) => day.format(d).replace(/[^\p{N}]/gu, "") || day.format(d),
        formatMonthDropdown: (d: Date) => month.format(d),
        formatYearDropdown: (d: Date) => year.format(d),
        formatWeekNumber: (n: number) => number.format(n),
      },
    };
  }, [locale, timeZone]);
}

/** The aria labels, in the messages' words; built each render so new messages apply at once. */
function calendarLabels(intl: ReturnType<typeof useIntlCalendar>, m: CalendarMessages) {
  return {
    labelGrid: (d: Date) => intl.caption.format(d),
    labelWeekday: (d: Date) => intl.weekdayLong.format(d),
    labelDayButton: (d: Date, modifiers: Record<string, boolean>) =>
      [
        intl.full.format(d),
        modifiers.today && m.today,
        modifiers.selected && m.selected,
        modifiers.blocked && m.unavailable,
        modifiers.checkin_only && m.checkinOnly,
        modifiers.checkout_only && m.checkoutOnly,
      ]
        .filter(Boolean)
        .join(", "),
    labelNext: () => m.nextMonth,
    labelPrevious: () => m.previousMonth,
    labelNav: () => m.monthNavigation,
    labelWeekNumber: (n: number) => m.week(intl.number.format(n)),
    labelWeekNumberHeader: () => m.weekNumber,
  };
}

function CalendarChevron(chevronProps: ChevronProps) {
  // disabled and size describe react-day-picker's button, not the icon.
  const { orientation = "left", className, ...props } = omit(chevronProps, ["disabled", "size"]);
  const Glyph =
    orientation === "left" ? ChevronLeftIcon : orientation === "right" ? ChevronRightIcon : orientation === "up" ? ChevronUpIcon : ChevronDownIcon;
  return <Glyph data-slot="calendar-chevron" className={cn("size-4 rtl:-scale-x-100", className)} {...props} />;
}

/** Plain text of a ReactNode, as far as it can be read without rendering. */
function nodeText(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return nodeText(node.props.children);
  return "";
}

/** The day button. Keeps DayPicker's focus contract: the focused day takes DOM focus. */
export function CalendarDayButton({ day, modifiers, className, children, ...props }: DayButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null);
  const dayContent = React.useContext(DayContentContext);
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);
  const single = modifiers.selected && !modifiers.range_start && !modifiers.range_end && !modifiers.range_middle;
  const extra = dayContent?.(day.date, modifiers);
  // With day content ("€164"), the button shows "1 €164": start the name with that visible text
  // (WCAG 2.5.3) and drop the repeated value from the rest: "1 €164, Friday, January 1, 2027".
  const label = props["aria-label"];
  const extraText = extra != null && extra !== false ? nodeText(extra).trim() : "";
  const visibleText = extraText ? `${nodeText(children).trim()} ${extraText}` : "";
  const ariaLabel =
    label && visibleText && !label.startsWith(visibleText) ? `${visibleText}, ${label.replace(`, ${extraText}`, "")}` : label;
  return (
    <button
      ref={ref}
      data-slot="calendar-day"
      data-day={day.isoDate}
      data-selected-single={single || undefined}
      data-range-start={modifiers.range_start || undefined}
      data-range-end={modifiers.range_end || undefined}
      data-range-middle={modifiers.range_middle || undefined}
      data-today={modifiers.today || undefined}
      data-blocked={modifiers.blocked || undefined}
      data-checkin-only={modifiers.checkin_only || undefined}
      data-checkout-only={modifiers.checkout_only || undefined}
      data-rare={modifiers.rare || undefined}
      data-has-content={extra != null && extra !== false ? "" : undefined}
      className={cn(
        "relative flex size-(--cell-size) flex-col items-center justify-center rounded-full text-body-sm leading-none tabular-nums",
        "transition-[background-color,color,box-shadow] motion-hover hover:bg-accent hover:text-accent-foreground",
        "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring",
        // Today: a short rule under the number, the ruler motif.
        "data-today:after:absolute data-today:after:bottom-1 data-today:after:h-0.5 data-today:after:w-2.5 data-today:after:rounded-full data-today:after:bg-foreground",
        "data-has-content:data-today:after:hidden data-has-content:data-today:font-semibold data-has-content:data-today:[&>[data-slot=calendar-day-number]]:underline data-has-content:data-today:[&>[data-slot=calendar-day-number]]:underline-offset-2",
        "data-selected-single:bg-primary data-selected-single:text-primary-foreground data-selected-single:after:bg-primary-foreground",
        "data-range-start:bg-primary data-range-start:text-primary-foreground data-range-start:after:bg-primary-foreground",
        "data-range-end:bg-primary data-range-end:text-primary-foreground data-range-end:after:bg-primary-foreground",
        "data-range-middle:bg-transparent data-range-middle:text-foreground data-range-middle:hover:bg-primary/15",
        // Booked or closed: struck through, still readable.
        "data-blocked:text-muted-foreground data-blocked:[&>[data-slot=calendar-day-number]]:line-through data-blocked:[&>[data-slot=calendar-day-number]]:decoration-foreground/50",
        // Check-in or check-out only: a half-tick in the corner (start half or end half), never colour alone.
        "data-checkin-only:before:absolute data-checkin-only:before:start-1.5 data-checkin-only:before:top-1.5 data-checkin-only:before:size-1.5 data-checkin-only:before:rounded-s-full data-checkin-only:before:bg-foreground/60",
        "data-checkout-only:before:absolute data-checkout-only:before:end-1.5 data-checkout-only:before:top-1.5 data-checkout-only:before:size-1.5 data-checkout-only:before:rounded-e-full data-checkout-only:before:bg-foreground/60",
        "disabled:pointer-events-none aria-disabled:pointer-events-none",
        className,
      )}
      {...props}
      aria-label={ariaLabel}
    >
      <span data-slot="calendar-day-number">{children}</span>
      {extra != null && extra !== false ? (
        <span
          data-slot="calendar-day-content"
          className="mt-0.5 max-w-full truncate px-0.5 text-[0.625rem] leading-tight font-medium opacity-80 [&_svg]:size-2.5"
        >
          {extra}
        </span>
      ) : null}
    </button>
  );
}

/**
 * A month grid for picking a day, several days or a range. Built on
 * react-day-picker, so every selection mode, matcher and locale it supports
 * works here; Kairos only draws it.
 */
export function Calendar({
  className,
  classNames,
  components,
  formatters,
  labels,
  showOutsideDays = true,
  locale: localeProp,
  dayContent,
  size = "md",
  messages,
  ...rawProps
}: CalendarProps) {
  const ctx = useLocale(localeProp);
  const m: CalendarMessages = { ...defaultCalendarMessages, ...messages };
  // Hostile dates and zones never reach react-day-picker, which throws on them: an invalid month,
  // defaultMonth or today is read as not passed, a zone Intl can't read as the provider's or the device's.
  const timeZone = usableTimeZone(rawProps.timeZone) ?? ctx.timeZone;
  const props = {
    ...rawProps,
    timeZone,
    ...("month" in rawProps ? { month: toValidDate(rawProps.month) ?? undefined } : {}),
    ...("defaultMonth" in rawProps ? { defaultMonth: toValidDate(rawProps.defaultMonth) ?? undefined } : {}),
    ...("today" in rawProps ? { today: toValidDate(rawProps.today) ?? undefined } : {}),
  } as typeof rawProps;
  const intl = useIntlCalendar(ctx.locale, timeZone);
  const hydrated = useHydrated();
  const sizeClass = size === "lg" ? "[--cell-size:--spacing(12)]" : "[--cell-size:--spacing(9)]";
  // Without a `today`, react-day-picker reads the clock while rendering. On the server that is the
  // build's clock (a stale "today"), and Next.js with cacheComponents refuses to prerender it. Draw
  // a same-size placeholder until the browser takes over; pass `today` to render on the server.
  if (!hydrated && !props.today) {
    return (
      <div data-slot="calendar" data-size={size} data-pending="" aria-busy="true" className={cn("w-fit p-3", sizeClass, className)}>
        <div className="h-[calc(var(--cell-size)*8)] w-[calc(var(--cell-size)*7)]" />
      </div>
    );
  }
  return (
    <DayContentContext value={dayContent}>
    <DayPicker
      data-slot="calendar"
      lang={ctx.locale}
      dir={props.dir ?? ctx.dir}
      weekStartsOn={ctx.weekStartsOn}
      firstWeekContainsDate={ctx.firstWeekContainsDate}
      timeZone={ctx.timeZone}
      formatters={{ ...intl.formatters, ...formatters }}
      labels={{ ...calendarLabels(intl, m), ...labels }}
      showOutsideDays={showOutsideDays}
      data-size={size}
      className={cn("w-fit p-3", sizeClass, className)}
      classNames={{
        root: "w-fit",
        months: "relative flex flex-col gap-6 sm:flex-row",
        month: "flex w-full flex-col gap-3",
        nav: "absolute inset-x-0 top-0 flex h-(--cell-size) items-center justify-between",
        button_previous: cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "size-(--cell-size) p-0 aria-disabled:pointer-events-none aria-disabled:opacity-40",
        ),
        button_next: cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "size-(--cell-size) p-0 aria-disabled:pointer-events-none aria-disabled:opacity-40",
        ),
        month_caption: "flex h-(--cell-size) items-center justify-center px-(--cell-size)",
        caption_label: cn(
          "select-none",
          props.captionLayout && props.captionLayout !== "label" ? "text-label" : "font-display text-heading-4",
          props.captionLayout && props.captionLayout !== "label" && "flex h-7 items-center gap-1 rounded-sm ps-2 pe-1 [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
        ),
        dropdowns: "flex h-(--cell-size) items-center justify-center gap-1.5",
        dropdown_root:
          "relative rounded-sm border border-input has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-ring/40",
        dropdown: "absolute inset-0 cursor-pointer opacity-0",
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "w-(--cell-size) flex-1 pb-1 text-caption font-medium text-muted-foreground select-none",
        week: "mt-1 flex w-full",
        week_number_header: "w-(--cell-size) select-none",
        week_number: "flex w-(--cell-size) items-center justify-center font-mono text-overline text-muted-foreground select-none",
        day: "relative size-(--cell-size) p-0 text-center select-none",
        // The range is one pink band behind the days: a selection, so it may be pink.
        range_start: "rounded-s-full bg-primary/15",
        range_middle: "bg-primary/15",
        range_end: "rounded-e-full bg-primary/15",
        today: "",
        outside: "text-muted-foreground aria-selected:text-muted-foreground [&>button]:text-muted-foreground",
        disabled: "text-muted-foreground opacity-45",
        hidden: "invisible",
        footer: "pt-3 text-caption text-muted-foreground",
        ...classNames,
      }}
      components={{
        Chevron: CalendarChevron,
        DayButton: CalendarDayButton,
        ...components,
      }}
      {...props}
    />
    </DayContentContext>
  );
}
