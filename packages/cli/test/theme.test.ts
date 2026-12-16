import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Options } from "../src/commands.ts";
import { defaultColorSeed } from "@kairos-ds/tokens";
import { THEME_END, THEME_START, checkFonts, fontsModule, hexToOklch, mergeChoices, patchLayout, readFontData, readFontsModule, readThemeBlock, resolveTheme, theme, upsertThemeBlock } from "../src/theme.ts";

async function app(layout = 'import "./globals.css";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n') {
  const cwd = await mkdtemp(join(tmpdir(), "kairos-theme-"));
  await mkdir(join(cwd, "app"), { recursive: true });
  await writeFile(join(cwd, "package.json"), "{}");
  await writeFile(join(cwd, "app/globals.css"), '@import "tailwindcss";\n@import "@kairos-ds/tokens/theme.css";\n\nbody {}\n');
  await writeFile(join(cwd, "app/layout.tsx"), layout);
  const lines: string[] = [];
  const options: Options = { cwd, overwrite: false, dryRun: false, install: false, log: (l) => lines.push(l) };
  return { cwd, options, lines };
}

describe("theme helpers", () => {
  it("converts hex to OKLCH", () => {
    const blue = hexToOklch("#2f6fed");
    expect(blue.h).toBeGreaterThan(250);
    expect(blue.h).toBeLessThan(270);
    expect(blue.c).toBeGreaterThan(0.15);
    expect(hexToOklch("#fff").c).toBeLessThan(0.001);
    expect(() => hexToOklch("blue")).toThrow(/hex colour/);
  });

  it("builds seeds from a preset, a brand colour and a radius name", () => {
    expect(resolveTheme({ preset: "cobalt" }).radius).toBe(0.5);
    const custom = resolveTheme({ primary: "#2f6fed", neutral: "pure", radius: "large" });
    expect(custom.seed.kairos?.hue).toBeGreaterThan(250);
    expect(custom.seed.neutral).toEqual({ hue: 0, chroma: 0 });
    expect(custom.radius).toBe(0.75);
    expect(() => resolveTheme({ preset: "nope" })).toThrow(/Unknown preset/);
    expect(() => resolveTheme({ radius: "huge" })).toThrow(/isn't valid/);
  });

  it("inserts the block after the last import and replaces it on re-run", () => {
    const once = upsertThemeBlock('@import "tailwindcss";\n@import "@kairos-ds/tokens/theme.css";\n\nbody {}\n', ":root { --a: 1; }");
    expect(once.indexOf(THEME_START)).toBeGreaterThan(once.indexOf("theme.css"));
    const twice = upsertThemeBlock(once, ":root { --a: 2; }");
    expect(twice.split(THEME_START)).toHaveLength(2);
    expect(twice).toContain("--a: 2");
    expect(twice).not.toContain("--a: 1");
    expect(twice).toContain(THEME_END);
  });

  it("writes a next/font module with Kairos's variables", () => {
    const mod = fontsModule({ sans: "IBM Plex Sans", mono: "JetBrains Mono" })!;
    expect(mod).toContain('import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";');
    expect(mod).toContain('variable: "--font-kairos-sans"');
    expect(mod).toContain('variable: "--font-kairos-mono"');
    expect(fontsModule({})).toBeNull();
  });

  it("patches <html> with fonts, density and intensity, keeping existing classes", () => {
    const out = patchLayout('import x from "y";\n<html lang="en" className="antialiased">', { fontsImport: "./kairos-fonts", density: "compact", intensity: "calm" })!;
    expect(out).toContain('import { kairosFonts } from "./kairos-fonts";');
    expect(out).toContain("className={`${kairosFonts} antialiased`}");
    expect(out).toContain('data-density="compact"');
    expect(out).toContain('data-intensity="calm"');
    expect(patchLayout("<html className={cn(a, b)}>", { fontsImport: "./f" })).toBeNull();
  });
});

describe("kairos-ds theme", () => {
  it("writes colours, radius, fonts and density into an app", async () => {
    const { cwd, options, lines } = await app();
    await theme({ primary: "#1f7a4d", radius: "medium", fontSans: "Inter", density: "compact" }, options);
    const css = await readFile(join(cwd, "app/globals.css"), "utf8");
    expect(css).toContain(THEME_START);
    expect(css).toMatch(/--kairos-kairos-500: oklch\(/);
    expect(css).toContain("--radius-");
    expect(await readFile(join(cwd, "app/kairos-fonts.ts"), "utf8")).toContain("Inter({");
    const layout = await readFile(join(cwd, "app/layout.tsx"), "utf8");
    expect(layout).toContain("className={kairosFonts}");
    expect(layout).toContain('data-density="compact"');
    expect(lines.some((l) => l.startsWith("✓ app/globals.css"))).toBe(true);
  });

  it("turns even a pale brand colour into readable palettes", async () => {
    const { cwd, options } = await app();
    await theme({ primary: "#ffff66", neutral: "pure" }, options);
    expect(await readFile(join(cwd, "app/globals.css"), "utf8")).toContain(THEME_START);
  });

  it("asks for flags when not interactive and nothing was chosen", async () => {
    const { options } = await app();
    await expect(theme({}, { ...options, interactive: false })).rejects.toThrow(/Nothing to change.*--neutral/);
    await expect(theme({ neutral: "bogus" as never }, { ...options, interactive: false })).rejects.toThrow(/--neutral must be one of: tinted, warm, cool, pure/);
  });

  it("adds each run to the last instead of starting over", async () => {
    const { cwd, options, lines } = await app();
    const css = () => readFile(join(cwd, "app/globals.css"), "utf8");
    await theme({ preset: "cobalt" }, options);
    const cobalt = await css();
    await theme({ radius: "small" }, options);
    let now = await css();
    expect(readThemeBlock(now)?.choices).toEqual({ preset: "cobalt", radius: "small" });
    expect(now).toContain("--radius-lg: 0.25rem");
    // The cobalt colours are still there.
    const hue = /--kairos-kairos-500: [^;]+;/.exec(cobalt)![0];
    expect(now).toContain(hue);
    expect(lines.at(-3)).toMatch(/✓ app\/globals.css: preset "cobalt", radius 0.25rem; kept the preset from before/);
    await theme({ neutral: "warm" }, options);
    expect(readThemeBlock(await css())?.choices).toEqual({ preset: "cobalt", radius: "small", neutral: "warm" });
    await theme({ primary: "#0066ff" }, options);
    expect(readThemeBlock(await css())?.choices).toEqual({ preset: "cobalt", radius: "small", primary: "#0066ff" });
    // Back to the defaults: the block goes.
    lines.length = 0;
    await theme({ preset: "kairos" }, options);
    now = await css();
    expect(now).not.toContain(THEME_START);
    expect(now).toBe('@import "tailwindcss";\n@import "@kairos-ds/tokens/theme.css";\n\nbody {}\n');
    expect(lines[0]).toMatch(/✓ app\/globals.css: back to the Kairos colours/);
  });

  it("merges choices: a new preset replaces a brand colour, kairos clears", () => {
    expect(mergeChoices({ primary: "#123456", neutral: "warm", radius: "small" }, { preset: "grove" }).merged).toEqual({ preset: "grove", radius: "small" });
    expect(mergeChoices({ preset: "mono" }, { primary: "#0066ff" }).merged).toEqual({ preset: "mono", primary: "#0066ff" });
    expect(mergeChoices({ preset: "mono", radius: "large" }, { preset: "kairos" }).merged).toEqual({});
    expect(mergeChoices({ preset: "mono" }, { preset: "kairos", radius: "full" }).merged).toEqual({ radius: "full" });
  });

  it("refuses to discard hand edits to the block, or to update one of two blocks", async () => {
    const { cwd, options } = await app();
    await theme({ preset: "grove" }, options);
    const path = join(cwd, "app/globals.css");
    const css = await readFile(path, "utf8");
    await writeFile(path, css.replace(/--radius-lg: [^;]+;/, "--radius-lg: 9rem;"));
    await expect(theme({ radius: "small" }, options)).rejects.toThrow(/edited by hand.*--force/);
    await theme({ radius: "small", force: true }, options);
    expect(await readFile(path, "utf8")).not.toContain("9rem");
    await writeFile(path, `${css}\n${css.slice(css.indexOf(THEME_START))}`);
    await expect(theme({ radius: "large" }, options)).rejects.toThrow(/2 Kairos theme blocks/);
  });

  it("keeps the other font, and won't overwrite a fonts file it didn't write", async () => {
    const { cwd, options } = await app();
    await theme({ fontSans: "Inter" }, options);
    await theme({ fontMono: "JetBrains Mono", fontSubsets: ["latin", "latin-ext"] }, options);
    const mod = await readFile(join(cwd, "app/kairos-fonts.ts"), "utf8");
    expect(readFontsModule(mod)).toEqual({ generated: true, sans: "Inter", mono: "JetBrains Mono", subsets: ["latin", "latin-ext"] });
    await writeFile(join(cwd, "app/kairos-fonts.ts"), "export const mine = 1;\n");
    await expect(theme({ fontSans: "Inter" }, options)).rejects.toThrow(/wasn't made by kairos-ds theme/);
    await expect(theme({ fontSubsets: ["Latin Ext"] }, options)).rejects.toThrow(/isn't a subset name/);
  });

  it("leaves data-density set by code alone instead of duplicating it", async () => {
    const { cwd, options, lines } = await app('export default function L({ children, density }) {\n  return <html lang="en" data-density={density}><body>{children}</body></html>;\n}\n');
    const before = await readFile(join(cwd, "app/layout.tsx"), "utf8");
    await theme({ density: "compact" }, options);
    expect(await readFile(join(cwd, "app/layout.tsx"), "utf8")).toBe(before);
    expect(lines.join("\n")).toMatch(/Couldn't edit your root layout safely[\s\S]*data-density="compact"/);
  });

  it("says what a dry run would do, warns about a brand colour with no colour, and errors clearly without a layout", async () => {
    const { cwd, options, lines } = await app();
    const before = await readFile(join(cwd, "app/globals.css"), "utf8");
    await theme({ primary: "#ffffff", neutral: "pure", force: true }, { ...options, dryRun: true });
    expect(await readFile(join(cwd, "app/globals.css"), "utf8")).toBe(before);
    expect(lines.some((l) => l.startsWith("✓"))).toBe(false);
    expect(lines.some((l) => l.startsWith("→ would update app/globals.css"))).toBe(true);
    expect(lines.some((l) => /#ffffff has almost no colour/.test(l))).toBe(true);
    const bare = await mkdtemp(join(tmpdir(), "kairos-theme-"));
    await writeFile(join(bare, "package.json"), "{}");
    await expect(theme({ fontSans: "Inter" }, { ...options, cwd: bare })).rejects.toThrow(/nowhere to put the fonts/);
  });

  it("reads the <html> tag whole, with > inside an expression", async () => {
    const layout = 'import "./globals.css";\n\nexport default function L({ children, wide }) {\n  return (\n    <html lang="en" className={wide > 1 ? "wide" : "narrow"}>\n      <body>{children}</body>\n    </html>\n  );\n}\n';
    const { cwd, options } = await app(layout);
    await theme({ density: "compact" }, options);
    expect(await readFile(join(cwd, "app/layout.tsx"), "utf8")).toBe(layout.replace('"narrow"}>', '"narrow"} data-density="compact">'));
    // A className set by code can't take the fonts class: left alone, not broken.
    expect(patchLayout(layout, { fontsImport: "./kairos-fonts" })).toBeNull();
    expect(patchLayout('<html data-x={a > b ? "1" : "2"} className="dark">', { fontsImport: "./f" })).toBe('import { kairosFonts } from "./f";\n<html data-x={a > b ? "1" : "2"} className={`${kairosFonts} dark`}>');
  });

  it("adds the fonts class and import when the layout only mentions kairosFonts in a comment", () => {
    const out = patchLayout('import x from "y";\n// TODO: kairosFonts\n<html lang="en">', { fontsImport: "./kairos-fonts" })!;
    expect(out).toContain('import { kairosFonts } from "./kairos-fonts";');
    expect(out).toContain('<html lang="en" className={kairosFonts}>');
    // Already there: nothing to add.
    const done = 'import { kairosFonts } from "./kairos-fonts";\n<html className={kairosFonts}>';
    expect(patchLayout(done, { fontsImport: "./kairos-fonts" })).toBe(done);
  });

  it("refuses a theme block that lost its end marker, even with --force", async () => {
    const { cwd, options } = await app();
    await theme({ preset: "grove" }, options);
    const path = join(cwd, "app/globals.css");
    const broken = (await readFile(path, "utf8")).replace(THEME_END, "") + "\n.mine { color: red; }\n";
    await writeFile(path, broken);
    expect(readThemeBlock(broken)?.unterminated).toBe(true);
    await expect(theme({ preset: "cobalt", force: true }, options)).rejects.toThrow(/not its end/);
    expect(await readFile(path, "utf8")).toBe(broken);
    expect(() => upsertThemeBlock(broken, ":root {}")).toThrow(/not its end/);
  });

  it("tints the neutrals with the brand hue in use when no --primary is given", () => {
    const tinted = resolveTheme({ neutral: "tinted" }).seed.neutral;
    expect(tinted).toEqual({ hue: defaultColorSeed.kairos.hue, chroma: 0.01 });
    expect(tinted).not.toEqual(resolveTheme({ neutral: "warm" }).seed.neutral);
    expect(resolveTheme({ preset: "cobalt", neutral: "tinted" }).seed.neutral).toEqual({ hue: 258, chroma: 0.01 });
    expect(resolveTheme({ preset: "mono", neutral: "tinted" }).seed.neutral).toEqual({ hue: 0, chroma: 0 });
  });

  it("checks every target before the first write", async () => {
    const { cwd, options } = await app();
    const cssBefore = await readFile(join(cwd, "app/globals.css"), "utf8");
    await writeFile(join(cwd, "app/kairos-fonts.ts"), "export const mine = 1;\n");
    await expect(theme({ preset: "cobalt", fontSans: "Inter" }, options)).rejects.toThrow(/wasn't made by kairos-ds theme/);
    expect(await readFile(join(cwd, "app/globals.css"), "utf8")).toBe(cssBefore);
  });

  it("says --font-subsets needs a font, and keeps it with the fonts file there", async () => {
    const { cwd, options } = await app();
    await expect(theme({ fontSubsets: ["latin"] }, options)).rejects.toThrow(/--font-sans or --font-mono/);
    expect(existsSync(join(cwd, "app/kairos-fonts.ts"))).toBe(false);
    await theme({ fontSans: "Inter" }, options);
    await theme({ fontSubsets: ["latin", "latin-ext"] }, options);
    expect(readFontsModule(await readFile(join(cwd, "app/kairos-fonts.ts"), "utf8")).subsets).toEqual(["latin", "latin-ext"]);
  });

  it("names a static font's weights and refuses a subset it lacks, from the project's next/font data", async () => {
    const { cwd, options } = await app();
    const next = join(cwd, "node_modules/next");
    await mkdir(join(next, "dist/compiled/@next/font/dist/google"), { recursive: true });
    await writeFile(join(next, "package.json"), '{ "name": "next", "version": "16.0.0" }');
    await writeFile(
      join(next, "dist/compiled/@next/font/dist/google/font-data.json"),
      JSON.stringify({
        Inter: { weights: ["100", "400", "900", "variable"], subsets: ["latin", "latin-ext", "cyrillic"] },
        Pacifico: { weights: ["400"], subsets: ["latin", "latin-ext"] },
      }),
    );
    expect(Object.keys(readFontData(cwd) ?? {})).toEqual(["Inter", "Pacifico"]);
    await expect(theme({ fontSans: "Inter", fontSubsets: ["arabic"] }, options)).rejects.toThrow(/Inter has no arabic subset.*latin, latin-ext, cyrillic/);
    expect(existsSync(join(cwd, "app/kairos-fonts.ts"))).toBe(false);
    await expect(theme({ fontSans: "Nope Sans" }, options)).rejects.toThrow(/no Google family called "Nope Sans"/);
    await theme({ fontSans: "Pacifico" }, options);
    const mod = await readFile(join(cwd, "app/kairos-fonts.ts"), "utf8");
    expect(mod).toContain('Pacifico({ subsets: ["latin"], weight: ["400"], variable: "--font-kairos-sans"');
    expect(readFontsModule(mod)).toMatchObject({ sans: "Pacifico", subsets: ["latin"] });
    await theme({ fontSans: "Inter" }, options);
    expect(await readFile(join(cwd, "app/kairos-fonts.ts"), "utf8")).not.toContain("weight");
    expect(checkFonts([{ family: "Inter", flag: "--font-sans" }], ["latin"], null)).toEqual({});
  });
});

describe("theme: layouts and stylesheets it must not break", () => {
  it("reads attributes with spaces around = and single quotes instead of duplicating them", () => {
    const out = patchLayout('<html className = "foo" data-density = \'spacious\'>', { fontsImport: "./kairos-fonts", density: "compact" })!;
    expect(out).toBe('import { kairosFonts } from "./kairos-fonts";\n<html className={`${kairosFonts} foo`} data-density="compact">');
    expect(patchLayout('<html className="a" className="b">', { fontsImport: "./f" })).toBeNull();
  });

  it("only counts kairosFonts read in className and a plain value import of it", () => {
    // A title that mentions it is no class.
    expect(patchLayout('<html title="kairosFonts">', { fontsImport: "./f" })).toBe('import { kairosFonts } from "./f";\n<html title="kairosFonts" className={kairosFonts}>');
    // A type import or another name under that alias: adding the import would clash, so leave it.
    expect(patchLayout('import type { kairosFonts } from "./f";\n<html>', { fontsImport: "./f" })).toBeNull();
    expect(patchLayout('import { type kairosFonts } from "./f";\n<html>', { fontsImport: "./f" })).toBeNull();
    expect(patchLayout('import { fonts as kairosFonts } from "./g";\n<html>', { fontsImport: "./f" })).toBeNull();
    // An alias of it binds another name: kairosFonts itself still needs importing.
    expect(patchLayout('import { kairosFonts as kf } from "./f";\n<html className={kf}>', { fontsImport: "./f" })).toBeNull();
    expect(patchLayout('import { kairosFonts as kf } from "./f";\n<html>', { fontsImport: "./f" })).toBe(
      'import { kairosFonts as kf } from "./f";\nimport { kairosFonts } from "./f";\n<html className={kairosFonts}>',
    );
  });

  it("prints the manual step when it can't tell, exit 0 and the layout untouched", async () => {
    const layout = 'import type { kairosFonts } from "./kairos-fonts";\nexport default function L({ children }) {\n  return <html lang="en"><body>{children}</body></html>;\n}\n';
    const { cwd, options, lines } = await app(layout);
    await theme({ fontSans: "Inter" }, options);
    expect(await readFile(join(cwd, "app/layout.tsx"), "utf8")).toBe(layout);
    expect(lines.join("\n")).toMatch(/Couldn't edit your root layout safely[\s\S]*className=\{kairosFonts\}/);
  });

  it("reads the layout before writing anything", async () => {
    const { cwd, options } = await app();
    const css = await readFile(join(cwd, "app/globals.css"), "utf8");
    await rm(join(cwd, "app/layout.tsx"));
    await mkdir(join(cwd, "app/layout.tsx"));
    await expect(theme({ preset: "cobalt", fontSans: "Inter", density: "compact" }, options)).rejects.toThrow(/EISDIR/);
    expect(await readFile(join(cwd, "app/globals.css"), "utf8")).toBe(css);
    expect(existsSync(join(cwd, "app/kairos-fonts.ts"))).toBe(false);
  });

  it("puts the block after the last real @import, not inside a comment or a split rule", () => {
    const css = '@import "tailwindcss";\n@import\n  "@kairos-ds/tokens/theme.css";\n/*\n@import "old.css";\n*/\n\nbody {}\n';
    const out = upsertThemeBlock(css, ":root { --x: 1; }");
    expect(out.startsWith('@import "tailwindcss";\n@import\n  "@kairos-ds/tokens/theme.css";\n\n' + THEME_START)).toBe(true);
    expect(out).toContain(`${THEME_END}\n/*\n@import "old.css";\n*/`);
  });

  it("loads a family that declares no subsets without any", async () => {
    const data = { "Playwrite AR": { weights: ["100", "400", "variable"], subsets: [] }, Inter: { weights: ["variable"], subsets: ["latin"] } };
    expect(checkFonts([{ family: "Playwrite AR", flag: "--font-sans" }], ["latin"], data)).toEqual({});
    const mod = fontsModule({ sans: "Playwrite AR", mono: "Inter", noSubsets: ["Playwrite AR"] })!;
    expect(mod).toContain('Playwrite_AR({ variable: "--font-kairos-sans", display: "swap" })');
    expect(mod).toContain('Inter({ subsets: ["latin"], variable: "--font-kairos-mono"');
    const { cwd, options } = await app();
    const next = join(cwd, "node_modules/next");
    await mkdir(join(next, "dist/compiled/@next/font/dist/google"), { recursive: true });
    await writeFile(join(next, "package.json"), '{ "name": "next", "version": "16.0.0" }');
    await writeFile(join(next, "dist/compiled/@next/font/dist/google/font-data.json"), JSON.stringify(data));
    await theme({ fontSans: "Playwrite AR" }, options);
    expect(await readFile(join(cwd, "app/kairos-fonts.ts"), "utf8")).toContain('Playwrite_AR({ variable: "--font-kairos-sans"');
  });
});
