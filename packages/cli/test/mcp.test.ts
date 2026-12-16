import { readdirSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { describe, expect, it } from "vitest";
import { checkArgs, createHandler, serve, staleNote, tokenText, tools } from "../src/mcp.ts";
import { checkManifest, componentMarkdown, entryPeers, withExports, findComponent, findLocalManifest, findProjectConfig, loadManifest, localizeExample, searchComponents, type ExportsIndex, type Manifest } from "../src/mcp-data.ts";
import { jsxElements, validateCode } from "../src/validate.ts";

const manifestPath = join(import.meta.dirname, "../../ui/dist/manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Manifest;
const components = manifest.components;
const exportsIndex = JSON.parse(readFileSync(join(import.meta.dirname, "../../ui/dist/exports.json"), "utf8")) as ExportsIndex;

const call = async (handle: ReturnType<typeof createHandler>, name: string, args: Record<string, unknown>) => {
  const res = (await handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } })) as {
    result: { content: { text: string }[]; isError?: boolean };
  };
  return { text: res.result.content[0]!.text, isError: Boolean(res.result.isError) };
};

describe("data", () => {
  it("knows other libraries' names and shorthand, and suggests a slug for a one-word typo", async () => {
    const top = (q: string) => searchComponents(components, q)[0]?.component.slug;
    expect(top("sonner")).toBe("toast");
    expect(top("btn")).toBe("button");
    expect(top("infinite scroll")).toBe("data-table");
    expect(top("virtual list")).toBe("data-table");
    const handle = createHandler({ cwd: tmpdir(), manifest: manifestPath });
    expect((await call(handle, "search_components", { query: "buton" })).text).toContain("Did you mean button");
  });

  it("checks a manifest's shape once: clear errors, defaults, first slug wins", () => {
    expect(() => checkManifest({ components: [{ name: "X" }] }, "m.json")).toThrow("component 1 has no name or slug");
    const m = checkManifest({ components: [{ name: "Minimal", slug: "minimal" }, { name: "Again", slug: "minimal" }] }, "m.json");
    expect(m.version).toBe("unknown version");
    expect(m.components).toHaveLength(1);
    expect(searchComponents(m.components, "minimal")[0]!.component.name).toBe("Minimal");
    expect(componentMarkdown(m.components[0]!)).toContain("# Minimal");
  });

  it("finds components by slug, name and part name", () => {
    expect(findComponent(components, "combobox")?.slug).toBe("combobox");
    expect(findComponent(components, "Bar Chart")?.slug).toBe("bar-chart");
    expect(findComponent(components, "BarChart")?.slug).toBe("bar-chart");
    expect(findComponent(components, "nothing-like-this")).toBeUndefined();
  });

  it("ranks components for a need in plain words", () => {
    expect(searchComponents(components, "searchable select").map((r) => r.component.slug)).toContain("combobox");
    expect(searchComponents(components, "approval")[0]!.component.slug).toBe("approval");
    expect(searchComponents(components, "approve")[0]!.component.slug).toBe("approval");
    expect(searchComponents(components, "approve irreversible agent action")[0]!.component.slug).toBe("approval");
    expect(searchComponents(components, "pais bandera").length).toBeGreaterThanOrEqual(0);
    expect(searchComponents(components, "country flag").map((r) => r.component.slug)).toContain("country-flag");
    expect(searchComponents(components, "")).toEqual([]);
  });

  it("imports only names the entry really exports", () => {
    for (const c of components) {
      expect(c.exports?.length, c.slug).toBeGreaterThan(0);
      for (const name of c.exports!) expect(exportsIndex.entries[c.importPath ?? "@kairos-ds/ui"], `${c.slug}: ${name}`).toContain(name);
    }
    expect(findComponent(components, "toast")!.exports).toContain("toast");
  });

  it("copies files whose imports, static and dynamic, all go through the app's aliases", () => {
    const dir = join(import.meta.dirname, "../../ui/dist/registry");
    for (const name of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json")) {
      const item = JSON.parse(readFileSync(join(dir, name), "utf8")) as { files?: { content: string }[] };
      for (const f of item.files ?? []) expect(f.content, name).not.toMatch(/(?:from |import\()"\.\.?\/|(?:from |import\()"[^"]*\.tsx?"/);
    }
  });

  it("declares only the npm packages each copied file imports", () => {
    const dir = join(import.meta.dirname, "../../ui/dist/registry");
    for (const name of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json")) {
      const item = JSON.parse(readFileSync(join(dir, name), "utf8")) as { dependencies?: string[]; files?: { content: string }[] };
      const specs = (item.files ?? []).flatMap((f) => [...f.content.matchAll(/(?:from|import)\s*\(?\s*["']([^"'.@/][^"']*|@[^"'/]+\/[^"']+)["']/g)].map((m) => m[1]!));
      for (const dep of item.dependencies ?? []) expect(specs.some((s) => s === dep || s.startsWith(`${dep}/`)), `${name}: ${dep}`).toBe(true);
    }
  });

  it("declares the registry dependencies the registry installs", () => {
    for (const c of components) {
      const item = JSON.parse(readFileSync(join(import.meta.dirname, `../../ui/dist/registry/${c.slug}.json`), "utf8")) as { registryDependencies: string[] };
      expect([...(c.registryDependencies ?? [])].sort(), c.slug).toEqual([...item.registryDependencies].sort());
    }
  });

  it("gives the shadcn CLI absolute dependency URLs and Kairos's own cn()", () => {
    const read = (name: string) => JSON.parse(readFileSync(join(import.meta.dirname, `../../ui/dist/registry/shadcn/${name}.json`), "utf8"));
    const item = read("button") as { registryDependencies: string[]; dependencies: string[]; css: Record<string, unknown>; files: { content: string }[] };
    // A bare "utils" would resolve to shadcn's cn(), which drops text-primary-foreground next to text-body-sm.
    expect(item.registryDependencies).toContain("https://kairos.miquelgomis.es/r/shadcn/utils.json");
    for (const d of item.registryDependencies) expect(d).toMatch(/^https:\/\/kairos\.miquelgomis\.es\/r\/shadcn\/[\w-]+\.json$/);
    expect(item.files[0]!.content).toContain('import { cn } from "@/lib/kairos/utils"');
    expect(item.files[0]!.content).not.toContain('"@/lib/utils"');
    const utils = read("utils") as { files: { target: string }[] };
    expect(utils.files.map((f) => f.target)).toEqual(["lib/kairos/utils.ts"]);
    // A shadcn project has no Kairos theme: each item brings the tokens (pinned) and imports their CSS.
    expect(item.dependencies.some((d) => /^@kairos-ds\/tokens@\^\d+\.\d+\.\d+$/.test(d))).toBe(true);
    expect(Object.keys(item.css)).toEqual(['@import "@kairos-ds/tokens/theme.css"']);
    const index = read("index") as { items: { name: string }[] };
    expect(index.items.map((i) => i.name)).toContain("button");
  });

  it("understands Spanish queries", () => {
    const top = (q: string) => searchComponents(components, q)[0]?.component.slug;
    expect(top("aprobación")).toBe("approval");
    expect(top("tabla de precios con mensual anual")).toBe("pricing-table");
    expect(top("carrito")).toBe("cart");
    expect(top("subir archivos")).toBe("file-upload");
    expect(top("chat input with attachments")).toBe("prompt-input");
    expect(top("iniciar sesión")).toBe("sign-in-form");
    expect(top("verificación en dos pasos")).toBe("two-factor-setup");
    expect(top("horario de apertura")).toBe("time-picker");
    expect(top("sesiones activas")).toBe("session-list");
    expect(top("botón principal")).toBe("button");
    expect(top("contraseña olvidada")).toBe("forgot-password-form");
    expect(searchComponents(components, "the")).toEqual([]);
    expect(searchComponents(components, "permiso").map((r) => r.component.slug)).toContain("permission-request");
  });

  it("gives a CLI project the import of its own copy", async () => {
    const dir = await mkdtemp(join(tmpdir(), "kairos-proj-"));
    await writeFile(join(dir, "kairos.json"), JSON.stringify({ registry: "x", css: "app/globals.css", aliases: { components: "~/components/ui", lib: "~/lib", utils: "~/lib/utils" } }));
    await mkdir(join(dir, "src/app"), { recursive: true });
    const project = await findProjectConfig(join(dir, "src/app"));
    expect(project?.aliases.components).toBe("~/components/ui");
    const md = componentMarkdown(findComponent(components, "button")!, project);
    expect(md).toContain('from "~/components/ui/button"');
    expect(componentMarkdown(findComponent(components, "button")!)).not.toContain("~/components");
  });

  it("rewrites a CLI project's examples and search results to its own copies", async () => {
    const dir = await mkdtemp(join(tmpdir(), "kairos-proj-"));
    await writeFile(join(dir, "kairos.json"), JSON.stringify({ registry: "x", css: "app/globals.css", aliases: { components: "~/components/ui", lib: "~/lib", utils: "~/lib/utils" } }));
    const project = (await findProjectConfig(dir))!;
    const context = { components, modules: exportsIndex.modules };
    const example = (slug: string) => /```tsx\n([\s\S]*?)```/.exec(componentMarkdown(findComponent(components, slug)!, project, context))![1]!;
    // A subpath entry: the chart's own copy.
    expect(example("area-chart")).toContain('import { AreaChart } from "~/components/ui/area-chart";');
    expect(example("area-chart")).not.toContain("@kairos-ds/ui");
    // Names from several components: one import per copy, other packages untouched.
    const alert = example("alert-dialog");
    expect(alert).toContain('from "~/components/ui/alert-dialog"');
    expect(alert).toContain('import { Button } from "~/components/ui/button";');
    expect(example("button")).toContain('from "lucide-react"');
    const c = findComponent(components, "button")!;
    expect(localizeExample('import { cn } from "@kairos-ds/ui/lib/cn";\nimport { formatBytes } from "@kairos-ds/ui/lib/format";', c, project, context)).toBe(
      'import { cn } from "~/lib/utils";\nimport { formatBytes } from "~/lib/kairos/format";',
    );
    for (const c of components) expect(example(c.slug), c.slug).not.toMatch(/from "@kairos-ds\/ui/);
    // A package install keeps the package imports.
    expect(componentMarkdown(findComponent(components, "area-chart")!)).toContain('from "@kairos-ds/ui/charts"');

    const handle = createHandler({ cwd: dir, manifest: manifestPath });
    expect((await call(handle, "search_components", { query: "area chart" })).text).toContain('from "~/components/ui/area-chart"');
    expect((await call(handle, "get_component", { name: "area-chart" })).text).toContain('import { AreaChart } from "~/components/ui/area-chart";');
  });

  it("keeps import lines real with a manifest from before exports existed", async () => {
    const dir = await mkdtemp(join(tmpdir(), "kairos-old-"));
    const old = { ...manifest, version: "0.4.2", components: manifest.components.map(({ exports: _e, ...c }) => c) };
    await writeFile(join(dir, "manifest.json"), JSON.stringify(old));
    await writeFile(join(dir, "exports.json"), JSON.stringify(exportsIndex));
    const loaded = await loadManifest(dir, join(dir, "manifest.json"));
    const toast = findComponent(loaded.manifest.components, "toast")!;
    expect(toast.exports).toEqual(["Toaster", "defaultToasterLabels", "toast"]);
    const md = componentMarkdown(toast);
    expect(validateCode(/`(import [^`]*)`/.exec(md)![1]!, loaded.manifest.components, exportsIndex)).toEqual([]);
    expect(staleNote("0.4.2")).toContain("0.4.2");
    expect(staleNote("99.0.0")).toBeNull();
  });

  it("explains a bare part name, and validate_code edges", async () => {
    const handle = createHandler({ cwd: process.cwd(), manifest: manifestPath });
    const res = (await handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_component", arguments: { name: "Trigger" } } })) as {
      result: { content: { text: string }[] };
    };
    expect(res.result.content[0]!.text).toContain("DialogTrigger (dialog)");
    const rules = (code: string) => validateCode(code, components).map((f) => f.message);
    expect(rules('<div style={{ background: "linear-gradient(var(--brand, #f0f), red, #00f)" }} />')[0]).toContain("#f0f, red, #00f");
    expect(rules("<><Button variant={`primary`}>A</Button><Button>B</Button></>")).toHaveLength(1);
  });

  it("suggests the component a typo meant", async () => {
    const handle = createHandler({ cwd: process.cwd(), manifest: manifestPath });
    const res = (await handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_component", arguments: { name: "buton" } } })) as {
      result: { content: { text: string }[] };
    };
    expect(res.result.content[0]!.text).toContain("Closest: button");
  });

  it("checks tool arguments against the schema", () => {
    const schema = (name: string) => tools.find((t) => t.name === name)!.inputSchema;
    expect(checkArgs(schema("list_components"), { kind: "bogus" })).toContain("must be one of");
    expect(checkArgs(schema("list_components"), { kind: "AGENT" })).toBeNull();
    expect(checkArgs(schema("search_components"), { query: "x", limit: 0 })).toContain("at least 1");
    expect(checkArgs(schema("search_components"), { query: "x", limit: 2.5 })).toContain("whole number");
    expect(checkArgs(schema("search_components"), { query: "x", extra: 1 })).toContain('Unknown argument "extra"');
    expect(checkArgs(schema("get_tokens"), { category: "COLORS" })).toBeNull();
    expect(tokenText("shadows")).toContain("/docs/foundations/elevation");
  });

  it("does not pick a component for a part name several export", () => {
    expect(findComponent(components, "Trigger")).toBeUndefined();
  });

  it("writes a component's docs with its entry and peers", () => {
    const md = componentMarkdown(findComponent(components, "bar-chart")!);
    expect(md).toContain('from "@kairos-ds/ui/charts"');
    expect(md).toContain("npm i recharts");
    expect(md).toContain("## Props");
  });

  it("keeps entry peers in step with @kairos-ds/ui", () => {
    const ui = JSON.parse(readFileSync(join(import.meta.dirname, "../../ui/package.json"), "utf8")) as {
      peerDependencies: Record<string, string>;
      exports: Record<string, unknown>;
    };
    for (const [entry, peers] of Object.entries(entryPeers)) {
      expect(Object.keys(ui.exports)).toContain(entry.replace("@kairos-ds/ui", "."));
      for (const peer of peers) expect(Object.keys(ui.peerDependencies)).toContain(peer);
    }
    const used = new Set(components.map((c) => c.importPath).filter(Boolean));
    for (const entry of used) if (entry !== "@kairos-ds/ui") expect(Object.keys(entryPeers)).toContain(entry);
  });

  it("finds an installed manifest from a nested directory", async () => {
    const root = await mkdtemp(join(tmpdir(), "kairos-mcp-"));
    await mkdir(join(root, "node_modules/@kairos-ds/ui/dist"), { recursive: true });
    await writeFile(join(root, "node_modules/@kairos-ds/ui/dist/manifest.json"), "{}");
    await mkdir(join(root, "app/deep"), { recursive: true });
    expect(findLocalManifest(join(root, "app/deep"))).toBe(join(root, "node_modules/@kairos-ds/ui/dist/manifest.json"));
  });

  it("describes tokens by category", () => {
    expect(tokenText("colors")).toContain("`primary`");
    expect(tokenText("typography")).toContain("text-heading-1");
    expect(tokenText("all")).toContain("## Motion");
    expect(() => tokenText("sizes")).toThrow(/Unknown category/);
  });
});

describe("validate_code", () => {
  const rules = (code: string) => validateCode(code, components, exportsIndex).map((f) => f.rule);

  it("reads imports as code: comments in a list, commented-out imports and imports in strings", () => {
    expect(validateCode('import {\n  Button, // main action\n  Card, /* surface */\n} from "@kairos-ds/ui";', components, exportsIndex)).toEqual([]);
    expect(rules('// import { NoSuch } from "@kairos-ds/ui";\nconst doc = `import { NoSuch } from "@kairos-ds/ui"`;\nconst s = \'import { NoSuch } from "@kairos-ds/ui"\';')).toEqual([]);
    // Each name on its own line.
    expect(validateCode('import {\n  Button,\n  NoSuch,\n} from "@kairos-ds/ui";', components, exportsIndex).map((f) => f.line)).toEqual([3]);
  });

  it("checks re-exports, type lists, require and dynamic import", () => {
    expect(rules('export { NoSuch } from "@kairos-ds/ui";')).toEqual(["unknown-export"]);
    expect(rules('export type { NoSuchProps, ButtonProps } from "@kairos-ds/ui";')).toEqual(["unknown-export"]);
    expect(rules('import type { ButtonProps } from "@kairos-ds/ui";')).toEqual([]);
    expect(rules('const { NoSuch } = require("@kairos-ds/ui");')).toEqual(["unknown-export"]);
    expect(rules('const K = await import("@kairos-ds/ui");\nK.Button;\nK.NoSuch;')).toEqual(["unknown-export"]);
  });

  it("takes an expression child as a possible name, and counts only Kairos Buttons as primary", () => {
    expect(rules('import { Button } from "@kairos-ds/ui";\n<Button size="icon" variant="ghost">{label}</Button>')).toEqual([]);
    expect(rules('<Button size="icon" variant="ghost">{t("close")}</Button>')).toEqual([]);
    expect(rules('<Button size="icon" variant="ghost">{icon}</Button>')).toEqual(["icon-button-name"]);
    expect(rules('import { Button } from "./my-button";\n<Button>A</Button><Button>B</Button>')).toEqual([]);
    expect(rules('<Button>A</Button><Button>B</Button>')).toEqual(["one-primary"]);
  });

  it("flags names imported from the wrong entry", () => {
    const f = validateCode('import { BarChart, Button } from "@kairos-ds/ui";', components, exportsIndex);
    expect(f).toHaveLength(1);
    expect(f[0]!.message).toContain('"@kairos-ds/ui/charts"');
    expect(rules('import { BarChart } from "@kairos-ds/ui/charts";\nimport { Button } from "@kairos-ds/ui";')).toEqual([]);
    expect(rules('import { Sparkline } from "@kairos-ds/ui/charts";')).toEqual(["import-entry"]);
    expect(rules('import { BarChart } from "./local";')).toEqual([]);
  });

  it("accepts names several entries export, and types", () => {
    expect(rules('import { ChartTooltipContent } from "@kairos-ds/ui";\nimport { ChartTooltipContent as T } from "@kairos-ds/ui/charts";')).toEqual([]);
    expect(rules('import { ButtonProps, type ComboboxProps } from "@kairos-ds/ui";')).toEqual([]);
    // exports.json lists every exported type, so an invented one is caught too.
    expect(rules('import type { Nope } from "@kairos-ds/ui";')).toEqual(["unknown-export"]);
  });

  it("flags invented names", () => {
    const f = validateCode('import { Button, KairosHeroCard } from "@kairos-ds/ui";', components, exportsIndex);
    expect(f.map((x) => x.rule)).toEqual(["unknown-export"]);
    expect(f[0]!.message).toContain("KairosHeroCard");
  });

  it("gives old manifests' components their real exports: own name, module exports, never an empty import", () => {
    const strip = (slug: string) => {
      const { exports: _e, ...c } = components.find((x) => x.slug === slug)!;
      return c as typeof components[number];
    };
    // Parts named like "ModelSelector (trigger)" or "spotlight": no part is an export.
    const tour = { ...strip("tour"), parts: [{ name: "spotlight", description: "" }] } as typeof components[number];
    const old = withExports({ ...manifest, components: [tour, strip("toast"), strip("button")] }, exportsIndex);
    const byslug = Object.fromEntries(old.components.map((c) => [c.slug, c.exports]));
    expect(byslug.tour).toEqual(["Tour", "defaultTourLabels"]);
    expect(byslug.toast).toEqual(expect.arrayContaining(["Toaster", "toast"]));
    expect(byslug.button).toEqual(expect.arrayContaining(["Button", "buttonVariants"]));
    for (const c of old.components) expect(c.exports!.length).toBeGreaterThan(0);
  });

  it("falls back to component names without exports.json", () => {
    const old = (code: string) => validateCode(code, components, null).map((f) => f.rule);
    expect(old('import { BarChart } from "@kairos-ds/ui";')).toEqual(["import-entry"]);
    expect(old('import { ChartTooltipContent, KairosHeroCard } from "@kairos-ds/ui";')).toEqual([]);
  });

  it("flags raw and hard-coded colours, once each", () => {
    expect(rules('<div className="bg-blue-500 hover:bg-blue-500 text-gray-600/80" />')).toEqual(["semantic-colour", "semantic-colour"]);
    expect(rules('<div className="bg-[#ff0066] text-[oklch(0.5_0.2_10)]" />')).toEqual(["semantic-colour", "semantic-colour"]);
    expect(rules('<div className="bg-white" style={{ color: "#333" }} />')).toEqual(["semantic-colour", "semantic-colour"]);
    expect(rules('<div className="bg-primary text-muted-foreground border-input chart-1" />')).toEqual([]);
  });

  it("flags fill-only tokens used as text, and uppercase labels", () => {
    expect(rules('<p className="text-warning">x</p>')).toEqual(["token-role"]);
    expect(rules('<p className="bg-warning text-warning-foreground">x</p>')).toEqual([]);
    expect(rules('<span className="uppercase tracking-widest">x</span>')).toEqual(["sentence-case", "sentence-case"]);
  });

  it("checks primary buttons and icon-only names", () => {
    expect(rules("<Button>Save</Button><Button variant=\"outline\">Cancel</Button>")).toEqual([]);
    expect(rules("<Button>Save</Button><Button>Publish</Button>")).toEqual(["one-primary"]);
    expect(rules("<Button variant={kind}>A</Button><Button>B</Button>")).toEqual([]);
    expect(rules('<Button size="icon"><X /></Button>')).toEqual(["icon-button-name"]);
    expect(rules('<Button size="icon" variant="ghost" aria-label="Close"><X /></Button>')).toEqual([]);
    expect(rules('<Button size={"icon-sm"} variant="ghost"><X /><span className="sr-only">Close</span></Button>')).toEqual([]);
    expect(rules('<Button size="icon" variant="outline"><X /><VisuallyHidden>Close</VisuallyHidden></Button>')).toEqual([]);
    expect(rules('<Button size="icon-lg" variant="secondary" onClick={() => feed("b")}>\n  B\n</Button>')).toEqual([]);
    expect(rules('<Button size="icon" variant="ghost">{icon}</Button>')).toEqual(["icon-button-name"]);
    expect(rules("<button><svg /></button>")).toEqual(["icon-button-name"]);
    expect(rules('<button type="button">\n  <XIcon />\n</button>')).toEqual(["icon-button-name"]);
    expect(rules('<Button variant="ghost"><TrashIcon /></Button>')).toEqual(["icon-button-name"]);
    expect(rules('<button aria-label="Close"><svg /></button>')).toEqual([]);
    expect(rules("<button><svg />Close</button>")).toEqual([]);
    expect(rules('<Button variant="ghost"><PlusIcon />{t("add")}</Button>')).toEqual([]);
    expect(rules("<button {...props}><svg /></button>")).toEqual([]);
    // An empty name is no name.
    expect(rules('<Button size="icon" variant="ghost" aria-label=""><X /></Button>')).toEqual(["icon-button-name"]);
    expect(rules("<button aria-label={''}><svg /></button>")).toEqual(["icon-button-name"]);
    expect(rules("<button aria-label={label}><svg /></button>")).toEqual([]);
  });

  it("checks a Props type against the entry of its component", () => {
    expect(rules('import type { AreaChartProps } from "@kairos-ds/ui";')).toEqual(["import-entry"]);
    expect(rules('import { type AreaChartProps, Button } from "@kairos-ds/ui";')).toEqual(["import-entry"]);
    expect(validateCode('import type { AreaChartProps } from "@kairos-ds/ui";', components, exportsIndex)[0]!.message).toContain('"@kairos-ds/ui/charts"');
    expect(rules('import type { AreaChartProps } from "@kairos-ds/ui/charts";')).toEqual([]);
    expect(rules('import type { AreaChartProps } from "@kairos-ds/ui/area-chart";')).toEqual([]);
    expect(rules('import type { ButtonProps } from "@kairos-ds/ui";')).toEqual([]);
    // Types exports.json doesn't place are left alone.
    expect(rules('import type { ChartConfig } from "@kairos-ds/ui";')).toEqual([]);
  });

  it("catches every way of hard-coding a colour, and ignores comments", () => {
    expect(rules('<div style={{ color: "hsl(0 100% 50%)" }} />')).toEqual(["semantic-colour"]);
    expect(rules('<div style={{ background: "red" }} />')).toEqual(["semantic-colour"]);
    expect(rules('<p className="text-[red] ring-offset-red-500" />')).toEqual(["semantic-colour", "semantic-colour"]);
    expect(rules("// bg-red-500 was here\n{/* text-blue-600 uppercase */}\n<p />")).toEqual([]);
  });

  it("flags surface tokens as text, from the token roles", () => {
    expect(rules('<p className="text-muted text-card text-border text-ai-muted" />')).toEqual(["token-role", "token-role", "token-role", "token-role"]);
    expect(rules('<p className="text-muted-foreground text-background text-ai text-primary" />')).toEqual([]);
  });

  it("follows Button aliases, and rejects default and CLI imports", () => {
    expect(rules('import { Button as B } from "@kairos-ds/ui";\n<B>Save</B><B>Publish</B>')).toEqual(["one-primary"]);
    expect(rules('import Kairos from "@kairos-ds/ui";')).toEqual(["default-import"]);
    expect(rules('import { Button } from "kairos-ds";')).toEqual(["import-entry"]);
  });

  it("checks the names a subpath module and @kairos-ds/tokens really export", () => {
    const errors = (code: string) => validateCode(code, components, exportsIndex).filter((f) => f.severity === "error").map((f) => f.message);
    expect(errors('import { ToastTitle } from "@kairos-ds/ui/toast";')[0]).toContain('"@kairos-ds/ui/toast" exports Toaster, defaultToasterLabels, toast');
    expect(errors('import { Nope } from "@kairos-ds/ui/button";')).toHaveLength(1);
    expect(errors('import { Button, buttonVariants } from "@kairos-ds/ui/button";\nimport { cn } from "@kairos-ds/ui/lib/cn";')).toEqual([]);
    expect(errors('import { cn } from "@kairos-ds/ui/lib/utils";')[0]).toContain("cn() is in lib/cn");
    expect(errors('import * as B from "@kairos-ds/ui/button";\nB.Nope; B.Button;')).toHaveLength(1);
    expect(errors('import { Button, Foo } from "@kairos-ds/tokens";')).toHaveLength(2);
    expect(errors('import { ThemeName, type Scale, semanticGroups } from "@kairos-ds/tokens";')).toEqual([]);
    expect(errors('import * as T from "@kairos-ds/tokens";\nT.noExiste; T.semanticGroups;')).toHaveLength(1);
    expect(errors('import tokens from "@kairos-ds/tokens";')).toHaveLength(1);
    expect(errors('import "@kairos-ds/tokens/theme.css";\nimport "@kairos-ds/tokens/dtcg/light.json";\nimport "@kairos-ds/tokens/nope.css";')).toHaveLength(1);
  });

  it("follows namespace imports, unknown subpaths and token imports", () => {
    expect(rules('import * as K from "@kairos-ds/ui";\n<K.Trigger />')).toEqual(["unknown-export"]);
    expect(rules('import * as K from "@kairos-ds/ui";\n<K.Button>Save</K.Button><K.Button>Publish</K.Button>')).toEqual(["one-primary"]);
    expect(rules('import * as K from "@kairos-ds/ui";\n<K.Button size="icon"><X /></K.Button>')).toEqual(["icon-button-name"]);
    expect(rules('import * as K from "@kairos-ds/ui";\n<K.Button>Save</K.Button>')).toEqual([]);
    expect(rules('import { Button } from "@kairos-ds/ui/button";\nimport { BarChart } from "@kairos-ds/ui/charts";')).toEqual([]);
    expect(rules('import { Button } from "@kairos-ds/ui/buttons";')).toEqual(["unknown-export"]);
    expect(rules('import { semanticGroups, nope } from "@kairos-ds/tokens";')).toEqual(["unknown-export"]);
  });

  it("finds colours in gradients, and ignores Buttons in comments and strings", () => {
    expect(rules('<div className="bg-[linear-gradient(red,blue)]" />')).toEqual(["semantic-colour"]);
    expect(rules('<div style={{ background: "linear-gradient(#f00, #00f)" }} />')).toEqual(["semantic-colour"]);
    expect(rules('<div style={{ background: "linear-gradient(var(--primary), var(--highlight))" }} />')).toEqual([]);
    expect(rules('// <Button>Old</Button>\nconst doc = "<Button>Example</Button>";\n<Button>Save</Button>')).toEqual([]);
    expect(rules("<p>Don't wait</p><Button>Save</Button><Button>Publish</Button>")).toEqual(["one-primary"]);
  });

  it("reads JSX attributes that contain > and braces", () => {
    const [el] = jsxElements('<Button onClick={() => a > b && go({ x: 1 })} size="icon" />', "Button");
    expect(el!.attrs).toContain('size="icon"');
    expect(el!.children).toBe("");
  });
});

describe("protocol", () => {
  const handle = createHandler({ cwd: tmpdir(), manifest: manifestPath });

  it("answers invalid requests, odd ids and empty arguments plainly", async () => {
    for (const bad of [42, null, "hello", { jsonrpc: "2.0", id: { a: 1 }, method: "ping" }, { jsonrpc: "2.0", id: 1.5, method: "ping" }]) {
      expect(await handle(bad)).toMatchObject({ id: null, error: { code: -32600 } });
    }
    const r = (await handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "search_components", arguments: { query: " " } } })) as { result: { content: { text: string }[]; isError: boolean } };
    expect(r.result.isError).toBe(true);
    expect(r.result.content[0]!.text).toBe('"query" is empty.');
  });

  it("reads a line that starts with a byte order mark", async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    const done = serve(input, output, { cwd: tmpdir(), manifest: manifestPath });
    input.end('\uFEFF{"jsonrpc":"2.0","id":7,"method":"ping"}\n');
    await done;
    expect(JSON.parse(output.read().toString())).toEqual({ jsonrpc: "2.0", id: 7, result: {} });
  });

  it("gives up on a manifest that never arrives, and get_tokens never waits for it", async () => {
    const { createServer } = await import("node:http");
    const server = createServer(() => {}); // accepts, never answers
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    const { port } = server.address() as { port: number };
    try {
      const slow = createHandler({ cwd: tmpdir(), manifest: `http://127.0.0.1:${port}/kairos.manifest.json`, timeoutMs: 300 });
      const started = Date.now();
      const tokens = await call(slow, "get_tokens", { category: "radius" });
      expect(tokens.text).toContain("rounded-");
      expect(Date.now() - started).toBeLessThan(250);
      const search = (await slow({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "search_components", arguments: { query: "button" } } })) as { result: { content: { text: string }[]; isError: boolean } };
      expect(search.result.isError).toBe(true);
      expect(search.result.content[0]!.text).toContain("no answer");
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });

  it("initializes with a supported protocol version and instructions", async () => {
    const res = (await handle({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } })) as {
      result: { protocolVersion: string; capabilities: { tools: unknown }; serverInfo: { name: string }; instructions: string };
    };
    expect(res.result.protocolVersion).toBe("2025-06-18");
    expect(res.result.capabilities.tools).toBeDefined();
    expect(res.result.serverInfo.name).toBe("kairos");
    expect(res.result.instructions).toContain("validate_code");
    const future = (await handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2099-01-01" } })) as { result: { protocolVersion: string } };
    expect(future.result.protocolVersion).toBe("2025-11-25");
  });

  it("lists read-only tools with schemas", async () => {
    const res = (await handle({ jsonrpc: "2.0", id: 2, method: "tools/list" })) as { result: { tools: { name: string; inputSchema: { type: string }; annotations: { readOnlyHint: boolean } }[] } };
    expect(res.result.tools.map((t) => t.name)).toEqual(tools.map((t) => t.name));
    for (const t of res.result.tools) {
      expect(t.inputSchema.type).toBe("object");
      expect(t.annotations.readOnlyHint).toBe(true);
    }
  });

  it("answers tool calls, and reports tool errors in the result", async () => {
    expect((await call(handle, "get_component", { name: "approval" })).text).toContain("# Approval");
    expect((await call(handle, "search_components", { query: "pricing table" })).text).toContain("pricing");
    expect((await call(handle, "list_components", {})).text).toMatch(/components\. Pass a group/);
    expect((await call(handle, "list_components", { group: "inputs" })).text).toContain("Combobox");
    expect((await call(handle, "validate_code", { code: '<Button size="icon"><X /></Button>' })).text).toContain("icon-button-name");
    expect((await call(handle, "validate_code", { code: 'import { MagicCard } from "@kairos-ds/ui";' })).text).toContain("unknown-export");
    const missing = await call(handle, "get_component", { name: "zzzz" });
    expect(missing.isError).toBe(true);
    expect((await call(handle, "get_component", {})).isError).toBe(true);
  });

  it("follows JSON-RPC for notifications, unknown methods and unknown tools", async () => {
    expect(await handle({ jsonrpc: "2.0", method: "notifications/initialized" })).toBeNull();
    expect(await handle({ jsonrpc: "2.0", id: 3, method: "ping" })).toEqual({ jsonrpc: "2.0", id: 3, result: {} });
    expect(await handle({ jsonrpc: "2.0", id: 4, method: "nope" })).toMatchObject({ error: { code: -32601 } });
    expect(await handle({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "nope" } })).toMatchObject({ error: { code: -32602 } });
  });

  it("serves newline-delimited JSON over streams", async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    let text = "";
    output.on("data", (d) => (text += d));
    const done = serve(input, output, { cwd: tmpdir(), manifest: manifestPath });
    input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" })}\n`);
    input.write("not json\n");
    input.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
    input.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "get_tokens", arguments: { category: "radius" } } })}\n`);
    input.end();
    await done;
    const lines = text.trim().split("\n").map((l) => JSON.parse(l) as { id: number | null });
    expect(lines).toHaveLength(3);
    expect(lines.map((l) => l.id).sort()).toEqual([1, 2, null].sort());
  });
});

describe("round 0.4.8", () => {
  it("imports a name from the lib module that owns it, not a client component that re-exports it", async () => {
    const dir = await mkdtemp(join(tmpdir(), "kairos-proj-"));
    await writeFile(join(dir, "kairos.json"), JSON.stringify({ registry: "x", css: "app/globals.css", aliases: { components: "@/components/ui", lib: "@/lib", utils: "@/lib/utils" } }));
    const project = (await findProjectConfig(dir))!;
    const toggle = findComponent(components, "theme-toggle")!;
    const md = componentMarkdown(toggle, project, { components, modules: exportsIndex.modules });
    expect(md).toContain('import { themeScript } from "@/lib/kairos/theme-script";');
    expect(md).not.toMatch(/themeScript[^\n]*from "@\/components\/ui\/theme-toggle"/);
    expect(md).toMatch(/- Import \(this project[^\n]*`import \{ ThemeToggle[^`]*\} from "@\/components\/ui\/theme-toggle"` and `import \{ themeScript \} from "@\/lib\/kairos\/theme-script"`/);
    expect(localizeExample('import { themeScript } from "@kairos-ds/ui/theme-toggle";', toggle, project, { components, modules: exportsIndex.modules })).toBe(
      'import { themeScript } from "@/lib/kairos/theme-script";',
    );
  });

  it("finds the theme toggle for dark mode, in English and Spanish", () => {
    const top = (q: string) => searchComponents(components, q)[0]?.component.slug;
    for (const q of ["dark mode", "light mode", "modo oscuro", "tema oscuro", "cambiar tema", "tema claro"]) expect(top(q), q).toBe("theme-toggle");
  });

  it("says a props type belongs to its component", async () => {
    const handle = createHandler({ cwd: tmpdir(), manifest: manifestPath });
    const res = await call(handle, "get_component", { name: "ButtonProps" });
    expect(res.isError).toBe(true);
    expect(res.text).toMatch(/"ButtonProps" is a type: the props of Button\. get_component button/);
  });

  it("validate_code: default imports from any subpath, registry paths, types used as values, button names", () => {
    const rules = (code: string) => validateCode(code, components, exportsIndex).map((f) => f.rule);
    expect(rules('import format from "@kairos-ds/ui/lib/format";')).toEqual(["default-import"]);
    expect(rules('import manifest from "@kairos-ds/ui/manifest.json";')).toEqual([]);
    expect(rules('import { Button } from "@kairos-ds/ui/registry/button";')).toContain("unknown-export");
    expect(rules('import item from "@kairos-ds/ui/registry/button.json";')).toContain("unknown-export");
    expect(rules('import { ButtonProps } from "@kairos-ds/ui";\nexport const x = <ButtonProps />;')).toEqual(["type-as-value"]);
    expect(rules('import { ButtonProps } from "@kairos-ds/ui";\nconst [p] = useState<ButtonProps>();\nlet q: ButtonProps;')).toEqual([]);
    expect(rules('<button title="Close"><XIcon /></button>')).toEqual([]);
    expect(rules('<button aria-label=" "><XIcon /></button>')).toEqual(["icon-button-name"]);
    expect(rules("<button aria-label={' '}><XIcon /></button>")).toEqual(["icon-button-name"]);
    expect(rules('<button title=""><XIcon /></button>')).toEqual(["icon-button-name"]);
  });
});
