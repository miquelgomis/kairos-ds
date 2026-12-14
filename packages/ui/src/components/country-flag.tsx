"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  COUNTRY_CODES,
  COUNTRY_REGIONS,
  foldSearchText,
  getCountryName,
  getCountryRegion,
  resolveCountryCodes,
  sortCountriesByName,
  type CountryPreset,
  type CountryRegion,
} from "../lib/countries.ts";
import { getFlagDrawing, type FlagNode } from "../lib/flags.ts";
import { formatList } from "../lib/format.ts";
import type { ComboboxOption } from "./combobox.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export type FlagSize = "xs" | "sm" | "md" | "lg" | "xl";

/** Width of a 4:3 flag in px; a 1:1 flag uses the same number for both sides. */
const SIZE_PX: Record<FlagSize, number> = { xs: 12, sm: 16, md: 20, lg: 24, xl: 32 };

function renderNode(node: FlagNode, key: number): React.ReactNode {
  if (node.tag === "svg") return React.createElement("svg", { key, ...node.attrs }, node.children.map(renderNode));
  const { "stroke-width": strokeWidth, "stroke-linejoin": strokeLinejoin, transform, ...rest } = node.attrs;
  return React.createElement(node.tag, {
    key,
    ...rest,
    ...(strokeWidth !== undefined ? { strokeWidth } : null),
    ...(strokeLinejoin !== undefined ? { strokeLinejoin } : null),
    ...(transform ? { transform } : null),
  });
}

export interface CountryFlagProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** ISO 3166-1 alpha-2 code ("DE"), "XK" or "EU". Case-insensitive. */
  code: string;
  /** Aspect ratio. Default "4:3". */
  ratio?: "4:3" | "1:1";
  /** A named size or a width in px. Default "sm" (16px wide). */
  size?: FlagSize | number;
  /** "circle" rounds a 1:1 flag into a disc (avatars, map pins). Default "rect". */
  shape?: "rect" | "circle";
  /** Accessible name. Default: the localized country name from Intl.DisplayNames. */
  label?: string;
  /** Hide from assistive tech when text next to it already names the country. */
  decorative?: boolean;
  /** BCP 47 locale for the name. Default: the nearest LocaleProvider. */
  locale?: string;
}

/**
 * A country flag drawn as inline SVG from bundled, hand-authored geometry.
 * Never an emoji (Windows shows letters instead), never a network request.
 */
export function CountryFlag({
  code,
  ratio = "4:3",
  size = "sm",
  shape = "rect",
  label,
  decorative = false,
  locale: localeProp,
  className,
  style,
  ...props
}: CountryFlagProps) {
  const { locale } = useLocale(localeProp);
  const upper = code.toUpperCase();
  const drawing = getFlagDrawing(upper);
  const width = typeof size === "number" ? size : SIZE_PX[size];
  const height = ratio === "1:1" ? width : Math.round((width * 3) / 4);
  const name = label ?? getCountryName(upper, locale);
  const viewBox = ratio === "1:1" ? (drawing?.hoist ? "0 0 18 18" : "3 0 18 18") : "0 0 24 18";
  return (
    <span
      data-slot="country-flag"
      data-code={upper}
      data-ratio={ratio}
      data-missing={drawing ? undefined : ""}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : name}
      className={cn(
        "relative inline-block shrink-0 overflow-hidden align-middle",
        shape === "circle" && ratio === "1:1" ? "rounded-full" : width >= 24 ? "rounded-xs" : "rounded-[2px]",
        // a hairline inside the edge so white and pale flags keep their shape on any surface
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-foreground/15 after:ring-inset after:content-['']",
        !drawing && "bg-foreground/15",
        className,
      )}
      style={{ width, height, ...style }}
      {...props}
    >
      {drawing ? (
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid slice"
          width={width}
          height={height}
          className="block size-full"
        >
          {drawing.nodes.map(renderNode)}
        </svg>
      ) : null}
    </span>
  );
}

