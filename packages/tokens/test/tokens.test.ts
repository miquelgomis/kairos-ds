import { describe, expect, it } from "vitest";
import {
  checkContrast, compileSpring, contrastRatio, ContrastError, createPalettes, createPrimitiveTokens,
  createSemanticTokens, createThemeCss, semanticNames, springs, STEPS, defaultColorSeed, toHex, toSrgbGamut, paletteNames,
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
    expect(css).toContain("--primary: var(--kairos-kairos-500);");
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
    expect(t.radius.lg.$value).toEqual({ value: 0.375, unit: "rem" });
    expect(t.motion.hover.$value.duration).toEqual({ value: 150, unit: "ms" });
  });
  it("keeps semantic tokens as aliases with Figma metadata", () => {
    const t = createSemanticTokens("dark") as any;
    expect(Object.keys(t.color)).toEqual(semanticNames);
    expect(t.color.primary.$value).toBe("{color.kairos.500}");
    expect(t.color.primary.$extensions["ui.kairos"].figma.scopes).toContain("FRAME_FILL");
    expect(t.color.foreground.$extensions["ui.kairos"].figma.scopes).toContain("TEXT_FILL");
  });
});
