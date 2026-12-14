/**
 * Kairos's colour system: three tiers.
 *
 *   1. Primitives — OKLCH palettes generated from a seed (`--kairos-plasma-400`).
 *      Never used directly in components.
 *   2. Semantic — role-based aliases that switch per theme (`--primary`).
 *      Names are a superset of shadcn/ui's, so code written for shadcn
 *      (and agents trained on it) works unchanged.
 *   3. Component — per-component aliases, declared in each component's meta file.
 */
import { apcaContrast, contrastRatio, createScale, type Oklch, type Scale, type Step } from "./color.ts";

/* -------------------------------------------------------------------------- */
/* Seed and palettes                                                           */
/* -------------------------------------------------------------------------- */

export interface PaletteSeed {
  hue: number;
  chroma: number;
}

export interface ColorSeed {
  /** Brand energy: primary actions, focus. Default: electric violet. */
  plasma: PaletteSeed;
  /** AI activity: thinking, streaming, generated content. Default: cyan. */
  signal: PaletteSeed;
  /** Tinted neutrals: surfaces, borders, text. */
  neutral: PaletteSeed;
  danger: PaletteSeed;
  success: PaletteSeed;
  warning: PaletteSeed;
  info: PaletteSeed;
}

export const defaultColorSeed: ColorSeed = {
  plasma: { hue: 292, chroma: 0.22 },
  signal: { hue: 205, chroma: 0.15 },
  neutral: { hue: 275, chroma: 0.016 },
  danger: { hue: 25, chroma: 0.2 },
  success: { hue: 155, chroma: 0.16 },
  warning: { hue: 75, chroma: 0.16 },
  info: { hue: 245, chroma: 0.15 },
};

export const paletteNames = ["plasma", "signal", "neutral", "danger", "success", "warning", "info"] as const;
export type PaletteName = (typeof paletteNames)[number];
export type Palettes = Record<PaletteName, Scale>;

export function createPalettes(seed: ColorSeed = defaultColorSeed): Palettes {
  return Object.fromEntries(
    paletteNames.map((name) => [name, createScale(seed[name].hue, seed[name].chroma)]),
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
  primary: "The main call to action and brand energy (plasma). One per view.",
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
  ai: "AI activity: thinking, streaming, generated content, agent presence (signal). Usable as text on background.",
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
  primary: "plasma.400",
  "primary-foreground": "plasma.975",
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
  ai: "signal.400",
  "ai-foreground": "signal.975",
  "ai-muted": "signal.975",
  "ai-border": "signal.800",
  border: "neutral.900",
  input: "neutral.600",
  ring: "plasma.400",
  "chart-1": "plasma.400",
  "chart-2": "signal.400",
  "chart-3": "success.400",
  "chart-4": "warning.400",
  "chart-5": "danger.400",
  sidebar: "neutral.975",
  "sidebar-foreground": "neutral.150",
  "sidebar-primary": "plasma.400",
  "sidebar-primary-foreground": "plasma.975",
  "sidebar-accent": "neutral.900",
  "sidebar-accent-foreground": "neutral.100",
  "sidebar-border": "neutral.900",
  "sidebar-ring": "plasma.400",
};

export const lightTheme: SemanticMap = {
  background: "neutral.25",
  foreground: "neutral.950",
  card: "white",
  "card-foreground": "neutral.950",
  popover: "white",
  "popover-foreground": "neutral.950",
  primary: "plasma.600",
  "primary-foreground": "white",
  secondary: "neutral.100",
  "secondary-foreground": "neutral.900",
  accent: "neutral.100",
  "accent-foreground": "neutral.900",
  muted: "neutral.100",
  "muted-foreground": "neutral.600",
  destructive: "danger.600",
  "destructive-foreground": "white",
  success: "success.700",
  "success-foreground": "white",
  warning: "warning.400",
  "warning-foreground": "warning.975",
  info: "info.600",
  "info-foreground": "white",
  ai: "signal.700",
  "ai-foreground": "white",
  "ai-muted": "signal.25",
  "ai-border": "signal.200",
  border: "neutral.150",
  input: "neutral.500",
  ring: "plasma.600",
  "chart-1": "plasma.500",
  "chart-2": "signal.500",
  "chart-3": "success.500",
  "chart-4": "warning.500",
  "chart-5": "danger.500",
  sidebar: "neutral.50",
  "sidebar-foreground": "neutral.950",
  "sidebar-primary": "plasma.600",
  "sidebar-primary-foreground": "white",
  "sidebar-accent": "neutral.100",
  "sidebar-accent-foreground": "neutral.900",
  "sidebar-border": "neutral.150",
  "sidebar-ring": "plasma.600",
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
