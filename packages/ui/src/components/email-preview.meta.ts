import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "EmailPreview",
  slug: "email-preview",
  kind: "core",
  group: "Email",
  summary: "An admin preview of a rendered email: the real HTML in a sandboxed frame at desktop or phone width, light, dark or forced dark, with the plain-text twin, the source, the size and the checkEmail report.",
  use: ["Previewing a newsletter or a template before it goes out", "Docs and design reviews of email-kit templates"],
  avoid: ["Rendering email in the product for end users: link to a web version instead"],
  parts: [
    { name: "EmailPreview", slot: "email-preview", description: "The panel." },
    { name: "(internal)", slot: "email-preview-envelope", description: "From, subject and preheader as an inbox shows them." },
    { name: "(internal)", slot: "email-preview-frame", description: "The sandboxed iframe (srcdoc)." },
    { name: "(internal)", slot: "email-preview-text", description: "The plain-text twin." },
    { name: "(internal)", slot: "email-preview-source", description: "The HTML source." },
    { name: "(internal)", slot: "email-preview-check", description: "Size against Gmail's clip and the checkEmail issues." },
  ],
  variants: [
    { name: "defaultWidth", values: ["desktop", "mobile"], default: "desktop" },
    { name: "defaultScheme", values: ["light", "dark", "forced"], default: "light", description: "forced simulates clients that invert colours on their own." },
  ],
  props: [
    { name: "html", type: "string", description: "renderEmail().html" },
    { name: "text", type: "string", description: "renderEmail().text; adds the Plain text tab." },
    { name: "subject / from / preheader", type: "ReactNode", description: "The envelope line above the preview." },
    { name: "check", type: "boolean", default: "true", description: "Run checkEmail and show the result with the size." },
    { name: "frameTitle", type: "string", default: "\"Email preview\"", description: "Accessible title of the frame." },
    { name: "labels", type: "Partial<EmailPreviewLabels>", description: "Every string, for translation: tabs, width and scheme controls, frame title, check summary issues(nText, n), size(size, limit) in the locale, severity prefixes. checkEmail's issue messages come from lib/email-check in English. frameTitle still wins. Defaults in defaultEmailPreviewLabels." },
  ],
  states: ["data-width (desktop | mobile)", "data-scheme (light | dark | forced)", "data-status on the check (ok | warning | error)"],
  tokens: ["card", "border", "foreground", "muted-foreground", "destructive", "ink", "ink-foreground", "background"],
  motion: ["layout (frame width)"],
  accessibility: {
    role: "tabs + radio groups + iframe",
    keyboard: [
      { keys: "Arrow keys", action: "Move between tabs, widths and schemes" },
      { keys: "Tab", action: "Into the frame, the text and the source (scrollable regions are focusable)" },
    ],
    notes: [
      "The frame is sandboxed without scripts; links open in a new tab.",
      "Dark is forced by switching the email's own prefers-color-scheme rules on, so the preview shows exactly what supporting clients show.",
      "Icon-only width controls carry aria-labels; the check lists issues as text with Error or Warning words, not colour alone.",
    ],
  },
  registryDependencies: ["utils", "icons", "surface", "format", "email-check", "segmented-control", "tabs"],
  dependencies: [],
  example: `const { html, text } = await renderEmail(<WeeklyDigest />);
<EmailPreview html={html} text={text} subject="Your weekly summary" from="Fernhill <hello@fernhill.example>" />`,
});
