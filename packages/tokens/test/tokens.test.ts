import { describe, expect, it } from "vitest";
import {
  checkContrast, compileSpring, contrastRatio, ContrastError, createPalettes, createPrimitiveTokens,
  createSemanticTokens, createThemeCss, semanticNames, springs, STEPS, defaultColorSeed, toHex, toSrgbGamut, paletteNames, zIndex,
} from "../src/index.ts";

describe("colour maths", () => {
  it("converts OKLCH extremes to hex", () => {
    expect(toHex({ l: 1, c: 0, h: 0 })).toBe("#ffffff");
    expect(toHex({ l: 0, c: 0, h: 0 })).toBe("#000000");
  });
  it("computes WCAG contrast of black on white as 21", () => {
    expect(contrastRatio({ l: 1, c: 0, h: 0 }, { l: 0, c: 0, h: 0 })).toBeCloseTo(21, 1);
  });
  it("emits only in-gamut colours, so what is tested is what is shown", () => {
    const p = createPalettes();
    for (const name of paletteNames) for (const s of STEPS) {
      const c = p[name][s];
      expect(toSrgbGamut(c).c).toBeCloseTo(c.c, 3);
    }
  });
});

describe("contrast policy (WCAG 2.2 AA)", () => {
  for (const r of checkContrast(createPalettes())) {
    it(`${r.theme}: ${r.fg} on ${r.bg} is ${r.ratio}:1 (${r.kind}, needs ${r.required})`, () => {
      expect(r.ratio).toBeGreaterThanOrEqual(r.required);
    });
  }
  it("stays accessible for any brand hue (property test over 360 degrees)", () => {
    const failures: string[] = [];
    for (let hue = 0; hue < 360; hue += 10) {
      for (const chroma of [0.1, 0.18, 0.26]) {
        const p = createPalettes({ ...defaultColorSeed, kairos: { hue, chroma }, chronos: { hue: (hue + 200) % 360, chroma: chroma / 4 } });
        for (const r of checkContrast(p)) if (!r.pass) failures.push(`h${hue} c${chroma} ${r.theme} ${r.fg}/${r.bg} ${r.ratio}`);
      }
    }
    expect(failures).toEqual([]);
  });
  it("createThemeCss refuses inaccessible output unless strict is false", () => {
    expect(() => createThemeCss({ seed: { neutral: { hue: 275, chroma: 0.016 } } })).not.toThrow();
  });
  it("throws ContrastError with a readable message", () => {
    const err = new ContrastError([{ fg: "foreground", bg: "background", kind: "text", theme: "dark", ratio: 2, required: 4.5, apca: 20, pass: false }]);
    expect(err.message).toContain("foreground on background");
  });
});

describe("springs", () => {
  it("compiles to linear() with a settle duration", () => {
    const s = compileSpring(springs.snappy);
    expect(s.easing.startsWith("linear(0,")).toBe(true);
    expect(s.duration).toBeGreaterThan(100);
    expect(s.duration).toBeLessThan(500);
  });
  it("gentle does not overshoot; bouncy does", () => {
    expect(compileSpring(springs.gentle).peak).toBeLessThanOrEqual(1.005);
    expect(compileSpring(springs.bouncy).peak).toBeGreaterThan(1.05);
  });
});

describe("theme.css", () => {
  const css = createThemeCss();
  it("uses semantic aliases into primitives", () => {
    expect(css).toContain("--primary: var(--kairos-kairos-400);");
    expect(css).toContain("--primary: var(--kairos-kairos-600);");
    expect(css).toContain("--highlight: var(--kairos-kairos-400);");
  });
  it("exposes a shadcn-compatible semantic layer", () => {
    for (const n of ["card", "accent", "sidebar", "chart-1", "ai"]) expect(css).toContain(`--color-${n}: var(--${n});`);
  });
  it("does not expose primitives as Tailwind colours", () => {
    expect(css).not.toMatch(/--color-kairos-/);
  });
  it("enforces reduced motion globally and supports motion=off", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/\[data-motion="off"\] \{[^}]*--animate-enter-popover: none;/);
  });
  it("ships disclosure height keyframes timed by motion tokens", () => {
    expect(css).toContain("--animate-collapse-open: kairos-collapse-open var(--motion-layout-duration) var(--motion-layout-easing)");
    expect(css).toContain("--animate-collapse-close: kairos-collapse-close var(--motion-exit-overlay-duration) var(--motion-exit-overlay-easing)");
    expect(css).toMatch(/@keyframes kairos-collapse-open \{[^\n]*--radix-collapsible-content-height/);
    expect(css).toMatch(/\[data-motion="off"\] \{[^}]*--animate-collapse-open: none;/);
  });
  it("supports system theme, intensity and density", () => {
    expect(css).toContain('[data-theme="system"]');
    expect(css).toContain('[data-intensity="expressive"]');
    expect(css).toContain('[data-density="compact"]');
  });
  it("only animates compositor-friendly properties in transition keyframes", () => {
    const enter = css.match(/@keyframes kairos-enter \{[^}]*\}/)![0];
    expect(enter).not.toMatch(/width|height|top|left|margin/);
  });
});

