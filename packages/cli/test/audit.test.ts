// Repros from the external audit of kairos-ds 0.4.9: each left a project that didn't compile.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { add, init, propMisfits, type Options } from "../src/commands.ts";
import { createHandler } from "../src/mcp.ts";
import { componentMarkdown, findComponent, findProjectConfigs, localizeExample, type ExportsIndex, type Manifest } from "../src/mcp-data.ts";
import { importInsertionPoint, patchLayout, theme } from "../src/theme.ts";
import { validateCode } from "../src/validate.ts";

const uiDist = join(import.meta.dirname, "../../ui/dist");
const manifestPath = join(uiDist, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Manifest;
const components = manifest.components;
const exportsIndex = JSON.parse(readFileSync(join(uiDist, "exports.json"), "utf8")) as ExportsIndex;
const registry = join(uiDist, "registry");
const aliases = { components: "@/components/ui", lib: "@/lib", utils: "@/lib/utils" };

beforeAll(() => {
  vi.stubEnv("npm_config_user_agent", "");
});

const call = async (handle: ReturnType<typeof createHandler>, name: string, args: Record<string, unknown>) => {
  const res = (await handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } })) as {
    result: { content: { text: string }[]; isError?: boolean };
  };
  return res.result.content[0]!.text;
};

async function cliProject(dir?: string) {
  const cwd = dir ?? (await mkdtemp(join(tmpdir(), "kairos-audit-")));
  await mkdir(cwd, { recursive: true });
  await writeFile(join(cwd, "kairos.json"), JSON.stringify({ registry: "x", css: "app/globals.css", aliases }));
  return cwd;
}

describe("3. HumanCallStatus: a type in a lib module doesn't take the component's import", () => {
  it("get_component imports the component from its copy, not from lib/callhuman where it is only a type", async () => {
    const cwd = await cliProject();
    const md = await call(createHandler({ cwd, manifest: manifestPath }), "get_component", { name: "human-call" });
    const importLine = md.split("\n").find((l) => l.startsWith("- Import (this project"))!;
    expect(importLine).toMatch(/import \{[^}]*\bHumanCallStatus\b[^}]*\} from "@\/components\/ui\/human-call"/);
    expect(importLine).not.toMatch(/\{[^}]*\bHumanCallStatus\b[^}]*\} from "@\/lib\/kairos\/callhuman"/);
  });

  it("keeps a type import going to the lib module that owns the type", () => {
    const c = findComponent(components, "human-call")!;
    const ctx = { components, modules: exportsIndex.modules, moduleTypes: exportsIndex.moduleTypes };
    const project = { file: "kairos.json", aliases };
    expect(localizeExample('import { HumanCallStatus } from "@kairos-ds/ui";', c, project, ctx)).toBe('import { HumanCallStatus } from "@/components/ui/human-call";');
    expect(localizeExample('import type { HumanCallStatus } from "@kairos-ds/ui";', c, project, ctx)).toBe('import type { HumanCallStatus } from "@/lib/kairos/callhuman";');
    // themeScript is a value in lib/theme-script: still the lib module, as in 0.4.8.
    expect(localizeExample('import { themeScript } from "@kairos-ds/ui/theme-toggle";', c, project, ctx)).toBe('import { themeScript } from "@/lib/kairos/theme-script";');
  });

  it("validate_code checks a CLI project's imports against where each name is a value", async () => {
    const cwd = await cliProject();
    const handle = createHandler({ cwd, manifest: manifestPath });
    const bad = await call(handle, "validate_code", { code: 'import { HumanCallStatus } from "@/lib/kairos/callhuman";\n\nexport const A = () => <HumanCallStatus />;\n' });
    expect(bad).toMatch(/HumanCallStatus is only a type in "@\/lib\/kairos\/callhuman"/);
    expect(bad).toContain('"@/components/ui/human-call"');
    const typeOnly = await call(handle, "validate_code", { code: 'import type { HumanCallStatus } from "@/lib/kairos/callhuman";\n\nexport type S = HumanCallStatus;\n' });
    expect(typeOnly).toMatch(/^No problems found/);
    const good = await call(handle, "validate_code", { code: 'import { HumanCall, HumanCallStatus } from "@/components/ui/human-call";\n\nexport const A = () => <HumanCall><HumanCallStatus /></HumanCall>;\n' });
    expect(good).not.toMatch(/HumanCallStatus/);
    const wrong = await call(handle, "validate_code", { code: 'import { Button } from "@/components/ui/approval";\n' });
    expect(wrong).toContain('Button is exported from "@/components/ui/button", not "@/components/ui/approval"');
    // A file of the project's own that Kairos never wrote is none of its business.
    expect(await call(handle, "validate_code", { code: 'import { Whatever } from "@/components/ui/my-own-thing";\n' })).toMatch(/^No problems found/);
  });

  it("the lib/callhuman import the MCP gave in 0.4.9 is an error, without the MCP too", () => {
    const code = 'import { HumanCallStatus } from "@/lib/kairos/callhuman";\n';
    const project = { file: "kairos.json", aliases };
    const findings = validateCode(code, components, exportsIndex, { projects: [project], modules: exportsIndex.modules, moduleTypes: exportsIndex.moduleTypes });
    expect(findings.map((f) => f.rule)).toEqual(["type-as-value"]);
    expect(validateCode(code, components, exportsIndex)).toEqual([]); // no kairos.json: not a Kairos path
  });
});

