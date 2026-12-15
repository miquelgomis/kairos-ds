import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import pkg from "../package.json" with { type: "json" };

/**
 * The root entry must install and bundle without the optional peers, so no
 * runtime import reachable from src/index.ts may name one. Each optional
 * entry may reach only its own peers. Type-only imports are erased and
 * don't count.
 */

const src = resolve(import.meta.dirname, "../src");
const optional = Object.keys(pkg.peerDependenciesMeta);

/** npm packages imported at runtime (static or dynamic) from `entry` and everything it imports. */
function runtimePackages(entry: string): Set<string> {
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const source = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const specs = [
      ...[...source.matchAll(/^\s*(?:import|export)\s+(?!type[\s{])(?:[^"';]*?\sfrom\s+)?"([^"]+)"/gm)].map((m) => m[1]!),
      ...[...source.matchAll(/\bimport\(\s*"([^"]+)"\s*\)/g)].map((m) => m[1]!),
    ];
    for (const spec of specs) {
      if (spec.startsWith(".")) visit(resolve(dirname(file), spec));
      else packages.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]!);
    }
  };
  visit(resolve(src, entry));
  return packages;
}

const entries = {
  "index.ts": [],
  "charts.ts": ["recharts"],
  "editor.ts": optional.filter((p) => p.startsWith("@tiptap/")),
  "code.ts": ["shiki", "react-markdown", "remark-gfm"],
  "dnd.ts": optional.filter((p) => p.startsWith("@dnd-kit/")),
} satisfies Record<string, string[]>;

describe("package entries", () => {
  it("lists the heavy libraries as optional peers, not dependencies", () => {
    expect(optional.length).toBeGreaterThan(0);
    for (const name of optional) {
      expect(pkg.peerDependencies, name).toHaveProperty([name]);
      expect(pkg.dependencies, name).not.toHaveProperty([name]);
    }
  });

  for (const [entry, allowed] of Object.entries(entries)) {
    it(`${entry} reaches only its own optional peers`, () => {
      const reached = [...runtimePackages(entry)].filter((p) => optional.includes(p));
      expect(reached.filter((p) => !(allowed as string[]).includes(p))).toEqual([]);
      if (allowed.length) expect(reached.length).toBeGreaterThan(0);
    });
  }

  it("exports every optional entry from package.json", () => {
    for (const name of ["charts", "editor", "code", "dnd"]) {
      expect(pkg.exports).toHaveProperty([`./${name}`], { types: `./dist/${name}.d.ts`, default: `./dist/${name}.js` });
    }
  });
});
