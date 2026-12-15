/**
 * Type-check every example in the manifest against the package, as an agent would paste it.
 * Each example becomes the body of a function that has every Kairos export in scope; names the
 * example leaves to the reader (orders, setStay) are unknown, and errors about those are ignored.
 * Wrong props, wrong prop values and names Kairos doesn't export fail.
 * Run after the build: node scripts/check-examples.ts
 */
import { spawnSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, ".examples");
const manifest = JSON.parse(await readFile(join(root, "dist/manifest.json"), "utf8")) as { components: { slug: string; example: string }[] };
const { entries } = JSON.parse(await readFile(join(root, "dist/exports.json"), "utf8")) as { entries: Record<string, string[]> };

// Every export once, from the first entry that has it.
const seen = new Set<string>();
const imports = Object.entries(entries).map(([entry, names]) => {
  const own = names.filter((n) => !seen.has(n));
  own.forEach((n) => seen.add(n));
  const file = entry === "@kairos-ds/ui" ? "index" : entry.split("/").pop();
  return `import { ${own.join(", ")} } from "../src/${file}.ts";`;
});

const DOM_GLOBALS = ["status", "open", "close", "closed", "history", "name", "parent", "top", "self", "window", "length", "origin", "event", "location", "screen", "print", "stop", "find", "focus", "blur", "scroll", "frames", "document", "navigator", "alert", "confirm", "prompt", "external", "performance", "crypto", "caches", "fetch", "postMessage", "onload", "content"];

await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const c of manifest.components) {
  // Statements first (const table = ...), then the JSX to render, often several siblings: wrap those in a fragment.
  // Kairos imports are for the reader (every export is in scope); other imports (recharts, lucide) go to the top,
  // and their names win over Kairos's in this file (recharts' BarChart in the Chart example).
  const all = c.example.trim().split("\n");
  const foreign = all.filter((l) => /^import\s/.test(l) && !/from "@kairos-ds\//.test(l));
  const shadowed = new Set(foreign.flatMap((l) => (/\{([^}]*)\}/.exec(l)?.[1] ?? "").split(",").map((n) => n.trim().split(/\s+as\s+/).pop()!)));
  const lines = all.filter((l) => !/^import\s/.test(l)).map((l) => l.replace(/^export (default )?/, ""));
  const jsxStart = lines.findIndex((l) => /^<[A-Za-z>]/.test(l));
  const body =
    jsxStart < 0
      ? lines.join("\n")
      : `${lines.slice(0, jsxStart).join("\n")}\nreturn (\n<>\n${lines
          .slice(jsxStart)
          .map((l) => (/^\s*\/\/ /.test(l) ? `{/* ${l.trim().slice(3)} */}` : l))
          .join("\n")}\n</>\n);`;
  await writeFile(
    join(out, `${c.slug}.tsx`),
    `import * as React from "react";\n${foreign.join("\n")}\n${imports.map((i) => i.replace(/\{ ([^}]*) \}/, (_, names: string) => `{ ${names.split(", ").filter((n) => !shadowed.has(n)).join(", ")} }`)).join("\n")}\n\n// Browser globals an example's free names would otherwise bind to (status, open, history...).\nexport function Scope() {\n  const ${DOM_GLOBALS.map((g) => `${g}: any = null`).join(", ")};\n  return async function Example() {\n${body}\n  };\n}\n`,
  );
}
await writeFile(
  join(out, "tsconfig.json"),
  JSON.stringify({
    extends: "../tsconfig.json",
    compilerOptions: { noUnusedLocals: false, noUnusedParameters: false, noImplicitAny: false, jsx: "react-jsx", allowUnreachableCode: true },
    include: ["./*.tsx"],
  }),
);

// Errors that mean "the example leaves this to you", not "the example is wrong".
const ignored = new Set([
  2304, // Cannot find name 'orders'
  2552, // Cannot find name ..., did you mean
  2582, // Cannot find name 'test'
  18004, // No value exists in scope for the shorthand property
  18046, // 'row' is of type 'unknown': data the example leaves to you
  2307, // Cannot find module (a peer the example names that this package doesn't install)
  2448, // used before its declaration (examples reuse names loosely)
  2454, // used before being assigned
  1378, // top-level await
  7027, // unreachable code
  2695, // left side of comma operator is unused
  6133, // declared but never read
]);
const require = createRequire(import.meta.url);
const tscBin = join(dirname(require.resolve("typescript/package.json")), "bin", "tsc");
const tsc = spawnSync(process.execPath, [tscBin, "-p", join(out, "tsconfig.json"), "--pretty", "false"], { encoding: "utf8", cwd: root });
if (tsc.error || (tsc.status !== 0 && !/error TS/.test(tsc.stdout + tsc.stderr))) {
  throw new Error(`tsc did not run: ${tsc.error?.message ?? (tsc.stdout + tsc.stderr).slice(0, 500)}`);
}
const errors = (tsc.stdout + tsc.stderr)
  .split("\n")
  .map((line) => /^\.examples\/([\w-]+)\.tsx\((\d+),\d+\): error TS(\d+): (.*)$/.exec(line.replace(/^.*?(\.examples\/)/, "$1")))
  .filter((m): m is RegExpExecArray => m !== null && !ignored.has(Number(m[3])));
for (const [, slug, , code, message] of errors) console.error(`${slug}: TS${code} ${message}`);
console.log(`examples: ${manifest.components.length} checked, ${errors.length} error${errors.length === 1 ? "" : "s"}`);
if (process.argv.includes("--keep")) console.log(`kept ${out}`);
else await rm(out, { recursive: true, force: true });
process.exitCode = errors.length ? 1 : 0;
