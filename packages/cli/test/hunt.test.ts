import { readdirSync, readFileSync } from "node:fs";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { add, init, type Options } from "../src/commands.ts";
import { createHandler } from "../src/mcp.ts";
import { loadManifest, searchComponents, type Manifest } from "../src/mcp-data.ts";
import { theme } from "../src/theme.ts";
import { validateCode } from "../src/validate.ts";

const ui = join(import.meta.dirname, "../../ui/dist");
const manifestPath = join(ui, "manifest.json");
const registryDir = join(ui, "registry");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Manifest;

/** Registry files by the import path a default-alias project uses for them (@/components/ui/x, @/lib/kairos/y). */
function registryModules(): Map<string, string> {
  const files = new Map<string, string>();
  for (const f of readdirSync(registryDir)) {
    if (!f.endsWith(".json") || f === "index.json") continue;
    const item = JSON.parse(readFileSync(join(registryDir, f), "utf8")) as { files: { path: string; type: string; target?: string; content: string }[] };
    for (const file of item.files) {
      const key =
        file.type === "registry:ui" ? `@/components/ui/${file.path.split("/").pop()!.replace(/\.tsx?$/, "")}`
        : file.target === "lib/utils.ts" ? "@/lib/utils"
        : `@/${(file.target ?? file.path).replace(/\.tsx?$/, "")}`;
      files.set(key, file.content);
    }
  }
  return files;
}

/** What a copied module exports (values and types), following export * from other copies. */
function exportsOf(path: string, files: Map<string, string>, seen = new Set<string>()): Set<string> {
  const out = new Set<string>();
  const src = files.get(path);
  if (!src || seen.has(path)) return out;
  seen.add(path);
  for (const m of src.matchAll(/^export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|class|interface|type|enum)\s+([\w$]+)/gm)) out.add(m[1]!);
  for (const m of src.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}/gm)) {
    for (const raw of m[1]!.split(",")) {
      const name = raw.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop()!.trim();
      if (name) out.add(name);
    }
  }
  for (const m of src.matchAll(/^export\s+\*\s+from\s+["']([^"']+)["']/gm)) for (const n of exportsOf(m[1]!, files, seen)) out.add(n);
  return out;
}

describe("MCP answers for a project set up with the CLI (kairos.json)", () => {
  it("get_component's example imports every name from a copy that exports it", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "kairos-hunt-"));
    await writeFile(
      join(cwd, "kairos.json"),
      JSON.stringify({ registry: registryDir, css: "app/globals.css", aliases: { components: "@/components/ui", lib: "@/lib", utils: "@/lib/utils" } }),
    );
    const handle = createHandler({ cwd, manifest: manifestPath });
    const res = (await handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_component", arguments: { name: "data-table" } } })) as {
      result: { content: { text: string }[] };
    };
    const text = res.result.content[0]!.text;
    const files = registryModules();
    const missing: string[] = [];
    for (const m of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["'](@\/[^"']+)["']/g)) {
      const exported = exportsOf(m[2]!, files);
      for (const raw of m[1]!.split(",")) {
        const name = raw.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]!.trim();
        if (name && !exported.has(name)) missing.push(`${name} from ${m[2]}`);
      }
    }
    // Today: "DataTableColumn from @/components/ui/data-table" (it lives in @/components/ui/data-table-core): TS2305.
    expect(missing).toEqual([]);
  });
});

describe("Windows paths", () => {
  it("init finds the @/* → ./src/* alias when node:path is win32", async () => {
    vi.resetModules();
    const actualPath = await vi.importActual<typeof import("node:path")>("node:path");
    const actualFs = await vi.importActual<typeof import("node:fs")>("node:fs");
    const win = actualPath.win32;
    const cwd = "C:\\Users\\dev\\my-app";
    vi.doMock("node:path", () => ({ ...win, default: win }));
    vi.doMock("node:fs/promises", async () => {
      const real = await vi.importActual<typeof import("node:fs/promises")>("node:fs/promises");
      const readFile = async (file: string) => {
        if (file === `${cwd}\\tsconfig.json`) return '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }';
        throw Object.assign(new Error(`ENOENT: ${file}`), { code: "ENOENT" });
      };
      return { ...real, readFile, default: { ...real, readFile } };
    });
    vi.doMock("node:fs", () => {
      const existsSync = (p: string) => p === `${cwd}\\src` || p === `${cwd}\\tsconfig.json`;
      return { ...actualFs, existsSync, default: { ...actualFs, existsSync } };
    });
    try {
      const project = await import("../src/project.ts");
      const paths = await project.readPaths(cwd);
      expect(Object.keys(paths)).toEqual(["@/*"]); // the mocked tsconfig was read
      // create-next-app --src-dir on Windows: "@/*": ["./src/*"]. init throws "No import alias in tsconfig.json" today,
      // because readPaths returns "./src\\*" and aliasesFromPaths only accepts targets ending in "/*".
      expect(project.aliasesFromPaths(cwd, paths)).toEqual({ components: "@/components/ui", lib: "@/lib", utils: "@/lib/utils" });
    } finally {
      vi.doUnmock("node:path");
      vi.doUnmock("node:fs/promises");
      vi.doUnmock("node:fs");
      vi.resetModules();
    }
  });

  it("theme runs again on a stylesheet git checked out with CRLF line endings", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "kairos-hunt-theme-"));
    await mkdir(join(cwd, "app"), { recursive: true });
    await writeFile(join(cwd, "package.json"), "{}");
    await writeFile(join(cwd, "app/globals.css"), '@import "tailwindcss";\n@import "@kairos-ds/tokens/theme.css";\n\nbody {}\n');
    await writeFile(join(cwd, "app/layout.tsx"), 'export default function RootLayout({ children }) {\n  return <html lang="en"><body>{children}</body></html>;\n}\n');
    const lines: string[] = [];
    const options: Options = { cwd, overwrite: false, dryRun: false, install: false, log: (l) => lines.push(l) };
    await theme({ primary: "#2f6fed" }, options);
    // Git for Windows (core.autocrlf=true) checks the committed file out with CRLF; nobody edited it.
    const css = await readFile(join(cwd, "app/globals.css"), "utf8");
    await writeFile(join(cwd, "app/globals.css"), css.replace(/\r?\n/g, "\r\n"));
    // Today: "the Kairos theme block was edited by hand ... pass --force".
    await expect(theme({ radius: "small" }, options)).resolves.toBeUndefined();
  });
});

