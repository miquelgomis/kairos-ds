import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import type { Readable, Writable } from "node:stream";
import { createRadius, motion, semanticDescriptions, semanticGroups, shadows, typeScale } from "@kairos-ds/tokens";
import { closest, toItemName } from "./commands.ts";
import {
  componentMarkdown,
  exportNames,
  componentsExporting,
  findComponent,
  importFrom,
  loadBundledManifest,
  loadManifest,
  normalize,
  searchComponents,
  SITE,
  type LoadedManifest,
  type ManifestComponent,
} from "./mcp-data.ts";
import { validateCode } from "./validate.ts";

/**
 * A Model Context Protocol server over stdio, written by hand: newline-delimited JSON-RPC 2.0.
 * Every answer comes from the component manifest and the token modules. Nothing calls a model
 * or a server of ours, so it costs nothing to run however many people use it.
 */

const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const version = (() => {
  try {
    return (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }).version;
  } catch {
    return "0.0.0";
  }
})();

export const INSTRUCTIONS = `Kairos is a React design system for Next.js with Tailwind CSS v4 and Radix. Use these tools before writing UI with it:
- search_components to find the component for a need, then get_component for its import, props and an example. Don't guess props.
- get_tokens for colour, type, radius, shadow and motion tokens. Use semantic tokens (bg-primary, text-muted-foreground), never palette colours.
- validate_code on the code you wrote, and fix what it reports.
Rules: one primary (pink) action per view; pink marks what a person does, agent activity is a quiet green (ai tokens); use Approval before any irreversible agent action; never move focus on the user's behalf; sentence case, no uppercase labels.
Charts, the rich text editor, CodeBlock/Markdown and drag and drop live in optional entries (@kairos-ds/ui/charts, /editor, /code, /dnd) whose peers the app installs.`;

interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: { type: "object"; properties: Record<string, unknown>; required?: string[]; additionalProperties?: boolean };
  run: (args: Record<string, unknown>, data: LoadedManifest) => string;
  /** Answers from the token modules alone: never waits for the manifest. */
  offline?: boolean;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Where to import from: the project's copy, or at a monorepo root both the package and each project's copy. */
const fromText = (c: ManifestComponent, project?: LoadedManifest["project"], projects: LoadedManifest["projects"] = []) =>
  project || projects.length === 0
    ? `from "${importFrom(c, project)}"`
    : `from "${importFrom(c)}" (npm package) or ${projects.map((p) => `"${importFrom(c, p)}" (CLI, ${p.below}/)`).join(" or ")}`;
const line = (c: ManifestComponent, project?: LoadedManifest["project"], projects?: LoadedManifest["projects"]) =>
  `- ${c.name} (\`${c.slug}\`, ${c.group ?? c.kind}, ${fromText(c, project, projects)}): ${c.summary}`;

