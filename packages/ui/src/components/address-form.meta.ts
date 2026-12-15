import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "AddressForm",
  slug: "address-form",
  kind: "core",
  group: "Commerce",
  summary: "A shipping or billing address that adapts to the country: labels, field order, postal-code pattern and region list, with full autocomplete tokens.",
  use: ["Checkout shipping and billing", "Account address book"],
  avoid: ["Free-text locations (\"near the station\"): use Textarea", "Address search: put a Combobox above it and fill the value"],
  parts: [
    { name: "AddressForm", slot: "address-form", description: "Fieldset with legend; data-country names the format in use." },
  ],
  variants: [{ name: "section", values: ["shipping", "billing"], default: "shipping" }],
  props: [
    { name: "value / defaultValue / onValueChange", type: "AddressValue", description: "name, company, line1, line2, city, region, postalCode, country, phone." },
    { name: "errors", type: "Partial<Record<AddressField, string>>", description: "Per-field messages; marks fields invalid." },
    { name: "countries", type: "string[]", description: "Country codes offered." },
    { name: "formats", type: "Record<string, AddressFormat>", description: "Add or override country formats (see addressFormats)." },
    { name: "namePrefix", type: "string", description: "Input names become prefix.field." },
    { name: "hide", type: "(\"company\" | \"line2\" | \"phone\")[]", description: "Leave optional fields out." },
    { name: "legend", type: "ReactNode", default: "\"Shipping address\"", description: "Fieldset legend." },
    { name: "labels", type: "Partial<AddressFormLabels>", description: "Every string, for translation: legend (the legend prop wins), field labels, (optional), placeholders and hints. Country names, postal and region labels come from formats. Defaults in defaultAddressFormLabels." },
  ],
  states: ["data-country", "data-field", "data-invalid"],
  tokens: ["input", "ring", "foreground", "muted-foreground", "destructive"],
  motion: [],
  accessibility: {
    role: "group (fieldset)",
    keyboard: [{ keys: "Tab", action: "Moves through the fields in visual order" }],
    notes: [
      "Every input carries autocomplete \"section-<s> <s> <token>\" so browsers fill the right address.",
      "Optional fields say so in the label; required ones use the native required attribute.",
      "Postal code patterns and numeric keyboards follow the country (ZIP, Postcode, CAP…).",
    ],
  },
  registryDependencies: ["utils", "field", "input", "select"],
  dependencies: [],
  example: `<AddressForm legend="Shipping address" defaultValue={{ country: "ES" }} errors={errors} />`,
});
