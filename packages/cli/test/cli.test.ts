import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { add, diff, init, lineDiff, rewriteImports, type Options } from "../src/commands.ts";
import { aliasToDir, parseJsonc } from "../src/project.ts";

const registry = join(import.meta.dirname, "../../ui/dist/registry");

async function project() {
  const cwd = await mkdtemp(join(tmpdir(), "kairos-cli-"));
  await writeFile(join(cwd, "package.json"), JSON.stringify({ dependencies: { next: "16.0.0", tailwindcss: "^4.1.0" } }));
  await writeFile(join(cwd, "tsconfig.json"), '{\n  // comment\n  "compilerOptions": { "paths": { "@/*": ["./src/*"], }, },\n}');
  await mkdir(join(cwd, "src/app"), { recursive: true });
  await writeFile(join(cwd, "src/app/globals.css"), '@import "tailwindcss";\n\nbody {}\n');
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

  it("explains unknown components", async () => {
    const { options } = await project();
    await init(options);
    await expect(add(["nope"], options)).rejects.toThrow('"nope" is not in the registry');
  });
});
