import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Web preview",
  slug: "web-preview",
  kind: "agent",
  group: "Execution",
  summary: "A sandboxed frame for a page the agent built or opened, with an address bar, reload, device widths and an elapsed loading state instead of a spinner.",
  use: [
    "Previewing a page an agent generated or deployed",
    "Showing the page a browsing agent is on",
  ],
  avoid: [
    "Embedding your own app's routes: render them directly",
    "Static screenshots: use an image",
  ],
  parts: [
    { name: "WebPreview", slot: "web-preview", description: "Region named by `title`; data-device and data-state loading|ready|blocked." },
    { name: "WebPreview (part)", slot: "web-preview-toolbar", description: "Reload, address, widths, open." },
    { name: "WebPreview (part)", slot: "web-preview-reload", description: "Reloads the frame." },
    { name: "WebPreview (part)", slot: "web-preview-url", description: "Address form; editable when onNavigate is set." },
    { name: "WebPreview (part)", slot: "web-preview-devices", description: "Single-select toggle group: desktop, tablet (768), mobile (390)." },
    { name: "WebPreview (part)", slot: "web-preview-open", description: "Opens the page in a new tab." },
    { name: "WebPreview (part)", slot: "web-preview-blocked", description: "Alert shown when src or a typed address is not http(s), blob: or relative." },
    { name: "WebPreview (part)", slot: "web-preview-stage", description: "Frame area." },
    { name: "WebPreview (part)", slot: "web-preview-frame", description: "The iframe, titled and sandboxed." },
  ],
  variants: [{ name: "device", values: ["desktop", "tablet", "mobile"], default: "desktop" }],
  props: [
    { name: "src", type: "string", description: "Page URL. Controlled." },
    { name: "title", type: "string", description: "Accessible name for the region and the frame." },
    { name: "onNavigate", type: "(url: string) => void", description: "Makes the address editable; called on Enter." },
    { name: "device / defaultDevice / onDeviceChange", type: "\"desktop\" | \"tablet\" | \"mobile\"", default: "\"desktop\"", description: "Frame width." },
    { name: "height", type: "number", default: "480", description: "Frame height in px." },
    { name: "sandbox", type: "string", default: "\"allow-scripts allow-forms allow-popups\"", description: "iframe sandbox tokens." },
    { name: "onLoad", type: "() => void", description: "Frame finished loading." },
    { name: "labels", type: "Partial<WebPreviewLabels>", description: "Every string, for translation: reload, address, loading, width, device names, device(name, width) with pixels in the locale, open in new tab, blocked. Defaults in defaultWebPreviewLabels." },
  ],
  states: ["data-device=desktop|tablet|mobile", "data-state=loading|ready|blocked"],
  tokens: ["card", "card-foreground", "border", "input", "background", "foreground", "muted-foreground", "ai", "accent", "ring", "font-mono", "text-code", "text-caption"],
  motion: ["layout", "press", "hover"],
  accessibility: {
    role: "region containing a form, a toggle group and a titled iframe",
    keyboard: [
      { keys: "Tab", action: "Reload, address, width group, open in new tab, then into the frame" },
      { keys: "Enter (address)", action: "Navigate, or reload if unchanged" },
      { keys: "Arrow keys (widths)", action: "Move between widths; Enter or Space selects" },
    ],
    notes: [
      "Loading shows elapsed time in the address bar, never a spinner; the frame dims and is aria-busy.",
      "Sandboxed by default; widen `sandbox` only for trusted content.",
      "Only http(s), blob: and relative addresses load: any other src (data:, javascript:) renders no frame and no open link, and a typed one never reaches onNavigate; an alert says why.",
    ],
  },
  registryDependencies: ["utils", "icons", "elapsed"],
  dependencies: ["radix-ui"],
  example: `<WebPreview src="https://shop.example.com/checkout" title="Preview of the checkout page" onNavigate={setUrl} />`,
});