describe("4. add stops when a kept component has another API", () => {
  // An older shadcn button: no "primary" variant, no pending prop.
  const shadcnButton =
    'import * as React from "react"\nimport { cva, type VariantProps } from "class-variance-authority"\nimport { cn } from "@/lib/utils"\n\nconst buttonVariants = cva("inline-flex", {\n  variants: {\n    variant: { default: "bg-primary text-primary-foreground", destructive: "", outline: "", secondary: "", ghost: "", link: "" },\n    size: { default: "h-9", sm: "h-8", lg: "h-10", icon: "size-9" },\n  },\n})\n\nexport interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {\n  asChild?: boolean\n}\n\nconst Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => (\n  <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />\n))\nButton.displayName = "Button"\n\nexport { Button, buttonVariants }\n';

  async function shadcnApp() {
    const cwd = await mkdtemp(join(tmpdir(), "kairos-audit-shadcn-"));
    await mkdir(join(cwd, "app"), { recursive: true });
    await mkdir(join(cwd, "components/ui"), { recursive: true });
    await writeFile(join(cwd, "package.json"), JSON.stringify({ dependencies: { next: "16.0.0", tailwindcss: "^4.1.0" } }));
    await writeFile(join(cwd, "tsconfig.json"), '{ "compilerOptions": { "paths": { "@/*": ["./*"] } } }');
    await writeFile(join(cwd, "app/globals.css"), '@import "tailwindcss";\n');
    await writeFile(join(cwd, "components/ui/button.tsx"), shadcnButton);
    const lines: string[] = [];
    const options: Options = { cwd, registry, overwrite: false, dryRun: false, install: false, log: (l) => lines.push(l) };
    await init(options);
    return { cwd, options, lines };
  }

  it("refuses data-export-request and filter-panel next to an old shadcn button, writing nothing", async () => {
    const { cwd, options } = await shadcnApp();
    const error = await add(["data-export-request", "filter-panel"], options).then(
      () => null,
      (e: unknown) => (e instanceof Error ? e.message : String(e)),
    );
    expect(error).toMatch(/components\/ui\/button\.tsx has another API/);
    expect(error).toContain('<Button variant="primary">');
    expect(error).toContain("--overwrite");
    expect(existsSync(join(cwd, "components/ui/data-export-request.tsx"))).toBe(false);
    expect(existsSync(join(cwd, "components/ui/filter-panel.tsx"))).toBe(false);
    expect(await readFile(join(cwd, "components/ui/button.tsx"), "utf8")).toBe(shadcnButton);
  });

  it("exits non-zero from the command line", async () => {
    const { cwd } = await shadcnApp();
    const run = spawnSync(process.execPath, [join(import.meta.dirname, "../src/index.ts"), "add", "data-export-request", "filter-panel", "--registry", registry, "--no-install"], {
      cwd,
      encoding: "utf8",
    });
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/has another API[\s\S]*--overwrite/);
  });

  it("goes ahead with --overwrite, and when the kept button takes what the copies pass", async () => {
    const { cwd, options } = await shadcnApp();
    await add(["data-export-request"], { ...options, overwrite: true });
    expect(existsSync(join(cwd, "components/ui/data-export-request.tsx"))).toBe(true);
    // Kairos's own button, edited by hand (a comment): kept, and compatible.
    const button = join(cwd, "components/ui/button.tsx");
    await writeFile(button, `// ours\n${await readFile(button, "utf8")}`);
    await add(["filter-panel"], options);
    expect(existsSync(join(cwd, "components/ui/filter-panel.tsx"))).toBe(true);
  });

  it("reads literal props only: DOM props, comparisons and callbacks don't count", () => {
    const kairos = 'const v = cva("", { variants: { variant: { primary: "", secondary: "", ghost: "" } } });\nexport function Button({ variant, pending, asChild, ...props }: { variant?: string; pending?: boolean; asChild?: boolean }) {}';
    const kept = 'const v = cva("", { variants: { variant: { default: "bg-primary", ghost: "" } } });\nexport function Button({ variant, asChild, ...props }) {}';
    const use = (jsx: string) => propMisfits(`import { Button } from "@/components/ui/button";\n${jsx}`, "@/components/ui/button", kept, kairos);
    expect(use('<Button variant="ghost" type="submit" onClick={() => go("primary")} />')).toEqual([]);
    expect(use('<Button variant={busy ? "primary" : "ghost"} />')).toEqual(['<Button variant="primary">']);
    expect(use('<Button variant={status === "primary" ? "ghost" : "ghost"} />')).toEqual([]);
    expect(use("<Button pending={busy} asChild />")).toEqual(["<Button pending>"]);
  });
});

