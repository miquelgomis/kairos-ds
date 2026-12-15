/**
 * Kairos's colour system: three tiers.
 *
 *   1. Primitives — OKLCH palettes generated from a seed (`--kairos-kairos-500`).
 *      Never used directly in components.
 *   2. Semantic — role-based aliases that switch per theme (`--primary`).
 *      Names are a superset of shadcn/ui's, so code written for shadcn
 *      (and agents trained on it) works unchanged.
 *   3. Component — per-component aliases, declared in each component's meta file.
 */
import { apcaContrast, contrastRatio, createScale, type ChromaCurve, type Oklch, type Scale, type Step } from "./color.ts";

/* -------------------------------------------------------------------------- */
/* Seed and palettes                                                           */
/* -------------------------------------------------------------------------- */

export interface PaletteSeed {
  hue: number;
  chroma: number;
  /** Defaults to "flat" for neutral and "peak" for every other palette. */
  curve?: ChromaCurve;
}

/**
 * The default look is "Pine & Pink" (see docs/DESIGN-LANGUAGE.md). The palette
 * keys keep their historical names so existing overrides keep working:
 *   kairos  = the pink: every human action (primary buttons, focus, selection, decisions)
 *   chronos = the pine-green AI role: the agent's own work, deliberately recessive
 *   neutral = pine-tinted paper (light) and pine night (dark)
 *   sun     = the yellow of the parts drawings, highlights and the kits family
 */
export interface ColorSeed {
  /** Pink: the human's action (primary, focus, selection, decisions). */
  kairos: PaletteSeed;
  /** Pine green: the agent's own work (thinking, streaming, tool calls). */
  chronos: PaletteSeed;
  /** Pine-tinted neutrals for surfaces, borders and text. */
  neutral: PaletteSeed;
  danger: PaletteSeed;
  success: PaletteSeed;
  warning: PaletteSeed;
  info: PaletteSeed;
  /** Sun yellow: illustration, highlight marks, the kits family shape. Never text. */
  sun: PaletteSeed;
}

export const defaultColorSeed: ColorSeed = {
  kairos: { hue: 354, chroma: 0.2 },
  chronos: { hue: 165, chroma: 0.1 },
  neutral: { hue: 166, chroma: 0.056, curve: "tinted" },
  danger: { hue: 28, chroma: 0.19 },
  success: { hue: 148, chroma: 0.13 },
  warning: { hue: 85, chroma: 0.15 },
  info: { hue: 258, chroma: 0.12 },
  sun: { hue: 92, chroma: 0.16, curve: "flat" },
};

export const paletteNames = ["kairos", "chronos", "neutral", "danger", "success", "warning", "info", "sun"] as const;
export type PaletteName = (typeof paletteNames)[number];
export type Palettes = Record<PaletteName, Scale>;

const curves: readonly string[] = ["peak", "flat", "tinted"];

/**
 * Throws a TypeError naming the first problem in a (partial) seed: an unknown palette,
 * a hue or chroma that isn't a finite number (chroma 0–0.4), or an unknown curve.
 * Each palette you pass replaces Kairos's whole seed for it, so hue and chroma are both required.
 */
export function validateColorSeed(seed: unknown): asserts seed is Partial<ColorSeed> {
  if (seed === undefined) return;
  if (!seed || typeof seed !== "object" || Array.isArray(seed)) throw new TypeError("seed must be an object of palette seeds.");
  for (const [name, value] of Object.entries(seed)) {
    if (!(paletteNames as readonly string[]).includes(name)) {
      throw new TypeError(`Unknown palette "${name}" in seed. Palettes: ${paletteNames.join(", ")}.`);
    }
    const v = value as Partial<PaletteSeed> | null;
    if (!v || typeof v !== "object") throw new TypeError(`seed.${name} must be { hue, chroma, curve? }.`);
    if (typeof v.hue !== "number" || !Number.isFinite(v.hue)) throw new TypeError(`seed.${name}.hue must be a finite number (degrees).`);
    if (typeof v.chroma !== "number" || !Number.isFinite(v.chroma) || v.chroma < 0 || v.chroma > 0.4) {
      throw new TypeError(`seed.${name}.chroma must be a number from 0 to 0.4.`);
    }
    if (v.curve !== undefined && !curves.includes(v.curve)) throw new TypeError(`seed.${name}.curve must be one of ${curves.join(", ")}.`);
  }
}

/** Throws a TypeError unless the base radius is a finite number of rem, 0 or more. */
export function validateRadius(radius: unknown): asserts radius is number | undefined {
  if (radius === undefined) return;
  if (typeof radius !== "number" || !Number.isFinite(radius) || radius < 0) throw new TypeError("radius must be a finite number of rem, 0 or more.");
}