export interface CountryLabelProps extends React.ComponentProps<"span"> {
  code: string;
  /** BCP 47 locale for the name. Default: the nearest LocaleProvider. */
  locale?: string;
  /** Show the ISO code after the name ("Germany DE"). */
  showCode?: boolean;
  /** Show only the code, with the full name for assistive tech. For dense rows. */
  codeOnly?: boolean;
  flagSize?: CountryFlagProps["size"];
  flagRatio?: CountryFlagProps["ratio"];
}

/** A flag and the localized country name, aligned as one unit. */
export function CountryLabel({ code, locale: localeProp, showCode = false, codeOnly = false, flagSize = "sm", flagRatio, className, children, ...props }: CountryLabelProps) {
  const { locale } = useLocale(localeProp);
  const upper = code.toUpperCase();
  const name = getCountryName(upper, locale);
  return (
    <span data-slot="country-label" data-code={upper} className={cn("inline-flex min-w-0 items-center gap-1.5", className)} {...props}>
      <CountryFlag code={upper} size={flagSize} ratio={flagRatio} decorative />
      {codeOnly ? (
        <>
          <span aria-hidden="true" className="font-mono text-code tabular-nums">{upper}</span>
          <span className="sr-only">{name}</span>
        </>
      ) : (
        <span data-slot="country-label-name" className="truncate">{children ?? name}</span>
      )}
      {showCode && !codeOnly ? <span className="font-mono text-caption text-muted-foreground">{upper}</span> : null}
    </span>
  );
}

export interface FlagGroupProps extends Omit<React.ComponentProps<"div">, "children"> {
  codes: readonly string[];
  /** Most countries shown before the "+N" button. Default 3. */
  max?: number;
  /** Lead-in text, e.g. "Hosted in". Also titles the full list. */
  label?: React.ReactNode;
  /** How each country shows: flag and code (default), flag only, or flag and name. */
  display?: "code" | "flag" | "name";
  /** BCP 47 locale. Default: the nearest LocaleProvider. */
  locale?: string;
  flagSize?: CountryFlagProps["size"];
}

/**
 * A short run of countries ("Hosted in DE, FI, +2"). The overflow is a
 * button that opens the full, localized list; screen readers hear every
 * name, not the codes.
 */
