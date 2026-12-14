import { blockHref, blocks } from "./blocks";
import { components, nav } from "./docs";

/**
 * Docs search. Pure and client-safe: the header dialog (⌘K) and the sidebar filter share it.
 *
 * Every query word has to match somewhere (title, slug, part names, section, summary,
 * "use it for" notes or an alias). "date picker", "datepicker" and "DatePicker" all hit
 * the same page; "modal" finds Dialog; one typo is forgiven in words of four letters or more.
 */

export interface SearchEntry {
  title: string;
  href: string;
  summary: string;
  section: string;
  /** Normalised fields, most important first. */
  fields: { title: string; compactTitle: string; ids: string; section: string; summary: string; extra: string };
}

export interface SearchResult extends SearchEntry {
  score: number;
}

/** What people type → words that appear in Kairos names and summaries. */
const aliases: Record<string, string[]> = {
  modal: ["dialog", "alert dialog"],
  popup: ["dialog", "popover"],
  lightbox: ["dialog", "gallery"],
  drawer: ["sheet", "drawer"],
  "side panel": ["sheet"],
  sidepanel: ["sheet"],
  offcanvas: ["sheet"],
  hamburger: ["mobile nav", "navbar", "menu"],
  konami: ["secret code", "easter egg"],
  "cheat code": ["secret code", "easter egg"],
  burger: ["mobile nav", "menu"],
  navbar: ["header", "nav", "navigation"],
  topbar: ["header", "navbar"],
  menu: ["menu", "dropdown", "nav"],
  dropdown: ["dropdown", "select", "menu"],
  autocomplete: ["combobox", "search"],
  typeahead: ["combobox"],
  picker: ["select", "picker", "combobox"],
  multiselect: ["combobox", "select", "tag"],
  toast: ["toast", "notification", "sonner"],
  snackbar: ["toast"],
  notification: ["toast", "notification", "alert"],
  alert: ["alert", "banner", "callout"],
  banner: ["banner", "alert", "announcement"],
  callout: ["callout", "alert", "note"],
  tooltip: ["tooltip", "hint"],
  hint: ["tooltip"],
  spinner: ["spinner", "loader", "loading"],
  loader: ["spinner", "loading", "skeleton"],
  loading: ["skeleton", "spinner", "progress"],
  placeholder: ["skeleton", "empty"],
  badge: ["badge", "tag", "chip", "pill"],
  chip: ["badge", "tag", "chip"],
  pill: ["badge", "tag", "chip"],
  tag: ["tag", "badge", "chip"],
  label: ["label", "badge"],
  wizard: ["stepper", "steps"],
  steps: ["stepper", "steps"],
  paginator: ["pagination"],
  pager: ["pagination"],
  breadcrumbs: ["breadcrumb"],
  accordion: ["accordion", "collapsible", "disclosure"],
  collapse: ["collapsible", "accordion"],
  expand: ["collapsible", "accordion"],
  toggle: ["switch", "toggle"],
  switch: ["switch", "toggle"],
  slider: ["slider", "range"],
  range: ["range", "slider"],
  calendar: ["calendar", "date"],
  datepicker: ["date picker", "date"],
  date: ["date", "calendar"],
  time: ["time", "clock"],
  otp: ["otp", "one-time", "code", "pin"],
  pin: ["otp", "code"],
  upload: ["file", "upload", "dropzone"],
  dropzone: ["file", "dropzone", "drop"],
  attachment: ["attachment", "file"],
  drag: ["drag", "sortable", "reorder", "drop"],
  dnd: ["drag", "sortable", "reorder"],
  sortable: ["sortable", "reorder", "drag"],
  reorder: ["reorder", "sortable", "drag"],
  table: ["table", "data table", "grid"],
  datagrid: ["data table", "table"],
  grid: ["grid", "layout", "columns", "table"],
  layout: ["layout", "grid", "stack", "container"],
  columns: ["grid", "columns"],
  card: ["card", "tile"],
  tile: ["card"],
  image: ["image", "photo", "picture", "media"],
  photo: ["image", "gallery"],
  picture: ["image"],
  ratio: ["aspect ratio"],
  aspect: ["aspect ratio"],
  video: ["video", "player", "media"],
  audio: ["audio", "player", "voice"],
  slideshow: ["carousel", "slider"],
  carousel: ["carousel", "slides"],
  chart: ["chart", "graph", "stat"],
  graph: ["chart"],
  pie: ["donut", "pie", "chart"],
  donut: ["donut", "pie", "chart"],
  bar: ["bar", "chart"],
  stat: ["stat", "metric", "kpi"],
  kpi: ["stat", "metric"],
  metric: ["stat", "metric"],
  rating: ["rating", "stars", "review"],
  stars: ["rating", "review"],
  review: ["review", "rating", "testimonial"],
  reviews: ["review", "rating", "testimonial"],
  testimonial: ["testimonial", "review", "quote"],
  chat: ["chat", "message", "conversation", "prompt"],
  chatbot: ["chat", "message", "prompt", "agent"],
  bot: ["agent", "chat"],
  ai: ["agent", "chat", "prompt", "ai"],
  llm: ["agent", "prompt", "chat"],
  prompt: ["prompt", "input"],
  agent: ["agent"],
  approve: ["approval", "confirm"],
  confirm: ["approval", "confirm", "dialog"],
  payment: ["card input", "checkout", "payment", "price"],
  pay: ["card input", "checkout", "payment"],
  credit: ["card input", "payment"],
  checkout: ["checkout", "cart", "payment"],
  cart: ["cart", "basket", "checkout"],
  basket: ["cart"],
  shop: ["product", "cart", "commerce"],
  store: ["product", "cart", "commerce"],
  ecommerce: ["product", "cart", "checkout"],
  product: ["product"],
  price: ["price", "pricing", "currency"],
  money: ["currency", "price"],
  currency: ["currency", "price", "money"],
  number: ["number", "format"],
  header: ["header", "navbar", "nav"],
  footer: ["footer"],
  hero: ["hero"],
  landing: ["hero", "feature", "pricing", "marketing"],
  faq: ["faq", "accordion"],
  "404": ["not found", "error"],
  error: ["error", "alert", "not found"],
  empty: ["empty state", "empty"],
  search: ["search", "combobox", "command"],
  command: ["command", "palette", "cmdk"],
  palette: ["command"],
  cmdk: ["command"],
  shortcut: ["kbd", "shortcut", "keyboard"],
  keyboard: ["kbd", "shortcut"],
  avatar: ["avatar", "profile", "user"],
  user: ["avatar", "user", "profile"],
  profile: ["avatar", "profile"],
  progress: ["progress", "meter", "steps"],
  tracking: ["delivery", "progress", "timeline"],
  delivery: ["delivery", "shipping"],
  timeline: ["timeline", "history", "log"],
  log: ["log", "timeline", "audit"],
  code: ["code", "snippet"],
  snippet: ["code"],
  markdown: ["markdown", "prose"],
  text: ["text", "typography", "prose"],
  heading: ["heading", "typography"],
  typography: ["typography", "text", "heading"],
  form: ["form", "field", "input"],
  input: ["input", "field"],
  field: ["field", "input", "form"],
  textarea: ["textarea"],
  select: ["select", "combobox"],
  checkbox: ["checkbox"],
  radio: ["radio"],
  password: ["password", "input"],
  phone: ["phone", "call"],
  call: ["call", "phone", "callhuman"],
  callhuman: ["call", "callhuman"],
  scroll: ["scroll"],
  resize: ["resizable", "split"],
  split: ["resizable", "split"],
  divider: ["separator"],
  separator: ["separator"],
  tabs: ["tabs"],
  tab: ["tabs"],
  link: ["link", "anchor"],
  button: ["button"],
  theme: ["theme", "theming", "colour", "dark"],
  dark: ["theme", "dark"],
  color: ["colour", "color"],
  font: ["typography", "font"],
  spacing: ["layout", "spacing"],
  shadow: ["elevation", "shadow"],
  animation: ["motion"],
  install: ["installation"],
  block: ["block"],
  template: ["block", "email", "page"],
  templates: ["block", "email", "page"],
  example: ["block"],
  screen: ["block", "page"],
  settings: ["settings", "account"],
  login: ["sign in", "auth"],
  signin: ["sign in", "auth"],
  status: ["status", "incident", "uptime"],
  email: ["email"],
};

