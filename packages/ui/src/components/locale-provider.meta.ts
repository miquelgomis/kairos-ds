import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "LocaleProvider",
  slug: "locale-provider",
  kind: "core",
  group: "Forms",
  summary: "Sets the locale, currency, time zone, first day of the week and 12/24-hour clock that every date and number component reads.",
  use: [
    "Once near the root of an app, with the user's locale",
    "Around a region of the page that must follow another locale (a preview, an admin view of a customer)",
    "Overriding the week start or hour cycle when the user picked one in their settings",
  ],
  avoid: [
    "Translating UI strings: it only drives Intl formatting (numbers, dates, relative times). Components with built-in words take a labels prop instead: a partial object merged over the English defaults, with functions for plurals and interpolation. Fill it from your i18n library.",
  ],
  parts: [{ name: "LocaleProvider", slot: "locale-provider", description: "Context only: renders its children and no element of its own. Set lang and dir on your own wrapper." }],
  variants: [],
  props: [
    { name: "locale", type: "string", default: "\"en-US\"", description: "BCP 47 tag. Drives digits, separators, date order, month and weekday names." },
    { name: "currency", type: "string", default: "region's currency", description: "ISO 4217 code used by CurrencyInput, PriceRange and NumberFormat. en-US → USD, es-ES / de-DE / fr-FR → EUR, ja-JP → JPY, ar-EG → EGP. Lower case is upper-cased; a code Intl can't format (\"EURO\", \"EU\") falls back to the region's currency with a console warning instead of throwing in the first Price." },
    { name: "timeZone", type: "string", default: "the device's zone", description: "IANA zone for calendars, DateTimePicker and formatted dates. A zone Intl can't read falls back to the device's, with a console warning." },
    { name: "weekStartsOn", type: "0–6", default: "from the locale", description: "First day of the week (0 = Sunday). Default from Intl.Locale weekInfo, with a CLDR fallback table: Sunday in en-US and ja-JP, Monday in es-ES, de-DE and fr-FR, Saturday in ar-EG." },
    { name: "firstWeekContainsDate", type: "1 | 4", default: "from the locale", description: "Week numbering: 4 is ISO 8601 (Europe), 1 is the US scheme where week 1 holds 1 January." },
    { name: "hourCycle", type: "\"h12\" | \"h23\" | \"h11\" | \"h24\"", default: "from the locale", description: "12 or 24-hour clock. Default from Intl: en-US h12, es-ES / de-DE / fr-FR / ja-JP h23, ar-EG h12." },
    { name: "useLocale(override?)", type: "() => LocaleContextValue", description: "Reads { locale, currency, timeZone, weekStartsOn, weekend, firstWeekContainsDate, hourCycle, dir }. A component's own locale prop wins over the provider." },
    { name: "format helpers", type: "functions", description: "Pure functions from lib/format, safe to call in a Server Component when imported from \"@kairos-ds/ui\" or \"@kairos-ds/ui/lib/format\" (the \"@kairos-ds/ui/locale-provider\" subpath is a client module): formatNumber, formatCurrency (minor units, accounting, compact), formatPercent, formatCompact, formatUnit, formatDate, formatTime, formatDateTime, formatRelativeTime, formatDateRange, formatList, formatTimeZone, parseNumberInput, getWeekInfo, getHourCycle, getWeekNumber, getDateFieldOrder, getMonthNames, getWeekdayNames, getDefaultCurrency, getCurrencyDigits." },
  ],
  states: [],
  tokens: [],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: [
      "Set lang and dir on the element that wraps the provider (dir comes from useLocale().dir: rtl for Arabic, Hebrew, Persian, Urdu). Screen readers pick their voice from lang.",
      "Without a provider, components fall back to en-US, USD and the device's time zone, so server and client render the same text.",
    ],
  },
  registryDependencies: [],
  dependencies: [],
  example: `<div lang={locale} dir={dir}>\n  <LocaleProvider locale="es-ES" timeZone="Europe/Madrid">\n    <App />\n  </LocaleProvider>\n</div>`,
});
