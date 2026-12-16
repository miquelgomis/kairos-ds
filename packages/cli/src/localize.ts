/**
 * How a CLI project imports Kairos: the copies `kairos-ds add` writes under the app's aliases. No
 * Node APIs here, so the docs site renders its "CLI" import variants from this same code.
 */

export const ROOT_ENTRY = "@kairos-ds/ui";

/** The aliases `kairos-ds init` writes to kairos.json when tsconfig maps "@/*" (the usual Next.js setup). */
export const DEFAULT_ALIASES = { components: "@/components/ui", lib: "@/lib", utils: "@/lib/utils" } as const;

/** The parts of a component's meta the MCP tools read. The full shape lives in @kairos-ds/ui (ComponentMeta). */
export interface ManifestComponent {
  name: string;
  slug: string;
  kind: "core" | "agent";
  group?: string;
  summary: string;
  use: string[];
  avoid: string[];
  parts: { name: string; slot: string; description: string }[];
  variants: { name: string; values: string[]; default: string }[];
  props: { name: string; type: string; default?: string; description: string }[];
  states: string[];
  tokens: string[];
  motion: string[];
  accessibility: { role?: string; keyboard: { keys: string; action: string }[]; notes: string[] };
  registryDependencies?: string[];
  dependencies?: string[];
  example: string;
  importPath?: string;
  /** What the module exports from its entry, parts first. From 0.4.3; older manifests fall back to part names. */
  exports?: string[];
}

/** dist/exports.json: what each entry exports at runtime, and every exported type name. From 0.4.0. */
export interface ExportsIndex {
  version: string;
  entries: Record<string, string[]>;
  types: string[];
  /** Since 0.4.5: each subpath module (@kairos-ds/ui/button, @kairos-ds/ui/lib/format) and its exports. */
  modules?: Record<string, string[]>;
  /** Since 0.4.6: the type names each entry exports (its re-exports followed), apart from its runtime exports. */
  entryTypes?: Record<string, string[]>;
  /** Since 0.4.6: the type names each subpath module exports, apart from its runtime exports. */
  moduleTypes?: Record<string, string[]>;
  /** Since 0.4.5: @kairos-ds/tokens type names and subpaths (theme.css, dtcg/*...). */
  tokens?: { types: string[]; subpaths: string[] };
}

export interface ProjectConfig {
  file: string;
  aliases: { components: string; lib: string; utils: string };
  /**
   * Set when the kairos.json was found below the working directory (the MCP run from a monorepo
   * root): the directory it sits in, relative to that root. Other workspaces may use the package.
   */
  below?: string;
}

/** Exported PascalCase names a component documents (its parts), e.g. Combobox, BarChart. */
export const exportNames = (c: ManifestComponent) => c.exports ?? [...new Set(c.parts.map((p) => p.name).filter((n) => /^[A-Z]\w*$/.test(n)))];

/** What localizeExample reads to place each name: every component, and what each subpath module exports. */
export interface ExampleContext {
  components?: ManifestComponent[];
  modules?: ExportsIndex["modules"];
  moduleTypes?: ExportsIndex["moduleTypes"];
  /** CLI projects below a monorepo root (LoadedManifest.projects): answers give both import styles. */
  projects?: ProjectConfig[];
}

/**
 * An example's imports from @kairos-ds/ui (any entry or subpath) rewritten for a CLI project, which
 * owns copies and may not have the package: each name goes to the copy of the component that
 * exports it (@/components/ui/button), a helper to where the CLI copies it (@/lib/kairos/format). A type goes to the module
 * that exports it (DataTableColumn → data-table-core), from exports.json's moduleTypes. Names whose home can't be told
 * (an exports.json before 0.4.6) go to the component the example is for.
 */
