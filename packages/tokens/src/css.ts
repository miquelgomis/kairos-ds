/**
 * Generates `theme.css`: the Tailwind v4 theme plus the runtime switches
 * Kairos exposes as attributes on <html> (or on any subtree):
 *
 *   data-theme      dark (default) | light | system
 *   data-motion     full | reduced | off   (reduced is automatic under prefers-reduced-motion)
 *   data-intensity  calm | subtle (default) | expressive
 *   data-density    compact | comfortable (default) | spacious
 */
import { STEPS, toCss } from "./color.ts";
import {
  checkContrast, ContrastError, createPalettes, defaultColorSeed, paletteNames, semanticNames, themes,
  type ColorRef, type ColorSeed, type Palettes, type SemanticMap,
} from "./color-system.ts";
import {
  blur, createRadius, density, durationScale, easings, cubicBezier, fontFamilies, intensity, motion,
  resolveMotion, shadows, typeScale, zIndex, baseRadius, opacity, type MotionName, type ShadowLayer,
} from "./foundations.ts";
import { compileSpring, springs } from "./spring.ts";

export interface ThemeOptions {
  seed?: Partial<ColorSeed>;
  /** Base corner radius in rem. */
  radius?: number;
  /** Throw a ContrastError if the seed produces an inaccessible theme. Default true. */
  strict?: boolean;
}

const refVar = (ref: ColorRef) =>
  ref === "white" ? "oklch(1 0 0)" : ref === "black" ? "oklch(0 0 0)" : `var(--kairos-${ref.replace(".", "-")})`;

const block = (selector: string, lines: string[]) => `${selector} {\n${lines.map((l) => `  ${l}`).join("\n")}\n}`;

const semanticLines = (map: SemanticMap) => semanticNames.map((n) => `--${n}: ${refVar(map[n])};`);

function shadowCss(layers: ShadowLayer[]): string {
  return layers
    .map(({ x, y, blur: b, spread, alpha, color }) => {
      const c =
        color === "black"
          ? `oklch(0 0 0 / ${alpha})`
          : `color-mix(in oklch, var(--${color}) calc(var(--kairos-glow) * ${Math.round(alpha * 100)}%), transparent)`;
      return `${x}px ${y}px ${b}px ${spread}px ${c}`;
    })
    .join(", ");
}

const motionNames = Object.keys(motion) as MotionName[];

/** Animation utilities: name -> [keyframes, motion token, iteration/fill]. */
const animations: Record<string, { keyframes: string; token: MotionName; tail: string; group: "transition" | "loading" | "ambient"; easing?: string }> = {
  "enter-popover": { keyframes: "kairos-enter", token: "enter-popover", tail: "backwards", group: "transition" },
  "exit-popover": { keyframes: "kairos-exit", token: "exit-popover", tail: "forwards", group: "transition" },
  "enter-overlay": { keyframes: "kairos-enter", token: "enter-overlay", tail: "backwards", group: "transition" },
  "exit-overlay": { keyframes: "kairos-exit", token: "exit-overlay", tail: "forwards", group: "transition" },
  "enter-toast": { keyframes: "kairos-enter-up", token: "enter-toast", tail: "backwards", group: "transition" },
  "exit-toast": { keyframes: "kairos-exit", token: "exit-toast", tail: "forwards", group: "transition" },
  "enter-content": { keyframes: "kairos-rise", token: "enter-content", tail: "backwards", group: "transition" },
  "fade-in": { keyframes: "kairos-fade-in", token: "enter-content", tail: "backwards", group: "transition" },
  "fade-out": { keyframes: "kairos-fade-out", token: "exit-popover", tail: "forwards", group: "transition" },
  "scrim-in": { keyframes: "kairos-fade-in", token: "exit-overlay", tail: "backwards", group: "transition" },
  "scrim-out": { keyframes: "kairos-fade-out", token: "exit-overlay", tail: "forwards", group: "transition" },
  stream: { keyframes: "kairos-fade-in", token: "stream", tail: "backwards", group: "transition" },
  shimmer: { keyframes: "kairos-shimmer", token: "loading", tail: "infinite", group: "loading" },
  dot: { keyframes: "kairos-dot", token: "loading", tail: "infinite", group: "loading" },
  caret: { keyframes: "kairos-caret", token: "loading", tail: "infinite", group: "loading" },
  progress: { keyframes: "kairos-progress", token: "loading", tail: "infinite", group: "loading" },
  ping: { keyframes: "kairos-ping", token: "loading", tail: "infinite", group: "loading" },
  spin: { keyframes: "kairos-beam", token: "loading", tail: "infinite", group: "loading", easing: "linear" },
  aurora: { keyframes: "kairos-aurora", token: "ambient", tail: "infinite var(--kairos-ambient)", group: "ambient" },
  beam: { keyframes: "kairos-beam", token: "ambient", tail: "infinite var(--kairos-ambient)", group: "ambient" },
  "glow-pulse": { keyframes: "kairos-glow-pulse", token: "ambient", tail: "infinite var(--kairos-ambient)", group: "ambient" },
};

