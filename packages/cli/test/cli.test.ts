import { spawnSync } from "node:child_process";
import { createServer, type RequestListener } from "node:http";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { add, closest, diff, init, lineDiff, list, rewriteImports, toItemName, type Options } from "../src/commands.ts";
import { aliasProblem, aliasToDir, aliasesFromPaths, detectPackageManager, parseJsonc, readConfig, readPaths } from "../src/project.ts";
import { fetchIndex, fetchRegistry, resolveItems } from "../src/registry.ts";
import { removeStarterCss } from "../src/starter-css.ts";

const registry = join(import.meta.dirname, "../../ui/dist/registry");

// Tests run under pnpm, which says so in the user agent: projects without a lockfile would read as pnpm.
beforeAll(() => {
  vi.stubEnv("npm_config_user_agent", "");
});

const CNA_CSS = `@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}
`;

async function project(
  setup: { tailwind?: string | null; paths?: Record<string, string[]> | null; css?: string | null } = {},
) {
  const cwd = await mkdtemp(join(tmpdir(), "kairos-cli-"));
  const tailwind = setup.tailwind === undefined ? "^4.1.0" : setup.tailwind;
  await writeFile(join(cwd, "package.json"), JSON.stringify({ dependencies: { next: "16.0.0", ...(tailwind ? { tailwindcss: tailwind } : {}) } }));
  const paths = setup.paths === undefined ? '{ "@/*": ["./src/*"], }' : JSON.stringify(setup.paths);
  await writeFile(join(cwd, "tsconfig.json"), setup.paths === null ? "{}" : `{\n  // comment\n  "compilerOptions": { "paths": ${paths}, },\n}`);
  await mkdir(join(cwd, "src/app"), { recursive: true });
  const css = setup.css === undefined ? '@import "tailwindcss";\n\nbody {}\n' : setup.css;
  if (css !== null) await writeFile(join(cwd, "src/app/globals.css"), css);
  const lines: string[] = [];
  const options: Options = { cwd, registry, overwrite: false, dryRun: false, install: false, log: (l) => lines.push(l) };
  return { cwd, options, lines };
}

