"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  COUNTRY_CODES,
  COUNTRY_REGIONS,
  countryCollator,
  foldSearchText,
  getCountryName,
  getCountryRegion,
  resolveCountryCodes,
  type CountryPreset,
  type CountryRegion,
  hasCountryName,
  toCountryCode,
} from "../lib/countries.ts";
import { drawFlag, FLAG_GRID, getFlagDrawing, type FlagDrawing, type FlagNode } from "../lib/flags.ts";
import { formatList, formatNumber } from "../lib/format.ts";
import type { ComboboxOption } from "./combobox.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export type FlagSize = "xs" | "sm" | "md" | "lg" | "xl" | "em";
export type FlagRatio = "4:3" | "1:1" | "3:2" | "2:1";
export type FlagShape = "rect" | "rounded" | "pill" | "circle";

const RATIO: Record<FlagRatio, number> = { "4:3": 4 / 3, "1:1": 1, "3:2": 3 / 2, "2:1": 2 };

/** Height in px for each named size; widths follow the ratio (4:3 sm = 16 x 12). A 1:1 flag is as wide as the 4:3 one. */
const HEIGHT_PX: Record<Exclude<FlagSize, "em">, number> = { xs: 9, sm: 12, md: 15, lg: 18, xl: 24 };

/**
 * Artwork for a custom flag:
 * - `{ draw }`: the Kairos flag instruction set on a 24 x 18 grid (see lib/flags.ts);
 * - `{ svg }`: SVG markup, shown through an image so its styles and scripts stay isolated;
 * - `{ src }`: an image URL (SVG, PNG, WebP);
 * - a React element, e.g. an inline <svg> component. It gets `size-full`.
 */
export type FlagArtwork = { draw: string } | { svg: string } | { src: string } | React.ReactElement;

export interface FlagDefinition {
  /** Accessible name: one string, or names by BCP 47 locale ({ en: "Catalonia", ca: "Catalunya" }). */
  label?: string | Readonly<Record<string, string>>;
  artwork: FlagArtwork;
  /** Artwork drawn for a specific ratio, used as is instead of cropping. */
  ratios?: Partial<Record<FlagRatio, FlagArtwork>>;
  /** Width / height of the artwork. Default 4/3 for `draw`, 3/2 otherwise. */
  aspect?: number;
  /** What to keep when cropping: "center" (default), "hoist" (left edge), "top-hoist" (a canton), or focal points 0–1. */
  focus?: "center" | "hoist" | "top-hoist" | { x: number; y: number };
  /** Never crop this flag; letterbox it at other ratios. */
  contain?: boolean;
  /** Continent group in country pickers. */
  region?: CountryRegion;
}

export type FlagDefinitions = Readonly<Record<string, FlagDefinition>>;

const globalFlags = new Map<string, FlagDefinition>();

/**
 * Add flags app-wide: subdivisions ("ES-CT", "GB-SCT"), cities, organisations
 * or fictional places. Call it once at module load, before rendering, on the
 * server and the client alike. Returns a function that removes them again.
 */
export function registerFlags(definitions: FlagDefinitions): () => void {
  const keys = Object.keys(definitions).map((k) => k.toUpperCase());
  for (const [key, def] of Object.entries(definitions)) globalFlags.set(key.toUpperCase(), def);
  return () => {
    for (const key of keys) globalFlags.delete(key);
  };
}

const FlagContext = React.createContext<FlagDefinitions | null>(null);

/** Adds flags for one subtree. Nested providers merge; inner keys win. Registered flags apply too. */
export function FlagProvider({ flags, children }: { flags: FlagDefinitions; children?: React.ReactNode }) {
  const parent = React.useContext(FlagContext);
  const value = React.useMemo(() => {
    const merged: Record<string, FlagDefinition> = { ...parent };
    for (const [key, def] of Object.entries(flags)) merged[key.toUpperCase()] = def;
    return merged;
  }, [parent, flags]);
  return <FlagContext value={value}>{children}</FlagContext>;
}

/** Custom flags visible here: the nearest FlagProvider merged over registerFlags(). */
export function useFlagDefinitions(): FlagDefinitions {
  const context = React.useContext(FlagContext);
  return React.useMemo(() => ({ ...Object.fromEntries(globalFlags), ...context }), [context]);
}

function pickLabel(label: FlagDefinition["label"], locale: string): string | undefined {
  if (!label) return undefined;
  if (typeof label === "string") return label;
  const language = String(locale).split("-")[0]!;
  return label[locale] ?? label[language] ?? label.en ?? Object.values(label)[0];
}

