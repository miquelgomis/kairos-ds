import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Compliance Facts",
  slug: "compliance-facts",
  kind: "core",
  group: "Directory",
  summary: "Trust and compliance facts of any business (vendor, seller, host, supplier) on DescriptionList: headquarters, data location and provider, published documents, certifications marked declared or verified, and any custom facts. Unknown never looks like no.",
  use: [
    "The one canonical place for compliance details on a seller, vendor, host or supplier page",
    "FactValue on its own: any yes / no / unknown fact (in tables, cards, comparison cells)",
    "FactSource on its own: mark any claim as declared by the vendor or verified",
  ],
  avoid: [
    "A short summary in a hero: use CountryLabel and a VerificationBadge",
    "Side-by-side comparison of many vendors: use ComparisonTable with FactValue in the cells",
  ],
  parts: [
    { name: "ComplianceFacts", slot: "compliance-facts", description: "DescriptionList of rows (compliance-facts-row, data-fact) and document items (compliance-facts-document)." },
    { name: "FactValue", slot: "fact-value", description: "Yes (filled check), No (filled minus), Unknown (dashed ring with a question mark). data-state yes | no | unknown." },
    { name: "FactSource", slot: "fact-source", description: "\"Declared by vendor\" (dashed) or \"Verified\" (solid, shield) with an optional date." },
  ],
  variants: [],
  props: [
    { name: "headquarters / headquartersDetail", type: "string | null / ReactNode", description: "Country code (null = unknown) and a city or legal entity." },
    { name: "dataLocation", type: "{ countries?: string[] | null; provider?: ReactNode | null }", description: "Where data or goods are kept. null = unknown." },
    { name: "documents", type: "{ id?; label; value: string | false | null }[]", description: "URL = available, false = none published, null = unknown." },
    { name: "certifications", type: "{ name; source: \"declared\" | \"verified\"; href?; verifiedAt? }[] | null", description: "Each says who stands behind it. null = unknown, [] = none declared." },
    { name: "facts", type: "{ id?; label; value: boolean | null | ReactNode; source?; hint? }[]", description: "Any other facts. Booleans and null render as Yes / No / Unknown." },
    { name: "labels", type: "Partial<ComplianceFactsLabels>", description: "Every string, for translation: row names, none, yes/no/unknown, verified/declared sources, list name. Defaults in defaultComplianceFactsLabels. FactSource also takes labels { verified, declared }." },
    { name: "label", type: "string", default: "\"Compliance facts\"", description: "Accessible name of the list." },
  ],
  states: ["data-fact", "data-state (fact-value, document)", "data-source"],
  tokens: ["success", "success-foreground", "foreground", "muted-foreground", "border", "card", "primary"],
  motion: [],
  accessibility: {
    role: "list (dl)",
    keyboard: [{ keys: "Tab", action: "Moves through document and certification links, and the +N country button" }],
    notes: [
      "Every state is a word plus a shape: never colour alone, never a bare dash.",
      "undefined omits a row (empty rows never render); null shows Unknown.",
      "Pink appears only on link underlines (the visitor's action); status stays green and neutral.",
    ],
  },
  registryDependencies: ["utils", "icons", "format", "locale-provider", "description-list", "country-flag"],
  dependencies: [],
  example: "<ComplianceFacts headquarters=\"NL\" dataLocation={{ countries: [\"NL\", \"IE\"] }} documents={[{ label: \"Privacy policy\", value: \"/privacy\" }, { label: \"Returns policy\", value: null }]} facts={[{ label: \"Insured\", value: true, source: \"declared\" }]} />",
});
