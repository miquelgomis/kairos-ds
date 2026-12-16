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

// Every Kairos export: a free name among them means the example forgot to import it.
const kairosNames = new Set(Object.values(entries).flat());
const lucideNames = new Set(Object.keys((await import("lucide-react")) as Record<string, unknown>));
// "@kairos-ds/ui" → ../src/index.ts, "@kairos-ds/ui/charts" → ../src/charts.ts.
const toSource = (line: string) =>
  line.replace(/from "@kairos-ds\/ui(?:\/([\w-]+))?"/, (_, sub: string | undefined) => `from "../src/${sub ?? "index"}.ts"`);

const DOM_GLOBALS = ["status", "open", "close", "closed", "history", "name", "parent", "top", "self", "window", "length", "origin", "event", "location", "screen", "print", "stop", "find", "focus", "blur", "scroll", "frames", "document", "navigator", "alert", "confirm", "prompt", "external", "performance", "crypto", "caches", "fetch", "postMessage", "onload", "content"];

await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const c of manifest.components) {
  // Statements first (const table = ...), then the JSX to render, often several siblings: wrap those in a fragment.
  // The example's own imports go to the top, exactly as a reader copies them (React is added once here).
  const all = c.example.trim().split("\n");
  const own = all.filter((l) => /^import\s/.test(l) && !/^import \* as React from "react";$/.test(l)).map(toSource);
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
    `import * as React from "react";\n${own.join("\n")}\n\n// Browser globals an example's free names would otherwise bind to (status, open, history...).\nexport function Scope() {\n  const ${DOM_GLOBALS.map((g) => `${g}: any = null`).join(", ")};\n  return async function Example() {\n${body}\n  };\n}\n`,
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
// A missing Kairos or lucide name is the example's fault (it no longer compiles when copied), not data left to the reader.
const forgotten = (code: number, message: string) => {
  const name = /Cannot find name '([\w$]+)'/.exec(message)?.[1];
  return (code === 2304 || code === 2552) && !!name && (kairosNames.has(name) || lucideNames.has(name));
};
const errors = (tsc.stdout + tsc.stderr)
  .split("\n")
  .map((line) => /^\.examples\/([\w-]+)\.tsx\((\d+),\d+\): error TS(\d+): (.*)$/.exec(line.replace(/^.*?(\.examples\/)/, "$1")))
  .filter((m): m is RegExpExecArray => m !== null && (!ignored.has(Number(m[3])) || forgotten(Number(m[3]), m[4]!)));
for (const [, slug, , code, message] of errors) console.error(`${slug}: TS${code} ${message}`);
console.log(`examples: ${manifest.components.length} checked, ${errors.length} error${errors.length === 1 ? "" : "s"}`);
if (process.argv.includes("--keep")) console.log(`kept ${out}`);
else await rm(out, { recursive: true, force: true });
process.exitCode = errors.length ? 1 : 0;
