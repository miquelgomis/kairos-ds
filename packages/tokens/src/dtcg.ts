/**
 * W3C Design Tokens (DTCG 2025.10) output.
 *
 * Files:
 *   primitives.tokens.json   palettes, scales, composites (single mode)
 *   theme-dark.tokens.json   semantic colours as aliases into primitives
 *   theme-light.tokens.json  same names, light values
 *   resolver.json            how the files combine into modes
 *
 * Every token carries `$extensions["ui.kairos"]` with its CSS variable, the
 * Tailwind utilities that use it, and Figma variable metadata (type, scopes,
 * code syntax, hidden) so a Figma library can be generated from code later.
 *
 * NOTE: shapes follow the 2025.10 Format, Color and Resolver reports as
 * understood when this was written; validate in CI against the published spec.
 */
import { STEPS, toHex, type Oklch } from "./color.ts";
import {
  createPalettes, defaultColorSeed, paletteNames, semanticDescriptions, semanticGroups, semanticNames, themes,
  type ColorRef, type ColorSeed, type SemanticName, type ThemeName,
} from "./color-system.ts";
import {
  blur, breakpoints, createRadius, durationScale, easings, fontFamilies, motion, opacity, resolveMotion,
  shadows, typeScale, zIndex, zIndexDescriptions, baseRadius, type MotionName,
} from "./foundations.ts";
import { compileSpring, springs } from "./spring.ts";

const NS = "ui.kairos";

type FigmaType = "COLOR" | "FLOAT" | "STRING";

interface KairosExtension {
  cssVar?: string;
  tailwind?: string[];
  figma?: { type: FigmaType; scopes: string[]; codeSyntax: { WEB: string }; hidden?: boolean };
  [key: string]: unknown;
}

const ext = (e: KairosExtension) => ({ $extensions: { [NS]: e } });

const colorValue = (o: Oklch) => ({
  colorSpace: "oklch",
  components: [o.l, o.c, o.h],
  alpha: 1,
  hex: toHex(o),
});

const dim = (value: number, unit: "px" | "rem") => ({ value, unit });
const ms = (value: number) => ({ value, unit: "ms" });

function figmaColorScopes(name: SemanticName): string[] {
  if (name.endsWith("foreground")) return ["TEXT_FILL", "SHAPE_FILL"];
  if (/(^|-)border$|^input$|ring$/.test(name)) return ["STROKE_COLOR"];
  if (name.startsWith("chart-")) return ["SHAPE_FILL", "STROKE_COLOR"];
  return ["FRAME_FILL", "SHAPE_FILL"];
}

function tailwindFor(name: SemanticName): string[] {
  if (name.endsWith("foreground")) return [`text-${name}`];
  if (/(^|-)border$|^input$/.test(name)) return [`border-${name}`];
  if (name.endsWith("ring")) return [`outline-${name}`, `ring-${name}`];
  return [`bg-${name}`, `text-${name}`, `border-${name}`];
}

const alias = (ref: ColorRef) =>
  ref === "white" ? "{color.white}" : ref === "black" ? "{color.black}" : `{color.${ref}}`;