export const tools: Tool[] = [
  {
    name: "search_components",
    title: "Search Kairos components",
    description:
      "Find Kairos components for a need described in plain words, e.g. 'searchable select', 'approve an agent action', 'pricing table'. Returns the best matches with their slug, group and import entry.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What the UI needs to do." },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Most results to return (default 8)." },
      },
      required: ["query"],
      additionalProperties: false,
    },
    run(args, { manifest, project, projects }) {
      const query = str(args.query);
      const limit = typeof args.limit === "number" ? args.limit : 8;
      const results = searchComponents(manifest.components, query, limit);
      if (results.length === 0) {
        // A typo of one word ("buton", "combobx"): the nearest slugs, as get_component does.
        const near = closest(toItemName(query), manifest.components.map((c) => c.slug));
        return near.length
          ? `No Kairos component matches "${query}". Did you mean ${near.join(", ")}?`
          : `No Kairos component matches "${query}". Try other words, or list_components to browse by group.`;
      }
      return [`Kairos components for "${query}", best first. Call get_component for props and an example.`, "", ...results.map((r) => line(r.component, project, projects))].join("\n");
    },
  },
  {
    name: "get_component",
    title: "Get a Kairos component",
    description:
      "Everything about one Kairos component: import line, when to use it and when not, an example, parts, variants, props, states, keyboard and accessibility, tokens. Accepts a slug (combobox), a name (Combobox) or an exported part name.",
    inputSchema: {
      type: "object",
      properties: { name: { type: "string", description: "Slug, component name or exported part name." } },
      required: ["name"],
      additionalProperties: false,
    },
    run(args, { manifest, project, projects, modules, moduleTypes }) {
      const name = str(args.name);
      const c = findComponent(manifest.components, name);
      if (c) return [componentMarkdown(c, project, { components: manifest.components, modules, moduleTypes, projects }), staleNote(manifest.version)].filter(Boolean).join("\n\n");
      const owners = componentsExporting(manifest.components, name);
      if (owners.length > 1) {
        throw new ToolError(`"${name}" is a part of several components: ${owners.map((o) => o.slug).join(", ")}. Ask for one of them.`);
      }
      // A bare part name ("Trigger", "Content"): the parts that end with it, and their components.
      const part = /^[A-Z][A-Za-z]*$/.test(name.trim()) ? name.trim() : null;
      if (part) {
        const owners = manifest.components.flatMap((c) => exportNames(c).filter((e) => e !== part && e.endsWith(part)).map((e) => `${e} (${c.slug})`));
        if (owners.length) {
          throw new ToolError(`"${name}" is a part, not a component. Parts called that: ${owners.slice(0, 12).join(", ")}${owners.length > 12 ? `, and ${owners.length - 12} more` : ""}. Ask for the component, e.g. get_component ${owners[0]!.match(/\((.+)\)/)![1]}.`);
        }
      }
      // A props type (ButtonProps, AreaChartProps): the component it types.
      const typed = /^([A-Z][\w$]*)Props$/.exec(name.trim())?.[1];
      const typedComponent = typed ? findComponent(manifest.components, typed) : undefined;
      if (typedComponent) {
        throw new ToolError(
          `"${name}" is a type: the props of ${typedComponent.name}. get_component ${typedComponent.slug} lists them; import it with import type { ${name.trim()} } ${fromText(typedComponent, project, projects)}.`,
        );
      }
      // Typos ("buton") first, then what the words point at.
      const typo = closest(toItemName(name), manifest.components.map((c) => c.slug));
      const near = [...new Set([...typo, ...searchComponents(manifest.components, name, 5).map((r) => r.component.slug)])].slice(0, 5);
      throw new ToolError(near.length ? `No component called "${name}". Closest: ${near.join(", ")}.` : `No component called "${name}". Use search_components.`);
    },
  },
  {
    name: "list_components",
    title: "List Kairos components",
    description:
      "Browse Kairos components. With no group, returns every group with its component names. With a group (e.g. Inputs, Conversation, Commerce), returns that group's components with summaries.",
    inputSchema: {
      type: "object",
      properties: {
        group: { type: "string", description: "A group name, e.g. Inputs, Overlays, Execution, Email." },
        kind: { type: "string", enum: ["core", "agent"], description: "Only core or only agent components." },
      },
      additionalProperties: false,
    },
    run(args, { manifest, project, projects }) {
      const kind = str(args.kind).toLowerCase();
      const all = manifest.components.filter((c) => !kind || c.kind === kind);
      const groups = new Map<string, ManifestComponent[]>();
      for (const c of all) groups.set(c.group ?? "Other", [...(groups.get(c.group ?? "Other") ?? []), c]);
      const group = str(args.group);
      if (group) {
        const key = [...groups.keys()].find((g) => normalize(g) === normalize(group));
        if (!key) throw new ToolError(`No group "${group}". Groups: ${[...groups.keys()].sort().join(", ")}.`);
        return [`${key}: ${groups.get(key)!.length} components`, "", ...groups.get(key)!.sort((a, b) => a.name.localeCompare(b.name)).map((c) => line(c, project, projects))].join("\n");
      }
      return [
        `Kairos ${manifest.version}: ${all.length} components. Pass a group for summaries.`,
        ...(staleNote(manifest.version) ? ["", staleNote(manifest.version)!] : []),
        "",
        ...[...groups.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([g, list]) => `- ${g} (${list.length}): ${list.map((c) => c.slug).sort().join(", ")}`),
      ].join("\n");
    },
  },
  {
    name: "get_tokens",
    title: "Get Kairos design tokens",
    description:
      "Kairos design tokens and the Tailwind classes that use them: semantic colours with what each is for, the type scale, radius, shadows and motion.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", enum: ["colors", "typography", "radius", "shadows", "motion", "all"], description: "Default: all." },
      },
      additionalProperties: false,
    },
    offline: true,
    run(args) {
      const category = str(args.category).toLowerCase() || "all";
      return tokenText(category);
    },
  },
  {
    name: "validate_code",
    title: "Check code against Kairos rules",
    description:
      "Check React/TSX code that uses Kairos: wrong import entries, default imports and names Kairos doesn't export, raw palette or hard-coded colours (hex, rgb, hsl, oklch, named), surface and fill tokens used as text, uppercase labels, more than one primary Button (aliases included), icon-only buttons without a name. Fixed rules, no model.",
    inputSchema: {
      type: "object",
      properties: { code: { type: "string", description: "The source of one file." } },
      required: ["code"],
      additionalProperties: false,
    },
    run(args, { manifest, exports, project, projects, modules, moduleTypes }) {
      const findings = validateCode(str(args.code), manifest.components, exports, {
        projects: project ? [project] : (projects ?? []),
        modules: modules ?? exports?.modules,
        moduleTypes: moduleTypes ?? exports?.moduleTypes,
      });
      if (findings.length === 0) return "No problems found by the Kairos rules. (They read the source as text; a type check and a look in the browser still apply.)";
      const errors = findings.filter((f) => f.severity === "error").length;
      return [
        `${errors} error${errors === 1 ? "" : "s"}, ${findings.length - errors} warning${findings.length - errors === 1 ? "" : "s"}:`,
        "",
        ...findings.map((f) => `- line ${f.line} [${f.severity}, ${f.rule}] ${f.message}`),
      ].join("\n");
    },
  },
];

