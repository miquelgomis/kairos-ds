import * as tokensModule from "@kairos-ds/tokens";

const { semanticGroups } = tokensModule;
import {
  entryOf,
  entryPeers,
  exportNames,
  localizeExample,
  normalize,
  ROOT_ENTRY,
  type ExportsIndex,
  type ManifestComponent,
  type ProjectConfig,
} from "./mcp-data.ts";

export interface Finding {
  rule: string;
  severity: "error" | "warning";
  line: number;
  message: string;
}

/**
 * Check code against the Kairos contract with fixed rules: no model, no network.
 * It reads the source as text, so it can miss things a type checker would catch; it reports
 * only what it can see with confidence.
 */
/** A CLI project (kairos.json) and where each name lives, to check imports of its own copies. */
export interface LocalContext {
  /** The project at or above the working directory, or each one below a monorepo root. */
  projects?: ProjectConfig[];
  modules?: ExportsIndex["modules"];
  moduleTypes?: ExportsIndex["moduleTypes"];
}

export function validateCode(
  rawCode: string,
  components: ManifestComponent[],
  exportsIndex: ExportsIndex | null = null,
  local: LocalContext = {},
): Finding[] {
  const findings: Finding[] = [];
  const lineAt = (index: number) => rawCode.slice(0, index).split("\n").length;
  // Class and colour rules read the code without comments (same length, so line numbers hold).
  const source = withoutComments(rawCode);
  // Import rules read code only: no comments, no string or template contents except module
  // specifiers, so `// import { Old } from "@kairos-ds/ui"` or an import in a doc string is no import.
  const code = codeOnly(rawCode);

  // 1. Imports: a name from the wrong Kairos entry fails to build or drags in peers; a name no
  //    entry exports was invented. With exports.json we know each entry's exports; without it
  //    (manifests before 0.4.0) only a component's own name is checked against its entry.
  const kairosEntries = new Set([ROOT_ENTRY, ...Object.keys(entryPeers)]);
  const types = new Set(exportsIndex?.types ?? []);
  // A component's own export: the part named like the component ("Bar chart" → BarChart).
  const ownEntry = new Map<string, string>();
  for (const c of components) {
    const key = normalize(c.name).replace(/ /g, "");
    const own = exportNames(c).find((n) => n.toLowerCase() === key);
    if (own) ownEntry.set(own, entryOf(c));
  }
  const peersNote = (entry: string) => (entryPeers[entry] ? ` That entry needs its peers installed: npm i ${entryPeers[entry]!.join(" ")}.` : "");
  // Subpath modules (@kairos-ds/ui/toast, @kairos-ds/ui/lib/format), from exports.json since 0.4.5.
  const modules = exportsIndex?.modules ?? {};
  const exportsOf = (from: string) => exportsIndex?.entries[from] ?? modules[from];
  // The type names each entry and module exports (exports.json since 0.4.6). Without them a known
  // type name passes from any Kairos entry, as before.
  const entryTypes = exportsIndex?.entryTypes;
  const moduleTypes = exportsIndex?.moduleTypes ?? {};
  const typesOf = (from: string): string[] | undefined => (entryTypes ? (entryTypes[from] ?? moduleTypes[from]) : undefined);
  /** Whether a type name may be imported from this entry or module. */
  const typeFrom = (name: string, from: string) => {
    const placed = typesOf(from);
    return !placed || placed.includes(name) || !!exportsOf(from)?.includes(name);
  };
  /** The entry (else the module) that exports a type name. */
  const typeHome = (name: string) =>
    Object.keys(entryTypes ?? {}).find((e) => entryTypes![e]!.includes(name)) ?? Object.keys(moduleTypes).find((m) => moduleTypes[m]!.includes(name));
  // import { A } from, export { A } from, their `type` forms, and const { A } = require(...) / await import(...).
  const lists = [
    ...[...code.matchAll(/\b(?:import|export)\s+(type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)].map((m) => ({ index: m.index!, start: m.index! + m[0].indexOf("{") + 1, typeOnly: !!m[1], names: m[2]!, from: m[3]! })),
    ...[...code.matchAll(/\{([^}]*)\}\s*=\s*(?:await\s+import|require)\s*\(\s*["']([^"']+)["']\s*\)/g)].map((m) => ({
      index: m.index!,
      start: m.index! + 1,
      typeOnly: false,
      names: m[1]!.replace(/:\s*[\w$]+/g, ""), // { Button: B } names Button
      from: m[2]!,
    })),
  ];
  // Names Kairos exports only as types (ButtonProps): used as a value they don't compile (TS2693).
  const values = new Set([...Object.values(exportsIndex?.entries ?? {}).flat(), ...Object.values(modules).flat()]);
  const typeLocals: { local: string; name: string }[] = [];
  for (const m of lists) {
    const from = m.from;
    if (!(kairosEntries.has(from) || from in modules)) continue;
    if (!m.typeOnly && types.size) {
      for (const raw of m.names.split(",")) {
        if (/^\s*type\s/.test(raw)) continue;
        const [name, local] = raw.trim().split(/\s+as\s+/).map((x) => x.trim());
        if (name && /^[A-Za-z_$][\w$]*$/.test(name) && types.has(name) && !values.has(name)) typeLocals.push({ name, local: local ?? name });
      }
    }
    let offset = 0;
    for (const raw of m.names.split(",")) {
      const at = m.start + offset + (raw.length - raw.trimStart().length);
      offset += raw.length + 1;
      const typeOnly = m.typeOnly || /^\s*type\s/.test(raw);
      const spec = raw.trim().replace(/^type\s+/, "");
      if (!spec) continue;
      const name = spec.split(/\s+as\s+/)[0]!.trim();
      if (!/^[A-Za-z_$][\w$]*$/.test(name)) continue;
      const line = lineAt(at);
      if (exportsIndex) {
        // XProps lives where X does (true of every Props type Kairos exports): AreaChartProps comes from
        // the charts entry, not the root, though both export types. Other types aren't placed by exports.json.
        const props = /^([A-Z][\w$]*)Props$/.exec(name)?.[1];
        const propsHomes = props ? Object.keys(exportsIndex.entries).filter((e) => exportsIndex.entries[e]!.includes(props)) : [];
        if (propsHomes.length && types.has(name) && kairosEntries.has(from) && !exportsOf(from)?.includes(props!)) {
          const home = propsHomes[0]!;
          findings.push({ rule: "import-entry", severity: "error", line, message: `${name} is exported from "${home}", not "${from}".${peersNote(home)}` });
          continue;
        }
        if (types.has(name) && !typeFrom(name, from)) {
          const home = typeHome(name);
          if (home) {
            findings.push({ rule: "import-entry", severity: "error", line, message: `${name} is exported from "${home}", not "${from}".${peersNote(home)}` });
            continue;
          }
        }
        if (types.has(name) || (!typeOnly && exportsOf(from)?.includes(name))) continue;
        // A type list is only checked when exports.json lists types; otherwise a value export used as a type is fine.
        if (typeOnly && (!types.size || exportsOf(from)?.includes(name))) continue;
        const home = Object.keys(exportsIndex.entries).find((e) => exportsIndex.entries[e]!.includes(name));
        const inModule = from in modules ? ` "${from}" exports ${modules[from]!.join(", ") || "nothing"}.` : "";
        findings.push(
          home
            ? { rule: "import-entry", severity: "error", line, message: `${name} is exported from "${home}", not "${from}".${peersNote(home)}` }
            : { rule: "unknown-export", severity: "error", line, message: `Kairos doesn't export ${name}.${inModule} Find the right component with search_components.` },
        );
      } else if (!typeOnly) {
        const home = ownEntry.get(name);
        if (home && home !== from) findings.push({ rule: "import-entry", severity: "error", line, message: `${name} is exported from "${home}", not "${from}".${peersNote(home)}` });
      }
    }
  }

  // Every Kairos module, entries and subpaths alike (lib/format too), has named exports only. A JSON
  // file (manifest.json) or the stylesheet is no module of code.
  for (const m of code.matchAll(/import\s+(?!type\b)([A-Za-z_$][\w$]*)\s*(?:,\s*\{[^}]*\})?\s*from\s*["'](@kairos-ds\/ui(?:\/(?![^"']*\.(?:json|css)["'])[\w./-]+)?)["']/g)) {
    findings.push({
      rule: "default-import",
      severity: "error",
      line: lineAt(m.index!),
      message: `${m[2]} has no default export. Use named imports: import { ${m[1]} } from "${m[2]}".`,
    });
  }
  for (const { name, local } of typeLocals) {
    const esc = local.replace(/\$/g, "\\$");
    // <ButtonProps />, new ButtonProps(), ButtonProps(): value positions. useState<ButtonProps>() is a type argument.
    const use = new RegExp(`(?<![\\w$.])<${esc}(?=[\\s/>])|\\bnew\\s+${esc}\\b|(?<![\\w$.])${esc}\\s*\\(`).exec(code);
    if (!use) continue;
    findings.push({
      rule: "type-as-value",
      severity: "error",
      line: lineAt(use.index),
      message: `${name} is a type, not a value: it can't be rendered or called. Import it with import type and use it in annotations${/Props$/.test(name) ? `, and render ${name.slice(0, -5)} itself` : ""}.`,
    });
  }
  for (const m of code.matchAll(/(?:import|export)[^;"']*from\s*["'](kairos-ds(?:\/[^"']*)?)["']/g)) {
    findings.push({
      rule: "import-entry",
      severity: "error",
      line: lineAt(m.index!),
      message: `"${m[1]}" is the CLI, not the components. Import from "@kairos-ds/ui" (or your copies under @/components/ui after npx kairos-ds add).`,
    });
  }

  // import * as K from "@kairos-ds/ui": K.Name must be an export of that entry.
  const namespaces = new Map<string, string>();
  for (const m of code.matchAll(
    /(?:import\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s*|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:await\s+import|require)\s*\(\s*)["']([^"']+)["']/g,
  )) {
    const from = m[3]!;
    if (kairosEntries.has(from) || from in modules) namespaces.set((m[1] ?? m[2])!, from);
  }
  if (exportsIndex) {
    for (const [ns, from] of namespaces) {
      const seenNames = new Set<string>();
      for (const m of code.matchAll(new RegExp(`(?<![\\w$.])${ns.replace(/\$/g, "\\$")}\\.([A-Za-z_$][\\w$]*)`, "g"))) {
        const name = m[1]!;
        if (seenNames.has(name) || exportsOf(from)?.includes(name) || (types.has(name) && typeFrom(name, from))) continue;
        seenNames.add(name);
        const home = Object.keys(exportsIndex.entries).find((e) => exportsIndex.entries[e]!.includes(name));
        findings.push(
          home
            ? { rule: "import-entry", severity: "error", line: lineAt(m.index!), message: `${name} is exported from "${home}", not "${from}" (${ns}.${name}).${peersNote(home)}` }
            : { rule: "unknown-export", severity: "error", line: lineAt(m.index!), message: `Kairos doesn't export ${name} (${ns}.${name}). Find the right component with search_components.` },
        );
      }
    }
  }
  // 1b. A CLI project's copies (@/components/ui/human-call, @/lib/kairos/callhuman): each name must be
  //     exported where it is imported from, and as a value when imported as one. A name that is only a
  //     type there (HumanCallStatus in lib/callhuman) fails the build (TS2693) once it is used as a value.
  // Several projects with the same aliases would report a bad import once each: keep the first.
  const seenLocal = new Set<string>();
  for (const project of local.projects ?? []) {
    for (const f of checkLocalImports(lists, lineAt, components, project, local)) {
      const key = `${f.line}:${f.message}`;
      if (!seenLocal.has(key)) findings.push(f);
      seenLocal.add(key);
    }
  }

  // Subpaths: an optional entry, a component module (@kairos-ds/ui/button), a lib module or a file the package exports.
  const slugs = new Set(components.map((c) => c.slug));
  for (const m of code.matchAll(/(?:from|import|require)\s*\(?\s*["']@kairos-ds\/ui\/([^"']+)["']/g)) {
    const sub = m[1]!;
    const isModule = exportsIndex?.modules ? `@kairos-ds/ui/${sub}` in modules : slugs.has(sub) || /^lib\/[\w./-]+$/.test(sub);
    if (sub.startsWith("registry/")) {
      findings.push({
        rule: "unknown-export",
        severity: "error",
        line: lineAt(m.index!),
        message: `@kairos-ds/ui/${sub} is a registry file for the CLI (npx kairos-ds add), not code to import. Import the component from "@kairos-ds/ui" or a module such as "@kairos-ds/ui/button".`,
      });
      continue;
    }
    if (kairosEntries.has(`@kairos-ds/ui/${sub}`) || isModule || ["styles.css", "manifest.json", "exports.json"].includes(sub)) continue;
    const libs = Object.keys(modules).filter((k) => k.startsWith("@kairos-ds/ui/lib/"));
    findings.push({
      rule: "unknown-export",
      severity: "error",
      line: lineAt(m.index!),
      message:
        sub.startsWith("lib/") && libs.length
          ? `@kairos-ds/ui/${sub} doesn't exist. The lib modules: ${libs.map((k) => k.slice("@kairos-ds/ui/".length)).join(", ")} (cn() is in lib/cn).`
          : `@kairos-ds/ui/${sub} doesn't exist. Import from "@kairos-ds/ui", an optional entry (${Object.keys(entryPeers).join(", ")}) or a component module such as "@kairos-ds/ui/button".`,
    });
  }
  const tokenExports = new Set(Object.keys(tokensModule));
  // Type names come from exports.json (0.4.5+); without it, capitalised names are given the benefit of the doubt.
  const tokenTypes = exportsIndex?.tokens ? new Set(exportsIndex.tokens.types) : null;
  const tokenKnown = (name: string) => tokenExports.has(name) || (tokenTypes ? tokenTypes.has(name) : /^[A-Z]/.test(name));
  const tokenMiss = (name: string, index: number, how = name) =>
    findings.push({
      rule: "unknown-export",
      severity: "error",
      line: lineAt(index),
      message: `@kairos-ds/tokens doesn't export ${how}. It exports ${[...tokenExports].sort().join(", ")}; in CSS, use the variables (var(--primary)) or classes instead.`,
    });
  for (const m of code.matchAll(/\b(?:import|export)\s+(type\s+)?\{([^}]*)\}\s*from\s*["']@kairos-ds\/tokens["']/g)) {
    for (const raw of m[2]!.split(",")) {
      const spec = raw.trim().replace(/^type\s+/, "");
      const name = spec.split(/\s+as\s+/)[0]!.trim();
      if (!name || tokenKnown(name)) continue;
      tokenMiss(name, m.index!);
    }
  }
  for (const m of code.matchAll(/import\s+(?!type\b)([A-Za-z_$][\w$]*)\s*(?:,\s*\{[^}]*\})?\s*from\s*["']@kairos-ds\/tokens["']/g)) {
    findings.push({ rule: "default-import", severity: "error", line: lineAt(m.index!), message: `@kairos-ds/tokens has no default export. Use named imports: import { ${m[1]} } from "@kairos-ds/tokens".` });
  }
  for (const m of code.matchAll(/import\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s*["']@kairos-ds\/tokens["']/g)) {
    const ns = m[1]!;
    const seenNames = new Set<string>();
    for (const n of code.matchAll(new RegExp(`(?<![\\w$.])${ns.replace(/\$/g, "\\$")}\\.([A-Za-z_$][\\w$]*)`, "g"))) {
      if (seenNames.has(n[1]!) || tokenKnown(n[1]!)) continue;
      seenNames.add(n[1]!);
      tokenMiss(n[1]!, n.index!, `${n[1]} (${ns}.${n[1]})`);
    }
  }
  if (exportsIndex?.tokens) {
    const subpaths = exportsIndex.tokens.subpaths.map((s) => new RegExp(`^${s.replace(/[.]/g, "\\.").replace(/\*/g, ".+")}$`));
    for (const m of code.matchAll(/(?:from|import|require)\s*\(?\s*["']@kairos-ds\/tokens\/([^"']+)["']/g)) {
      if (subpaths.some((r) => r.test(m[1]!))) continue;
      findings.push({
        rule: "unknown-export",
        severity: "error",
        line: lineAt(m.index!),
        message: `@kairos-ds/tokens/${m[1]} doesn't exist. Its subpaths: ${exportsIndex.tokens.subpaths.join(", ")}.`,
      });
    }
  }

  // 2. Colours: semantic tokens only, so both themes and custom brands keep working.
  const palette =
    "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
  const colourUtil = "bg|text|border(?:-[xytrbl])?|ring-offset|ring|outline|fill|stroke|from|via|to|divide|placeholder|caret|accent|decoration|shadow|inset-shadow";
  const reported = new Set<string>();
  // One report per class, whatever its variants (hover:bg-blue-500 and bg-blue-500 are one fix).
  const once = (match: string, finding: Finding) => {
    const key = match.replace(/^(?:[a-z-]+:)+/, "");
    if (reported.has(key)) return;
    reported.add(key);
    findings.push(finding);
  };
  for (const m of source.matchAll(new RegExp(`(?<![\\w-])(?:[a-z-]+:)*(${colourUtil})-(${palette})-(\\d{2,3})(?:\\/\\d+)?(?![\\w-])`, "g"))) {
    once(m[0], {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[0]} is a raw palette colour. Use a semantic token (bg-primary, text-muted-foreground, bg-destructive, border-input...) so dark mode and custom brands follow.`,
    });
  }
  for (const m of source.matchAll(
    new RegExp(`(?<![\\w-])(?:[a-z-]+:)*(${colourUtil})-\\[(?:color:)?(#[0-9a-fA-F]{3,8}|(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color)\\([^\\]]*\\)|(?:${CSS_NAMED_COLOURS}))\\]`, "g"),
  )) {
    once(m[0], {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[0]} hard-codes a colour. Use a semantic token instead.`,
    });
  }
  // Colours inside gradients, in arbitrary classes and inline styles: linear-gradient(red, #00f).
  for (const m of source.matchAll(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/g)) {
    let depth = 0;
    let end = m.index! + m[0].length;
    for (; end < source.length; end++) {
      if (source[end] === "(") depth++;
      else if (source[end] === ")" && depth-- === 0) break;
    }
    // A token is fine; its fallback (var(--brand, #f0f)) is a hard-coded colour all the same.
    const args = source
      .slice(m.index! + m[0].length, end)
      .replace(/var\(\s*--[\w-]+\s*\)/g, "")
      .replace(/var\(\s*--[\w-]+\s*,/g, "(");
    const colours = [
      ...new Set(
        [...args.matchAll(new RegExp(`#[0-9a-fA-F]{3,8}\\b|\\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\\(|(?<![\\w-])(?:${CSS_NAMED_COLOURS})(?![\\w-])`, "g"))].map((c) =>
          c[0].replace(/\($/, "(...)"),
        ),
      ),
    ];
    if (!colours.length) continue;
    once(`gradient@${m.index}`, {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `A gradient with hard-coded colours (${colours.join(", ")}). Use tokens: var(--primary), var(--highlight), or bg-linear-to-r from-primary to-highlight.`,
    });
  }
  for (const m of source.matchAll(/(?<![\w-])(?:[a-z-]+:)*(bg|text|border)-(white|black)(?![\w-])/g)) {
    once(m[0], {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[0]} doesn't change with the theme. Use bg-background / text-foreground, or bg-card for surfaces.`,
    });
  }
  for (const m of source.matchAll(
    new RegExp(`\\b(?:color|background|backgroundColor|borderColor|outlineColor|fill|stroke)\\s*:\\s*["'](#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\\([^)]*\\)|(?:${CSS_NAMED_COLOURS}))["']`, "g"),
  )) {
    once(m[0], {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `Inline colour ${m[1]}. Use a token: var(--color-primary) in CSS, or a class such as text-primary.`,
    });
  }

  // 3. Tokens with a single job: surfaces, fills and outlines that are never text on the background.
  for (const m of source.matchAll(new RegExp(`(?<![\\w-])(?:[a-z-]+:)*text-(${FILL_ONLY.join("|")})(?![\\w-])`, "g"))) {
    once(m[0], {
      rule: "token-role",
      severity: "warning",
      line: lineAt(m.index!),
      message: FOREGROUND.has(`${m[1]}-foreground`)
        ? `${m[1]} is a fill, never a text colour on the background: it fails contrast. Use it as bg-${m[1]} with text-${m[1]}-foreground.`
        : `${m[1]} is a surface or outline colour, not a text colour: it fails contrast. Use text-foreground or text-muted-foreground.`,
    });
  }

  // 4. Typography: sentence case, no letter-spaced caps.
  for (const m of source.matchAll(/(?<![\w-])(uppercase|tracking-wider|tracking-widest)(?![\w-])/g)) {
    once(m[0], {
      rule: "sentence-case",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[1]}: Kairos sets labels and overlines in sentence case, never uppercase or letter-spaced. Use text-overline for small tags.`,
    });
  }

  // 5. Buttons: one primary action per view, and every icon-only button has a name.
  // Button under any local name: import { Button as B } from Kairos or from a CLI copy.
  // A Button imported from somewhere else (import { Button } from "./my-button") is not Kairos's;
  // one imported from nowhere is (a snippet without its imports).
  const buttonNames = new Set<string>();
  let foreignButton = false;
  for (const m of code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    const kairos = /^@kairos-ds\/ui|\/button$/.test(m[2]!);
    for (const spec of m[1]!.split(",")) {
      const [name, local] = spec.trim().replace(/^type\s+/, "").split(/\s+as\s+/);
      if (name !== "Button") continue;
      if (kairos) buttonNames.add((local ?? name).trim());
      else if (!local || local.trim() === "Button") foreignButton = true;
    }
  }
  if (!foreignButton) buttonNames.add("Button");
  for (const ns of namespaces.keys()) buttonNames.add(`${ns}.Button`);
  // Read JSX without comments, and skip tags inside string literals ("<Button>" in a doc string).
  const inString = (index: number) => {
    const before = source.slice(source.lastIndexOf("\n", index) + 1, index);
    return [`"`, "`"].some((q) => (before.split(q).length - 1) % 2 === 1);
  };
  const buttons = [...buttonNames]
    .flatMap((n) => jsxElements(source, n))
    .filter((b) => !inString(b.index))
    .sort((a, b) => a.index - b.index);
  const primaries = buttons.filter((b) => {
    // variant="primary", variant={'primary'} and variant={`primary`} (a template without ${} is a literal).
    const variant = /\bvariant\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*(?:["']([^"']*)["']|`([^`$]*)`)\s*\})/.exec(b.attrs);
    if (/\bvariant\s*=\s*\{(?!\s*(?:["']|`[^`$]*`))/.test(b.attrs)) return false; // dynamic: can't tell
    return !variant || (variant[1] ?? variant[2] ?? variant[3] ?? variant[4]) === "primary";
  });
  if (primaries.length > 1) {
    findings.push({
      rule: "one-primary",
      severity: "warning",
      line: lineAt(primaries[1]!.index),
      message: `${primaries.length} primary Buttons in this file (Button defaults to variant="primary"). Kairos keeps one primary action per view: make the others secondary, outline or ghost. Ignore this if they never show at the same time.`,
    });
  }
  // Kairos Buttons and plain <button>s alike: icon size, or children that are only markup (an <svg/>, an icon).
  for (const b of [...buttons, ...jsxElements(source, "button").filter((x) => !inString(x.index))].sort((x, y) => x.index - y.index)) {
    const iconSize = /\bsize\s*=\s*["'{]\s*["']?icon(?:-sm|-lg)?["']/.test(b.attrs);
    const onlyMarkup = /</.test(b.children) && !/\S/.test(b.children.replace(/<[^>]*>/g, ""));
    if (!iconSize && !onlyMarkup) continue;
    // aria-label, aria-labelledby or title name it; an empty or blank one ("", " ") names nothing.
    const named = /(?<![\w-])(?:aria-label(?:ledby)?|title)\s*=\s*(?!"\s*"|'\s*'|\{\s*(?:"\s*"|'\s*'|`\s*`)\s*\})|\{\s*\.\.\./;
    // <Button asChild> renders its child (a Link, an <a>): a name on that child names the button.
    const child = /\basChild\b/.test(b.attrs) ? /^\s*<[A-Za-z][\w.]*((?:[^>"'{}]|"[^"]*"|'[^']*'|\{[^}]*\})*)>/.exec(b.children)?.[1] : undefined;
    if (named.test(b.attrs) || (child !== undefined && named.test(child)) || /sr-only|<VisuallyHidden\b/.test(b.children) || visibleText(b.children) || textExpression(b.children)) continue;
    findings.push({
      rule: "icon-button-name",
      severity: "error",
      line: lineAt(b.index),
      message: "Icon-only button without a name. Add aria-label (\"Close\", \"Copy link\") so screen readers can announce it.",
    });
  }

  return findings.sort((a, b) => a.line - b.line);
}

const CSS_NAMED_COLOURS =
  "red|orange|yellow|green|blue|purple|pink|brown|black|white|gray|grey|cyan|magenta|lime|navy|teal|maroon|olive|silver|gold|indigo|violet|coral|crimson|salmon|tomato|orchid|plum|tan|beige|aqua|fuchsia|khaki|lavender|turquoise";

/** Kairos tokens that may colour text: every *-foreground, plus these, which pass contrast on the background. */
const TEXT_TOKENS = new Set(["foreground", "background", "primary", "destructive", "success", "info", "ai", "sidebar-primary"]);
const ALL_TOKENS: string[] = Object.values(semanticGroups).flat();
const FOREGROUND = new Set<string>(ALL_TOKENS.filter((t) => t.endsWith("-foreground")));
/** Surfaces, fills and outlines (muted, card, border, ai-muted, warning...): never text. From the token roles. */
const FILL_ONLY = ALL_TOKENS.filter((t) => !t.endsWith("-foreground") && !TEXT_TOKENS.has(t) && !/^chart-\d$/.test(t)).sort((a, b) => b.length - a.length);

/**
 * The code without comments and without the contents of strings and templates (same length and line
 * breaks), keeping module specifiers (from "x", import("x"), require("x")). For the import rules.
 * Quoted strings end at the line's end, so an apostrophe in JSX text (Don't) blanks one line at most.
 */
export function codeOnly(code: string): string {
  let out = "";
  let i = 0;
  const blank = (s: string) => s.replace(/[^\n]/g, " ");
  while (i < code.length) {
    const ch = code[i]!;
    const next = code[i + 1];
    if (ch === "/" && next === "/") {
      const end = code.indexOf("\n", i);
      const stop = end < 0 ? code.length : end;
      out += blank(code.slice(i, stop));
      i = stop;
    } else if (ch === "/" && next === "*") {
      const end = code.indexOf("*/", i + 2);
      const stop = end < 0 ? code.length : end + 2;
      out += blank(code.slice(i, stop));
      i = stop;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      let j = i + 1;
      for (; j < code.length; j++) {
        if (code[j] === "\\") j++;
        else if (code[j] === ch) break;
        else if (ch !== "`" && code[j] === "\n") break;
      }
      const closed = j < code.length && code[j] === ch;
      const body = code.slice(i + 1, j);
      const specifier = ch !== "`" && /(?:\bfrom|\bimport|\brequire)\s*\(?\s*$/.test(out);
      out += ch + (specifier ? body : blank(body)) + (closed ? ch : "");
      i = closed ? j + 1 : j;
    } else {
      out += ch;
      i++;
    }
  }
  return out;
}

/** The code with comments blanked out (same length and line breaks), so a class in a comment isn't reported. */
export function withoutComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
    .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, (c, lead: string) => lead + " ".repeat(c.length - lead.length));
}

/**
 * An {expression} child that may be text: {label}, {t("close")}, {count}. Not one that is markup
 * ({<Icon />}, {icon}, {cond && <X />}) or a comment.
 */
function textExpression(children: string): boolean {
  return [...children.matchAll(/\{([^{}]*)\}/g)].some((m) => {
    const e = m[1]!.trim();
    return !!e && !e.startsWith("/*") && !/</.test(e) && !/^[\w$.]*icon[\w$.]*$/i.test(e);
  });
}

/** Text a JSX fragment shows, ignoring tags and {expressions}: a "B" key cap names its button. */
function visibleText(children: string): boolean {
  return /\S/.test(children.replace(/\{[^{}]*\}/g, "").replace(/<[^>]*>/g, ""));
}

/** JSX elements by tag name, with their attribute text and (when not self-closing) the text up to the closing tag. */
export function jsxElements(code: string, tag: string): { index: number; attrs: string; children: string }[] {
  const out: { index: number; attrs: string; children: string }[] = [];
  const open = new RegExp(`<${tag.replace(/[.$]/g, "\\$&")}(?=[\\s/>])`, "g");
  for (const m of code.matchAll(open)) {
    const start = m.index! + m[0].length;
    let depth = 0;
    let quote: string | null = null;
    let end = -1;
    let selfClosing = false;
    for (let i = start; i < code.length; i++) {
      const ch = code[i]!;
      if (quote) {
        if (ch === "\\") i++;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === "{") depth++;
      else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) {
        end = i;
        selfClosing = code[i - 1] === "/";
        break;
      }
    }
    if (end < 0) continue;
    const attrs = code.slice(start, selfClosing ? end - 1 : end);
    let children = "";
    if (!selfClosing) {
      const close = code.indexOf(`</${tag}>`, end);
      children = close < 0 ? "" : code.slice(end + 1, close);
    }
    out.push({ index: m.index!, attrs, children });
  }
  return out;
}

/** Imports from a CLI project's copies checked against the module each copy comes from. */
function checkLocalImports(
  lists: { start: number; typeOnly: boolean; names: string; from: string }[],
  lineAt: (index: number) => number,
  components: ManifestComponent[],
  project: ProjectConfig,
  context: LocalContext,
): Finding[] {
  const modules = context.modules ?? {};
  const moduleTypes = context.moduleTypes ?? {};
  if (Object.keys(modules).length === 0) return [];
  const findings: Finding[] = [];
  const componentsPrefix = `${project.aliases.components}/`;
  const libPrefix = `${project.aliases.lib}/kairos/`;
  /** The @kairos-ds/ui module a local path is a copy of, if it is one. */
  const moduleOf = (from: string) => {
    const sub = from.startsWith(componentsPrefix) ? from.slice(componentsPrefix.length) : from.startsWith(libPrefix) ? `lib/${from.slice(libPrefix.length)}` : null;
    const key = sub && `${ROOT_ENTRY}/${sub.replace(/\.(?:tsx?|jsx?)$/, "")}`;
    return key && (key in modules || key in moduleTypes) ? key : null;
  };
  /** Where the CLI puts a name, as a value or a type: the import the MCP would give. */
  const localHome = (name: string, isType: boolean): string | null => {
    const placed = Object.keys(isType ? { ...modules, ...moduleTypes } : modules).filter((k) => modules[k]?.includes(name) || (isType && moduleTypes[k]?.includes(name)));
    if (placed.length === 0) return null;
    const sub = placed[0]!.slice(ROOT_ENTRY.length + 1);
    const c = components.find((x) => x.slug === sub) ?? components.find((x) => exportNames(x).includes(name)) ?? components[0];
    if (!c) return null;
    const line = localizeExample(`import ${isType ? "type " : ""}{ ${name} } from "${placed[0]}";`, c, project, { components, modules, moduleTypes });
    return /from\s*"([^"]+)"/.exec(line)?.[1] ?? null;
  };
  for (const m of lists) {
    const key = moduleOf(m.from);
    if (!key) continue;
    const values = modules[key] ?? [];
    const types = moduleTypes[key] ?? [];
    let offset = 0;
    for (const raw of m.names.split(",")) {
      const at = m.start + offset + (raw.length - raw.trimStart().length);
      offset += raw.length + 1;
      const isType = m.typeOnly || /^\s*type\s/.test(raw);
      const name = raw.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]!.trim();
      if (!/^[A-Za-z_$][\w$]*$/.test(name)) continue;
      if (values.includes(name) || (isType && types.includes(name))) continue;
      const line = lineAt(at);
      const home = localHome(name, isType);
      if (!isType && types.includes(name)) {
        findings.push({
          rule: "type-as-value",
          severity: "error",
          line,
          message: `${name} is only a type in "${m.from}": imported as a value it doesn't compile (TS2693).${home ? ` Import it from "${home}"` : " Import it with import type"}${home ? `, or with import type if you only need the type.` : "."}`,
        });
        continue;
      }
      findings.push(
        home
          ? { rule: "import-entry", severity: "error", line, message: `${name} is exported from "${home}", not "${m.from}".` }
          : { rule: "unknown-export", severity: "error", line, message: `"${m.from}" doesn't export ${name}. It exports ${values.join(", ") || "only types"}. Find the right component with search_components.` },
      );
    }
  }
  return findings;
}