describe('5. theme in a "use client" layout without semicolons', () => {
  const layout = '"use client"\n\nimport { useState } from "react"\nimport {\n  Toaster,\n} from "@kairos-ds/ui"\nimport "./globals.css"\n\nexport default function RootLayout({ children }) {\n  const [x] = useState(0)\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  )\n}\n';

  it("inserts the fonts import after the last import, with the directive still first", () => {
    const out = patchLayout(layout, { fontsImport: "./kairos-fonts" })!;
    expect(out.startsWith('"use client"\n')).toBe(true);
    expect(out).toContain('import "./globals.css"\nimport { kairosFonts } from "./kairos-fonts";\n');
    expect(out).toContain("<html lang=\"en\" className={kairosFonts}>");
  });

  it("goes after the directive when there are no imports, and at the top when there is nothing", () => {
    const point = (code: string) => code.slice(0, importInsertionPoint(code));
    expect(point("'use client';\nexport default 1")).toBe("'use client';");
    expect(point("export default 1")).toBe("");
    expect(point('import a from "a"\nimport type { B } from "b"\nconst c = "use client"')).toBe('import a from "a"\nimport type { B } from "b"');
    const out = patchLayout('"use client"\nexport default function L({ children }) {\n  return <html lang="en"><body>{children}</body></html>\n}\n', { fontsImport: "./f" })!;
    expect(out.startsWith('"use client"\nimport { kairosFonts } from "./f";\n')).toBe(true);
  });

  it("theme writes a layout that still starts with the directive", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "kairos-audit-theme-"));
    await mkdir(join(cwd, "app"), { recursive: true });
    await writeFile(join(cwd, "package.json"), "{}");
    await writeFile(join(cwd, "app/globals.css"), '@import "tailwindcss";\n@import "@kairos-ds/tokens/theme.css";\n');
    await writeFile(join(cwd, "app/layout.tsx"), layout);
    await theme({ fontSans: "Inter" }, { cwd, overwrite: false, dryRun: false, install: false, log: () => {} });
    const out = await readFile(join(cwd, "app/layout.tsx"), "utf8");
    expect(out.startsWith('"use client"')).toBe(true);
    expect(out.indexOf("kairosFonts } from")).toBeGreaterThan(out.indexOf('import "./globals.css"'));
  });
});

describe("7. the MCP at a monorepo root", () => {
  async function monorepo(apps: string[]) {
    const root = await mkdtemp(join(tmpdir(), "kairos-audit-mono-"));
    await writeFile(join(root, "package.json"), "{}");
    for (const app of apps) await cliProject(join(root, app));
    // Never read: dependencies and git internals.
    await cliProject(join(root, "node_modules/some-pkg"));
    await cliProject(join(root, ".git/x"));
    return root;
  }

  it("finds kairos.json below, bounded and skipping node_modules and .git", async () => {
    const root = await monorepo(["apps/web"]);
    expect((await findProjectConfigs(root)).map((p) => p.below)).toEqual(["apps/web"]);
    await cliProject(join(root, "a/b/c/d/e"));
    expect((await findProjectConfigs(root)).map((p) => p.below)).toEqual(["apps/web"]);
    // At or above wins, and is no guess.
    expect((await findProjectConfigs(join(root, "apps/web/src")))[0]!.below).toBeUndefined();
  });

  it("gives both import styles from the root, and the CLI ones with --cwd", async () => {
    const root = await monorepo(["apps/web"]);
    const md = await call(createHandler({ cwd: root, manifest: manifestPath }), "get_component", { name: "button" });
    expect(md).toContain('- Import, npm package (a workspace that installs @kairos-ds/ui): `import { Button');
    expect(md).toMatch(/- Import, CLI \(apps\/web\/ has a kairos\.json[^\n]*`import \{ Button[^`]*\} from "@\/components\/ui\/button"`/);
    expect(md).toContain("--cwd <app>");
    const search = await call(createHandler({ cwd: root, manifest: manifestPath }), "search_components", { query: "button" });
    expect(search).toMatch(/from "@kairos-ds\/ui" \(npm package\) or "@\/components\/ui\/button" \(CLI, apps\/web\/\)/);
    const app = await call(createHandler({ cwd: join(root, "apps/web"), manifest: manifestPath }), "get_component", { name: "button" });
    expect(app).toContain("- Import (this project has a kairos.json");
  });

  it("with several apps, names each; validate_code checks their copies", async () => {
    const root = await monorepo(["apps/admin", "apps/web"]);
    const handle = createHandler({ cwd: root, manifest: manifestPath });
    const md = await call(handle, "get_component", { name: "approval" });
    expect(md).toContain("- Import, CLI (apps/admin/");
    expect(md).toContain("- Import, CLI (apps/web/");
    const found = await call(handle, "validate_code", { code: 'import { HumanCallStatus } from "@/lib/kairos/callhuman";\n' });
    expect(found.match(/only a type/g)).toHaveLength(1);
  });

  it("with none anywhere, answers as for the package", async () => {
    const root = await mkdtemp(join(tmpdir(), "kairos-audit-none-"));
    const md = componentMarkdown(findComponent(components, "button")!, null, { projects: (await findProjectConfigs(root)) });
    expect(md).toContain('- Import: `import { Button');
  });
});