describe("helpers", () => {
  it("parses tsconfig with comments and trailing commas", () => {
    expect(parseJsonc('{ // x\n "a": [1,], /* y */ "b": "//not a comment", }')).toEqual({ a: [1], b: "//not a comment" });
  });
  it("maps aliases through tsconfig paths", () => {
    expect(aliasToDir("/p", "@/components/ui", { "@/*": ["./src/*"] })).toBe("/p/src/components/ui");
    // A per-folder alias is the folder itself, not a folder called "@lib".
    const folders = { "@components/*": ["./src/components/*"], "@lib/*": ["./src/lib/*"] };
    expect(aliasToDir("/p", "@lib", folders)).toBe("/p/src/lib");
    expect(aliasToDir("/p", "@lib/utils", folders)).toBe("/p/src/lib/utils");
    expect(aliasToDir("/p", "@components/ui", folders)).toBe("/p/src/components/ui");
    // Pasted paths and bare names would write where no import resolves.
    expect(() => aliasToDir("/p", "src/components/ui", { "@/*": ["./src/*"] })).toThrow(/matches none of the tsconfig paths/);
    expect(() => aliasToDir("/p", "lib/utils", {})).toThrow(/isn't an import alias/);
    expect(aliasProblem("@\\lib")).toMatch(/backslash/);
    expect(aliasProblem("@/lib/*")).toMatch(/wildcard/);
  });
  it("rewrites registry imports to custom aliases", () => {
    const out = rewriteImports('import { cn } from "@/lib/utils";\nimport { Button } from "@/components/ui/button";\nimport { x } from "@/lib/kairos/time";', {
      utils: "~/utils/cn",
      components: "~/ui",
      lib: "~/lib",
    });
    expect(out).toContain('from "~/utils/cn"');
    expect(out).toContain('from "~/ui/button"');
    expect(out).toContain('from "~/lib/kairos/time"');
  });
  it("diffs lines", () => {
    expect(lineDiff("a\nb\nc", "a\nc\nd")).toEqual(["  a", "- b", "  c", "+ d"]);
  });
});

describe("init and add", () => {
  it("sets up a project and adds a component with its dependencies", async () => {
    const { cwd, options } = await project();
    await init(options);
    expect(JSON.parse(await readFile(join(cwd, "kairos.json"), "utf8")).css).toBe("src/app/globals.css");
    expect(await readFile(join(cwd, "src/app/globals.css"), "utf8")).toBe(
      '@import "tailwindcss";\n@import "@kairos-ds/tokens/theme.css";\n\nbody {}\n',
    );
    expect(existsSync(join(cwd, "src/lib/utils.ts"))).toBe(true);

    await add(["approval"], options);
    for (const file of ["components/ui/approval.tsx", "components/ui/button.tsx", "components/ui/elapsed.tsx", "lib/kairos/status.tsx", "lib/kairos/announce.ts", "lib/kairos/slot.tsx"]) {
      expect(existsSync(join(cwd, "src", file)), file).toBe(true);
    }
    const approval = await readFile(join(cwd, "src/components/ui/approval.tsx"), "utf8");
    expect(approval).toContain('from "@/components/ui/button"');
    expect(approval).not.toMatch(/\.tsx?"/);
  });

  it("keeps local edits unless asked, and diffs them", async () => {
    const { cwd, options, lines } = await project();
    await init(options);
    await add(["badge"], options);
    const path = join(cwd, "src/components/ui/badge.tsx");
    await writeFile(path, (await readFile(path, "utf8")).replace("rounded-full", "rounded-[3px]"));
    lines.length = 0;
    await add(["badge"], options);
    expect(lines.some((l) => l.includes("kept yours"))).toBe(true);
    expect(await readFile(path, "utf8")).toContain("rounded-[3px]");
    lines.length = 0;
    expect(await diff(["badge"], options)).toBe(1);
    expect(lines.some((l) => l.startsWith("- ") && l.includes("rounded-[3px]"))).toBe(true);
    await add(["badge"], { ...options, overwrite: true });
    expect(await readFile(path, "utf8")).not.toContain("rounded-[3px]");
  });

  it("installs a heavy library only for the components that use it", async () => {
    const { cwd, options, lines } = await project();
    await init(options);
    const installed = async (name: string) => {
      lines.length = 0;
      await add([name], options);
      return lines.filter((l) => /^\s+npm install /.test(l)).join(" ");
    };
    const heavy = /@tiptap\/|recharts|shiki|react-markdown|remark-gfm|@dnd-kit\//;
    for (const core of ["button", "donut-chart", "incident-updates", "word-count", "avatar-upload"]) {
      expect(await installed(core), core).not.toMatch(heavy);
    }
    const editor = await installed("rich-text-editor");
    expect(editor).toContain("@tiptap/react");
    expect(editor).toContain("@tiptap/starter-kit");
    expect(await installed("bar-chart")).toContain("recharts");
    const markdown = await installed("markdown");
    for (const dep of ["react-markdown", "remark-gfm", "shiki"]) expect(markdown).toContain(dep);
    expect(await installed("kanban")).toContain("@dnd-kit/core");
    // A lib that imports a component (chart-core uses the locale provider) brings it along, with app imports.
    const core = await readFile(join(cwd, "src/lib/kairos/chart-core.tsx"), "utf8");
    expect(core).toContain('from "@/components/ui/locale-provider"');
    expect(existsSync(join(cwd, "src/components/ui/locale-provider.tsx"))).toBe(true);
  });

  it("uses the project's own alias", async () => {
    const { cwd, options } = await project({ paths: { "~/*": ["./src/*"] } });
    await init(options);
    expect(JSON.parse(await readFile(join(cwd, "kairos.json"), "utf8")).aliases).toEqual({ components: "~/components/ui", lib: "~/lib", utils: "~/lib/utils" });
    await add(["button"], options);
    expect(await readFile(join(cwd, "src/components/ui/button.tsx"), "utf8")).toContain('from "~/lib/utils"');
  });

  it("stops before writing when the project can't build Kairos", async () => {
    for (const [setup, message] of [
      [{ paths: null }, "No import alias"],
      [{ tailwind: "^3.4.0" }, "Tailwind CSS v4"],
      [{ tailwind: null }, "tailwindcss is not installed"],
      [{ css: "body {}\n" }, 'doesn\'t import Tailwind'],
      [{ css: "@tailwind base;\n@tailwind utilities;\n" }, "@tailwind directives"],
      // Mentioned in a comment is not imported.
      [{ css: '/* TODO: @import "tailwindcss"; */\nbody {}\n' }, "doesn't import Tailwind"],
    ] as const) {
      const { cwd, options } = await project(setup);
      await expect(init(options)).rejects.toThrow(message);
      expect(existsSync(join(cwd, "kairos.json"))).toBe(false);
    }
  });

  it("reads real @import rules, not comments, to tell whether Kairos is imported", async () => {
    const css = '/* TODO: try @kairos-ds/ui */\n@import "tailwindcss";\n\nbody {}\n';
    const { cwd, options, lines } = await project({ css });
    await init(options);
    expect(await readFile(join(cwd, "src/app/globals.css"), "utf8")).toBe(css.replace('"tailwindcss";', '"tailwindcss";\n@import "@kairos-ds/tokens/theme.css";'));
    expect(lines.join("\n")).not.toContain("already imports Kairos");
    // The Tailwind import inside a comment above the real one: the line goes after the real one.
    const second = await project({ css: '/* was: @import "tailwindcss"; */\n@import "tailwindcss";\n' });
    await init(second.options);
    expect(await readFile(join(second.cwd, "src/app/globals.css"), "utf8")).toBe('/* was: @import "tailwindcss"; */\n@import "tailwindcss";\n@import "@kairos-ds/tokens/theme.css";\n');
  });

  it("writes nothing when the registry can't be reached", async () => {
    const { cwd, options } = await project();
    const css = await readFile(join(cwd, "src/app/globals.css"), "utf8");
    await expect(init({ ...options, registry: join(cwd, "no-registry") })).rejects.toThrow(/neither a URL/);
    const real = globalThis.fetch;
    globalThis.fetch = (() => Promise.reject(Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } }))) as typeof fetch;
    try {
      await expect(init({ ...options, registry: "https://127.0.0.1:9/r" })).rejects.toThrow(/Could not reach the Kairos registry/);
    } finally {
      globalThis.fetch = real;
    }
    expect(existsSync(join(cwd, "kairos.json"))).toBe(false);
    expect(await readFile(join(cwd, "src/app/globals.css"), "utf8")).toBe(css);
    expect(existsSync(join(cwd, "src/lib/utils.ts"))).toBe(false);
  });

  it("reads a local registry in kairos.json relative to the project, not where the command runs", async () => {
    const { cwd, options } = await project();
    const { cp } = await import("node:fs/promises");
    await cp(registry, join(cwd, "localreg"), { recursive: true, filter: (src) => !/\.json$/.test(src) || /(index|utils|button|slot|icon|activation-guard)\.json$/.test(src) });
    await init({ ...options, registry: join(cwd, "localreg") });
    // Saved relative to kairos.json.
    expect(JSON.parse(await readFile(join(cwd, "kairos.json"), "utf8")).registry).toBe("localreg");
    // Read back against the project, whatever process.cwd() is.
    expect((await readConfig(cwd))?.registry).toBe(join(cwd, "localreg"));
    await add(["button"], { ...options, registry: undefined });
    expect(existsSync(join(cwd, "src/components/ui/button.tsx"))).toBe(true);
  });

  it("stops without a global CSS instead of pointing kairos.json at nothing", async () => {
    const { cwd, options } = await project({ css: null });
    await expect(init(options)).rejects.toThrow(/No global CSS that imports Tailwind.*Create src\/app\/globals.css/);
    expect(existsSync(join(cwd, "kairos.json"))).toBe(false);
  });

  it("finds a global CSS outside the usual places by its Tailwind import", async () => {
    const { cwd, options } = await project({ css: null });
    await mkdir(join(cwd, "src/styles"), { recursive: true });
    await writeFile(join(cwd, "src/styles/plain.css"), "body {}\n");
    await writeFile(join(cwd, "src/styles/index.css"), '@import "tailwindcss";\n');
    await init(options);
    expect(JSON.parse(await readFile(join(cwd, "kairos.json"), "utf8")).css).toBe("src/styles/index.css");
    expect(await readFile(join(cwd, "src/styles/index.css"), "utf8")).toContain("@kairos-ds/tokens/theme.css");
  });

  it("accepts @/* → ./src/* before the src folder exists", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "kairos-cli-"));
    await mkdir(join(cwd, "app"));
    expect(aliasesFromPaths(cwd, { "@/*": ["./src/*"] })).toEqual({ components: "@/components/ui", lib: "@/lib", utils: "@/lib/utils" });
  });

  it("removes create-next-app's colours and font, and reports the user's own", async () => {
    const { cwd, options } = await project({ css: CNA_CSS });
    await init(options);
    const css = await readFile(join(cwd, "src/app/globals.css"), "utf8");
    expect(css).toContain('@import "@kairos-ds/tokens/theme.css";');
    expect(css).not.toMatch(/--background|Arial|font-geist/);
    const mine = removeStarterCss('@import "tailwindcss";\n:root {\n  --background: red;\n  --brand: blue;\n}\n');
    expect(mine.removed).toEqual([]);
    expect(mine.conflicts).toEqual([3]);
  });

  it("refuses a malformed kairos.json instead of overwriting it", async () => {
    const { cwd, options } = await project();
    await writeFile(join(cwd, "kairos.json"), "{}");
    await expect(init(options)).rejects.toThrow('kairos.json is not valid: "registry"');
    await expect(add(["button"], options)).rejects.toThrow("kairos.json is not valid");
    expect(await readFile(join(cwd, "kairos.json"), "utf8")).toBe("{}");
    await init({ ...options, overwrite: true });
    expect(JSON.parse(await readFile(join(cwd, "kairos.json"), "utf8")).aliases.utils).toBe("@/lib/utils");
    await writeFile(join(cwd, "package.json"), "{ nope");
    await expect(init(options)).rejects.toThrow("package.json is not valid JSON");
  });

  it("refuses aliases that would write broken imports, and recreates the config on --overwrite", async () => {
    for (const bad of ["", "./src/components", "/abs", "@/components/ui/", "../../evil", "@/lib//utils", "@/x/../y"]) expect(aliasProblem(bad), bad).not.toBeNull();
    for (const good of ["@/components/ui", "~/lib", "#/lib/utils", "@components"]) expect(aliasProblem(good), good).toBeNull();
    const { cwd, options } = await project();
    const config = { registry, css: "src/app/globals.css", aliases: { components: "@/components/ui/", lib: "", utils: "@/lib/utils" } };
    await writeFile(join(cwd, "kairos.json"), JSON.stringify(config));
    await expect(add(["button"], options)).rejects.toThrow(/"aliases.components" \("@\/components\/ui\/"\) ends with a slash.*"aliases.lib" \(""\) is empty/);
    await writeFile(join(cwd, "kairos.json"), JSON.stringify({ ...config, aliases: { components: "@/components/ui", lib: "@/lib", utils: "@/lib/utils" }, extra: 1 }));
    await expect(add(["button"], options)).rejects.toThrow('unknown key "extra"');
    await writeFile(join(cwd, "kairos.json"), "null");
    await expect(add(["button"], options)).rejects.toThrow("it must be an object");
    await init({ ...options, overwrite: true });
    expect(JSON.parse(await readFile(join(cwd, "kairos.json"), "utf8")).aliases.components).toBe("@/components/ui");
  });

  it("names the registry URL and a remedy when the network fails", async () => {
    const real = globalThis.fetch;
    globalThis.fetch = (() => Promise.reject(Object.assign(new TypeError("fetch failed"), { cause: new Error("getaddrinfo ENOTFOUND example.invalid") }))) as typeof fetch;
    try {
      await expect(fetchRegistry("https://example.invalid/r", "button")).rejects.toThrow(
        /Could not reach the Kairos registry at https:\/\/example\.invalid\/r\/button\.json \(getaddrinfo ENOTFOUND example\.invalid\)\. Check the connection/,
      );
    } finally {
      globalThis.fetch = real;
    }
  });

  it("reads paths through a relative extends, and per-folder aliases", async () => {
    const root = await mkdtemp(join(tmpdir(), "kairos-mono-"));
    const cwd = join(root, "apps/web");
    await mkdir(join(cwd, "src"), { recursive: true });
    await writeFile(join(root, "tsconfig.base.json"), JSON.stringify({ compilerOptions: { baseUrl: "apps/web", paths: { "@/*": ["./src/*"] } } }));
    await writeFile(join(cwd, "tsconfig.json"), JSON.stringify({ extends: "../../tsconfig.base.json" }));
    const paths = await readPaths(cwd);
    expect(paths).toEqual({ "@/*": ["./src/*"] });
    expect(aliasesFromPaths(cwd, paths)?.components).toBe("@/components/ui");
    expect(aliasesFromPaths(cwd, { "@components/*": ["./src/components/*"], "@lib/*": ["./src/lib/*"] })).toEqual({
      components: "@components/ui",
      lib: "@lib",
      utils: "@lib/utils",
    });
  });

  it("names components in any case, and diff sees missing copies and dependencies", async () => {
    expect(["ButtonGroup", "button group", "data_table", "BUTTON"].map(toItemName)).toEqual(["button-group", "button-group", "data-table", "button"]);
    const { cwd, options, lines } = await project();
    await init(options);
    await add(["badge"], options);
    expect(await diff(["badge"], options)).toBe(0);
    // Badge imports the Slot helper: an edited copy of it shows up in diff badge.
    const slot = join(cwd, "src/lib/kairos/slot.tsx");
    expect(existsSync(slot)).toBe(true);
    await writeFile(slot, (await readFile(slot, "utf8")) + "\n// edited\n");
    expect(await diff(["badge"], options)).toBe(1);
    // cn() too: another one merges Kairos's classes wrongly.
    await writeFile(join(cwd, "src/lib/utils.ts"), 'export { cn } from "cn";\n');
    expect(await diff(["badge"], options)).toBe(2);
    lines.length = 0;
    expect(await diff(["approval"], options)).toBeGreaterThan(0);
    expect(lines.join("\n")).toContain("not installed (npx kairos-ds add approval)");
  });

  it("adds with per-folder aliases where the imports resolve, and refuses an alias that matches no paths", async () => {
    const { cwd, options } = await project({ paths: { "@components/*": ["./src/components/*"], "@lib/*": ["./src/lib/*"] } });
    await init(options);
    const config = JSON.parse(await readFile(join(cwd, "kairos.json"), "utf8")) as { aliases: Record<string, string> };
    expect(config.aliases).toMatchObject({ components: "@components/ui", lib: "@lib", utils: "@lib/utils" });
    await add(["badge"], options);
    expect(existsSync(join(cwd, "src/lib/kairos/slot.tsx"))).toBe(true);
    expect(existsSync(join(cwd, "src/@lib"))).toBe(false);
    expect(await readFile(join(cwd, "src/components/ui/badge.tsx"), "utf8")).toContain('from "@lib/kairos/slot"');
    await writeFile(join(cwd, "kairos.json"), JSON.stringify({ ...config, aliases: { ...config.aliases, components: "src/components/ui" } }));
    await expect(add(["button"], options)).rejects.toThrow(/matches none of the tsconfig paths/);
    expect(existsSync(join(cwd, "src/src"))).toBe(false);
  });

  it("list suggests a close name when nothing matches", async () => {
    const { options, lines } = await project();
    await list(["buton"], options);
    expect(lines.join("\n")).toContain("Did you mean button");
  });

  it("refuses flags of another command, and init respects the configured css", async () => {
    const cli = (...args: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, "../src/index.ts"), ...args], { encoding: "utf8" });
    const init1 = cli("init", "--preset", "cobalt");
    expect(init1.status).toBe(1);
    expect(init1.stderr).toContain("init doesn't take --preset");
    expect(cli("mcp", "--overwrite").stderr).toContain("mcp doesn't take --overwrite");
    const { cwd, options } = await project();
    await init(options);
    const config = JSON.parse(await readFile(join(cwd, "kairos.json"), "utf8")) as Record<string, unknown>;
    await writeFile(join(cwd, "kairos.json"), JSON.stringify({ ...config, css: "src/styles/missing.css" }));
    await expect(init({ ...options, overwrite: true })).rejects.toThrow(/points "css" at src\/styles\/missing.css/);
  });

  it("derives aliases from tsconfig paths", () => {
    expect(aliasesFromPaths("/nowhere", {})).toBeNull();
    expect(aliasesFromPaths("/nowhere", { "@/*": ["./*"] })?.lib).toBe("@/lib");
  });

  it("forgives case and suggests close names", async () => {
    const { cwd, options } = await project();
    await init(options);
    await add(["Button"], options);
    expect(existsSync(join(cwd, "src/components/ui/button.tsx"))).toBe(true);
    await expect(add(["buton"], options)).rejects.toThrow("Did you mean button");
    expect(closest("datepicker", ["date-picker", "button"])).toEqual(["date-picker"]);
    expect(closest("zzz", ["date-picker", "button"])).toEqual([]);
    expect(closest("date-pickr", ["date-picker", "button"])).toEqual(["date-picker"]);
    await expect(diff([], options)).rejects.toThrow("Name the components");
  });

  it("lists only the components that match", async () => {
    const { options, lines } = await project();
    await list(["button"], options);
    expect(lines.some((l) => l.trim().startsWith("button "))).toBe(true);
    expect(lines.some((l) => l.trim().startsWith("approval "))).toBe(false);
  });

  it("explains unknown components", async () => {
    const { options } = await project();
    await init(options);
    await expect(add(["nope"], options)).rejects.toThrow('"nope" is not in the registry');
  });
});