export function tokenText(category: string): string {
  const out: string[] = [];
  if (category === "colors" || category === "all") {
    out.push("## Colours", "", "Semantic tokens. Use them as Tailwind classes: bg-<token>, text-<token>, border-<token>. Pair a fill with its -foreground token for text on it.", "");
    for (const [group, names] of Object.entries(semanticGroups)) {
      out.push(`### ${group}`, ...names.map((n) => `- \`${n}\`: ${semanticDescriptions[n]}`), "");
    }
  }
  if (category === "typography" || category === "all") {
    out.push("## Typography", "", "Classes: text-<style>. Display and heading styles also need font-display. Sentence case everywhere.", "");
    for (const [name, s] of Object.entries(typeScale)) out.push(`- \`text-${name}\` (${s.size}rem, ${s.weight}${s.family === "sans" ? "" : `, font-${s.family}`}): ${s.description}`);
    out.push("");
  }
  if (category === "radius" || category === "all") {
    out.push("## Radius", "", ...Object.entries(createRadius()).map(([k, v]) => `- \`rounded-${k}\`: ${v}rem`), "- `rounded-full`: pills", "");
  }
  if (category === "shadows" || category === "all") {
    out.push("## Shadows", "", ...Object.entries(shadows).map(([k, v]) => `- \`shadow-${k}\`: ${v.description}`), "");
  }
  if (category === "motion" || category === "all") {
    out.push(
      "## Motion",
      "",
      "Semantic motion tokens. Components already use them; reach for them in your own transitions. Reduced motion is honoured by the components.",
      "",
      ...Object.entries(motion).map(([k, v]) => `- \`${k}\`${"duration" in v ? ` (${v.duration}ms)` : " (spring)"}: ${v.description}`),
      "",
    );
  }
  if (out.length === 0) throw new ToolError(`Unknown category "${category}". Use colors, typography, radius, shadows, motion or all.`);
  const more: Record<string, string> = { colors: "color", typography: "typography", radius: "tokens", shadows: "elevation", motion: "motion", all: "tokens" };
  out.push(`More: ${SITE}/docs/foundations/${more[category]}`);
  return out.join("\n").trim();
}