export function localizeExample(
  example: string,
  c: ManifestComponent,
  project: ProjectConfig,
  context: ExampleContext = {},
): string {
  const components = context.components ?? [c];
  const slugs = new Set(components.map((x) => x.slug));
  const modules = context.modules ?? {};
  const moduleTypes = context.moduleTypes ?? {};
  const componentPath = (slug: string) => `${project.aliases.components}/${slug}`;
  // Where the CLI copies helpers: lib/cn is the utils file, the rest go to lib/kairos/ (registry targets).
  const libPath = (name: string) => (name === "cn" ? project.aliases.utils : `${project.aliases.lib}/kairos/${name}`);
  const home = (name: string, from: string, isType: boolean): string => {
    const sub = from.slice(ROOT_ENTRY.length + 1);
    if (sub.startsWith("lib/")) return libPath(sub.slice(4));
    // A value import only goes where the name is a value: HumanCallStatus is a component in
    // human-call and only a type in lib/callhuman, so importing it from there fails (TS2693).
    // A type may come from either. Names exports.json doesn't place as values fall back to both.
    const valueOwners = Object.keys(modules).filter((key) => modules[key]?.includes(name));
    const anyOwners = [...new Set([...Object.keys(modules), ...Object.keys(moduleTypes)])].filter(
      (key) => modules[key]?.includes(name) || moduleTypes[key]?.includes(name),
    );
    const owners = (!isType && valueOwners.length ? valueOwners : anyOwners).map((key) => key.slice(ROOT_ENTRY.length + 1));
    const ownComponents = owners.filter((o) => slugs.has(o));
    // The component named like the export (ReviewSummary → review-summary) before one that re-exports it.
    const named = ownComponents.find((o) => o === toSlug(name));
    if (named) return componentPath(named);
    // A lib module that exports the name owns it; a component that also exports it re-exports it
    // (themeScript: lib/theme-script, server-safe, re-exported by the "use client" theme-toggle).
    const lib = owners.find((o) => o.startsWith("lib/"));
    if (lib) return libPath(lib.slice(4));
    // The subpath it was imported from, unless exports.json places the name elsewhere.
    if ((slugs.has(sub) || sub === c.slug) && (owners.length === 0 || owners.includes(sub))) return componentPath(sub);
    if (ownComponents.includes(c.slug)) return componentPath(c.slug);
    if (ownComponents.length) return componentPath(ownComponents[0]!);
    // A component module the manifest doesn't list still has a copy under the components alias.
    const module = owners.find((o) => !o.includes("/"));
    if (module) return componentPath(module);
    const declared = components.filter((x) => exportNames(x).includes(name));
    if (declared.length) return componentPath((declared.find((x) => x.slug === c.slug) ?? declared[0]!).slug);
    return componentPath(c.slug);
  };
  return example.replace(
    /import\s+(type\s+)?\{([^}]*)\}\s*from\s*(["'])(@kairos-ds\/ui(?:\/[\w./-]+)?)\3;?/g,
    (_all, typeOnly: string | undefined, list: string, quote: string, from: string) => {
      const groups = new Map<string, string[]>();
      for (const raw of list.split(",")) {
        const spec = raw.trim();
        if (!spec) continue;
        const name = spec.replace(/^type\s+/, "").split(/\s+as\s+/)[0]!.trim();
        const target = home(name, from, !!typeOnly || /^type\s/.test(spec));
        groups.set(target, [...(groups.get(target) ?? []), spec]);
      }
      return [...groups]
        .map(([target, specs]) => `import ${typeOnly ?? ""}{ ${specs.join(", ")} } from ${quote}${target}${quote};`)
        .join("\n");
    },
  );
}

/** BarChart → bar-chart. */
const toSlug = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();


/** Only the @kairos-ds/ui import statements of some code, rewritten as localizeExample does; "" when it has none. */
export function localizeImports(code: string, c: ManifestComponent, project: ProjectConfig, context: ExampleContext = {}): string {
  const imports = [...code.matchAll(/import\s+(?:type\s+)?\{[^}]*\}\s*from\s*(["'])@kairos-ds\/ui(?:\/[\w./-]+)?\1;?/g)].map((m) => m[0]);
  return imports.length ? localizeExample(imports.join("\n"), c, project, context) : "";
}