describe("package manager", () => {
  async function tree(files: Record<string, string>) {
    const root = await mkdtemp(join(tmpdir(), "kairos-pm-"));
    await mkdir(join(root, ".git"));
    for (const [file, content] of Object.entries(files)) {
      await mkdir(join(root, file, ".."), { recursive: true });
      await writeFile(join(root, file), content);
    }
    return root;
  }

  it("finds the monorepo's lockfile above the app", async () => {
    const root = await tree({ "pnpm-lock.yaml": "", "pnpm-workspace.yaml": "packages: [apps/*]", "package.json": "{}", "apps/web/package.json": "{}" });
    const info = detectPackageManager(join(root, "apps/web"), {});
    expect(info.pm).toBe("pnpm");
    expect(info.root).toBe(root);
    expect(info.addArgs).toEqual([]);
  });

  it("reads packageManager, then the tool that ran it, before falling back to npm", async () => {
    const declared = await tree({ "package.json": '{"packageManager":"pnpm@10.28.0"}' });
    expect(detectPackageManager(declared, {}).pm).toBe("pnpm");
    const bare = await tree({ "package.json": "{}" });
    expect(detectPackageManager(bare, { npm_config_user_agent: "pnpm/10.28.0 npm/? node/v24" }).pm).toBe("pnpm");
    expect(detectPackageManager(bare, {}).pm).toBe("npm");
  });

  it("warns about several lockfiles and follows packageManager", async () => {
    const root = await tree({ "pnpm-lock.yaml": "", "yarn.lock": "# yarn lockfile v1\n", "package-lock.json": "{}", "package.json": '{"packageManager":"yarn@1.22.22"}' });
    const info = detectPackageManager(root, {});
    expect(info.pm).toBe("yarn");
    expect(info.warnings[0]).toMatch(/lockfiles for pnpm and yarn and npm; using yarn/);
  });

  it("adds -W at a yarn classic workspace root, not in its packages or with berry", async () => {
    const classic = await tree({ "yarn.lock": "# yarn lockfile v1\n", "package.json": '{"workspaces":["apps/*"]}', "apps/web/package.json": "{}" });
    expect(detectPackageManager(classic, {}).addArgs).toEqual(["-W"]);
    expect(detectPackageManager(join(classic, "apps/web"), {}).addArgs).toEqual([]);
    const berry = await tree({ "yarn.lock": "__metadata:\n  version: 8\n", "package.json": '{"workspaces":["apps/*"]}' });
    expect(detectPackageManager(berry, {}).addArgs).toEqual([]);
  });

  it("doesn't climb past the repository into an unrelated lockfile", async () => {
    const outer = await mkdtemp(join(tmpdir(), "kairos-pm-"));
    await writeFile(join(outer, "yarn.lock"), "");
    await mkdir(join(outer, "repo", ".git"), { recursive: true });
    await writeFile(join(outer, "repo", "package.json"), "{}");
    expect(detectPackageManager(join(outer, "repo"), {}).pm).toBe("npm");
  });

  it("init in a monorepo app installs with the root's manager and pinned ranges; dry run writes nothing", async () => {
    const { cwd, options, lines } = await project();
    await writeFile(join(cwd, "pnpm-lock.yaml"), "");
    await init(options);
    const line = lines.find((l) => /^\s+pnpm add /.test(l))!;
    expect(line).toMatch(/"@kairos-ds\/tokens@\^\d+\.\d+\.\d+"/);
    expect(line).toMatch(/"clsx@\^/);
    lines.length = 0;
    await add(["sortable"], options);
    expect(lines.filter((l) => l.includes("dnd-kit")).join("\n")).toMatch(/pnpm add .*"@dnd-kit\/core@\^/);
  });

  it("adds @types/react-dom for components that import react-dom in a TypeScript project without it", async () => {
    const { cwd, options, lines } = await project();
    await init(options);
    lines.length = 0;
    await add(["sortable"], options);
    expect(lines.some((l) => /npm install --save-dev "@types\/react-dom@\^19"/.test(l))).toBe(true);
    const pkg = JSON.parse(await readFile(join(cwd, "package.json"), "utf8"));
    await writeFile(join(cwd, "package.json"), JSON.stringify({ ...pkg, devDependencies: { ...pkg.devDependencies, "@types/react-dom": "^19" } }));
    lines.length = 0;
    await add(["sortable"], options);
    expect(lines.some((l) => l.includes("@types/react-dom"))).toBe(false);
  });

  it("stops before writing anything when the package manager is missing", async () => {
    const { cwd } = await project();
    await writeFile(join(cwd, "pnpm-lock.yaml"), "");
    const run = spawnSync(process.execPath, [join(import.meta.dirname, "../src/index.ts"), "init", "--registry", registry], {
      cwd,
      encoding: "utf8",
      env: { PATH: "/nonexistent" },
    });
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/pnpm not found.*corepack enable.*--no-install/);
    expect(existsSync(join(cwd, "kairos.json"))).toBe(false);
  });
});

describe("set-up that doesn't break the project", () => {
  it("installs before writing: a failed install leaves no kairos.json, CSS edit or copies", async () => {
    const { cwd, options } = await project();
    const bin = await mkdtemp(join(tmpdir(), "kairos-bin-"));
    // An npm that answers --version and fails to install.
    await writeFile(join(bin, "npm"), '#!/bin/sh\n[ "$1" = "--version" ] && echo 10.0.0 && exit 0\nexit 1\n', { mode: 0o755 });
    const path = process.env.PATH!;
    vi.stubEnv("PATH", `${bin}:${path}`);
    try {
      const css = await readFile(join(cwd, "src/app/globals.css"), "utf8");
      await expect(init({ ...options, install: true })).rejects.toThrow(/npm exited with 1/);
      expect(existsSync(join(cwd, "kairos.json"))).toBe(false);
      expect(await readFile(join(cwd, "src/app/globals.css"), "utf8")).toBe(css);
      expect(existsSync(join(cwd, "src/lib"))).toBe(false);
      await init(options);
      await expect(add(["button"], { ...options, install: true })).rejects.toThrow(/npm exited with 1/);
      expect(existsSync(join(cwd, "src/components/ui/button.tsx"))).toBe(false);
    } finally {
      vi.stubEnv("PATH", path);
    }
  });

  it("puts the tokens after Tailwind however it is imported, never above @charset", async () => {
    for (const tw of ['@import\n  "tailwindcss";', "@import url(tailwindcss);", '@import url("tailwindcss");']) {
      const { cwd, options } = await project({ css: `@charset "utf-8";\n${tw}\n\nbody {}\n` });
      await init(options);
      expect(await readFile(join(cwd, "src/app/globals.css"), "utf8")).toBe(`@charset "utf-8";\n${tw}\n@import "@kairos-ds/tokens/theme.css";\n\nbody {}\n`);
    }
    const partial = '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/preflight.css" layer(base);\n@import "tailwindcss/utilities.css" layer(utilities);\n';
    const { cwd, options } = await project({ css: partial });
    await init(options);
    expect(await readFile(join(cwd, "src/app/globals.css"), "utf8")).toBe(`${partial}@import "@kairos-ds/tokens/theme.css";\n`);
  });

  it("keeps the user's own :root colours and the body rule that uses them", () => {
    const mine = ":root {\n  --background: #123456;\n  --foreground: #abcdef;\n}\n\nbody {\n  background: var(--background);\n  color: var(--foreground);\n  font-family: Arial, Helvetica, sans-serif;\n}\n";
    const out = removeStarterCss(`@import "tailwindcss";\n${mine}`);
    expect(out.removed).toEqual([]);
    expect(out.css).toContain(mine);
    expect(out.conflicts.length).toBeGreaterThan(0);
    // The starter itself, spaced differently, still goes.
    expect(removeStarterCss(CNA_CSS.replace("#ffffff", "#FFFFFF").replace("Arial, Helvetica", "Arial,Helvetica")).removed).toContain(":root");
  });

  it("accepts aliases that point straight at components/ui and lib", async () => {
    const { cwd, options } = await project({ paths: { "@ui/*": ["./src/components/ui/*"], "@lib/*": ["./src/lib/*"] } });
    expect(aliasesFromPaths(cwd, { "@ui/*": ["./src/components/ui/*"], "@lib/*": ["./src/lib/*"] })).toEqual({ components: "@ui", lib: "@lib", utils: "@lib/utils" });
    await init(options);
    await add(["button"], options);
    expect(existsSync(join(cwd, "src/components/ui/button.tsx"))).toBe(true);
    expect(await readFile(join(cwd, "src/components/ui/button.tsx"), "utf8")).toContain('from "@lib/utils"');
  });

  it("saves --registry with --overwrite, and says the config keeps its own otherwise", async () => {
    const { cwd, options, lines } = await project();
    await init(options);
    const other = await mkdtemp(join(tmpdir(), "kairos-reg-"));
    for (const f of ["index.json", "utils.json"]) await writeFile(join(other, f), await readFile(join(registry, f)));
    await init({ ...options, registry: other });
    expect(lines.some((l) => /keeps its registry.*--overwrite/.test(l))).toBe(true);
    expect((await readConfig(cwd))!.registry).toBe(registry);
    await init({ ...options, registry: other, overwrite: true });
    expect((await readConfig(cwd))!.registry).toBe(other);
  });
});

describe("registry", () => {
  const serve = async (handler: RequestListener) => {
    const server = createServer(handler);
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const { port } = server.address() as { port: number };
    return { url: `http://127.0.0.1:${port}/r`, close: () => (server.closeAllConnections(), server.close()) };
  };

  it("gives up on a server that never answers, and names what isn't a registry", async () => {
    const silent = await serve(() => undefined);
    await expect(fetchRegistry(silent.url, "index", 200)).rejects.toThrow(/didn't answer in 0.2 s/);
    silent.close();
    const html = await serve((_req, res) => res.end("<!doctype html><p>hi</p>"));
    await expect(fetchRegistry(html.url, "button")).rejects.toThrow(/button\.json is not a Kairos registry file \(it sent a web page/);
    html.close();
    const wrong = await serve((_req, res) => res.end('{"hello":1}'));
    await expect(resolveItems(wrong.url, ["button"])).rejects.toThrow(/registry item "button" \(http:\/\/127\.0\.0\.1:\d+\/r\/button\.json\).*no "name"/);
    await expect(fetchIndex(wrong.url)).rejects.toThrow(/index\.json is not a Kairos registry index/);
    wrong.close();
  });

  it("fetches several items at once and still writes dependencies first", async () => {
    let active = 0;
    let peak = 0;
    const server = await serve((req, res) => {
      active++;
      peak = Math.max(peak, active);
      setTimeout(async () => {
        active--;
        try {
          res.end(await readFile(join(registry, req.url!.replace(/^\/r\//, ""))));
        } catch {
          res.statusCode = 404;
          res.end();
        }
      }, 20);
    });
    const names = ["approval", "button", "combobox", "dialog", "card", "badge", "tabs", "toast", "tooltip", "select"];
    const remote = await resolveItems(server.url, names);
    server.close();
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThanOrEqual(8);
    expect(remote.map((i) => i.name)).toEqual((await resolveItems(registry, names)).map((i) => i.name));
    const at = (n: string) => remote.findIndex((i) => i.name === n);
    for (const item of remote) for (const dep of item.registryDependencies ?? []) expect(at(dep)).toBeLessThan(at(item.name));
  });
});