export function createPalettes(seed: ColorSeed = defaultColorSeed): Palettes {
  return Object.fromEntries(
    paletteNames.map((name) => [
      name,
      createScale((seed[name] ?? defaultColorSeed[name]).hue, (seed[name] ?? defaultColorSeed[name]).chroma, (seed[name] ?? defaultColorSeed[name]).curve ?? (name === "neutral" ? "flat" : "peak")),
    ]),
  ) as Palettes;
}

/* -------------------------------------------------------------------------- */
/* Semantic tokens                                                             */
/* -------------------------------------------------------------------------- */

/** A reference to a primitive: "neutral.950", or an absolute colour. */
export type ColorRef = `${PaletteName}.${Step}` | "white" | "black";

export const semanticGroups = {
  base: ["background", "foreground", "card", "card-foreground", "popover", "popover-foreground"],
  action: [
    "primary", "primary-foreground", "primary-hover", "secondary", "secondary-foreground",
    "accent", "accent-foreground", "muted", "muted-foreground",
  ],
  status: [
    "destructive", "destructive-foreground", "success", "success-foreground",
    "warning", "warning-foreground", "info", "info-foreground",
  ],
  moment: ["moment-muted", "moment-border"],
  brand: ["highlight", "highlight-foreground", "sun", "sun-foreground", "ink", "ink-foreground"],
  ai: ["ai", "ai-foreground", "ai-muted", "ai-border"],
  control: ["border", "input", "ring"],
  surface: ["raised", "rule"],
  chart: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
  sidebar: [
    "sidebar", "sidebar-foreground", "sidebar-primary", "sidebar-primary-foreground",
    "sidebar-accent", "sidebar-accent-foreground", "sidebar-border", "sidebar-ring",
  ],
} as const;

export type SemanticGroup = keyof typeof semanticGroups;
export type SemanticName = (typeof semanticGroups)[SemanticGroup][number];
export const semanticNames = Object.values(semanticGroups).flat() as SemanticName[];

export type SemanticMap = Record<SemanticName, ColorRef>;
export type ThemeName = "dark" | "light";

/** What each token is for. Shipped to docs, the agent manifest and Figma variable descriptions. */
export const semanticDescriptions: Record<SemanticName, string> = {
  background: "Page canvas.",
  foreground: "Default text and icons on background.",
  card: "Raised containers: cards, panels, inputs.",
  "card-foreground": "Text on card.",
  popover: "Floating layers: menus, popovers, tooltips, dialogs.",
  "popover-foreground": "Text on popover.",
  primary: "Pink: the human's action. The single main action in a view, decisions, selection. Raspberry in light (holds 3:1 on paper), bubblegum in dark.",
  "primary-foreground": "Text and icons on primary.",
  "primary-hover": "Primary under the pointer: a step further from primary-foreground, so the label keeps its contrast (a translucent primary would lose it).",
  secondary: "Low-emphasis actions.",
  "secondary-foreground": "Text on secondary.",
  accent: "Hover and selected backgrounds for ghost items, menu rows and list items (shadcn semantics).",
  "accent-foreground": "Text on accent.",
  muted: "Subtle fills: skeletons, code, disabled areas.",
  "muted-foreground": "Secondary text, placeholders and captions.",
  destructive: "Irreversible or dangerous actions and errors. Also usable as text on background.",
  "destructive-foreground": "Text on destructive.",
  success: "Completed and confirmed states. Also usable as text on background.",
  "success-foreground": "Text on success.",
  warning: "Caution states: fills (with warning-foreground) and icons or dots (3:1 on background). Never text on background.",
  "warning-foreground": "Text on warning.",
  info: "Neutral notices and tips. Also usable as text on background.",
  "info-foreground": "Text on info.",
  ai: "Pine green: the agent's own work (thinking, streaming, tool calls). Deliberately recessive. Usable as text on background.",
  "moment-muted": "Surface of a moment that needs a human: approvals, decisions, confirmations.",
  "moment-border": "Outline of a moment that needs a human.",
  "ai-foreground": "Text on ai.",
  "ai-muted": "Subtle fill behind AI-generated content and agent panels.",
  "ai-border": "Outline of AI-generated content and agent panels.",
  highlight: "Bubblegum pink fill, always with highlight-foreground text: selected chips, marks, the active nav item, copy buttons. Never text on background.",
  "highlight-foreground": "Pine ink on highlight.",
  sun: "Sun yellow fill: drawings, the kits family shape, a rare highlight. Never text, never an action.",
  "sun-foreground": "Pine ink on sun.",
  ink: "Deep pine slab: code blocks, terminal, inverted panels, the footer. The same in both themes.",
  "ink-foreground": "Text on ink.",
  border: "Decorative dividers and container outlines. Not for form controls.",
  input: "Form control outlines. Meets 3:1 non-text contrast.",
  ring: "Focus indicator. Always drawn as an outline with an offset gap.",
  raised: "One step of tone away from card (lighter in dark, darker in light): hovered rows, wells, active tracks. Elevation is tone first, shadow second.",
  rule: "Strong hairline: tick marks, rulers, timelines and the rails that carry time. Decorative; never the only carrier of meaning.",
  "chart-1": "Data series 1.",
  "chart-2": "Data series 2.",
  "chart-3": "Data series 3.",
  "chart-4": "Data series 4.",
  "chart-5": "Data series 5.",
  sidebar: "Sidebar background.",
  "sidebar-foreground": "Sidebar text.",
  "sidebar-primary": "Active sidebar item.",
  "sidebar-primary-foreground": "Text on the active sidebar item.",
  "sidebar-accent": "Hovered sidebar item.",
  "sidebar-accent-foreground": "Text on a hovered sidebar item.",
  "sidebar-border": "Sidebar dividers.",
  "sidebar-ring": "Focus ring inside the sidebar.",
};