export function createPrimitiveTokens(seed: ColorSeed = defaultColorSeed, radiusBase = baseRadius) {
  const palettes = createPalettes(seed);
  const hidden = (cssVar: string, type: FigmaType, scopes: string[] = []) =>
    ext({ cssVar, figma: { type, scopes, codeSyntax: { WEB: `var(${cssVar})` }, hidden: true } });

  const color: Record<string, unknown> = {
    $description: "Primitive palettes. Hidden from publishing: use semantic tokens in components.",
    white: { $type: "color", $value: colorValue({ l: 1, c: 0, h: 0 }), ...hidden("--kairos-white", "COLOR") },
    black: { $type: "color", $value: colorValue({ l: 0, c: 0, h: 0 }), ...hidden("--kairos-black", "COLOR") },
  };
  for (const name of paletteNames) {
    color[name] = Object.fromEntries(
      STEPS.map((s) => [String(s), { $type: "color", $value: colorValue(palettes[name][s]), ...hidden(`--kairos-${name}-${s}`, "COLOR") }]),
    );
  }

  const radius = createRadius(radiusBase);

  return {
    $description: "Kairos primitives and foundations (DTCG 2025.10).",
    color,
    radius: Object.fromEntries(
      Object.entries(radius).map(([k, v]) => [k, {
        $type: "dimension", $value: dim(v, "rem"),
        ...ext({ cssVar: `--radius-${k}`, tailwind: [`rounded-${k}`], figma: { type: "FLOAT", scopes: ["CORNER_RADIUS"], codeSyntax: { WEB: `var(--radius-${k})` } } }),
      }]),
    ),
    blur: Object.fromEntries(
      Object.entries(blur).map(([k, v]) => [k, {
        $type: "dimension", $value: dim(v, "px"),
        ...ext({ cssVar: `--blur-${k}`, tailwind: [`backdrop-blur-${k}`], figma: { type: "FLOAT", scopes: ["EFFECT_FLOAT"], codeSyntax: { WEB: `var(--blur-${k})` } } }),
      }]),
    ),
    breakpoint: Object.fromEntries(Object.entries(breakpoints).map(([k, v]) => [k, { $type: "dimension", $value: dim(v, "rem") }])),
    zIndex: Object.fromEntries(
      Object.entries(zIndex).map(([k, v]) => [k, { $type: "number", $value: v, $description: zIndexDescriptions[k as keyof typeof zIndex], ...ext({ cssVar: `--z-${k}`, tailwind: [`z-${k}`] }) }]),
    ),
    opacity: Object.fromEntries(
      Object.entries(opacity).map(([k, v]) => [k, {
        $type: "number", $value: v,
        ...ext({ cssVar: `--opacity-${k}`, figma: { type: "FLOAT", scopes: ["OPACITY"], codeSyntax: { WEB: `var(--opacity-${k})` } } }),
      }]),
    ),
    fontFamily: Object.fromEntries(
      Object.entries(fontFamilies).map(([k, v]) => [k, {
        $type: "fontFamily", $value: v.filter((f) => !f.startsWith("var(")),
        ...ext({ cssVar: `--font-${k}`, tailwind: [`font-${k}`], figma: { type: "STRING", scopes: ["FONT_FAMILY"], codeSyntax: { WEB: `var(--font-${k})` } } }),
      }]),
    ),
    typography: Object.fromEntries(
      Object.entries(typeScale).map(([k, t]) => [k, {
        $type: "typography",
        $description: t.description,
        $value: {
          fontFamily: `{fontFamily.${t.family}}`,
          fontSize: dim(t.size, "rem"),
          fontWeight: t.weight,
          lineHeight: t.lineHeight,
          letterSpacing: { value: t.tracking, unit: "em" },
        },
        ...ext({ cssVar: `--text-${k}`, tailwind: [`text-${k}`], figmaStyle: "text" }),
      }]),
    ),
    shadow: Object.fromEntries(
      Object.entries(shadows).map(([k, s]) => [k, {
        $type: "shadow",
        $description: s.description,
        $value: s.layers.map((l) => ({
          color: l.color === "black"
            ? { colorSpace: "srgb", components: [0, 0, 0], alpha: l.alpha, hex: "#000000" }
            : l.color === "shade"
              ? { colorSpace: "srgb", components: [0, 0, 0], alpha: l.alpha, hex: "#000000" }
            : l.color === "white"
              ? { colorSpace: "srgb", components: [1, 1, 1], alpha: l.alpha, hex: "#ffffff" }
              : `{color.${l.color === "primary" ? "kairos.400" : "chronos.300"}}`,
          offsetX: dim(l.x, "px"), offsetY: dim(l.y, "px"), blur: dim(l.blur, "px"), spread: dim(l.spread, "px"),
          ...(l.inset ? { inset: true } : {}),
        })),
        ...ext({ cssVar: `--shadow-${k}`, tailwind: [`shadow-${k}`], figmaStyle: "effect", ...(l0(s.layers) ? { glowAlphaScalesWithIntensity: true } : {}) }),
      }]),
    ),
    duration: Object.fromEntries(durationScale.map((d) => [String(d), { $type: "duration", $value: ms(d), ...ext({ cssVar: `--kairos-duration-${d}` }) }])),
    easing: {
      ...Object.fromEntries(
        Object.entries(easings).map(([k, v]) => [k, { $type: "cubicBezier", $value: [...v], ...ext({ cssVar: `--ease-${k}`, tailwind: [`ease-${k}`] }) }]),
      ),
      ...Object.fromEntries(
        Object.entries(springs).map(([k, s]) => {
          const c = compileSpring(s);
          return [`spring-${k}`, {
            // DTCG has no spring type: the physical definition lives in $extensions, compiled to CSS linear().
            $type: "cubicBezier",
            $value: [...easings.emphasized],
            $description: `Physical spring (fallback curve shown). Settles in ${c.duration}ms, peaks at ${c.peak}.`,
            ...ext({ cssVar: `--ease-spring-${k}`, tailwind: [`ease-spring-${k}`], spring: s, css: c.easing, settleMs: c.duration }),
          }];
        }),
      ),
    },
    motion: Object.fromEntries(
      (Object.keys(motion) as MotionName[]).map((k) => {
        const t = motion[k];
        const r = resolveMotion(t);
        return [k, {
          $type: "transition",
          $description: t.description,
          $value: {
            duration: ms(r.duration),
            delay: ms(0),
            timingFunction: r.isSpring ? `{easing.spring-${r.easingSource}}` : `{easing.${r.easingSource}}`,
          },
          ...ext({ cssVar: `--motion-${k}-duration`, tailwind: [`motion-${k}`], category: t.category }),
        }];
      }),
    ),
  };
}

function l0(layers: { color: string }[]) {
  return layers.some((l) => l.color === "primary" || l.color === "ai");
}

export function createSemanticTokens(theme: ThemeName) {
  const map = themes[theme];
  const groupOf = (n: SemanticName) =>
    (Object.keys(semanticGroups) as Array<keyof typeof semanticGroups>).find((g) =>
      (semanticGroups[g] as readonly string[]).includes(n),
    )!;
  return {
    $description: `Kairos semantic colours, ${theme} theme. Values are aliases into primitives.`,
    color: Object.fromEntries(
      semanticNames.map((n) => [n, {
        $type: "color",
        $value: alias(map[n]),
        $description: semanticDescriptions[n],
        ...ext({
          cssVar: `--${n}`,
          tailwind: tailwindFor(n),
          group: groupOf(n),
          figma: { type: "COLOR", scopes: figmaColorScopes(n), codeSyntax: { WEB: `var(--${n})` } },
        }),
      }]),
    ),
  };
}

export function createResolver() {
  return {
    $schema: "https://www.designtokens.org/schemas/2025.10/resolver.json",
    name: "Kairos",
    version: "2025.10",
    description: "Primitives plus one semantic theme. Dark is the default.",
    sets: [{ name: "primitives", sources: [{ $ref: "primitives.tokens.json" }] }],
    modifiers: [
      {
        name: "theme",
        default: "dark",
        contexts: {
          dark: [{ $ref: "theme-dark.tokens.json" }],
          light: [{ $ref: "theme-light.tokens.json" }],
        },
      },
    ],
    resolutionOrder: [{ $ref: "#/sets/primitives" }, { $ref: "#/modifiers/theme" }],
  };
}