const normalise = (s: string) =>
  s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const compact = (s: string) => normalise(s).replace(/ /g, "");

const sectionOf = new Map(
  nav.flatMap((s) => s.items.map((i) => [i.href, s.family ? `${s.family.replace(/ components$/, "")} · ${s.title}` : s.title] as const)),
);
const metaOf = new Map(components.map((c) => [`/docs/components/${c.slug}`, c]));
const blockOf = new Map(blocks.map((b) => [blockHref(b.slug), b]));

const blocksIndex = {
  title: "Blocks",
  href: "/docs/blocks",
  summary: "Full pages and emails built from Kairos components: sign-in, settings, search, listings, status pages and transactional email.",
};

export const searchIndex: SearchEntry[] = [
  ...nav.flatMap((s) => s.items.map((item) => ({ item, section: sectionOf.get(item.href) ?? s.title }))),
  { item: blocksIndex, section: "Blocks" },
].map(({ item, section }) => {
  const meta = metaOf.get(item.href);
  const block = blockOf.get(item.href);
  return {
    title: item.title,
    href: item.href,
    summary: item.summary,
    section,
    fields: {
      title: normalise(item.title),
      compactTitle: compact(item.title),
      ids: normalise([meta?.slug ?? block?.slug ?? "", ...(meta?.parts.map((p) => p.name) ?? [])].join(" ")),
      section: normalise(block ? `${section} block template page` : section),
      summary: normalise(item.summary),
      extra: normalise([...(meta?.use ?? []), ...(block?.uses ?? [])].join(" ")),
    },
  };
});