const KEYFRAMES = String.raw`/* Overlays set --kairos-from-x / --kairos-from-y (-1, 0, 1) so they enter from the side of their anchor. */
@keyframes kairos-enter {
  from { opacity: 0; translate: calc(var(--kairos-enter-x) + var(--kairos-enter-y) * var(--kairos-from-x, 0)) calc(var(--kairos-enter-y) * var(--kairos-from-y, 1)); scale: var(--kairos-enter-scale); filter: blur(var(--kairos-enter-blur)); }
}
@keyframes kairos-enter-up {
  from { opacity: 0; translate: 0 calc(var(--kairos-enter-y) * 4); scale: var(--kairos-enter-scale); }
}
@keyframes kairos-exit {
  to { opacity: 0; translate: calc(var(--kairos-enter-x) + var(--kairos-enter-y) * var(--kairos-from-x, 0)) calc(var(--kairos-enter-y) * var(--kairos-from-y, 1)); scale: var(--kairos-enter-scale); }
}
@keyframes kairos-rise { from { opacity: 0; translate: 0 calc(var(--kairos-enter-y) * 3); } }
@keyframes kairos-fade-in { from { opacity: 0; } }
@keyframes kairos-fade-out { to { opacity: 0; } }
@keyframes kairos-shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }
@keyframes kairos-dot { 0%, 80%, 100% { opacity: 0.3; translate: 0 0; } 40% { opacity: 1; translate: 0 -3px; } }
@keyframes kairos-caret { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
@keyframes kairos-progress { from { translate: -100% 0; } to { translate: 300% 0; } }
@keyframes kairos-ping { 75%, 100% { scale: 2.2; opacity: 0; } }
@keyframes kairos-aurora { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes kairos-beam { to { rotate: 1turn; } }
@keyframes kairos-glow-pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }`;

function motionVars(): string[] {
  return motionNames.flatMap((name) => {
    const m = resolveMotion(motion[name]);
    return [`--motion-${name}-duration: ${m.duration}ms;`, `--motion-${name}-easing: ${m.easing};`];
  });
}

/** Overrides for the reduced tier: opacity-only, short, no loops. */
function reducedMotionLines(): string[] {
  const lines = ["--kairos-enter-x: 0px;", "--kairos-enter-y: 0px;", "--kairos-enter-scale: 1;", "--kairos-enter-blur: 0px;"];
  for (const name of motionNames) {
    const cat = motion[name].category;
    if (cat === "enter" || cat === "exit" || cat === "layout") {
      lines.push(`--motion-${name}-duration: 120ms;`, `--motion-${name}-easing: ${cubicBezier(easings.standard)};`);
    }
  }
  for (const [name, a] of Object.entries(animations)) if (a.group !== "transition") lines.push(`--animate-${name}: none;`);
  return lines;
}

function offMotionLines(): string[] {
  return [
    ...reducedMotionLines().filter((l) => !l.startsWith("--motion-")),
    ...motionNames.map((n) => `--motion-${n}-duration: 0ms;`),
    ...Object.keys(animations).filter((n) => animations[n]!.group === "transition").map((n) => `--animate-${n}: none;`),
    "--default-transition-duration: 0ms;",
  ];
}

