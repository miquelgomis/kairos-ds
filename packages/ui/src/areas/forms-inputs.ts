// Barrel for the forms-inputs area. Each line: export * from "../components/<slug>.tsx";
export * from "../components/slider.tsx";
export * from "../components/input-otp.tsx";
export * from "../components/calendar.tsx";
export * from "../components/date-picker.tsx";
export * from "../components/combobox.tsx";
export * from "../components/input-group.tsx";
export * from "../components/button-group.tsx";
export * from "../components/number-field.tsx";
export * from "../components/file-upload.tsx";
export * from "../components/tag-input.tsx";
export * from "../components/form.tsx";
export * from "../components/segmented-control.tsx";
export * from "../components/rating.tsx";
export * from "../components/search-input.tsx";
export * from "../components/password-input.tsx";
export * from "../components/locale-provider.tsx";
export * from "../components/date-field.tsx";
export * from "../components/date-range-picker.tsx";
export * from "../components/date-time-picker.tsx";
export * from "../components/time-picker.tsx";
export * from "../components/time-range-picker.tsx";
export * from "../components/month-picker.tsx";
export * from "../components/year-picker.tsx";
export * from "../components/week-picker.tsx";
export * from "../components/range-slider.tsx";
export * from "../components/price-range.tsx";
export * from "../components/number-format.tsx";
export * from "../components/relative-time.tsx";
export * from "../components/currency-input.tsx";
export * from "../components/percent-input.tsx";
export * from "../components/unit-input.tsx";
// The pickers' pure helpers, straight from their server-safe module: a Server Component that imports
// them from "@kairos-ds/ui" gets the functions, not client references (the components re-export them too).
export {
  datePresets,
  dateRangePresets,
  formatMonthValue,
  formatTimeSpan,
  formatTimeValue,
  getWeekOf,
  resolvePreset,
  type DatePreset,
  type MonthValue,
  type RelativeDate,
  type RelativeDateRange,
  type WeekValue,
} from "../lib/date-helpers.ts";
// The locale-aware format helpers, straight from lib/format (no "use client"): LocaleProvider's module re-exports
// them too, but as a client module it would hand a Server Component client references, and calling one
// (formatNumber(1234.5, "es-ES") in a page) fails the build. These explicit exports win over its `export *`.
export {
  formatCompact,
  formatCurrency,
  formatDate,
  formatDateRange,
  formatDateTime,
  toIsoDate,
  formatList,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  formatTime,
  formatTimeZone,
  formatUnit,
  getCurrencyDigits,
  getDateFieldOrder,
  getDefaultCurrency,
  getHourCycle,
  getMonthNames,
  getWeekInfo,
  getWeekNumber,
  getWeekdayNames,
  parseNumberInput,
  type DayOfWeek,
  type HourCycle,
  type WeekInfo,
} from "../lib/format.ts";