/** Within one edit (insert, delete, substitute)? Cheap check for typo tolerance. */
function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    // A swap of two neighbours ("tabel" → "table") counts as one edit.
    if (a.length === b.length && a[i + 1] === b[j] && a[i] === b[j + 1]) {
      i += 2;
      j += 2;
      continue;
    }
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

const hasWord = (field: string, term: string) => ` ${field} `.includes(` ${term} `);
const hasPrefix = (field: string, term: string) => ` ${field}`.includes(` ${term}`);

/** Best score for one term in one entry; 0 if it appears nowhere. */
function termScore(e: SearchEntry, term: string): number {
  const f = e.fields;
  if (hasWord(f.title, term)) return 40;
  if (hasPrefix(f.title, term)) return 32;
  if (f.compactTitle.includes(term.replace(/ /g, ""))) return 26;
  if (hasPrefix(f.ids, term)) return 22;
  if (hasPrefix(f.section, term)) return 16;
  if (hasPrefix(f.summary, term)) return 12;
  if (hasPrefix(f.extra, term)) return 6;
  if (term.length >= 4 && f.title.split(" ").some((w) => w.length >= 4 && oneEditApart(w, term))) return 10;
  return 0;
}

export function searchDocs(query: string, limit = 50): SearchResult[] {
  const q = normalise(query);
  if (!q) return [];
  const words = q.split(" ");
  const qCompact = q.replace(/ /g, "");
  // A two-word alias ("side panel") counts as one word.
  const terms: string[][] = [];
  for (let i = 0; i < words.length; i++) {
    const pair = `${words[i]} ${words[i + 1] ?? ""}`;
    if (words[i + 1] && aliases[pair]) {
      terms.push([pair, ...aliases[pair]]);
      i++;
    } else {
      const w = words[i]!;
      const singular = w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w;
      terms.push([w, ...(aliases[w] ?? aliases[singular] ?? []), ...(singular !== w ? [singular] : [])]);
    }
  }

  const results: SearchResult[] = [];
  for (const e of searchIndex) {
    let score = 0;
    let missed = false;
    for (const [word, ...alts] of terms) {
      const direct = termScore(e, word!);
      // Earlier aliases are the better guess: "hamburger" means MobileNav before Menu.
      const viaAlias = Math.max(0, ...alts.map((a, i) => termScore(e, normalise(a)) * Math.max(0.5, 0.85 - i * 0.1)));
      const best = Math.max(direct, viaAlias);
      if (best === 0) {
        missed = true;
        break;
      }
      score += best;
    }
    // "datepicker" or "date picker" against "Date picker": the whole query is the title.
    if (missed) {
      if (qCompact.length >= 3 && e.fields.compactTitle.includes(qCompact)) score = 30;
      else continue;
    }
    if (e.fields.compactTitle === qCompact) score += 100;
    else if (e.fields.compactTitle.startsWith(qCompact)) score += 30;
    results.push({ ...e, score });
  }
  return results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