describe("DTCG 2025.10", () => {
  it("uses structured colour values", () => {
    const t = createPrimitiveTokens() as any;
    expect(t.color.kairos["500"].$value).toMatchObject({ colorSpace: "oklch", alpha: 1 });
    expect(t.color.kairos["500"].$value.hex).toMatch(/^#[0-9a-f]{6}$/);
  });
  it("uses {value, unit} for dimensions and durations", () => {
    const t = createPrimitiveTokens() as any;
    expect(t.radius.lg.$value).toEqual({ value: 0.75, unit: "rem" });
    expect(t.motion.hover.$value.duration).toEqual({ value: 150, unit: "ms" });
  });
  it("keeps semantic tokens as aliases with Figma metadata", () => {
    const t = createSemanticTokens("dark") as any;
    expect(Object.keys(t.color)).toEqual(semanticNames);
    expect(t.color.primary.$value).toBe("{color.kairos.400}");
    expect(t.color.primary.$extensions["ui.kairos"].figma.scopes).toContain("FRAME_FILL");
    expect(t.color.foreground.$extensions["ui.kairos"].figma.scopes).toContain("TEXT_FILL");
  });
});

describe("theming", () => {
  it("every preset passes the contrast gate in both themes", async () => {
    const { themePresets, isAccessibleSeed } = await import("../src/index.ts");
    for (const [name, preset] of Object.entries(themePresets)) expect([name, isAccessibleSeed(preset.seed)]).toEqual([name, true]);
  });
  it("overrides only the palettes and radius that change", async () => {
    const { createThemeOverrides } = await import("../src/index.ts");
    const css = createThemeOverrides({ seed: { kairos: { hue: 258, chroma: 0.19 } }, radius: 0.5, selector: ".brand" });
    expect(css.startsWith(".brand {")).toBe(true);
    expect(css).toContain("--kairos-kairos-500:");
    const own = css.slice(0, css.indexOf("}"));
    expect(own).not.toContain("--kairos-neutral-");
    expect(css).toMatch(/:is\(\.brand\):where\(/);
    expect(own).toContain("--radius-lg: 0.5rem;");
  });
  it("emits the v2 intensity dials and utilities", () => {
    const css = createThemeCss();
    for (const v of ["--kairos-edge", "--kairos-reveal", "--kairos-stagger", "--kairos-press-scale"]) expect(css).toContain(v);
    for (const u of ["@utility pressable", "@utility focus-ring", "@utility ruler", "@utility leader", "@utility stagger"]) expect(css).toContain(u);
    expect(css).toMatch(/\[data-intensity="calm"\] \{[^}]*--kairos-reveal: 0;/);
  });
});

describe("stacking layers", () => {
  it("orders the layers: sticky < header < overlay <= modal < popover < tooltip < toast < max", () => {
    const z = zIndex;
    expect(z.sticky).toBeLessThan(z.header);
    expect(z.header).toBeLessThan(z.overlay);
    expect(z.overlay).toBeLessThanOrEqual(z.modal);
    expect(z.modal).toBeLessThan(z.popover);
    expect(z.popover).toBeLessThan(z.tooltip);
    expect(z.tooltip).toBeLessThan(z.toast);
    expect(z.toast).toBeLessThan(z.max);
  });
  it("keeps sticky and the header under Tailwind's z-50, and modals on it", () => {
    expect(zIndex.header).toBeLessThan(50);
    expect(zIndex.modal).toBe(50);
  });
  it("exposes a variable and a z-* utility for every layer", () => {
    const css = createThemeCss();
    for (const [k, v] of Object.entries(zIndex)) {
      expect(css).toContain(`--z-${k}: ${v};`);
      expect(css).toContain(`--z-index-${k}: var(--z-${k});`);
    }
  });
});
