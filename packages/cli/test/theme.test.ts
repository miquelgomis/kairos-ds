import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Options } from "../src/commands.ts";
import { THEME_END, THEME_START, fontsModule, hexToOklch, patchLayout, resolveTheme, theme, upsertThemeBlock } from "../src/theme.ts";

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
});
