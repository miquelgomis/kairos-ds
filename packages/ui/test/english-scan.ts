/**
 * Finds English words a component shows or speaks without taking them from props:
 * JSX text, string literals in text attributes (aria-label, title, placeholder, alt…),
 * string children ({cond ? "Show" : "Hide"}), announce()/toast() arguments, and
 * label-like keys of object literals. Strings inside `default*Labels` / `default*Messages` objects are the
 * translatable defaults and never count.
 *
 * Run `node test/english-scan.ts` for a per-component report (`-v` lists the strings,
 * `--write` lowers the budget in english-strings.json after you translate something).
 * test/i18n.test.tsx uses it as a ratchet so a translated component cannot regress.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseAst } from "vitest/node";

/** ESTree nodes from oxc, untyped here. */
type Node = { type: string; [key: string]: any };

const textAttrs = new Set([
  "aria-label",
  "aria-valuetext",
  "aria-roledescription",
  "aria-description",
  "aria-placeholder",
  "title",
  "placeholder",
  "alt",
  "label",
  "description",
  "heading",
  "hint",
]);
const textKeys = new Set(["label", "title", "description", "placeholder", "heading", "hint", "message", "ariaLabel"]);
const words = /[A-Za-z]{2,}/;
/** Values that are protocol, not prose. */
const notProse = new Set(["polite", "assertive", "off"]);
/** Ids built from another id: `${id}-label`. */
const idSuffix = /^…-[a-z-]+$/;

/** String leaves of an expression, without entering calls, functions or JSX. */
function leaves(node: Node | null | undefined, out: string[]) {
  if (!node) return;
  switch (node.type) {
    case "Literal":
      if (typeof node.value === "string") out.push(node.value);
      return;
    case "TemplateLiteral":
      out.push(node.quasis.map((q: Node) => q.value.cooked ?? q.value.raw).join("…"));
      return;
    case "ConditionalExpression":
      leaves(node.consequent, out);
      leaves(node.alternate, out);
      return;
    case "LogicalExpression":
      leaves(node.right, out);
      return;
    case "BinaryExpression":
      if (node.operator === "+") {
        leaves(node.left, out);
        leaves(node.right, out);
      }
      return;
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "ParenthesizedExpression":
      leaves(node.expression, out);
      return;
  }
}

export function scanSource(text: string, filename = "x.tsx"): string[] {
  const program = parseAst(text, { lang: "tsx" }, filename) as unknown as Node;
  const found: string[] = [];
  const add = (values: string[]) => {
    for (const v of values) if (words.test(v) && !notProse.has(v) && !idSuffix.test(v)) found.push(v.trim().replace(/\s+/g, " "));
  };

  const visit = (node: Node, parent: Node | null) => {
    if (!node || typeof node.type !== "string") return;
    if (node.type === "VariableDeclarator" && node.id?.type === "Identifier" && /^default\w*(Labels|Messages)$/.test(node.id.name)) return;
    // Type-level code never renders.
    if (node.type.startsWith("TS") && node.type !== "TSAsExpression" && node.type !== "TSSatisfiesExpression" && node.type !== "TSNonNullExpression") return;
    switch (node.type) {
      case "JSXText":
        if (words.test(node.value)) found.push(node.value.trim().replace(/\s+/g, " "));
        break;
      case "JSXAttribute": {
        const name = node.name.type === "JSXIdentifier" ? node.name.name : "";
        if (textAttrs.has(name) && node.value) {
          const out: string[] = [];
          if (node.value.type === "Literal") out.push(node.value.value);
          else if (node.value.type === "JSXExpressionContainer") leaves(node.value.expression, out);
          add(out);
        }
        break;
      }
      case "JSXExpressionContainer":
        if (parent && (parent.type === "JSXElement" || parent.type === "JSXFragment")) {
          const out: string[] = [];
          leaves(node.expression, out);
          add(out);
        }
        break;
      case "CallExpression": {
        const callee = node.callee;
        const name = callee.type === "Identifier" ? callee.name : callee.type === "MemberExpression" && callee.property.type === "Identifier" ? callee.property.name : "";
        if (/^(announce\w*|toast)$/.test(name) || (callee.type === "MemberExpression" && callee.object.type === "Identifier" && callee.object.name === "toast")) {
          const out: string[] = [];
          for (const arg of node.arguments) leaves(arg, out);
          add(out);
        }
        break;
      }
      case "Property": {
        const key = node.key?.type === "Identifier" ? node.key.name : node.key?.type === "Literal" ? String(node.key.value) : "";
        if (textKeys.has(key)) {
          const out: string[] = [];
          leaves(node.value, out);
          add(out);
        }
        break;
      }
    }
    for (const key of Object.keys(node)) {
      if (key === "parent") continue;
      const child = node[key];
      if (Array.isArray(child)) for (const c of child) c && typeof c === "object" && visit(c, node);
      else if (child && typeof child === "object" && typeof child.type === "string") visit(child, node);
    }
  };
  visit(program, null);
  return found;
}

const dir = resolve(import.meta.dirname, "../src/components");

/** component name → English strings it still hard-codes. */
export function scanComponents(): Map<string, string[]> {
  const result = new Map<string, string[]>();
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(".tsx")) continue;
    const strings = scanSource(readFileSync(join(dir, file), "utf8"), file);
    if (strings.length) result.set(file.replace(/\.tsx$/, ""), strings);
  }
  return result;
}

/** The frozen budget: English strings each component may still hard-code. */
export const budgetFile = resolve(import.meta.dirname, "english-strings.json");

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const all = scanComponents();
  if (process.argv.includes("--write")) {
    const budget = Object.fromEntries([...all].map(([name, strings]) => [name, strings.length]));
    writeFileSync(budgetFile, `${JSON.stringify(budget, null, 2)}\n`);
  }
  const rows = [...all].sort((a, b) => b[1].length - a[1].length);
  const verbose = process.argv.includes("-v");
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  for (const [name, strings] of rows) {
    if (only.length && !only.includes(name)) continue;
    console.log(`${String(strings.length).padStart(4)} ${name}`);
    if (verbose || only.length) for (const s of strings) console.log(`       ${JSON.stringify(s)}`);
  }
  console.log(`total: ${rows.length} components, ${rows.reduce((n, [, s]) => n + s.length, 0)} strings`);
}
