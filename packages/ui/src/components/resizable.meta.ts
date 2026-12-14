import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Resizable",
  slug: "resizable",
  kind: "core",
  group: "Layout",
  summary: "Panels separated by 1px rules that people resize by dragging or with the keyboard.",
  use: ["Chat beside an artifact or preview", "Editor and terminal, file tree and code", "Any split view whose balance is personal"],
  avoid: ["Fixed layouts: use grid", "Collapsible navigation: use Sidebar", "Mobile: stack the panels instead"],
  parts: [
    { name: "ResizablePanelGroup", slot: "resizable-panel-group", description: "Group (react-resizable-panels v4); orientation sets the axis." },
    { name: "ResizablePanel", slot: "resizable-panel", description: "A panel; defaultSize, minSize, maxSize, collapsible." },
    { name: "ResizableHandle", slot: "resizable-handle", description: "The separator between panels; withHandle draws a grip (resizable-grip)." },
  ],
  variants: [{ name: "orientation", values: ["horizontal", "vertical"], default: "horizontal" }],
  props: [
    { name: "withHandle", type: "boolean", default: "false", description: "ResizableHandle: show the grip." },
    { name: "defaultLayout / onLayoutChanged", type: "Layout", description: "Group: restore and persist sizes." },
    { name: "defaultSize / minSize / maxSize", type: "number | string", description: "Panel: numbers are px, strings without units are %." },
  ],
  states: ["data-separator=inactive|hover|active|focus|disabled", "aria-orientation", "data-orientation"],
  tokens: ["border", "background", "foreground", "muted-foreground", "ring"],
  motion: ["hover"],
  accessibility: {
    role: "separator",
    keyboard: [
      { keys: "Tab", action: "Focuses a handle" },
      { keys: "Arrow keys", action: "Resize the panels on either side" },
      { keys: "Home / End", action: "Move to the minimum or maximum" },
      { keys: "Enter", action: "Collapse or expand a collapsible panel" },
    ],
    notes: ["Handles expose aria-valuenow/min/max. Name them with aria-label when there are several."],
  },
  registryDependencies: ["utils"],
  dependencies: ["react-resizable-panels"],
  example: `<ResizablePanelGroup className="h-80 rounded-lg border">\n  <ResizablePanel defaultSize="40" minSize="25">Chat</ResizablePanel>\n  <ResizableHandle withHandle aria-label="Resize chat and preview" />\n  <ResizablePanel>Preview</ResizablePanel>\n</ResizablePanelGroup>`,
});
