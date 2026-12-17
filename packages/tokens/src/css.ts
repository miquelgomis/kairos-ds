/**
 * Generates `theme.css`: the Tailwind v4 theme plus the runtime switches
 * Kairos exposes as attributes on <html> (or on any subtree):
 *
 *   data-theme      dark (default) | light | system
 *   data-motion     full | reduced | off   (reduced is automatic under prefers-reduced-motion)
 *   data-intensity  calm | subtle (default) | expressive
 *                   calm: feedback only · subtle: + choreography, drawn rules, edge light
 *                   expressive: + the moment's glow, glass, pausable ambient scans
 *   data-density    compact | comfortable (default) | spacious
 */
import { schemeModes, themeCondition, type ThemeKind } from "./theme-selectors.ts";
import { STEPS, toCss } from "./color.ts";
import {
  checkContrast, ContrastError, createPalettes, validateColorSeed, validateRadius, defaultColorSeed, paletteNames, semanticNames, themes,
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
    .map(({ x, y, blur: b, spread, alpha, color, inset }) => {
      const c =
        color === "black"
          ? `oklch(0 0 0 / ${alpha})`
          : color === "shade"
            ? `color-mix(in oklch, var(--kairos-neutral-975) ${Math.round(alpha * 100)}%, transparent)`
          : color === "white"
            ? `oklch(1 0 0 / calc(var(--kairos-edge) * ${alpha}))`
            : `color-mix(in oklch, var(--${color}) calc(var(--kairos-glow) * ${Math.round(alpha * 100)}%), transparent)`;
      return `${inset ? "inset " : ""}${x}px ${y}px ${b}px ${spread}px ${c}`;
    })
    .join(", ");
}

const motionNames = Object.keys(motion) as MotionName[];

/** Animation utilities: name -> [keyframes, motion token, iteration/fill]. */
/**
 * Groups decide what survives each motion tier:
 *   transition  enter/exit/state keyframes. Reduced: opacity-only and short. Off: none.
 *   draw        rules drawing in, checks writing, the focus ring locking on. Reduced and off: none (instant end state).
 *   loading     loops while work runs. Reduced and off: none.
 *   ambient     decorative loops. Paused unless intensity is expressive. Reduced and off: none.
 */
