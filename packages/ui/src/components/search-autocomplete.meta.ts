import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SearchAutocomplete",
  slug: "search-autocomplete",
  kind: "core",
  group: "Navigation",
  summary:
    "Site search that is a plain GET form without JavaScript and, once hydrated, an ARIA combobox with grouped async suggestions, marked matches, recent searches and See all results.",
  use: [
    "The search box in a site header, a 404 page or a results page",
    "Typeahead over pages, docs, products and people, grouped by kind",
    "Searching a lazily loaded local index (createLocalSuggestions) or a remote API",
  ],
  avoid: [
    "Filtering a list already on screen: use SearchInput",
    "Commands and actions: use Command",
    "Picking a value for a form field: use Combobox",
  ],
  parts: [
    { name: "SearchAutocomplete", slot: "search-autocomplete", description: "The form (role search, GET to action)." },
    { name: "(internal)", slot: "search-autocomplete-popup", description: "The floating surface under the field." },
    { name: "(internal)", slot: "search-autocomplete-list", description: "The listbox." },
    { name: "(internal)", slot: "search-autocomplete-group", description: "A group of one kind, with its heading." },
    { name: "(internal)", slot: "search-autocomplete-option", description: "A suggestion row: icon, marked label, sub-line, meta." },
    { name: "(internal)", slot: "search-autocomplete-recent", description: "A recent search row." },
    { name: "(internal)", slot: "search-autocomplete-clear-recent", description: "The row that clears recent searches." },
    { name: "(internal)", slot: "search-autocomplete-see-all", description: "See all results for the query (submits the form)." },
    { name: "(internal)", slot: "search-autocomplete-retry", description: "Try again, after an error." },
    { name: "(internal)", slot: "search-autocomplete-status", description: "Loading, empty or error line." },
    { name: "(internal)", slot: "search-autocomplete-clear", description: "Clear button inside the field." },
    { name: "(internal)", slot: "search-autocomplete-progress", description: "The loading line under the field." },
    { name: "(internal)", slot: "search-autocomplete-icon", description: "Leading icon box of a suggestion." },
    { name: "(internal)", slot: "search-autocomplete-description", description: "The sub-line of a suggestion." },
    { name: "(internal)", slot: "search-autocomplete-meta", description: "Trailing detail of a suggestion." },
  ],
  variants: [{ name: "size", values: ["md", "lg"], default: "md" }],
  props: [
    { name: "action / name", type: "string", default: "\"/search\" / \"q\"", description: "Where the GET form goes, with and without JavaScript." },
    { name: "getSuggestions", type: "(query: string, signal: AbortSignal) => Promise<SearchSuggestion[]> | SearchSuggestion[]", description: "Async source, debounced; the signal aborts when the query changes. Throw to show the error state." },
    { name: "groups", type: "{ kind, label, icon?, limit? }[]", description: "Order, headings and default icons of the kinds." },
    { name: "debounce / minLength / limit", type: "number", default: "150 / 1 / 8", description: "Wait after typing, characters needed, most rows in total." },
    { name: "recentKey / maxRecent", type: "string | null / number", default: "\"kairos:recent-searches\" / 5", description: "localStorage key for recent searches (read after mount, so SSR-safe); null turns them off." },
    { name: "onSelect", type: "(s: SearchSuggestion) => void", description: "Replaces the default navigation to the suggestion's href." },
    { name: "onNavigate", type: "(href: string) => void", description: "Your router's push. Default: a full page load." },
    { name: "onSearch", type: "(query: string) => void", description: "Handle Enter and See all yourself; prevents the native form post." },
    { name: "value / defaultValue / onValueChange", type: "string", description: "The query, controlled or not." },
    { name: "label / placeholder", type: "string", default: "\"Search\"", description: "Accessible name (a visually hidden label) and placeholder. Inside a Field, the FieldLabel names the input instead and targets it." },
    { name: "icon", type: "ReactNode | null", description: "Leading glyph from any source; null hides it. Suggestions and groups take icons from any source too." },
    { name: "highlightTone", type: "\"muted\" | \"default\" | \"ai\"", default: "\"muted\"", description: "Tone of the marked matches." },
    { name: "messages", type: "Partial<SearchAutocompleteMessages>", description: "Every string, for translation: recent, loading, empty, error, retry, see all, result count, recentCleared (announced). Defaults in defaultSearchAutocompleteMessages." },
    { name: "inputProps", type: "InputHTMLAttributes", description: "Extra props for the input." },
  ],
  states: ["data-state (open | closed)", "data-status (idle | loading | ready | error)", "aria-expanded", "aria-busy", "aria-selected on the active option"],
  tokens: ["input", "card", "popover", "border", "accent", "accent-foreground", "foreground", "muted-foreground", "ring", "shadow-md", "radius-lg", "radius-xl", "radius-md", "z-popover"],
  motion: ["snap-in (popup)", "loading line (animate-progress, off with reduced motion)", "hover"],
  accessibility: {
    role: "search landmark; combobox + listbox with groups once hydrated",
    keyboard: [
      { keys: "ArrowDown / ArrowUp", action: "Open the list and move between options (wraps)" },
      { keys: "Alt+ArrowDown", action: "Open the list without moving" },
      { keys: "Home / End", action: "First or last option while an option is active; otherwise the caret" },
      { keys: "Enter", action: "Choose the active option, or submit the search" },
      { keys: "Escape", action: "Close the list; when closed, clear the text" },
      { keys: "Tab", action: "Close the list and move on" },
    ],
    notes: [
      "Without JavaScript it is a labelled search form that posts GET action?q=…; the combobox attributes are added after hydration, so the server HTML never claims a popup it cannot open.",
      "Focus stays in the field; the active option is exposed with aria-activedescendant.",
      "Result counts, empty results and errors are spoken with announce().",
      "Older requests are aborted with AbortSignal, so late answers never replace newer ones.",
    ],
  },
  registryDependencies: ["utils", "announce", "format", "icons", "surface", "field", "highlight", "input-group", "locale-provider"],
  dependencies: [],
  example: `<SearchAutocomplete
  action="/search"
  groups={[{ kind: "page", label: "Pages" }, { kind: "product", label: "Products" }]}
  getSuggestions={(q, signal) => fetch(\`/api/suggest?q=\${encodeURIComponent(q)}\`, { signal }).then((r) => r.json())}
/>`,
});
