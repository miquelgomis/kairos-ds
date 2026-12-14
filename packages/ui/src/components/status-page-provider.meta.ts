import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status page provider",
  slug: "status-page-provider",
  kind: "core",
  group: "Status",
  summary: "Sets the copy every status component prints (state names, stages, \"Last updated\"…). Partial sets merge over English; statusPageLabelsEs ships Spanish.",
  use: ["Translating or renaming the words of a status page", "Reading the copy in your own status UI (useStatusPageLabels)"],
  avoid: ["Dates and numbers: those follow LocaleProvider"],
  parts: [{ name: "StatusPageProvider", slot: "(none)", description: "A context provider; renders no element." }],
  variants: [],
  props: [{ name: "labels", type: "StatusPageLabelsInput", description: "Partial copy; merged over defaultStatusPageLabels." }],
  states: [],
  tokens: [],
  motion: [],
  accessibility: { keyboard: [], notes: ["Keep accessible names in the same language as the page: pair it with LocaleProvider and <html lang>."] },
  registryDependencies: ["status-page"],
  dependencies: [],
  example: `<LocaleProvider locale="es-ES">\n  <StatusPageProvider labels={statusPageLabelsEs}>…</StatusPageProvider>\n</LocaleProvider>`,
});
