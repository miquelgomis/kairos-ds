import { existsSync, type Dirent } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { exportNames, localizeExample, localizeImports, ROOT_ENTRY, type ExampleContext, type ExportsIndex, type ManifestComponent, type ProjectConfig } from "./localize.ts";

export { exportNames, localizeExample, localizeImports, ROOT_ENTRY, type ExampleContext, type ExportsIndex, type ManifestComponent, type ProjectConfig } from "./localize.ts";

export interface Manifest {
  name: string;
  version: string;
  components: ManifestComponent[];
}

export interface LoadedManifest {
  manifest: Manifest;
  /** Where it came from: a file path or a URL. */
  source: string;
  /** Null when the manifest predates exports.json; validate_code then falls back to component names. */
  exports: ExportsIndex | null;
  /** The kairos.json of a project set up with the CLI: its components are copies under these aliases. */
  project?: ProjectConfig | null;
  /**
   * CLI projects found below the working directory when none is at or above it (a monorepo root):
   * which app the code is for is unknown, so answers give the package import and each project's.
   */
  projects?: ProjectConfig[];
  /** Each subpath module and its runtime exports (exports.json, else the bundled one): where an example's names live. */
  modules?: ExportsIndex["modules"];
  /** The type names each subpath module exports (exports.json, else the bundled one): where an example's types live. */
  moduleTypes?: ExportsIndex["moduleTypes"];
}

async function readProjectConfig(file: string): Promise<ProjectConfig | null> {
  try {
    const json = JSON.parse(await readFile(file, "utf8")) as { aliases?: Partial<ProjectConfig["aliases"]> };
    const a = json.aliases;
    if (typeof a?.components === "string" && typeof a.lib === "string" && typeof a.utils === "string") {
      return { file, aliases: { components: a.components, lib: a.lib, utils: a.utils } };
    }
  } catch {
    // A malformed kairos.json: answer as for a package install; the CLI reports the file itself.
  }
  return null;
}

/** kairos.json from cwd or a parent directory, when it names its aliases. */
export async function findProjectConfig(cwd: string): Promise<ProjectConfig | null> {
  let dir = resolve(cwd);
  for (;;) {
    const file = join(dir, "kairos.json");
    if (existsSync(file)) return readProjectConfig(file);
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** How deep the MCP looks below its working directory for a kairos.json (apps/web, packages/x/y). */
export const PROJECT_SEARCH_DEPTH = 4;
const skipDirs = new Set(["node_modules", ".git", ".next", "dist", "build", "out", ".turbo", ".vercel", "coverage"]);

/**
 * The CLI projects this working directory answers for: the kairos.json at or above it, else every
 * kairos.json below it (a monorepo root), a few levels deep, skipping node_modules, .git and build output.
 */
export async function findProjectConfigs(cwd: string, depth = PROJECT_SEARCH_DEPTH): Promise<ProjectConfig[]> {
  const up = await findProjectConfig(cwd);
  if (up) return [up];
  // A kairos.json above that names no aliases still decides: this is no CLI project.
  for (let dir = resolve(cwd); ; dir = dirname(dir)) {
    if (existsSync(join(dir, "kairos.json"))) return [];
    if (dirname(dir) === dir) break;
  }
  const root = resolve(cwd);
  const found: ProjectConfig[] = [];
  const walk = async (dir: string, level: number) => {
    if (level > depth) return;
    let entries: Dirent[];
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    if (level > 0 && entries.some((e) => e.isFile() && e.name === "kairos.json")) {
      const config = await readProjectConfig(join(dir, "kairos.json"));
      if (config) found.push({ ...config, below: relative(root, dir) });
      return;
    }
    for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.isDirectory() && !skipDirs.has(e.name) && !e.name.startsWith(".")) await walk(join(dir, e.name), level + 1);
    }
  };
  await walk(root, 0);
  return found;
}

/** The manifest this kairos-ds release was built with (dist/manifest), for when the site can't be reached. */
export function bundledManifest(): string | null {
  const file = fileURLToPath(new URL("./manifest/manifest.json", import.meta.url));
  return existsSync(file) ? file : null;
}

export const SITE = "https://kairos.miquelgomis.es";