/** The display name of a code: a custom flag's label in the locale, else the country name from Intl. */
export function getFlagName(code: string, locale = "en", definitions?: FlagDefinitions): string {
  const upper = toCountryCode(code);
  const def = definitions?.[upper] ?? globalFlags.get(upper);
  return pickLabel(def?.label, locale) ?? getCountryName(upper, locale);
}

function renderNode(node: FlagNode, key: number): React.ReactNode {
  if (node.tag === "g") return React.createElement("g", { key, transform: node.attrs.transform }, node.children.map(renderNode));
  const { "stroke-width": strokeWidth, "stroke-linejoin": strokeLinejoin, transform, ...rest } = node.attrs;
  return React.createElement(node.tag, {
    key,
    ...rest,
    ...(strokeWidth !== undefined ? { strokeWidth } : null),
    ...(strokeLinejoin !== undefined ? { strokeLinejoin } : null),
    ...(transform ? { transform } : null),
  });
}

function focusOf(focus: FlagDefinition["focus"]): { x: number; y: number } {
  if (!focus || focus === "center") return { x: 0.5, y: 0.5 };
  if (focus === "hoist") return { x: 0, y: 0.5 };
  if (focus === "top-hoist") return { x: 0, y: 0 };
  return focus;
}

/** Box of the artwork inside the frame, in % of the frame: cover crops around the focus, contain letterboxes. */
function artBox(artAspect: number, frameAspect: number, focus: { x: number; y: number }, fit: "cover" | "contain"): React.CSSProperties {
  const r = frameAspect / artAspect;
  if (Math.abs(r - 1) < 0.001) return { inset: 0 };
  if (fit === "cover") {
    return r > 1
      ? { left: 0, width: "100%", height: `${r * 100}%`, top: `${-(r - 1) * focus.y * 100}%` }
      : { top: 0, height: "100%", width: `${100 / r}%`, left: `${-(1 / r - 1) * focus.x * 100}%` };
  }
  return r > 1
    ? { top: 0, height: "100%", width: `${100 / r}%`, left: `${((1 - 1 / r) / 2) * 100}%` }
    : { left: 0, width: "100%", height: `${r * 100}%`, top: `${((1 - r) / 2) * 100}%` };
}

function DrawingSvg({ drawing, viewBox, aspect }: { drawing: FlagDrawing; viewBox?: string; aspect?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox={viewBox ?? `0 0 ${FLAG_GRID.width} ${FLAG_GRID.height}`} preserveAspectRatio={aspect ?? "xMidYMid meet"} className="block size-full">
      {drawing.nodes.map(renderNode)}
    </svg>
  );
}

/** Crop window of the 24 x 18 grid for a frame ratio, around the drawing's focus. */
function drawingViewBox(drawing: FlagDrawing, frameAspect: number): string {
  const { width: W, height: H } = FLAG_GRID;
  if (frameAspect >= W / H) {
    const h = W / frameAspect;
    return `0 ${round((H - h) * drawing.focusY)} ${W} ${round(h)}`;
  }
  const w = H * frameAspect;
  return `${round((W - w) * drawing.focusX)} 0 ${round(w)} ${H}`;
}
const round = (n: number) => Math.round(n * 1000) / 1000;

