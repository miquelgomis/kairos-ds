/**
 * Theming: how a brand makes Kairos its own without forking it.
 *
 * Every semantic token (`--primary`, `--card`, `--ring`…) is an alias into a
 * primitive palette (`--kairos-kairos-500`…), and every palette is generated
 * from one seed. So a brand changes a handful of seeds, Kairos regenerates
 * the palettes, the contrast gate re-checks every promised pair, and every
 * component follows. Four dials:
 *
 *   accent     the kairos palette: primary actions, decisions, focus, selection
 *   neutrals   the pine-tinted palette: canvas, surfaces, borders and text
 *   radius     one base radius; the whole scale (xs…3xl) derives from it
 *   density    data-density on any subtree (compact | comfortable | spacious)
 *
 * plus intensity (calm | subtle | expressive) for how much the interface moves.
 */
import { STEPS } from "./color.ts";
import { toCss } from "./color.ts";
import {
  checkContrast, ContrastError, createPalettes, defaultColorSeed, paletteNames, semanticNames, themes,
  type ColorRef, type ColorSeed, type PaletteName, type PaletteSeed, type SemanticMap,
} from "./color-system.ts";
import { createRadius } from "./foundations.ts";

export interface ThemePreset {
  description: string;
  seed: Partial<ColorSeed>;
  /** Base radius in rem. */
  radius?: number;
}

/**
 * Starting points, each verified by the contrast gate in both themes.
 * They are examples of the dials, not a palette menu: pass your own seed.
 */
export const themePresets = {
  kairos: { description: "The default, Pine & Pink: pink actions on pine-tinted paper and pine night, chunky radii.", seed: {} },
  cobalt: {
    description: "A cobalt accent on cool neutrals. SaaS, developer tools, dashboards.",
    seed: { kairos: { hue: 258, chroma: 0.19 }, neutral: { hue: 255, chroma: 0.012 }, chronos: { hue: 200, chroma: 0.03 } },
    radius: 0.5,
  },
  grove: {
    description: "A deep green accent on paper neutrals. Commerce, food, outdoors, editorial.",
    seed: { kairos: { hue: 152, chroma: 0.15 }, neutral: { hue: 95, chroma: 0.012 } },
    radius: 0.25,
  },
  signal: {
    description: "A saturated amber accent on graphite. Marketing sites, launches, media.",
    seed: { kairos: { hue: 70, chroma: 0.17 }, neutral: { hue: 60, chroma: 0.006 } },
    radius: 0.75,
  },
  mono: {
    description: "No hue at all: graphite accent on pure greys. Portfolios, documentation, print.",
    seed: { kairos: { hue: 0, chroma: 0 }, neutral: { hue: 0, chroma: 0 }, chronos: { hue: 240, chroma: 0.02 } },
    radius: 0.125,
  },
} as const satisfies Record<string, ThemePreset>;
export type ThemePresetName = keyof typeof themePresets;

export interface ThemeOverrideOptions {
  seed?: Partial<ColorSeed>;
  /** Base radius in rem. Omit to keep Kairos's. */
  radius?: number;
  /** CSS selector the overrides apply to. Default ":root" (the whole app). Use a class to theme one subtree. */
  selector?: string;
  /** Throw a ContrastError if the seed fails the gate. Default true. */
  strict?: boolean;
}

/**
 * A small CSS block to paste after the Kairos theme import: only the
 * primitives that change, plus the radius scale. Semantic tokens and
 * components follow automatically.
 */
export function createThemeOverrides({ seed = {}, radius, selector = ":root", strict = true }: ThemeOverrideOptions = {}): string {
  const full: ColorSeed = { ...defaultColorSeed, ...seed };
  const palettes = createPalettes(full);
  if (strict) {
    const failures = checkContrast(palettes).filter((r) => !r.pass);
    if (failures.length) throw new ContrastError(failures);
  }
  const changed = paletteNames.filter((n) => n in seed) as PaletteName[];
  const lines = changed.flatMap((name) => STEPS.map((step) => `  --kairos-${name}-${step}: ${toCss(palettes[name][step])};`));
  if (radius !== undefined) {
    for (const [k, v] of Object.entries(createRadius(radius))) lines.push(`  --radius-${k}: ${v}rem;`);
  }
  if (!lines.length) return "";
  const out = [`${selector} {\n${lines.join("\n")}\n}`];
  // Custom properties resolve where they are declared: a subtree must re-declare the semantic aliases
  // so they pick up its own primitives. At :root the theme's own declarations already do.
  if (selector !== ":root") {
    out.push(
      `:where(:root, .dark, [data-theme="dark"]) ${selector} {\n${aliasLines(themes.dark)}\n}`,
      `:where(.light, [data-theme="light"]) ${selector} {\n${aliasLines(themes.light)}\n}`,
      `@media (prefers-color-scheme: light) {\n  :where([data-theme="system"]) ${selector} {\n${aliasLines(themes.light, "    ")}\n  }\n}`,
    );
  }
  return out.join("\n\n") + "\n";
}

const refVar = (ref: ColorRef) =>
  ref === "white" ? "oklch(1 0 0)" : ref === "black" ? "oklch(0 0 0)" : `var(--kairos-${ref.replace(".", "-")})`;

function aliasLines(map: SemanticMap, indent = "  "): string {
  return semanticNames.map((n) => `${indent}--${n}: ${refVar(map[n])};`).join("\n");
}

/** True if the seed keeps every promised contrast pair at WCAG AA in both themes. */
export function isAccessibleSeed(seed: Partial<Record<PaletteName, PaletteSeed>>): boolean {
  return checkContrast(createPalettes({ ...defaultColorSeed, ...seed })).every((r) => r.pass);
}