/** Optional entries and the peers each needs. Kept in step with @kairos-ds/ui's peerDependencies (tested). */
export const entryPeers: Record<string, readonly string[]> = {
  "@kairos-ds/ui/charts": ["recharts"],
  "@kairos-ds/ui/editor": [
    "@tiptap/react",
    "@tiptap/pm",
    "@tiptap/starter-kit",
    "@tiptap/extensions",
    "@tiptap/extension-list",
    "@tiptap/extension-table",
    "@tiptap/extension-mention",
    "@tiptap/extension-bubble-menu",
    "@tiptap/extension-floating-menu",
    "@tiptap/suggestion",
  ],
  "@kairos-ds/ui/code": ["shiki", "react-markdown", "remark-gfm"],
  "@kairos-ds/ui/dnd": ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/modifiers", "@dnd-kit/utilities"],
};

export const entryOf = (c: Pick<ManifestComponent, "importPath">) => c.importPath ?? ROOT_ENTRY;

/** The installed @kairos-ds/ui manifest, looking up from cwd like Node's resolver. */
export function findLocalManifest(cwd: string): string | null {
  let dir = resolve(cwd);
  for (;;) {
    // The package ships it in dist/ (exported as @kairos-ds/ui/manifest.json); the root path is a fallback.
    for (const file of [join(dir, "node_modules", "@kairos-ds", "ui", "dist", "manifest.json"), join(dir, "node_modules", "@kairos-ds", "ui", "manifest.json")]) {
      if (existsSync(file)) return file;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * Load the manifest: an explicit path or URL, else the version installed in the project (so answers
 * match the code the project runs), else the latest published one on the docs site.
 */
export async function loadManifest(cwd: string, explicit?: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<LoadedManifest> {
  const { project, projects } = await projectsFor(cwd);
  const source = explicit ?? findLocalManifest(cwd) ?? `${SITE}/kairos.manifest.json`;
  try {
    return { ...(await readManifest(cwd, source, timeoutMs)), project, projects };
  } catch (error) {
    // Offline, or the site is down: the manifest bundled with this release still answers.
    const bundled = !explicit && /^https?:\/\//.test(source) ? bundledManifest() : null;
    if (bundled) return { ...(await readManifest(cwd, bundled)), source: `${bundled} (bundled; ${source} unreachable)`, project, projects };
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      /^https?:\/\//.test(source)
        ? `Could not load the Kairos manifest from ${source} (${reason}). Check the connection, install @kairos-ds/ui in the project so the MCP reads its manifest offline, or pass --manifest <path>.`
        : `Could not read the Kairos manifest at ${source} (${reason}).`,
    );
  }
}

/** How long a manifest or exports fetch may take before the MCP falls back to what it ships with. */
export const FETCH_TIMEOUT_MS = 5000;

/** The manifest bundled with this release, for a tool that must answer when the configured one fails. */
export async function loadBundledManifest(cwd: string): Promise<LoadedManifest | null> {
  const file = bundledManifest();
  return file ? { ...(await readManifest(cwd, file)), source: `${file} (bundled)`, ...(await projectsFor(cwd)) } : null;
}

/** The project at or above cwd, else those below it (each with its own aliases). */
export async function projectsFor(cwd: string): Promise<{ project: ProjectConfig | null; projects: ProjectConfig[] }> {
  const found = await findProjectConfigs(cwd);
  const up = found.length === 1 && found[0]!.below === undefined ? found[0]! : null;
  return { project: up, projects: up ? [] : found };
}

async function readManifest(cwd: string, source: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<LoadedManifest> {
  let raw: unknown;
  let exportsSource: string;
  let exportsLoad: Promise<ExportsIndex | null>;
  if (/^https?:\/\//.test(source)) {
    // Manifest and exports at once, each with a deadline: a site that accepts the connection and
    // never answers must not hang the first tool call.
    exportsSource = source.replace(/(?:kairos\.)?manifest\.json$/, (m) => m.replace("manifest", "exports"));
    exportsLoad = loadExports(exportsSource, timeoutMs);
    let res: Response;
    try {
      res = await fetch(source, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`Could not fetch the Kairos manifest from ${source}: HTTP ${res.status}`);
      raw = await res.json();
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") throw new Error(`no answer from ${source} in ${timeoutMs / 1000} s`);
      throw error;
    }
  } else {
    const file = isAbsolute(source) ? source : resolve(cwd, source);
    raw = JSON.parse(await readFile(file, "utf8"));
    exportsSource = join(dirname(file), "exports.json");
    exportsLoad = loadExports(exportsSource, timeoutMs);
  }
  const manifest = checkManifest(raw, source);
  const [exports, bundled] = await Promise.all([exportsLoad, bundledExports()]);
  const modules = exports?.modules ?? bundled?.modules;
  const moduleTypes = exports?.moduleTypes ?? bundled?.moduleTypes;
  return { manifest: withExports(manifest, exports ?? bundled, bundled?.modules), source, exports, modules, moduleTypes };
}

/**
 * The shape the tools rely on, checked once: a component without a name or slug is a broken
 * manifest (said plainly, not as a TypeError later); missing lists are empty; a repeated slug keeps
 * its first entry.
 */
export function checkManifest(raw: unknown, source: string): Manifest {
  const m = raw as Partial<Manifest> | null;
  if (!m || typeof m !== "object" || !Array.isArray(m.components)) throw new Error(`${source} is not a Kairos manifest.`);
  const seen = new Set<string>();
  const components: ManifestComponent[] = [];
  m.components.forEach((c: Partial<ManifestComponent> | null, i) => {
    if (!c || typeof c !== "object" || typeof c.slug !== "string" || !c.slug || typeof c.name !== "string" || !c.name) {
      throw new Error(`${source} is not a valid Kairos manifest: component ${i + 1} has no name or slug.`);
    }
    if (seen.has(c.slug)) return;
    seen.add(c.slug);
    const list = <T>(v: T[] | undefined) => (Array.isArray(v) ? v : []);
    const a = c.accessibility;
    components.push({
      ...c,
      name: c.name,
      slug: c.slug,
      kind: c.kind === "agent" ? "agent" : "core",
      summary: typeof c.summary === "string" ? c.summary : "",
      use: list(c.use),
      avoid: list(c.avoid),
      parts: list(c.parts),
      variants: list(c.variants),
      props: list(c.props),
      states: list(c.states),
      tokens: list(c.tokens),
      motion: list(c.motion),
      accessibility: { ...(a && typeof a === "object" ? a : {}), keyboard: list(a?.keyboard), notes: list(a?.notes) },
      example: typeof c.example === "string" ? c.example : "",
      ...(Array.isArray(c.exports) ? { exports: c.exports } : { exports: undefined }),
    });
  });
  return { name: typeof m.name === "string" ? m.name : "@kairos-ds/ui", version: typeof m.version === "string" && m.version ? m.version : "unknown version", components };
}

async function bundledExports(): Promise<ExportsIndex | null> {
  const file = bundledManifest();
  return file ? loadExports(join(dirname(file), "exports.json")) : null;
}

/**
 * Manifests before 0.4.3 have no `exports`, and their parts include names that are not exports
 * (ToastTitle...). Derive the import line from the parts that the entry really exports, so
 * get_component never suggests a name validate_code rejects, whatever @kairos-ds/ui is installed.
 */
export function withExports(manifest: Manifest, index: ExportsIndex | null, modules: ExportsIndex["modules"] = index?.modules): Manifest {
  if (!index || manifest.components.every((c) => c.exports)) return manifest;
  const types = new Set(index.types);
  return {
    ...manifest,
    components: manifest.components.map((c) => {
      if (c.exports) return c;
      const real = new Set(index.entries[entryOf(c)] ?? []);
      // Candidates: the parts, what the component's module exports in this CLI's build (toast,
      // buttonVariants are no parts) and the component's own name ("ModelSelector (trigger)" parts).
      const own = c.name.replace(/[^A-Za-z0-9]+/g, "");
      const candidates = [...new Set([...exportNames(c), ...(modules?.[`@kairos-ds/ui/${c.slug}`] ?? []), own])];
      // Only what the installed version really exports.
      return { ...c, exports: candidates.filter((n) => real.has(n) || types.has(n)) };
    }),
  };
}

async function loadExports(source: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<ExportsIndex | null> {
  try {
    const json = (
      /^https?:\/\//.test(source)
        ? await fetch(source, { signal: AbortSignal.timeout(timeoutMs) }).then((r) => (r.ok ? r.json() : null))
        : JSON.parse(await readFile(source, "utf8"))
    ) as ExportsIndex | null;
    return json && typeof json.entries === "object" && Array.isArray(json.types) ? json : null;
  } catch {
    return null;
  }
}

/** Lower case, no accents, words only. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const stopWords = new Set([
  ...["a", "an", "the", "for", "with", "of", "to", "and", "or", "in", "on", "my", "i", "need", "want", "component", "components", "ui"],
  // Spanish, so "tabla de precios con mensual y anual" doesn't score "de" and "con" as name prefixes.
  ...["de", "del", "la", "el", "los", "las", "lo", "un", "una", "unos", "unas", "con", "sin", "para", "por", "y", "o", "u", "e", "en", "al", "que", "mi", "mis", "su", "sus", "se", "es", "como", "quiero", "necesito", "componente", "componentes"],
]);

/** Spanish words people use for UI, mapped to the English the manifest is written in. Accents already stripped. */
const spanish: Record<string, string> = {
  boton: "button", botones: "button", principal: "primary", tabla: "table", tablas: "table", datos: "data", precio: "price", precios: "pricing",
  tarifa: "pricing", tarifas: "pricing", plan: "plan", planes: "plan", mensual: "monthly", anual: "annual", permiso: "permission", permisos: "permission",
  aprobacion: "approval", aprobar: "approve", aprobaciones: "approval", carrito: "cart", cesta: "cart", resena: "review", resenas: "review",
  opinion: "review", opiniones: "review", subir: "upload", archivo: "file", archivos: "file", buscable: "searchable", buscar: "search", busqueda: "search",
  buscador: "search", selector: "select", seleccionar: "select", desplegable: "select", lista: "list", formulario: "form", campo: "field", entrada: "input",
  texto: "text", fecha: "date", fechas: "date", calendario: "calendar", hora: "time", rango: "range", dialogo: "dialog", modal: "dialog", ventana: "dialog",
  aviso: "alert", alerta: "alert", notificacion: "notification", notificaciones: "notification", mensaje: "message", mensajes: "message", chat: "chat",
  conversacion: "conversation", agente: "agent", herramienta: "tool", llamada: "call", telefono: "phone", pasos: "step", paso: "step", progreso: "progress",
  carga: "loading", cargando: "loading", menu: "menu", navegacion: "navigation", pestana: "tab", pestanas: "tab", tarjeta: "card", tarjetas: "card",
  imagen: "image", imagenes: "image", galeria: "gallery", video: "video", usuario: "user", usuarios: "user", perfil: "profile", cuenta: "account",
  acceso: "sign", iniciar: "sign", sesion: "session", registro: "sign", contrasena: "password", pago: "payment", pagos: "payment", factura: "invoice",
  pedido: "order", pedidos: "order", producto: "product", productos: "product", reserva: "booking", reservas: "booking", disponibilidad: "availability",
  grafico: "chart", graficos: "chart", grafica: "chart", barras: "bar", lineas: "line", estado: "status", editor: "editor", codigo: "code",
  arrastrar: "drag", soltar: "drop", ordenar: "sort", filtro: "filter", filtros: "filter", pagina: "page", paginacion: "pagination", cabecera: "header",
  pie: "footer", barra: "bar", lateral: "sidebar", ajustes: "settings", configuracion: "settings", ayuda: "help", vacio: "empty", error: "error",
  confirmar: "confirm", borrar: "delete", eliminar: "delete", insignia: "badge", etiqueta: "badge", interruptor: "switch", casilla: "checkbox",
  deslizador: "slider", valoracion: "rating", estrellas: "rating", comentario: "comment", comentarios: "comment", correo: "email", email: "email",
  pais: "country", bandera: "flag", idioma: "language", moneda: "currency", direccion: "address", mapa: "map", accion: "action", acciones: "action",
  tema: "theme", temas: "theme", oscuro: "dark", oscura: "dark", claro: "light", clara: "light", modo: "mode", cambiar: "toggle",
  irreversible: "irreversible", revisar: "review", plantilla: "template", olvidada: "forgot", olvidado: "forgot", olvide: "forgot", horario: "hours", horarios: "hours", apertura: "opening", sesiones: "session", activa: "active", activas: "active", activo: "active", activos: "active",
};
/** Spanish phrases that name one English idea; replaced before the word map. Accents already stripped. */
const spanishPhrases: [RegExp, string][] = [
  [/\b(?:iniciar|inicio de|abrir) sesion\b/g, "sign in"],
  [/\bcerrar sesion\b/g, "sign out"],
  [/\b(?:dos|2) (?:pasos|factores)\b|\b2fa\b|\bdoble factor\b/g, "two factor"],
  [/\bcrear cuenta\b|\bregistrarse\b/g, "sign up"],
  [/\b(?:modo|tema) (?:oscuro|claro|nocturno)\b/g, "theme toggle dark light"],
  [/\bcambiar (?:de |el )?(?:tema|modo)\b/g, "theme toggle"],
];
/** English shorthand and other libraries' names for what Kairos calls something else. */
const synonyms: Record<string, string> = { btn: "button", bttn: "button", sonner: "toast", snackbar: "toast", toaster: "toast", virtualized: "virtualize", virtualised: "virtualize" };
/**
 * Words people search with that Kairos names otherwise, written out as the words its names and
 * summaries use (one word can stand for several: a multiselect is a multi-select combobox or a tag input).
 */
const wordExpansions: Record<string, string> = {
  navbar: "site header navigation menu", topbar: "site header navigation", hamburger: "mobile navigation",
  multiselect: "multi select combobox tag input", typeahead: "combobox autocomplete", autosuggest: "combobox autocomplete", dropdown: "dropdown menu select",
  login: "sign in", logon: "sign in", signin: "sign in", logout: "sign out", signout: "sign out", signup: "sign up", register: "sign up",
  modal: "dialog", popup: "dialog popover", lightbox: "dialog image gallery", loader: "spinner loading", throbber: "spinner",
  datepicker: "date picker", timepicker: "time picker", uploader: "file upload", dropzone: "file upload drop", wysiwyg: "rich text editor",
  wizard: "steps form", chip: "tag", chips: "tag", pill: "badge", toc: "table of contents",
};
const englishPhrases: [RegExp, string][] = [
  [/\blog (?:in|on)\b/g, "sign in"],
  [/\blog out\b/g, "sign out"],
  [/\bmulti (?:select|selection)\b/g, "multi select combobox tag input"],
  // "dark mode" is what people call the theme switch (EmailKit only mentions it in passing).
  [/\b(?:dark|light|night) (?:mode|theme)\b|\bcolou?r scheme\b/g, "theme toggle $&"],
  [/\binfinite scroll(?:ing)?\b|\bvirtual(?:ized|ised)? (?:list|table|grid|scroll(?:ing)?)\b|\bwindowed list\b/g, "data table virtualize"],
];

/** Light suffix stripping so "approve", "approval" and "approving" meet; keeps at least four letters. */
const suffixes = ["ations", "ation", "ings", "ing", "ions", "ion", "als", "al", "ers", "er", "es", "ed", "s", "e"];
const stem = (w: string) => {
  for (const suf of suffixes) if (w.endsWith(suf) && w.length - suf.length >= 4) return w.slice(0, -suf.length);
  return w;
};

/** Find a component by slug, name or exported part name, ignoring case and separators. */
export function findComponent(components: ManifestComponent[], query: string): ManifestComponent | undefined {
  const q = normalize(query).replace(/ /g, "");
  if (!q) return undefined;
  const key = (s: string) => normalize(s).replace(/ /g, "");
  const exact = components.find((c) => key(c.slug) === q || key(c.name) === q);
  if (exact) return exact;
  // A part name only names a component when one component exports it: "Trigger" is ambiguous.
  const owners = componentsExporting(components, query);
  return owners.length === 1 ? owners[0] : undefined;
}

/** Components whose module exports this name (ignoring case and separators). */
export function componentsExporting(components: ManifestComponent[], name: string): ManifestComponent[] {
  const key = (s: string) => normalize(s).replace(/ /g, "");
  const q = key(name);
  return q ? components.filter((c) => exportNames(c).some((n) => key(n) === q)) : [];
}

/** Every word of a component name or slug: what a compound query word is split into or joined to. */
const vocabularies = new WeakMap<ManifestComponent[], Set<string>>();
function nameVocabulary(components: ManifestComponent[]): Set<string> {
  let words = vocabularies.get(components);
  if (!words) {
    words = new Set(components.flatMap((c) => normalize(`${c.name} ${c.slug.replace(/-/g, " ")}`).split(" ")).filter((w) => w.length >= 2));
    vocabularies.set(components, words);
  }
  return words;
}

/**
 * Compound words both ways: "combo box" → "combobox" when a name says it in one word, and
 * "searchinput" → "search input" when its halves are words of names. A word that is already a name
 * word, or that the synonym maps know, stays as it is.
 */
function compounds(text: string, vocabulary: Set<string>): string {
  const words = text.split(" ").filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const next = words[i + 1];
    if (next && !vocabulary.has(w) && vocabulary.has(w + next)) {
      out.push(w + next);
      i++;
      continue;
    }
    if (next && vocabulary.has(w + next) && !vocabulary.has(next)) {
      out.push(w + next);
      i++;
      continue;
    }
    if (vocabulary.has(w) || w in wordExpansions || w in spanish || w in synonyms || stopWords.has(w) || w.length < 6) {
      out.push(w);
      continue;
    }
    let split: string | null = null;
    for (let at = 3; at <= w.length - 3 && !split; at++) {
      const [a, b] = [w.slice(0, at), w.slice(at)];
      if (vocabulary.has(a) && (vocabulary.has(b) || vocabulary.has(stem(b)))) split = `${a} ${b}`;
    }
    out.push(split ?? w);
  }
  return out.join(" ");
}

const expandWords = (text: string) =>
  text
    .split(" ")
    .map((w) => wordExpansions[w] ?? w)
    .join(" ");

/** Rank components for a need written in plain words ("searchable country select"). */
export function searchComponents(components: ManifestComponent[], query: string, limit = 8): { component: ManifestComponent; score: number }[] {
  const vocabulary = nameVocabulary(components);
  const phrase = expandWords(
    [...spanishPhrases, ...englishPhrases].reduce((text, [pattern, english]) => text.replace(pattern, english), compounds(normalize(query), vocabulary)),
  );
  const english = phrase
    .split(" ")
    .filter((w) => w && !stopWords.has(w))
    .map((w) => spanish[w] ?? synonyms[w] ?? w);
  const words = english.map(stem);
  // Only stop words ("a", "the"): nothing to look for, rather than every name starting with them.
  if (!phrase || words.length === 0) return [];
  // The query in English, in both orders for two words ("contraseña olvidada" → forgot password).
  const queryPhrases = [english.join(" "), ...(english.length === 2 ? [`${english[1]} ${english[0]}`] : [])];
  const results = components.map((c) => {
    const name = normalize(`${c.name} ${c.slug.replace(/-/g, " ")}`);
    const nameWords = name.split(" ").map(stem);
    const summary = normalize(c.summary);
    const use = normalize(c.use.join(" "));
    const group = normalize(c.group ?? "");
    const parts = normalize(exportNames(c).join(" ").replace(/([a-z])([A-Z])/g, "$1 $2"));
    let score = 0;
    if (normalize(c.slug.replace(/-/g, " ")) === phrase || normalize(c.name) === phrase) score += 100;
    else if (name.includes(phrase) || queryPhrases.some((p) => name.includes(p))) score += 40;
    // A name the query covers completely ("button" for "primary button") beats a longer one that shares a word.
    if (nameWords.every((n) => words.includes(n))) score += 12;
    // The whole idea written out in what it's for ("opening hours" in TimePicker's uses).
    if (english.length > 1 && queryPhrases.some((p) => use.includes(p) || summary.includes(p))) score += 20;
    for (const w of words) {
      if (nameWords.some((n) => n === w)) score += 14;
      else if (nameWords.some((n) => n.startsWith(w))) score += 8;
      if (group.split(" ").some((g) => stem(g) === w)) score += 6;
      if (summary.includes(w)) score += 5;
      if (use.includes(w)) score += 4;
      if (parts.includes(w)) score += 2;
      if (w === "agent" && c.kind === "agent") score += 6;
    }
    return { component: c, score };
  });
  const ranked = results.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.component.name.localeCompare(b.component.name));
  // Drop the long tail: a match a fifth as strong as the best is noise, not an alternative.
  const floor = (ranked[0]?.score ?? 0) * 0.3;
  return ranked.filter((r) => r.score >= floor).slice(0, limit);
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
const table = (head: string[], rows: string[][]) =>
  rows.length === 0
    ? ""
    : [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n");

/** Where a CLI project imports a component from: its own copy under the components alias. */
export const importFrom = (c: ManifestComponent, project?: ProjectConfig | null) => (project ? `${project.aliases.components}/${c.slug}` : entryOf(c));

/** A component's documentation as Markdown: the facts its docs page shows. */
export function componentMarkdown(
  c: ManifestComponent,
  project?: ProjectConfig | null,
  context: ExampleContext = {},
): string {
  const entry = entryOf(c);
  const peers = entryPeers[entry] ?? [];
  const names = exportNames(c).join(", ");
  const out: string[] = [`# ${c.name}`, "", c.summary, ""];
  out.push(`- Kind: ${c.kind === "agent" ? "agent component" : "core component"}${c.group ? `, ${c.group}` : ""}`);
  // One import per module: a name a lib module owns comes from the copy of that module.
  const localImports = (p: ProjectConfig) =>
    localizeExample(`import { ${names} } from "${ROOT_ENTRY}/${c.slug}";`, c, p, context)
      .split("\n")
      .map((line) => `\`${line.replace(/;$/, "")}\``)
      .join(" and ");
  if (project) {
    // A CLI project owns copies of the source: import them, not the package it may not have.
    out.push(`- Import (this project has a kairos.json, so it owns copies of the source): ${localImports(project)}`);
    out.push(`- Copy it first if it isn't there: \`npx kairos-ds add ${c.slug}\``);
    out.push(`- As a package instead: \`import { ${names} } from "${entry}"\``);
  } else if (context.projects?.length) {
    // A monorepo root: which app the code is for is unknown, so both import styles, labelled.
    out.push(`- Import, npm package (a workspace that installs @kairos-ds/ui): \`import { ${names} } from "${entry}"\``);
    for (const p of context.projects) {
      out.push(`- Import, CLI (${p.below}/ has a kairos.json and owns copies of the source): ${localImports(p)}`);
      out.push(`  Copy it there first if it isn't: \`npx kairos-ds add ${c.slug} --cwd ${p.below}\``);
    }
    out.push("- This MCP runs above those apps: use the import of the app you are editing, or start it with `kairos-ds mcp --cwd <app>`.");
  } else {
    out.push(`- Import: \`import { ${names} } from "${entry}"\``);
    if (peers.length) out.push(`- Optional entry: install its peers first, \`npm i ${peers.join(" ")}\``);
    out.push(`- Or copy the source: \`npx kairos-ds add ${c.slug}\``);
  }
  out.push(`- Docs: ${SITE}/docs/components/${c.slug}`, "");
  out.push("## Use it for", "", ...c.use.map((u) => `- ${u}`), "");
  if (c.avoid.length) out.push("## Don't use it for", "", ...c.avoid.map((u) => `- ${u}`), "");
  out.push("## Example", "", "```tsx", project ? localizeExample(c.example, c, project, context) : c.example, "```", "");
  if (!project) {
    for (const p of context.projects ?? []) {
      const imports = localizeImports(c.example, c, p, context);
      if (imports) out.push(`In ${p.below}/ (CLI copies), the Kairos imports above become:`, "", "```tsx", imports, "```", "");
    }
  }
  out.push("## Anatomy", "", table(["Part", "data-slot", "Role"], c.parts.map((p) => [p.name, p.slot, p.description])), "");
  if (c.variants.length) out.push("## Variants", "", table(["Prop", "Values", "Default"], c.variants.map((v) => [v.name, v.values.join(", "), v.default])), "");
  if (c.props.length) out.push("## Props", "", table(["Prop", "Type", "Default", "Description"], c.props.map((p) => [p.name, `\`${p.type}\``, p.default ?? "", p.description])), "");
  if (c.states.length) out.push("## States", "", ...c.states.map((s) => `- \`${s}\``), "");
  out.push("## Accessibility", "");
  if (c.accessibility.role) out.push(`Role: ${c.accessibility.role}`, "");
  if (c.accessibility.keyboard.length) out.push(table(["Keys", "Action"], c.accessibility.keyboard.map((k) => [k.keys, k.action])), "");
  out.push(...c.accessibility.notes.map((n) => `- ${n}`), "");
  out.push("## Tokens", "", c.tokens.map((t) => `\`${t}\``).join(", "), "");
  if (c.motion.length) out.push("## Motion", "", c.motion.map((t) => `\`${t}\``).join(", "), "");
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