function Artwork({ artwork, box }: { artwork: FlagArtwork; box: React.CSSProperties }) {
  let content: React.ReactNode;
  if (React.isValidElement<{ className?: string }>(artwork)) {
    content = React.cloneElement(artwork, { className: cn("block size-full", artwork.props.className) });
  } else if ("draw" in artwork) {
    content = <DrawingSvg drawing={drawFlag(artwork.draw)} aspect="none" />;
  } else {
    const src = "svg" in artwork ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(artwork.svg)}` : (artwork as { src: string }).src;
    content = <img src={src} alt="" draggable={false} className="block size-full object-fill" />;
  }
  return (
    <span aria-hidden="true" className="absolute block" style={box}>
      {content}
    </span>
  );
}

export interface CountryFlagProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** ISO 3166-1 alpha-2 ("DE"), "XK", "EU", or any code added with FlagProvider / registerFlags ("ES-CT"). Case-insensitive. */
  code: string;
  /** Frame ratio. Default "4:3". Other ratios crop the drawing around its focus (see fit). */
  ratio?: FlagRatio;
  /** Named size (height: xs 9, sm 12, md 15, lg 18, xl 24 px; 1:1 is as wide as 4:3), "em" to follow the text, or a width in px. Default "sm". */
  size?: FlagSize | number;
  /** rect (default), rounded corners, pill (fully rounded ends) or circle (a disc at 1:1). */
  shape?: FlagShape;
  /** cover (default) crops to fill the frame; contain shows the whole flag on a neutral letterbox. */
  fit?: "cover" | "contain";
  /** Accessible name. Default: the custom flag's label or the localized country name. */
  label?: string;
  /** Hide from assistive tech when text next to it already names the place. */
  decorative?: boolean;
  /** BCP 47 locale for the name. Default: the nearest LocaleProvider. */
  locale?: string;
}

/**
 * A flag as inline SVG from bundled, hand-authored geometry, or a custom
 * flag from FlagProvider / registerFlags. Never an emoji (Windows shows
 * letters instead), never a network request for built-in flags.
 */
export function CountryFlag({
  code,
  ratio = "4:3",
  size = "sm",
  shape = "rect",
  fit = "cover",
  label,
  decorative = false,
  locale: localeProp,
  className,
  style,
  ...props
}: CountryFlagProps) {
  const { locale } = useLocale(localeProp);
  const definitions = useFlagDefinitions();
  // null/undefined/non-string codes (a missing field in API data) draw the unknown-region placeholder.
  const upper = toCountryCode(code);
  const custom = upper ? definitions[upper] : undefined;
  const builtIn = custom || !upper ? null : getFlagDrawing(upper);
  const frame = RATIO[ratio] ?? RATIO["4:3"];
  const name = label ?? getFlagName(upper, locale, definitions);

  // Frame size: named sizes share a height across ratios so mixed rows line up.
  let width: number | string;
  let height: number | string;
  if (size === "em") {
    height = ratio === "1:1" ? "1em" : "0.75em";
    width = ratio === "1:1" ? "1em" : `${round(0.75 * frame)}em`;
  } else if (typeof size === "number") {
    width = size;
    height = Math.round(size / frame);
  } else {
    height = ratio === "1:1" ? Math.round(HEIGHT_PX[size] * (4 / 3)) : HEIGHT_PX[size];
    width = Math.round(height * frame);
  }
  const numericHeight = typeof height === "number" ? height : 12;
  const radius =
    shape === "circle" || shape === "pill" ? "9999px" : shape === "rounded" ? `${Math.max(2, Math.round(numericHeight * 0.22))}px` : numericHeight >= 18 ? "0.3rem" : "2px";

  let content: React.ReactNode = null;
  let letterbox = false;
  if (custom) {
    const own = custom.ratios?.[ratio];
    const artwork = own ?? custom.artwork;
    const isDraw = !React.isValidElement(artwork) && "draw" in artwork;
    const artAspect = own ? frame : (custom.aspect ?? (isDraw ? 4 / 3 : 3 / 2));
    const contain = fit === "contain" || !!custom.contain;
    letterbox = contain && Math.abs(artAspect - frame) > 0.001;
    content = <Artwork artwork={artwork} box={artBox(artAspect, frame, focusOf(custom.focus), contain ? "contain" : "cover")} />;
  } else if (builtIn) {
    const contain = fit === "contain" || builtIn.contain;
    letterbox = contain && Math.abs(frame - 4 / 3) > 0.001;
    content = contain ? (
      <DrawingSvg drawing={builtIn} />
    ) : (
      <DrawingSvg drawing={builtIn} viewBox={drawingViewBox(builtIn, frame)} aspect="xMidYMid slice" />
    );
  }

  return (
    <span
      data-slot="country-flag"
      data-code={upper}
      data-ratio={ratio}
      data-shape={shape}
      data-custom={custom ? "" : undefined}
      data-missing={content ? undefined : ""}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : name}
      className={cn(
        "relative inline-block shrink-0 overflow-hidden align-middle",
        // a hairline inside the edge so white and pale flags keep their shape on any surface
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-foreground/15 after:ring-inset after:content-['']",
        (!content || letterbox) && "bg-foreground/15",
        className,
      )}
      style={{ width, height, borderRadius: radius, ...style }}
      {...props}
    >
      {content}
    </span>
  );
}

/**
 * A flag used as an icon inside a button, link, menu item, tab, tag or
 * input adornment: decorative by default (the text names the place) and
 * marked data-icon so icon hosts align it. Name it with `label` and
 * `decorative={false}` when it stands alone.
 */
export function FlagIcon({ decorative = true, ...props }: CountryFlagProps) {
  return <CountryFlag data-icon="" decorative={decorative} {...props} />;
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
  const definitions = useFlagDefinitions();
  const upper = toCountryCode(code);
  const name = getFlagName(upper, locale, definitions);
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
  /** Every string, for translation. Defaults in defaultFlagGroupLabels. */
  labels?: Partial<FlagGroupLabels>;
}

export interface FlagGroupLabels {
  /** Name of the list when `label` is not a string. */
  countries: string;
  /** Name of the "+N" button: count formatted in the locale, then the localized list of names. */
  more: (count: string, names: string) => string;
}

export const defaultFlagGroupLabels: FlagGroupLabels = {
  countries: "Countries",
  more: (count, names) => `${count} more: ${names}`,
};

/**
 * A short run of countries ("Hosted in DE, FI, +2"). The overflow is a
 * button that opens the full, localized list; screen readers hear every
 * name, not the codes.
 */
export function FlagGroup({ codes, max = 3, label, display = "code", locale: localeProp, flagSize = "sm", labels: labelsProp, className, ...props }: FlagGroupProps) {
  const labels = { ...defaultFlagGroupLabels, ...labelsProp };
  const { locale } = useLocale(localeProp);
  const definitions = useFlagDefinitions();
  const list = [...new Set((codes ?? []).map(toCountryCode).filter(Boolean))];
  const visible = list.length > max + 1 ? list.slice(0, max) : list;
  const hidden = list.slice(visible.length);
  const names = list.map((c) => getFlagName(c, locale, definitions));
  const labelText = typeof label === "string" ? label : labels.countries;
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
                  aria-label={labels.more(formatNumber(hidden.length, locale), formatList(hidden.map((c) => getFlagName(c, locale, definitions)), locale))}
                  className="inline-flex h-6 items-center rounded-full border border-border px-2 text-caption font-semibold tabular-nums pressable focus-ring hover:border-foreground pointer-coarse:h-8"
                >
                  +{formatNumber(hidden.length, locale)}
                </button>
              </PopoverTrigger>
              <PopoverContent data-slot="flag-group-popover" align="start" className="w-64 p-3">
                <p className="pb-2 text-caption font-semibold text-muted-foreground">
                  {label ?? labels.countries} · {formatNumber(list.length, locale)}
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
  /** Custom codes to add ("ES-CT", "GB-SCT"), drawn by FlagProvider or registerFlags. */
  extra?: readonly string[];
  /** Definitions used to name extra codes. useCountryOptions fills this from FlagProvider and registerFlags. */
  flags?: FlagDefinitions;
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
  extra = [],
  flags,
}: CountryOptionsConfig = {}): ComboboxOption[] {
  const skip = new Set(exclude.map(toCountryCode));
  const base = allow ? resolveCountryCodes(allow) : [...COUNTRY_CODES];
  // A code with no name and no flag definition ("XX") isn't offered: it would read as "Unknown region".
  // Codes the app asked for with extra are always kept.
  const known = base.filter((c) => Boolean(flags?.[c]) || globalFlags.has(c) || hasCountryName(c));
  const pool = [...new Set([...known, ...extra.map(toCountryCode).filter(Boolean)])].filter((c) => !skip.has(c));
  const first = priority.map(toCountryCode).filter((c) => pool.includes(c));
  const nameOf = (code: string, l = locale) => getFlagName(code, l, flags);
  const collator = countryCollator(locale);
  const rest = pool.filter((c) => !first.includes(c)).sort((a, b) => collator.compare(nameOf(a), nameOf(b)));
  const regionOf = (code: string) => getCountryRegion(code) ?? flags?.[code]?.region ?? globalFlags.get(code)?.region;
  const regionOrder = new Map(COUNTRY_REGIONS.map((r, i) => [r.id, i]));
  const ordered = groupByRegion
    ? [...rest].sort((a, b) => (regionOrder.get(regionOf(a)!) ?? 9) - (regionOrder.get(regionOf(b)!) ?? 9))
    : rest;
  const option = (code: string, group?: string): ComboboxOption => {
    const name = nameOf(code);
    const english = nameOf(code, "en");
    return {
      value: code,
      label: name,
      group,
      icon: <CountryFlag code={code} ratio={flagRatio} decorative />,
      keywords: [...new Set([english, code, foldSearchText(name), foldSearchText(english)])],
    };
  };
  const regionLabel = (code: string) => {
    const region = regionOf(code);
    if (!region) return "Other";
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
  const definitions = useFlagDefinitions();
  const { flags, ...rest } = config;
  // The rest of the config is plain data, often an inline object: keyed by its content.
  const key = JSON.stringify({ ...rest, locale });
  return React.useMemo(
    () => getCountryOptions({ ...(JSON.parse(key) as CountryOptionsConfig), flags: flags ?? definitions }),
    [key, flags, definitions],
  );
}

export { COUNTRY_CODES, COUNTRY_PRESETS, getCountryName, resolveCountryCodes, type CountryPreset } from "../lib/countries.ts";
