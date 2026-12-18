import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Link",
  slug: "link",
  kind: "core",
  group: "Typography",
  summary: "A link for running text, standalone use or metadata. External links open in a new tab, show an arrow and say so to screen readers. next/link through asChild.",
  use: ["Links in paragraphs and help text", "\"View all\" and footer links (standalone, muted)", "Router links with Kairos styles (asChild)"],
  avoid: ["Actions that change data: use Button", "A link that looks like a button: Button asChild"],
  parts: [
    { name: "Link", slot: "link", description: "The anchor. Exposes data-variant and data-external." },
    { name: "(icon)", slot: "link-external-icon", description: "The arrow on external links." },
  ],
  variants: [
    { name: "variant", values: ["inline", "standalone", "muted"], default: "inline" },
    { name: "underline", values: ["always", "hover", "none"], default: "always (hover for standalone)" },
  ],
  props: [
    { name: "external", type: "boolean", default: "true for absolute http(s) URLs", description: "New tab, rel=\"noopener noreferrer\", arrow and announcement." },
    { name: "showExternalIcon", type: "boolean", default: "true", description: "Show the arrow on external links." },
    { name: "asChild", type: "boolean", default: "false", description: "Style your router's link; the arrow is not added." },
    { name: "labels", type: "Partial<LinkLabels>", description: "Every string, for translation: the spoken new-tab note. Defaults in defaultLinkLabels." },
  ],
  states: ["data-variant", "data-external", ":hover", ":focus-visible"],
  tokens: ["foreground", "muted-foreground", "rule", "ring", "radius-xs"],
  motion: ["hover"],
  accessibility: {
    role: "link",
    keyboard: [{ keys: "Enter", action: "Follows the link" }],
    notes: [
      "Links are underlined by default in text: colour alone does not distinguish them (WCAG 1.4.1).",
      "Links that open a new tab end with a visually hidden \", opens in a new tab\".",
      "href goes through sanitizeUrl: javascript:, data:, vbscript: and other schemes are dropped, so a link built from user data never points at them.",
    ],
  },
  registryDependencies: ["utils", "slot", "icons"],
  dependencies: ["class-variance-authority"],
  example: `<p>Read the <Link href="/docs/installation">installation guide</Link> first.</p>\n<Link href="https://github.com/miquelgomis/kairos-ds" variant="standalone">Source on GitHub</Link>\n<Link asChild variant="muted"><NextLink href="/pricing">Pricing</NextLink></Link>`,
});