export const darkTheme: SemanticMap = {
  background: "neutral.950", // pine night
  foreground: "neutral.100",
  card: "neutral.900",
  "card-foreground": "neutral.100",
  popover: "neutral.900",
  "popover-foreground": "neutral.100",
  primary: "kairos.400", // bubblegum
  "primary-foreground": "neutral.950",
  "primary-hover": "kairos.300",
  secondary: "neutral.800",
  "secondary-foreground": "neutral.100",
  accent: "neutral.800",
  "accent-foreground": "neutral.100",
  muted: "neutral.900",
  "muted-foreground": "neutral.400",
  destructive: "danger.400",
  "destructive-foreground": "danger.975",
  success: "success.400",
  "success-foreground": "success.975",
  warning: "warning.400",
  "warning-foreground": "warning.975",
  info: "info.400",
  "info-foreground": "info.975",
  "moment-muted": "kairos.950",
  "moment-border": "kairos.400",
  ai: "chronos.300",
  "ai-foreground": "chronos.975",
  "ai-muted": "chronos.950",
  "ai-border": "chronos.800",
  highlight: "kairos.400",
  "highlight-foreground": "neutral.950",
  sun: "sun.300",
  "sun-foreground": "neutral.950",
  ink: "neutral.900",
  "ink-foreground": "neutral.100",
  border: "neutral.800",
  input: "neutral.500",
  ring: "kairos.400",
  raised: "neutral.800",
  rule: "neutral.700",
  "chart-1": "kairos.400",
  "chart-2": "chronos.300",
  "chart-3": "sun.300",
  "chart-4": "info.400",
  "chart-5": "success.400",
  sidebar: "neutral.950",
  "sidebar-foreground": "neutral.100",
  "sidebar-primary": "kairos.400",
  "sidebar-primary-foreground": "neutral.950",
  "sidebar-accent": "neutral.800",
  "sidebar-accent-foreground": "neutral.100",
  "sidebar-border": "neutral.800",
  "sidebar-ring": "kairos.400",
};

export const lightTheme: SemanticMap = {
  background: "neutral.50", // pine paper
  foreground: "neutral.900", // pine ink
  card: "neutral.25",
  "card-foreground": "neutral.900",
  popover: "neutral.25",
  "popover-foreground": "neutral.900",
  primary: "kairos.600", // raspberry: holds 3:1 on paper and carries white text
  "primary-foreground": "white",
  "primary-hover": "kairos.700",
  secondary: "neutral.150",
  "secondary-foreground": "neutral.900",
  accent: "neutral.150",
  "accent-foreground": "neutral.900",
  muted: "neutral.150",
  "muted-foreground": "neutral.700",
  destructive: "danger.600",
  "destructive-foreground": "white",
  success: "success.700",
  "success-foreground": "white",
  warning: "warning.500", // 3:1 on paper as an icon or dot; warning-foreground still reads on it
  "warning-foreground": "warning.975",
  info: "info.600",
  "info-foreground": "white",
  "moment-muted": "kairos.50",
  "moment-border": "kairos.600",
  ai: "chronos.700",
  "ai-foreground": "white",
  "ai-muted": "chronos.50",
  "ai-border": "chronos.200",
  highlight: "kairos.400",
  "highlight-foreground": "neutral.950",
  sun: "sun.300",
  "sun-foreground": "neutral.950",
  ink: "neutral.900",
  "ink-foreground": "neutral.50",
  border: "neutral.200",
  input: "neutral.600",
  ring: "kairos.600",
  raised: "neutral.100",
  rule: "neutral.300",
  "chart-1": "kairos.500",
  "chart-2": "chronos.600",
  "chart-3": "sun.500", // 3:1 on paper, like the other series
  "chart-4": "info.500",
  "chart-5": "success.500",
  sidebar: "neutral.50",
  "sidebar-foreground": "neutral.900",
  "sidebar-primary": "kairos.600", // as primary in light
  "sidebar-primary-foreground": "white",
  "sidebar-accent": "neutral.150",
  "sidebar-accent-foreground": "neutral.900",
  "sidebar-border": "neutral.200",
  "sidebar-ring": "kairos.600",
};