class ToolError extends Error {}

interface PropSchema {
  type?: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
}

/** The arguments against the tool's input schema, as strictly as the schema says. Null when they fit. */
export function checkArgs(schema: Tool["inputSchema"], args: unknown): string | null {
  if (typeof args !== "object" || args === null || Array.isArray(args)) return "Arguments must be an object.";
  const props = schema.properties as Record<string, PropSchema>;
  const record = args as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!(key in props) && schema.additionalProperties === false) return `Unknown argument "${key}". This tool takes: ${Object.keys(props).join(", ")}.`;
  }
  for (const key of schema.required ?? []) {
    if (record[key] === undefined) return `Missing "${key}".`;
    if (typeof record[key] === "string" && !(record[key] as string).trim()) return `"${key}" is empty.`;
  }
  for (const [key, value] of Object.entries(record)) {
    const p = props[key];
    if (!p || value === undefined) continue;
    if (p.type === "string" && typeof value !== "string") return `"${key}" must be a string.`;
    if (p.type === "integer" && !Number.isInteger(value)) return `"${key}" must be a whole number.`;
    if (typeof value === "number" && p.minimum !== undefined && value < p.minimum) return `"${key}" must be at least ${p.minimum}.`;
    if (typeof value === "number" && p.maximum !== undefined && value > p.maximum) return `"${key}" must be at most ${p.maximum}.`;
    // Names are matched without regard to case everywhere (groups, components), so enums are too.
    if (p.enum && !p.enum.includes(String(value).toLowerCase())) return `"${key}" must be one of: ${p.enum.join(", ")}.`;
  }
  return null;
}

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
interface Request {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

/** Compare dotted versions numerically: -1, 0 or 1. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(/[.-]/).map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split(/[.-]/).map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) < (pb[i] ?? 0) ? -1 : 1;
  return 0;
}

/** A project pinned to an older @kairos-ds/ui is answered from its own manifest: say so. */
export function staleNote(manifestVersion: string | undefined): string | null {
  if (!manifestVersion || !/^\d/.test(manifestVersion) || compareVersions(manifestVersion, version) >= 0) return null;
  return `Note: these docs come from @kairos-ds/ui ${manifestVersion} (the manifest this project resolves to); this MCP is ${version}. They match that version; update with npm i @kairos-ds/ui@latest for the newer ones.`;
}

export interface ServerOptions {
  cwd: string;
  manifest?: string;
  log?: (line: string) => void;
  /** Deadline for fetching the manifest (ms). */
  timeoutMs?: number;
}

/** Handle one JSON-RPC message; resolves to the response, or null for notifications. */
export function createHandler(options: ServerOptions) {
  let data: Promise<LoadedManifest> | null = null;
  const load = () => {
    data ??= loadManifest(options.cwd, options.manifest, options.timeoutMs).then((d) => {
      options.log?.(`kairos mcp: ${d.manifest.components.length} components from ${d.source}`);
      const stale = staleNote(d.manifest.version);
      if (stale) options.log?.(`kairos mcp: ${stale}`);
      return d;
    });
    data.catch(() => (data = null)); // retry on the next call, e.g. after a network blip
    return data;
  };

  return async function handle(message: unknown): Promise<Json | null> {
    const req = message as Request;
    const isObject = !!req && typeof req === "object" && !Array.isArray(req);
    const rawId = isObject && "id" in req ? req.id : undefined;
    // JSON-RPC ids are strings, integers or null; anything else makes the request invalid.
    const validId = rawId === undefined || rawId === null || typeof rawId === "string" || Number.isInteger(rawId);
    const id = validId ? rawId : null;
    const reply = (result: Json) => ({ jsonrpc: "2.0", id: id ?? null, result }) as Json;
    const fail = (code: number, text: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message: text } }) as Json;

