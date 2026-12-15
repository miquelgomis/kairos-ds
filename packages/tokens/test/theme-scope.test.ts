// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { compile } from "tailwindcss";
import { createThemeCss, createThemeOverrides, themePresets } from "../src/index.ts";
import { themeCondition, type SchemeMode, type ThemeKind } from "../src/theme-selectors.ts";

/** Builds a tree from attribute strings, outermost first ("" = no marker), returning the innermost element. */
function tree(...levels: string[]): HTMLElement {
  document.documentElement.removeAttribute("class");
  document.documentElement.removeAttribute("data-theme");
  document.body.replaceChildren();
  let parent: HTMLElement = document.body;
  let el = document.documentElement as HTMLElement;
  levels.forEach((attrs, i) => {
    el = i === 0 ? document.documentElement : document.createElement("div");
    for (const part of attrs.split(" ").filter(Boolean)) {
      if (part.startsWith("theme=")) el.setAttribute("data-theme", part.slice(6));
      else el.classList.add(part);
    }
    if (i > 0) {
      parent.append(el);
      parent = el;
    }
  });
  return el;
}

const kindOf = (el: Element, mode: SchemeMode): ThemeKind | "both" | "none" => {
  const d = el.matches(themeCondition("dark", mode));
  const l = el.matches(themeCondition("light", mode));
  return d && l ? "both" : d ? "dark" : l ? "light" : "none";
};

describe("nearest theme", () => {
  const cases: Array<[string[], SchemeMode, ThemeKind]> = [
    [[""], "light", "dark"], // unmarked root is dark, like the tokens
    [["", ""], "light", "dark"],
    [["theme=light", ""], "dark", "light"],
    [["theme=system", ""], "dark", "dark"],
    [["theme=system", ""], "light", "light"],
    [["theme=light", "dark", ""], "light", "dark"], // nested dark in a light page
    [["", "light", ""], "dark", "light"],
    [["", "light"], "dark", "light"], // the element's own marker
    [["theme=light", "theme=dark"], "light", "dark"],
    [["", "light", "dark", ""], "light", "dark"], // three levels
    [["theme=light", "theme=system", ""], "dark", "dark"], // system inside light follows the OS
  ];
  it.each(cases)("%j with OS %s is %s", (levels, mode, want) => {
    expect(kindOf(tree(...levels), mode)).toBe(want);
  });
});

describe("theme.css", () => {
  const css = createThemeCss();

  it("dark: and light: follow system, the default and nesting", async () => {
    const compiler = await compile(`${css}\n@tailwind utilities;`);
    const out = compiler.build(["dark:bg-primary", "light:bg-card"]);
    expect(out).toMatch(/@media \(prefers-color-scheme: dark\)/);
    expect(out).toContain('[data-theme="system"]');
    expect(out).toContain(":not(:where(:where(.light");
  });

  it("resets density, intensity and motion in a subtree", () => {
    expect(css).toContain('[data-density="comfortable"]');
    expect(css).toContain('[data-intensity="subtle"]');
    expect(css).toMatch(/\[data-motion="full"\] \{[^}]*--kairos-enter-y: 4px;[^}]*--default-transition-duration: 150ms;/);
  });

  it("system follows a dark OS inside a light page", () => {
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{\s*\[data-theme="system"\] \{\s*color-scheme: dark;/);
  });
});

describe("createThemeOverrides with a selector", () => {
  it("themes the element by its own data-theme or class too", () => {
    const out = createThemeOverrides({ seed: themePresets.cobalt.seed, selector: ".preset-cobalt" });
    document.head.innerHTML = "";
    // Ignore the media wrapper: jsdom picks rules by selector, so read the selectors per mode.
    for (const mode of ["dark", "light"] as const) {
      const block = out.split("@media").find((b) => b.includes(`prefers-color-scheme: ${mode}`))!;
      const selectors = [...block.matchAll(/^ {2}(\S.*) \{$/gm)].map((m) => m[1]!);
      const [darkSel, lightSel] = selectors;
      const el = tree("", "light preset-cobalt");
      expect(el.matches(lightSel!)).toBe(true);
      expect(el.matches(darkSel!)).toBe(false);
      const nested = tree("theme=light", "theme=dark", "preset-cobalt");
      expect(nested.matches(darkSel!)).toBe(true);
      expect(nested.matches(lightSel!)).toBe(false);
    }
  });

  it("rejects bad input instead of writing invalid CSS", () => {
    expect(() => createThemeOverrides({ radius: Number.NaN })).toThrow(/radius/);
    expect(() => createThemeOverrides({ radius: -1 })).toThrow(/radius/);
    expect(() => createThemeOverrides({ seed: { kairos: { hue: 200 } as never } })).toThrow(/chroma/);
    expect(() => createThemeOverrides({ seed: { kairos: { hue: 200, chroma: Number.NaN } } })).toThrow(/chroma/);
    expect(() => createThemeOverrides({ seed: { kairos: { hue: 200, chroma: 0.1, curve: "wavy" as never } } })).toThrow(/curve/);
    expect(() => createThemeOverrides({ seed: { brand: { hue: 1, chroma: 0.1 } } as never })).toThrow(/Unknown palette/);
    expect(() => createThemeOverrides({ radius: 0.5, selector: "" })).toThrow(/selector/);
    expect(() => createThemeCss({ radius: Infinity })).toThrow(/radius/);
  });
});

describe("contrast gate covers marks and hover", async () => {
  const { checkContrast, createPalettes, defaultColorSeed } = await import("../src/index.ts");
  it.each(Object.entries(themePresets))("%s: warning icons, chart series and primary hover pass in both themes", (_, preset) => {
    const results = checkContrast(createPalettes({ ...defaultColorSeed, ...preset.seed }));
    const pairs = results.filter((r) => /^(warning|chart-\d)$/.test(r.fg) || r.bg === "primary-hover");
    expect(pairs.length).toBe(2 * (2 + 10 + 1));
    expect(pairs.filter((r) => !r.pass)).toEqual([]);
  });
});