export function createThemeCss(options: ThemeOptions = {}): string {
  const seed = { ...defaultColorSeed, ...options.seed };
  const palettes = createPalettes(seed);
  if (options.strict !== false) {
    const failures = checkContrast(palettes).filter((r) => !r.pass);
    if (failures.length) throw new ContrastError(failures);
  }
  const radius = createRadius(options.radius ?? baseRadius);
  const i = intensity;

  const primitives = paletteLines(palettes);

  const root = block(":root", [
    "/* Primitives: do not use in components. Use semantic tokens instead. */",
    ...primitives,
    ...durationScale.map((d) => `--kairos-duration-${d}: ${d}ms;`),
    ...Object.entries(zIndex).map(([k, v]) => `--z-${k}: ${v};`),
    ...Object.entries(opacity).map(([k, v]) => `--opacity-${k}: ${v};`),
    "/* Intensity (subtle) */",
    `--kairos-glow: ${i.subtle.glow};`,
    `--kairos-ambient: ${i.subtle.ambient};`,
    `--kairos-glass-alpha: ${i.subtle.glassAlpha};`,
    `--kairos-glass-blur: ${i.subtle.glassBlur}px;`,
    "/* Motion (full tier) */",
    "--kairos-enter-x: 0px;",
    "--kairos-enter-y: 4px;",
    "--kairos-enter-scale: 0.96;",
    "--kairos-enter-blur: 0px;",
    ...motionVars(),
  ]);

  const intensityBlocks = (["calm", "expressive"] as const).map((k) =>
    block(`[data-intensity="${k}"]`, [
      `--kairos-glow: ${i[k].glow};`,
      `--kairos-ambient: ${i[k].ambient};`,
      `--kairos-glass-alpha: ${i[k].glassAlpha};`,
      `--kairos-glass-blur: ${i[k].glassBlur}px;`,
    ]),
  );

  const densityBlocks = (Object.keys(density) as Array<keyof typeof density>)
    .filter((k) => k !== "comfortable")
    .map((k) => block(`[data-density="${k}"]`, [`--spacing: ${density[k]}rem;`]));

  const kv = (prefix: string, o: Record<string, string | number>, unit = "") =>
    Object.entries(o).map(([k, v]) => `--${prefix}-${k}: ${v}${unit};`);

  const typeLines = Object.entries(typeScale).flatMap(([name, t]) => [
    `--text-${name}: ${t.size}rem;`,
    `--text-${name}--line-height: ${t.lineHeight};`,
    `--text-${name}--letter-spacing: ${t.tracking}em;`,
    `--text-${name}--font-weight: ${t.weight};`,
  ]);

  const springEases = Object.entries(springs).map(([k, s]) => `--ease-spring-${k}: ${compileSpring(s).easing};`);

  const animateLines = Object.entries(animations).map(
    ([name, a]) => `--animate-${name}: ${a.keyframes} var(--motion-${a.token}-duration) ${a.easing ?? `var(--motion-${a.token}-easing)`} ${a.tail};`,
  );

  const motionUtilities = motionNames
    .map((n) =>
      `@utility motion-${n} {\n  transition-duration: var(--motion-${n}-duration);\n  transition-timing-function: var(--motion-${n}-easing);\n}`,
    )
    .join("\n");

  return `/*
 * Kairos theme. Generated by @kairos-ds/tokens: do not edit by hand.
 * Change the seed with createThemeCss({ seed }) or \`kairos theme\` instead.
 */
@custom-variant light (&:where(.light, .light *, [data-theme="light"], [data-theme="light"] *));
@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));

${root}

${block(':root, .dark, [data-theme="dark"]', ["color-scheme: dark;", ...semanticLines(themes.dark)])}

${block('.light, [data-theme="light"]', ["color-scheme: light;", ...semanticLines(themes.light)])}

@media (prefers-color-scheme: light) {
${block('  [data-theme="system"]', ["color-scheme: light;", ...semanticLines(themes.light)].map((l) => `  ${l}`))}
}

${intensityBlocks.join("\n\n")}

${densityBlocks.join("\n\n")}

/* Motion tiers. "reduced" applies automatically when the OS asks for it,
   unless the user explicitly chose data-motion="full". */
@media (prefers-reduced-motion: reduce) {
${block("  :root:not([data-motion])", reducedMotionLines().map((l) => `  ${l}`))}
}
${block('[data-motion="reduced"]', reducedMotionLines())}

${block('[data-motion="off"]', offMotionLines())}

@theme inline {
${semanticNames.map((n) => `  --color-${n}: var(--${n});`).join("\n")}
}

@theme {
${kv("font", Object.fromEntries(Object.entries(fontFamilies).map(([k, v]) => [k, v.map((f) => (f.includes(" ") && !f.startsWith("var(") ? `"${f}"` : f)).join(", ")]))).map((l) => `  ${l}`).join("\n")}
${typeLines.map((l) => `  ${l}`).join("\n")}
${kv("radius", radius, "rem").map((l) => `  ${l}`).join("\n")}
${Object.entries(shadows).map(([k, s]) => `  --shadow-${k}: ${shadowCss(s.layers)};`).join("\n")}
${kv("blur", blur, "px").map((l) => `  ${l}`).join("\n")}
${Object.entries(easings).map(([k, v]) => `  --ease-${k}: ${cubicBezier(v)};`).join("\n")}
${springEases.map((l) => `  ${l}`).join("\n")}
${animateLines.map((l) => `  ${l}`).join("\n")}
}

${motionUtilities}

/* Glass surface. Falls back to opaque when the user asks for less transparency or more contrast. */
@utility glass {
  background-color: color-mix(in oklch, var(--card) calc(var(--kairos-glass-alpha) * 100%), transparent);
  backdrop-filter: blur(var(--kairos-glass-blur)) saturate(1.4);
  @media (prefers-reduced-transparency: reduce) { background-color: var(--card); backdrop-filter: none; }
  @media (prefers-contrast: more) { background-color: var(--card); backdrop-filter: none; }
}

/* Shimmering text for "thinking" states. Readable in forced-colors mode. */
@utility text-shimmer {
  background-image: linear-gradient(90deg, var(--muted-foreground) 40%, var(--foreground) 50%, var(--muted-foreground) 60%);
  background-size: 200% 100%;
  background-clip: text;
  color: transparent;
  @media (forced-colors: active) { background: none; color: CanvasText; }
}

/* Technical grid backdrop. Decorative: hidden in forced-colors mode. */
@utility bg-grid {
  background-image:
    linear-gradient(to right, color-mix(in oklch, var(--border) 70%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in oklch, var(--border) 70%, transparent) 1px, transparent 1px);
  background-size: calc(var(--spacing) * 8) calc(var(--spacing) * 8);
  @media (forced-colors: active) { background-image: none; }
}

${KEYFRAMES}
`;
}

function paletteLines(palettes: Palettes): string[] {
  return paletteNames.flatMap((name) => STEPS.map((step) => `--kairos-${name}-${step}: ${toCss(palettes[name][step])};`));
}