export function FlagGroup({ codes, max = 3, label, display = "code", locale: localeProp, flagSize = "sm", className, ...props }: FlagGroupProps) {
  const { locale } = useLocale(localeProp);
  const list = [...new Set(codes.map((c) => c.toUpperCase()))];
  const visible = list.length > max + 1 ? list.slice(0, max) : list;
  const hidden = list.slice(visible.length);
  const names = list.map((c) => getCountryName(c, locale));
  const labelText = typeof label === "string" ? label : "Countries";
  return (
    <div data-slot="flag-group" data-count={list.length} className={cn("inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-body-sm", className)} {...props}>
      {label ? <span data-slot="flag-group-label" className="text-muted-foreground">{label}</span> : null}
      <ul data-slot="flag-group-list" aria-label={labelText} className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
        {visible.map((code, i) => (
          <li key={code} data-slot="flag-group-item" className="inline-flex items-center gap-1">
            {display === "flag" ? (
              <CountryFlag code={code} size={flagSize} label={names[i]} />
            ) : (
              <CountryLabel code={code} codeOnly={display === "code"} flagSize={flagSize} locale={locale} />
            )}
          </li>
        ))}
        {hidden.length > 0 ? (
          <li data-slot="flag-group-item" className="inline-flex">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-slot="flag-group-more"
                  aria-label={`${hidden.length} more: ${formatList(hidden.map((c) => getCountryName(c, locale)), locale)}`}
                  className="inline-flex h-6 items-center rounded-full border border-border px-2 text-caption font-semibold tabular-nums pressable focus-ring hover:border-foreground pointer-coarse:h-8"
                >
                  +{hidden.length}
                </button>
              </PopoverTrigger>
              <PopoverContent data-slot="flag-group-popover" align="start" className="w-64 p-3">
                <p className="pb-2 text-caption font-semibold text-muted-foreground">
                  {label ?? "Countries"} · {list.length}
                </p>
                <ul className="grid max-h-64 gap-1.5 overflow-y-auto overscroll-contain text-body-sm">
                  {list.map((code) => (
                    <li key={code}>
                      <CountryLabel code={code} locale={locale} />
                    </li>
                  ))}
                </ul>
              </PopoverContent>
            </Popover>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

export interface CountryOptionsConfig {
  /** Codes, continents ("asia", "americas"…) and/or presets ("EU", "EEA", "EEA+CH+UK"). Default: every country. */
  allow?: readonly (CountryPreset | CountryRegion | (string & {}))[];
  /** Codes to leave out. */
  exclude?: readonly string[];
  /** Group under continent headings. Default false (one alphabetical list). */
  groupByRegion?: boolean;
  /** Override region headings, e.g. for a translated UI. */
  regionLabels?: Partial<Record<CountryRegion, string>>;
  /** Codes listed first under their own heading ("Suggested"). */
  priority?: readonly string[];
  priorityLabel?: string;
  /** BCP 47 locale for names and sorting. */
  locale?: string;
  flagRatio?: CountryFlagProps["ratio"];
}

/**
 * Options for Combobox (single or multiple) to make a country picker: flags,
 * localized names sorted by the locale's collation, and search by the
 * localized name, the English name, the ISO code and accent-free spellings.
 */
export function getCountryOptions({
  allow,
  exclude = [],
  groupByRegion = false,
  regionLabels,
  priority = [],
  priorityLabel = "Suggested",
  locale = "en",
  flagRatio = "4:3",
}: CountryOptionsConfig = {}): ComboboxOption[] {
  const skip = new Set(exclude.map((c) => c.toUpperCase()));
  const pool = (allow ? resolveCountryCodes(allow) : [...COUNTRY_CODES]).filter((c) => !skip.has(c));
  const first = priority.map((c) => c.toUpperCase()).filter((c) => pool.includes(c));
  const rest = sortCountriesByName(pool.filter((c) => !first.includes(c)), locale);
  const regionOrder = new Map(COUNTRY_REGIONS.map((r, i) => [r.id, i]));
  const ordered = groupByRegion
    ? [...rest].sort((a, b) => (regionOrder.get(getCountryRegion(a)!) ?? 9) - (regionOrder.get(getCountryRegion(b)!) ?? 9))
    : rest;
  const option = (code: string, group?: string): ComboboxOption => {
    const name = getCountryName(code, locale);
    const english = getCountryName(code, "en");
    return {
      value: code,
      label: name,
      group,
      icon: <CountryFlag code={code} ratio={flagRatio} decorative />,
      keywords: [...new Set([english, code, foldSearchText(name), foldSearchText(english)])],
    };
  };
  const regionLabel = (code: string) => {
    const region = getCountryRegion(code);
    if (!region) return undefined;
    return regionLabels?.[region] ?? COUNTRY_REGIONS.find((r) => r.id === region)?.label;
  };
  return [
    ...first.map((c) => option(c, priorityLabel)),
    ...ordered.map((c) => option(c, groupByRegion ? regionLabel(c) : first.length ? "All countries" : undefined)),
  ];
}

/** getCountryOptions with the locale from LocaleProvider, memoised. */
export function useCountryOptions(config: CountryOptionsConfig = {}): ComboboxOption[] {
  const { locale } = useLocale(config.locale);
  const key = JSON.stringify({ ...config, locale });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return React.useMemo(() => getCountryOptions({ ...config, locale }), [key]);
}

export { COUNTRY_CODES, COUNTRY_PRESETS, getCountryName, resolveCountryCodes, type CountryPreset } from "../lib/countries.ts";
