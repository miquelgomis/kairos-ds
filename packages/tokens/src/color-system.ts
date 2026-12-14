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

export interface ColorSeed {
  /** The kairos accent: the human's moment (decisions, primary actions, focus). Default: vermilion. */
  kairos: PaletteSeed;
  /** Chronos: the agent's continuous work (thinking, streaming, tool calls). Default: steel. */
  chronos: PaletteSeed;
  /** Ink and bone: warm neutrals for surfaces, rules and text. */
  neutral: PaletteSeed;
  danger: PaletteSeed;
  success: PaletteSeed;
  warning: PaletteSeed;
  info: PaletteSeed;
}

export const defaultColorSeed: ColorSeed = {
  kairos: { hue: 36, chroma: 0.2 },
  chronos: { hue: 235, chroma: 0.035 },
  neutral: { hue: 80, chroma: 0.009 },
  danger: { hue: 12, chroma: 0.2 },
  success: { hue: 150, chroma: 0.13 },
  warning: { hue: 85, chroma: 0.15 },
  info: { hue: 250, chroma: 0.1 },
};

export const paletteNames = ["kairos", "chronos", "neutral", "danger", "success", "warning", "info"] as const;
export type PaletteName = (typeof paletteNames)[number];
export type Palettes = Record<PaletteName, Scale>;

export function createPalettes(seed: ColorSeed = defaultColorSeed): Palettes {
  return Object.fromEntries(
    paletteNames.map((name) => [
      name,
      createScale(seed[name].hue, seed[name].chroma, seed[name].curve ?? (name === "neutral" ? "flat" : "peak")),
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
    "primary", "primary-foreground", "secondary", "secondary-foreground",
    "accent", "accent-foreground", "muted", "muted-foreground",
  ],
  status: [
    "destructive", "destructive-foreground", "success", "success-foreground",
    "warning", "warning-foreground", "info", "info-foreground",
  ],
  moment: ["moment-muted", "moment-border"],
  ai: ["ai", "ai-foreground", "ai-muted", "ai-border"],
  control: ["border", "input", "ring"],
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
  primary: "The kairos accent (vermilion): the human's moment. The single main action in a view, and decisions. Spend it sparingly.",
  "primary-foreground": "Text and icons on primary.",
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
  warning: "Caution states. FILL ONLY: never use as text or icon colour on background.",
  "warning-foreground": "Text on warning.",
  info: "Neutral notices and tips. Also usable as text on background.",
  "info-foreground": "Text on info.",
  ai: "Chronos: the agent's continuous work (thinking, streaming, tool calls). Deliberately recessive. Usable as text on background.",
  "moment-muted": "Surface of a moment that needs a human: approvals, decisions, confirmations.",
  "moment-border": "Outline of a moment that needs a human.",
  "ai-foreground": "Text on ai.",
  "ai-muted": "Subtle fill behind AI-generated content and agent panels.",
  "ai-border": "Outline of AI-generated content and agent panels.",
  border: "Decorative dividers and container outlines. Not for form controls.",
  input: "Form control outlines. Meets 3:1 non-text contrast.",
  ring: "Focus indicator. Always drawn as an outline with an offset gap.",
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
  background: "neutral.975",
  foreground: "neutral.150", // not pure white: reduces halation on dark backgrounds
  card: "neutral.950",
  "card-foreground": "neutral.150",
  popover: "neutral.950",
  "popover-foreground": "neutral.150",
  primary: "kairos.500",
  "primary-foreground": "neutral.975", // ink on vermilion, in both themes
  secondary: "neutral.900",
  "secondary-foreground": "neutral.100",
  accent: "neutral.900",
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
  "moment-muted": "neutral.950", // the moment stands out through its rule, label and action, not an alarming fill
  "moment-border": "kairos.500",
  ai: "chronos.300",
  "ai-foreground": "chronos.975",
  "ai-muted": "chronos.950",
  "ai-border": "chronos.800",
  border: "neutral.900",
  input: "neutral.600",
  ring: "kairos.500",
  "chart-1": "kairos.500",
  "chart-2": "chronos.400",
  "chart-3": "success.400",
  "chart-4": "warning.400",
  "chart-5": "info.400",
  sidebar: "neutral.975",
  "sidebar-foreground": "neutral.150",
  "sidebar-primary": "neutral.900",
  "sidebar-primary-foreground": "neutral.50",
  "sidebar-accent": "neutral.900",
  "sidebar-accent-foreground": "neutral.100",
  "sidebar-border": "neutral.900",
  "sidebar-ring": "kairos.500",
};

export const lightTheme: SemanticMap = {
  background: "neutral.50", // bone
  foreground: "neutral.975", // ink
  card: "neutral.25",
  "card-foreground": "neutral.975",
  popover: "neutral.25",
  "popover-foreground": "neutral.975",
  primary: "kairos.500",
  "primary-foreground": "neutral.975",
  secondary: "neutral.150",
  "secondary-foreground": "neutral.900",
  accent: "neutral.150",
  "accent-foreground": "neutral.900",
  muted: "neutral.150",
  "muted-foreground": "neutral.600",
  destructive: "danger.600",
  "destructive-foreground": "white",
  success: "success.700",
  "success-foreground": "white",
  warning: "warning.400",
  "warning-foreground": "warning.975",
  info: "info.600",
  "info-foreground": "white",
  "moment-muted": "kairos.25",
  "moment-border": "kairos.500",
  ai: "chronos.700",
  "ai-foreground": "white",
  "ai-muted": "chronos.50",
  "ai-border": "chronos.200",
  border: "neutral.200",
  input: "neutral.500",
  ring: "kairos.600",
  "chart-1": "kairos.500",
  "chart-2": "chronos.500",
  "chart-3": "success.500",
  "chart-4": "warning.500",
  "chart-5": "info.500",
  sidebar: "neutral.100",
  "sidebar-foreground": "neutral.975",
  "sidebar-primary": "neutral.200",
  "sidebar-primary-foreground": "neutral.975",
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
