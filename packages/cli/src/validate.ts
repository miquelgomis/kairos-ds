import { entryOf, entryPeers, exportNames, normalize, ROOT_ENTRY, type ExportsIndex, type ManifestComponent } from "./mcp-data.ts";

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
export function validateCode(code: string, components: ManifestComponent[], exportsIndex: ExportsIndex | null = null): Finding[] {
  const findings: Finding[] = [];
  const lineAt = (index: number) => code.slice(0, index).split("\n").length;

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
  for (const m of code.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    const from = m[3]!;
    if (m[1] || !kairosEntries.has(from)) continue;
    for (const raw of m[2]!.split(",")) {
      const spec = raw.trim();
      if (!spec || spec.startsWith("type ")) continue;
      const name = spec.split(/\s+as\s+/)[0]!.trim();
      const line = lineAt(m.index!);
      if (exportsIndex) {
        if (exportsIndex.entries[from]?.includes(name) || types.has(name)) continue;
        const home = Object.keys(exportsIndex.entries).find((e) => exportsIndex.entries[e]!.includes(name));
        findings.push(
          home
            ? { rule: "import-entry", severity: "error", line, message: `${name} is exported from "${home}", not "${from}".${peersNote(home)}` }
            : { rule: "unknown-export", severity: "error", line, message: `Kairos doesn't export ${name}. Find the right component with search_components.` },
        );
      } else {
        const home = ownEntry.get(name);
        if (home && home !== from) findings.push({ rule: "import-entry", severity: "error", line, message: `${name} is exported from "${home}", not "${from}".${peersNote(home)}` });
      }
    }
  }

  // 2. Colours: semantic tokens only, so both themes and custom brands keep working.
  const palette =
    "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
  const colourUtil = "bg|text|border|ring|outline|fill|stroke|from|via|to|divide|placeholder|caret|accent|decoration|shadow";
  const reported = new Set<string>();
  // One report per class, whatever its variants (hover:bg-blue-500 and bg-blue-500 are one fix).
  const once = (match: string, finding: Finding) => {
    const key = match.replace(/^(?:[a-z-]+:)+/, "");
    if (reported.has(key)) return;
    reported.add(key);
    findings.push(finding);
  };
  for (const m of code.matchAll(new RegExp(`(?<![\\w-])(?:[a-z-]+:)*(${colourUtil})-(${palette})-(\\d{2,3})(?:\\/\\d+)?(?![\\w-])`, "g"))) {
    once(m[0], {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[0]} is a raw palette colour. Use a semantic token (bg-primary, text-muted-foreground, bg-destructive, border-input...) so dark mode and custom brands follow.`,
    });
  }
  for (const m of code.matchAll(new RegExp(`(?<![\\w-])(?:[a-z-]+:)*(${colourUtil})-\\[(#[0-9a-fA-F]{3,8}|(?:rgb|rgba|hsl|hsla|oklch|oklab)\\([^\\]]*\\))\\]`, "g"))) {
    once(m[0], {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[0]} hard-codes a colour. Use a semantic token instead.`,
    });
  }
  for (const m of code.matchAll(/(?<![\w-])(?:[a-z-]+:)*(bg|text|border)-(white|black)(?![\w-])/g)) {
    once(m[0], {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[0]} doesn't change with the theme. Use bg-background / text-foreground, or bg-card for surfaces.`,
    });
  }
  for (const m of code.matchAll(/\b(?:color|background|backgroundColor|borderColor)\s*:\s*["'](#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))["']/g)) {
    once(m[0], {
      rule: "semantic-colour",
      severity: "warning",
      line: lineAt(m.index!),
      message: `Inline colour ${m[1]}. Use a token: var(--color-primary) in CSS, or a class such as text-primary.`,
    });
  }

  // 3. Tokens with a single job: fills that are never text.
  for (const m of code.matchAll(/(?<![\w-])(?:[a-z-]+:)*text-(warning|sun|highlight)(?![\w-])/g)) {
    once(m[0], {
      rule: "token-role",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[1]} is a fill, never a text colour on the background: it fails contrast. Use it as bg-${m[1]} with text-${m[1]}-foreground.`,
    });
  }

  // 4. Typography: sentence case, no letter-spaced caps.
  for (const m of code.matchAll(/(?<![\w-])(uppercase|tracking-wider|tracking-widest)(?![\w-])/g)) {
    once(m[0], {
      rule: "sentence-case",
      severity: "warning",
      line: lineAt(m.index!),
      message: `${m[1]}: Kairos sets labels and overlines in sentence case, never uppercase or letter-spaced. Use text-overline for small tags.`,
    });
  }

  // 5. Buttons: one primary action per view, and every icon-only button has a name.
  const buttons = jsxElements(code, "Button");
  const primaries = buttons.filter((b) => {
    const variant = /\bvariant\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*["']([^"']*)["']\s*\})/.exec(b.attrs);
    if (/\bvariant\s*=\s*\{(?!\s*["'])/.test(b.attrs)) return false; // dynamic: can't tell
    return !variant || (variant[1] ?? variant[2] ?? variant[3]) === "primary";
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
  for (const b of [...buttons, ...jsxElements(code, "button")].sort((x, y) => x.index - y.index)) {
    const iconSize = /\bsize\s*=\s*["'{]\s*["']?icon(?:-sm|-lg)?["']/.test(b.attrs);
    const onlyMarkup = /</.test(b.children) && !/\S/.test(b.children.replace(/<[^>]*>/g, ""));
    if (!iconSize && !onlyMarkup) continue;
    if (/\baria-label(?:ledby)?\s*=|\{\s*\.\.\./.test(b.attrs) || /sr-only|<VisuallyHidden\b/.test(b.children) || visibleText(b.children)) continue;
    findings.push({
      rule: "icon-button-name",
      severity: "error",
      line: lineAt(b.index),
      message: "Icon-only button without a name. Add aria-label (\"Close\", \"Copy link\") so screen readers can announce it.",
    });
  }

  return findings.sort((a, b) => a.line - b.line);
}

/** Text a JSX fragment shows, ignoring tags and {expressions}: a "B" key cap names its button. */
function visibleText(children: string): boolean {
  return /\S/.test(children.replace(/\{[^{}]*\}/g, "").replace(/<[^>]*>/g, ""));
}

/** JSX elements by tag name, with their attribute text and (when not self-closing) the text up to the closing tag. */
export function jsxElements(code: string, tag: string): { index: number; attrs: string; children: string }[] {
  const out: { index: number; attrs: string; children: string }[] = [];
  const open = new RegExp(`<${tag}(?=[\\s/>])`, "g");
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