describe("search_components on obvious queries", () => {
  const slugs = (q: string) => searchComponents(manifest.components, q).map((r) => r.component.slug);
  it('"navbar" finds the site header or navigation', () => {
    // Today: [] (no component at all).
    expect(slugs("navbar").some((s) => ["site-header", "navigation-menu", "app-shell", "mobile-nav"].includes(s))).toBe(true);
  });
  it('"login" finds the sign-in form', () => {
    // Today: only social-login-buttons.
    expect(slugs("login")).toContain("sign-in-form");
  });
  it('"multiselect" finds something', () => {
    // Today: [].
    expect(slugs("multiselect").length).toBeGreaterThan(0);
  });
});

describe("validate_code", async () => {
  const data = await loadManifest(tmpdir(), manifestPath);
  it("flags a type imported from the root entry when only an optional entry exports it", () => {
    // EditorValue is exported by @kairos-ds/ui/editor only: from the root it is TS2305.
    const code = 'import { RichTextEditor } from "@kairos-ds/ui/editor";\nimport type { EditorValue } from "@kairos-ds/ui";\n';
    expect(validateCode(code, data.manifest.components, data.exports).map((f) => f.rule)).toContain("import-entry");
  });
  it("accepts an icon link whose name is on the child of Button asChild", () => {
    const code =
      'import Link from "next/link";\nimport { Button } from "@kairos-ds/ui";\n\nexport function Home() {\n  return (\n    <Button size="icon" asChild>\n      <Link href="/" aria-label="Home">\n        <HomeIcon />\n      </Link>\n    </Button>\n  );\n}\n';
    expect(validateCode(code, data.manifest.components, data.exports).filter((f) => f.severity === "error")).toEqual([]);
  });
});

describe("add in a project that already has shadcn/ui (same components/ui folder)", () => {
  it("doesn't leave a component importing names the kept button.tsx doesn't export", async () => {
    vi.stubEnv("npm_config_user_agent", "");
    const cwd = await mkdtemp(join(tmpdir(), "kairos-hunt-shadcn-"));
    await mkdir(join(cwd, "app"), { recursive: true });
    await mkdir(join(cwd, "components/ui"), { recursive: true });
    await mkdir(join(cwd, "lib"), { recursive: true });
    await writeFile(join(cwd, "package.json"), JSON.stringify({ dependencies: { next: "16.0.0", tailwindcss: "^4.1.0" } }));
    await writeFile(join(cwd, "tsconfig.json"), '{ "compilerOptions": { "paths": { "@/*": ["./*"] } } }');
    await writeFile(join(cwd, "app/globals.css"), '@import "tailwindcss";\n');
    // shadcn/ui's button (new-york v4), as `npx shadcn add button` writes it.
    await writeFile(
      join(cwd, "components/ui/button.tsx"),
      'import * as React from "react"\nimport { cva, type VariantProps } from "class-variance-authority"\nimport { cn } from "@/lib/utils"\n\nconst buttonVariants = cva("inline-flex", { variants: { variant: { default: "", outline: "" }, size: { default: "", icon: "" } } })\n\nfunction Button({ className, variant, size, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {\n  return <button className={cn(buttonVariants({ variant, size, className }))} {...props} />\n}\n\nexport { Button, buttonVariants }\n',
    );
    await writeFile(join(cwd, "lib/utils.ts"), 'import { clsx, type ClassValue } from "clsx"\nimport { twMerge } from "tailwind-merge"\n\nexport function cn(...inputs: ClassValue[]) {\n  return twMerge(clsx(inputs))\n}\n');
    const lines: string[] = [];
    const options: Options = { cwd, registry: registryDir, overwrite: false, dryRun: false, install: false, log: (l) => lines.push(l) };
    await init(options);
    const added = await add(["approval"], options).then(
      () => true,
      () => false,
    );
    if (!added) return; // refusing is fine: nothing broken was left behind
    const approval = await readFile(join(cwd, "components/ui/approval.tsx"), "utf8");
    const button = await readFile(join(cwd, "components/ui/button.tsx"), "utf8");
    const exported = new Set([...button.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1]!.split(",").map((n) => n.trim())));
    const wanted = [...approval.matchAll(/import\s*\{([^}]*)\}\s*from\s*"@\/components\/ui\/button"/g)].flatMap((m) =>
      m[1]!.split(",").map((n) => n.trim().replace(/^type\s+/, "")),
    );
    // Today add succeeds (exit 0), keeps shadcn's button and writes an approval.tsx that imports ButtonProps from it: TS2305.
    expect(wanted.filter((n) => n && !exported.has(n))).toEqual([]);
  });
});
