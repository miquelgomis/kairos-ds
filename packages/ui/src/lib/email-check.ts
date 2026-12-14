/**
 * A small linter for HTML email. It checks the things that break mail in
 * real clients, not taste: CSS the clients drop, images that jump or say
 * nothing, links without words, and the size at which Gmail clips a message.
 */

export type EmailIssueSeverity = "error" | "warning";

export interface EmailIssue {
  rule:
    | "css-variables"
    | "modern-color"
    | "flex-grid"
    | "position"
    | "script"
    | "img-alt"
    | "img-width"
    | "size"
    | "preheader"
    | "lang"
    | "button-href"
    | "empty-link";
  severity: EmailIssueSeverity;
  message: string;
  /** A short excerpt of the offending markup. */
  excerpt?: string;
}

export interface EmailCheckResult {
  /** No errors (warnings allowed). */
  ok: boolean;
  issues: EmailIssue[];
  /** UTF-8 size of the HTML in bytes. */
  bytes: number;
}

/** Gmail clips messages larger than about 102 KB and hides the rest behind "View entire message". */
export const GMAIL_CLIP_BYTES = 102 * 1024;

const excerpt = (s: string) => (s.length > 120 ? `${s.slice(0, 117)}…` : s);

export function checkEmail(html: string, { maxBytes = GMAIL_CLIP_BYTES }: { maxBytes?: number } = {}): EmailCheckResult {
  const issues: EmailIssue[] = [];
  const add = (issue: EmailIssue) => issues.push(issue);
  const bytes = new TextEncoder().encode(html).length;

  const firstMatch = (re: RegExp) => re.exec(html)?.[0];

  let m = firstMatch(/var\(--[\w-]+/);
  if (m) add({ rule: "css-variables", severity: "error", message: "CSS variables are ignored by most mail clients. Use literal colours.", excerpt: m });
  m = firstMatch(/\b(oklch|oklab|lab|lch|color-mix)\(/i);
  if (m) add({ rule: "modern-color", severity: "error", message: "Modern colour functions are not supported. Use hex or rgb().", excerpt: m });
  m = firstMatch(/display\s*:\s*(inline-)?(flex|grid)/i);
  if (m) add({ rule: "flex-grid", severity: "error", message: "Flexbox and grid are not supported in Outlook and many webmail clients. Use tables.", excerpt: m });
  m = firstMatch(/position\s*:\s*(absolute|fixed|relative|sticky)/i);
  if (m) add({ rule: "position", severity: "error", message: "CSS positioning is stripped by most clients.", excerpt: m });
  if (/<script\b/i.test(html)) add({ rule: "script", severity: "error", message: "Scripts never run in email and get messages flagged as spam." });

  for (const img of html.match(/<img\b[^>]*>/gi) ?? []) {
    if (!/\balt=/i.test(img)) add({ rule: "img-alt", severity: "error", message: "Images need alt text (alt=\"\" for decoration). Many clients block images by default.", excerpt: excerpt(img) });
    if (!/\bwidth=/i.test(img)) add({ rule: "img-width", severity: "error", message: "Images need a width attribute, or Outlook shows them at their full pixel size.", excerpt: excerpt(img) });
  }

  if (bytes > maxBytes) add({ rule: "size", severity: "error", message: `The HTML is ${Math.round(bytes / 1024)} KB; Gmail clips messages over ${Math.round(maxBytes / 1024)} KB.` });
  if (!/class="[^"]*\bk-preheader\b/.test(html) && !/data-preheader/.test(html))
    add({ rule: "preheader", severity: "warning", message: "No preheader: inbox lists will show the first words of the body instead." });
  if (!/<html\b[^>]*\blang="[^"]+"/i.test(html)) add({ rule: "lang", severity: "error", message: "Set lang on <html> so screen readers use the right voice." });

  for (const a of html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) ?? []) {
    const open = /<a\b[^>]*>/i.exec(a)?.[0] ?? "";
    const href = /\bhref="([^"]*)"/i.exec(open)?.[1];
    if (/class="[^"]*\bk-btn/.test(open) && (!href || href === "#")) {
      add({ rule: "button-href", severity: "error", message: "A button without a real href does nothing in email.", excerpt: excerpt(open) });
      continue;
    }
    const inner = a.slice(open.length, -4);
    const text = inner.replace(/<img\b[^>]*\balt="([^"]+)"[^>]*>/gi, "$1").replace(/<[^>]+>/g, "").replace(/&nbsp;|\s/g, "");
    if (!text) add({ rule: "empty-link", severity: "error", message: "A link has no visible text or image alt: screen readers read out the URL.", excerpt: excerpt(open) });
  }

  return { ok: !issues.some((i) => i.severity === "error"), issues, bytes };
}
