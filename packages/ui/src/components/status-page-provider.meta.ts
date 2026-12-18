import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status page provider",
  slug: "status-page-provider",
  kind: "core",
  group: "Status",
  summary: "Sets the copy every status component prints (state names, stages, \"Last updated\"…). Partial sets merge over English; labels=\"es\" (or statusPageLabelsEs from a client component) ships Spanish.",
  use: ["Translating or renaming the words of a status page", "Reading the copy in your own status UI (useStatusPageLabels)"],
  avoid: ["Dates and numbers: those follow LocaleProvider"],
  parts: [{ name: "StatusPageProvider", slot: "(none)", description: "A context provider; renders no element." }],
  variants: [],
  props: [
    {
      name: "labels",
      type: "StatusPageLabelsInput | \"en\" | \"es\"",
      description: "Partial copy, merged over defaultStatusPageLabels, or a shipped set by name. From a Server Component pass the name (\"es\"): copy with functions (statusPageLabelsEs) can only be passed from a client component.",
    },
  ],
  states: [],
  tokens: [],
  motion: [],
  accessibility: { keyboard: [], notes: ["Keep accessible names in the same language as the page: pair it with LocaleProvider and <html lang>."] },
  registryDependencies: ["status-page"],
  dependencies: [],
  example: `<LocaleProvider locale="es-ES">\n  <StatusPageProvider labels="es">…</StatusPageProvider>\n</LocaleProvider>`,
});