const animations: Record<string, { keyframes: string; token: MotionName; tail: string; group: "transition" | "draw" | "loading" | "ambient"; easing?: string }> = {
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
  morph: { keyframes: "kairos-morph", token: "morph", tail: "backwards", group: "transition" },
  "snap-in": { keyframes: "kairos-snap", token: "enter-toast", tail: "backwards", group: "transition" },
  /* Disclosure height (Collapsible, Accordion). Radix measures the content into --radix-collapsible-content-height. */
  "collapse-open": { keyframes: "kairos-collapse-open", token: "layout", tail: "", group: "transition" },
  "collapse-close": { keyframes: "kairos-collapse-close", token: "exit-overlay", tail: "", group: "transition" },
  wobble: { keyframes: "kairos-wobble", token: "release", tail: "", group: "draw" },
  "draw-x": { keyframes: "kairos-draw-x", token: "reveal", tail: "backwards", group: "draw" },
  "draw-y": { keyframes: "kairos-draw-y", token: "reveal", tail: "backwards", group: "draw" },
  "draw-stroke": { keyframes: "kairos-draw-stroke", token: "reveal", tail: "backwards", group: "draw" },
  focus: { keyframes: "kairos-focus", token: "release", tail: "backwards", group: "draw" },
  shimmer: { keyframes: "kairos-shimmer", token: "loading", tail: "infinite", group: "loading" },
  dot: { keyframes: "kairos-dot", token: "loading", tail: "infinite", group: "loading" },
  caret: { keyframes: "kairos-caret", token: "loading", tail: "infinite", group: "loading" },
  progress: { keyframes: "kairos-progress", token: "loading", tail: "infinite", group: "loading" },
  ping: { keyframes: "kairos-ping", token: "loading", tail: "infinite", group: "loading" },
  spin: { keyframes: "kairos-beam", token: "loading", tail: "infinite", group: "loading", easing: "linear" },
  tick: { keyframes: "kairos-beam", token: "tick", tail: "infinite", group: "loading", easing: "steps(12, end)" },
  scan: { keyframes: "kairos-scan", token: "tick", tail: "infinite var(--kairos-ambient)", group: "ambient", easing: "var(--ease-standard)" },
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
/* Snap: a part clicks into place with a spring overshoot (use the bouncy enter-toast token). */
@keyframes kairos-snap { from { opacity: 0; scale: calc(1 - 0.15 * var(--kairos-reveal)); rotate: calc(-6deg * var(--kairos-reveal)); } }
/* Wobble: a small rotation acknowledging a hover or a completed action. Decorative shapes and icons only. */
@keyframes kairos-wobble { 30% { rotate: -8deg; } 65% { rotate: 5deg; } }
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
@keyframes kairos-glow-pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
/* Disclosure content opening and closing to the height Radix measured. */
@keyframes kairos-collapse-open { from { height: 0; opacity: 0; } to { height: var(--radix-collapsible-content-height); opacity: 1; } }
@keyframes kairos-collapse-close { from { height: var(--radix-collapsible-content-height); opacity: 1; } to { height: 0; opacity: 0; } }
/* State morph: the new state settles in place (no travel). */
@keyframes kairos-morph { from { opacity: 0; scale: calc(1 - 0.015 * var(--kairos-reveal)); } }
/* Rules and rails draw from their origin. --kairos-reveal is 0 under calm, so they simply appear. */
@keyframes kairos-draw-x { from { scale: calc(1 - var(--kairos-reveal)) 1; } }
@keyframes kairos-draw-y { from { scale: 1 calc(1 - var(--kairos-reveal)); } }
/* Strokes write themselves. The path needs pathLength="1" and stroke-dasharray="1". */
@keyframes kairos-draw-stroke { from { stroke-dashoffset: var(--kairos-reveal); } }
/* The focus ring locks on: it contracts from a wider orbit onto its 2px gap. */
@keyframes kairos-focus { from { outline-offset: 6px; outline-color: color-mix(in oklch, var(--ring) 0%, transparent); } }
/* A playhead crossing a running row, left to right. */
@keyframes kairos-scan { from { translate: -100% 0; } to { translate: 100cqw 0; } }`;

function motionVars(): string[] {
  return motionNames.flatMap((name) => {
    const m = resolveMotion(motion[name]);
    return [`--motion-${name}-duration: ${m.duration}ms;`, `--motion-${name}-easing: ${m.easing};`];
  });
}

/** The full tier again, for a subtree that opts back in inside reduced or off. */
function fullMotionLines(animateLines: string[]): string[] {
  return [
    "--kairos-enter-x: 0px;",
    "--kairos-enter-y: 4px;",
    "--kairos-enter-scale: 0.96;",
    "--kairos-enter-blur: 0px;",
    "--kairos-press-scale: 0.97;",
    ...motionVars(),
    ...animateLines,
    // Tailwind's own default, which off sets to 0ms.
    "--default-transition-duration: 150ms;",
  ];
}

/**
 * The dark: / light: variants: the element's nearest theme, its own marker included, with
 * [data-theme="system"] read from the OS and an unmarked :root dark (as the tokens are).
 */
function themeVariant(kind: ThemeKind): string {
  const rules = schemeModes.map(
    (mode) => `  @media (prefers-color-scheme: ${mode}) {\n    &${themeCondition(kind, mode)} {\n      @slot;\n    }\n  }`,
  );
  return `@custom-variant ${kind} {\n${rules.join("\n")}\n}`;
}

/** Overrides for the reduced tier: opacity-only, short, no loops. */
function reducedMotionLines(): string[] {
  const lines = ["--kairos-enter-x: 0px;", "--kairos-enter-y: 0px;", "--kairos-enter-scale: 1;", "--kairos-enter-blur: 0px;", "--kairos-press-scale: 1;"];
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
  validateColorSeed(options.seed);
  validateRadius(options.radius);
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
    `--kairos-edge: ${i.subtle.edge};`,
    `--kairos-reveal: ${i.subtle.reveal};`,
    `--kairos-stagger: ${i.subtle.stagger}ms;`,
    "/* Motion (full tier) */",
    "--kairos-enter-x: 0px;",
    "--kairos-enter-y: 4px;",
    "--kairos-enter-scale: 0.96;",
    "--kairos-enter-blur: 0px;",
    "--kairos-press-scale: 0.97;",
    ...motionVars(),
  ]);

  // subtle is the :root default; its own block lets a subtree go back to it inside calm or expressive.
  const intensityBlocks = (["calm", "subtle", "expressive"] as const).map((k) =>
    block(`[data-intensity="${k}"]`, [
      `--kairos-glow: ${i[k].glow};`,
      `--kairos-ambient: ${i[k].ambient};`,
      `--kairos-glass-alpha: ${i[k].glassAlpha};`,
      `--kairos-glass-blur: ${i[k].glassBlur}px;`,
      `--kairos-edge: ${i[k].edge};`,
      `--kairos-reveal: ${i[k].reveal};`,
      `--kairos-stagger: ${i[k].stagger}ms;`,
    ]),
  );

  const densityBlocks = (Object.keys(density) as Array<keyof typeof density>)
    // comfortable is the default; its block lets a subtree reset inside compact or spacious.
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
${themeVariant("light")}
${themeVariant("dark")}

${root}

${block(':root, .dark, [data-theme="dark"]', ["color-scheme: dark;", ...semanticLines(themes.dark)])}

${block('.light, [data-theme="light"]', ["color-scheme: light;", ...semanticLines(themes.light)])}

@media (prefers-color-scheme: light) {
${block('  [data-theme="system"]', ["color-scheme: light;", ...semanticLines(themes.light)].map((l) => `  ${l}`))}
}

/* "system" inside a light page still follows a dark OS. */
@media (prefers-color-scheme: dark) {
${block('  [data-theme="system"]', ["color-scheme: dark;", ...semanticLines(themes.dark)].map((l) => `  ${l}`))}
}

${intensityBlocks.join("\n\n")}

${densityBlocks.join("\n\n")}

/* Motion tiers. "reduced" applies automatically when the OS asks for it,
   unless the user explicitly chose data-motion="full". */
@media (prefers-reduced-motion: reduce) {
${block("  :root:not([data-motion])", reducedMotionLines().map((l) => `  ${l}`))}
}
${block('[data-motion="full"]', fullMotionLines(animateLines))}

${block('[data-motion="reduced"]', reducedMotionLines())}

${block('[data-motion="off"]', offMotionLines())}

@theme inline {
${semanticNames.map((n) => `  --color-${n}: var(--${n});`).join("\n")}
${Object.keys(zIndex).map((k) => `  --z-index-${k}: var(--z-${k});`).join("\n")}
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

/* Pressable: colour follows hover timing; scale dips on press and springs back (release). */
@utility pressable {
  transition-property: color, background-color, border-color, box-shadow, text-decoration-color, scale;
  transition-duration: var(--motion-hover-duration), var(--motion-hover-duration), var(--motion-hover-duration), var(--motion-hover-duration), var(--motion-hover-duration), var(--motion-release-duration);
  transition-timing-function: var(--motion-hover-easing), var(--motion-hover-easing), var(--motion-hover-easing), var(--motion-hover-easing), var(--motion-hover-easing), var(--motion-release-easing);
  &:active:not(:disabled, [aria-disabled="true"]) { scale: var(--kairos-press-scale); transition-duration: var(--motion-press-duration); }
}

/* The focus indicator: a 2px ring with a gap that locks on as it appears. Forced-colors safe. */
@utility focus-ring {
  &:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; animation: var(--animate-focus); }
  @media (forced-colors: active) { &:focus-visible { outline-color: Highlight; } }
}

/* Tick ruler: a hairline graduated every 8px, with a major tick every 64px. Use on time axes only. */
@utility ruler {
  background-image:
    linear-gradient(to right, var(--rule) 0 1px, transparent 1px),
    linear-gradient(to right, var(--border) 0 1px, transparent 1px),
    linear-gradient(var(--rule), var(--rule));
  background-size: calc(var(--ruler-step, 8px) * 8) 9px, var(--ruler-step, 8px) 5px, 100% 1px;
  background-position: 0 100%, 0 100%, 0 100%;
  background-repeat: repeat-x, repeat-x, no-repeat;
  @media (forced-colors: active) { background-image: none; border-bottom: 1px solid CanvasText; }
}

/* Dotted leader between a label and a value, like a timetable. */
@utility leader {
  flex: 1 1 0%;
  min-width: 1rem;
  align-self: center;
  height: 1px;
  background-image: linear-gradient(to right, var(--rule) 0 1px, transparent 1px);
  background-size: 4px 1px;
  @media (forced-colors: active) { background-image: none; }
}

/* Children arrive one after another. The step is --kairos-stagger (0 under calm). */
@utility stagger {
${Array.from({ length: 11 }, (_, n) => `  & > :nth-child(${n + 2}) { animation-delay: calc(var(--kairos-stagger) * ${n + 1}); }`).join("\n")}
  & > :nth-child(n + 13) { animation-delay: calc(var(--kairos-stagger) * 12); }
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