    if (!isObject || req.jsonrpc !== "2.0" || typeof req.method !== "string" || !validId) return fail(-32600, "Invalid request");
    if (id === undefined) return null; // notifications: initialized, cancelled... nothing to answer

    switch (req.method) {
      case "initialize": {
        const asked = str(req.params?.protocolVersion);
        return reply({
          protocolVersion: SUPPORTED_VERSIONS.includes(asked) ? asked : SUPPORTED_VERSIONS[0]!,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "kairos", title: "Kairos design system", version, websiteUrl: SITE },
          instructions: INSTRUCTIONS,
        });
      }
      case "ping":
        return reply({});
      case "tools/list":
        return reply({
          tools: tools.map(({ name, title, description, inputSchema }) => ({
            name,
            title,
            description,
            inputSchema,
            annotations: { title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
          })) as unknown as Json,
        });
      case "tools/call": {
        const name = str(req.params?.name);
        const tool = tools.find((t) => t.name === name);
        if (!tool) return fail(-32602, `Unknown tool: ${name}`);
        const args = (req.params?.arguments ?? {}) as Record<string, unknown>;
        const problem = checkArgs(tool.inputSchema, args);
        if (problem) return reply({ content: [{ type: "text", text: problem }], isError: true });
        try {
          // validate_code still answers from the bundled manifest when the configured one fails.
          const data = tool.offline
            ? ({} as LoadedManifest)
            : tool.name === "validate_code"
              ? await load().catch(async (error: unknown) => {
                  const bundled = await loadBundledManifest(options.cwd);
                  if (!bundled) throw error;
                  options.log?.(`kairos mcp: validate_code uses the bundled manifest (${error instanceof Error ? error.message : String(error)})`);
                  return bundled;
                })
              : await load();
          const text = tool.run(args, data);
          return reply({ content: [{ type: "text", text }] });
        } catch (error) {
          return reply({ content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true });
        }
      }
      case "resources/list":
        return reply({ resources: [] });
      case "prompts/list":
        return reply({ prompts: [] });
      default:
        return fail(-32601, `Method not found: ${req.method}`);
    }
  };
}

/** Serve over a pair of streams: one JSON message per line in, one per line out. */
export function serve(input: Readable, output: Writable, options: ServerOptions): Promise<void> {
  const handle = createHandler(options);
  const rl = createInterface({ input, crlfDelay: Infinity });
  // The client went away (EPIPE): stop reading instead of crashing on the next write.
  let closed = false;
  output.on("error", () => {
    closed = true;
    rl.close();
  });
  const write = (message: Json) => {
    if (!closed) output.write(`${JSON.stringify(message)}\n`);
  };
  const pending = new Set<Promise<unknown>>();
  rl.on("line", (line) => {
    const text = line.replace(/^\uFEFF/, "");
    if (!text.trim()) return;
    let message: unknown;
    try {
      message = JSON.parse(text);
    } catch {
      write({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
      return;
    }
    const task = (async () => {
      if (Array.isArray(message) && message.length === 0) {
        write({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } });
      } else if (Array.isArray(message)) {
        const replies = (await Promise.all(message.map(handle))).filter((r): r is Json => r !== null);
        if (replies.length) write(replies);
      } else {
        const r = await handle(message);
        if (r !== null) write(r);
      }
    })();
    pending.add(task);
    void task.finally(() => pending.delete(task));
  });
  return new Promise((done) => rl.on("close", () => void Promise.allSettled([...pending]).then(() => done())));
}

/** `kairos-ds mcp`: stdout carries the protocol, so everything else goes to stderr. */
export async function mcp(options: { cwd: string; manifest?: string }) {
  await serve(process.stdin, process.stdout, { ...options, log: (l) => process.stderr.write(`${l}\n`) });
}