export const themes: Record<ThemeName, SemanticMap> = { dark: darkTheme, light: lightTheme };

export function resolveRef(ref: ColorRef, palettes: Palettes): Oklch {
  if (ref === "white") return { l: 1, c: 0, h: 0 };
  if (ref === "black") return { l: 0, c: 0, h: 0 };
  const [palette, step] = ref.split(".") as [PaletteName, string];
  return palettes[palette][Number(step) as Step];
}

/* -------------------------------------------------------------------------- */
/* Contrast policy                                                             */
/* -------------------------------------------------------------------------- */

export type ContrastKind = "text" | "non-text";

export interface ContrastRule {
  fg: SemanticName;
  bg: SemanticName;
  kind: ContrastKind;
}

const text = (fg: SemanticName, bg: SemanticName): ContrastRule => ({ fg, bg, kind: "text" });
const ui = (fg: SemanticName, bg: SemanticName): ContrastRule => ({ fg, bg, kind: "non-text" });

/** Every pair Kairos promises is accessible. Text: WCAG 1.4.3 (4.5:1). Non-text: WCAG 1.4.11 / 2.4.13 (3:1). */
export const contrastRules: readonly ContrastRule[] = [
  text("foreground", "background"),
  text("card-foreground", "card"),
  text("popover-foreground", "popover"),
  text("primary-foreground", "primary"),
  text("primary-foreground", "primary-hover"),
  text("secondary-foreground", "secondary"),
  text("accent-foreground", "accent"),
  text("muted-foreground", "muted"),
  text("muted-foreground", "background"),
  text("muted-foreground", "card"),
  text("destructive-foreground", "destructive"),
  text("success-foreground", "success"),
  text("warning-foreground", "warning"),
  text("info-foreground", "info"),
  text("ai-foreground", "ai"),
  text("destructive", "background"),
  text("success", "background"),
  text("info", "background"),
  text("ai", "background"),
  text("ai", "ai-muted"),
  text("foreground", "ai-muted"),
  text("foreground", "moment-muted"),
  ui("moment-border", "moment-muted"),
  text("highlight-foreground", "highlight"),
  text("sun-foreground", "sun"),
  text("ink-foreground", "ink"),
  text("sidebar-foreground", "sidebar"),
  text("sidebar-primary-foreground", "sidebar-primary"),
  text("sidebar-accent-foreground", "sidebar-accent"),
  ui("input", "background"),
  ui("input", "card"),
  ui("ring", "background"),
  ui("ring", "card"),
  ui("ring", "popover"),
  ui("sidebar-ring", "sidebar"),
  ui("primary", "background"),
  // Marks that carry meaning beside text: status icons and dots, chart series.
  ui("warning", "background"),
  ui("warning", "card"),
  ...(["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const).flatMap((c) => [ui(c, "background"), ui(c, "card")]),
];

export interface ContrastResult extends ContrastRule {
  theme: ThemeName;
  /** WCAG 2 ratio: the normative gate. */
  ratio: number;
  required: number;
  /** APCA Lc, advisory. */
  apca: number;
  pass: boolean;
}

export function checkContrast(palettes: Palettes): ContrastResult[] {
  const results: ContrastResult[] = [];
  for (const theme of ["dark", "light"] as const) {
    const map = themes[theme];
    for (const rule of contrastRules) {
      const fg = resolveRef(map[rule.fg], palettes);
      const bg = resolveRef(map[rule.bg], palettes);
      const ratio = +contrastRatio(fg, bg).toFixed(2);
      const required = rule.kind === "text" ? 4.5 : 3;
      results.push({ ...rule, theme, ratio, required, apca: +apcaContrast(fg, bg).toFixed(1), pass: ratio >= required });
    }
  }
  return results;
}

export class ContrastError extends Error {
  readonly failures: ContrastResult[];
  constructor(failures: ContrastResult[]) {
    super(
      `Kairos theme fails WCAG contrast:\n${failures
        .map((f) => `  [${f.theme}] ${f.fg} on ${f.bg}: ${f.ratio}:1 (needs ${f.required}:1)`)
        .join("\n")}`,
    );
    this.name = "ContrastError";
    this.failures = failures;
  }
}
