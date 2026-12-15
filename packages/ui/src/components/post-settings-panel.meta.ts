import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Post settings panel",
  slug: "post-settings-panel",
  kind: "core",
  group: "Editor",
  summary:
    "The metadata drawer of a post: address and excerpt, featured, cover with focal point, tags and categories, authors, search and social preview, and the canonical URL.",
  use: [
    "The settings sidebar of a post editor (a Sheet on phones)",
    "Editing metadata from a posts list",
  ],
  avoid: ["Publishing choices (when, who, email): that is PublishPanel"],
  parts: [
    {
      name: "PostSettingsPanel",
      slot: "post-settings-panel",
      description: "An accordion of sections.",
    },
    {
      name: "(section)",
      slot: "post-settings-panel-section",
      description: "data-section general|cover|taxonomy|authors|seo|advanced.",
    },
  ],
  variants: [],
  props: [
    {
      name: "value / defaultValue / onValueChange",
      type: "PostSettings",
      description:
        "slug, excerpt, tags, categories, cover, authors, featured, metaTitle, metaDescription, canonicalUrl.",
    },
    {
      name: "postTitle / siteUrl / siteName",
      type: "string",
      description: "Slug suggestion and previews.",
    },
    {
      name: "tagTerms / categoryTerms / onCreateTag / onCreateCategory",
      type: "TaxonomyTerm[] / functions",
      description: "TaxonomyPicker data.",
    },
    {
      name: "authors",
      type: "{ id, name, avatar?, role? }[]",
      description: "Bylines in pick order.",
    },
    {
      name: "onCoverUpload / onCoverBrowse",
      type: "functions",
      description: "CoverImagePicker.",
    },
    {
      name: "sections / defaultOpen",
      type: "PostSettingsSection[]",
      description: "Which sections, in what order, and which start open.",
    },
    { name: "labels", type: "Partial<PostSettingsPanelLabels>", description: "Every string, for translation: section headings, field labels, placeholders and hints, plus nested cover, tagPicker, categoryPicker and seo labels passed to the parts. Defaults in defaultPostSettingsPanelLabels." },
  ],
  states: ["data-section", "aria-invalid (canonical URL)"],
  tokens: [
    "border",
    "foreground",
    "muted-foreground",
    "primary",
    "primary-foreground",
    "input",
    "radius-lg",
  ],
  motion: ["layout"],
  accessibility: {
    keyboard: [
      {
        keys: "Enter / Space (section)",
        action: "Expands or collapses",
      },
      {
        keys: "Tab",
        action: "Moves through fields",
      },
    ],
    notes: [
      "Every field has a visible label.",
      "Author picks are checkboxes; the order number is decorative.",
    ],
  },
  registryDependencies: [
    "utils",
    "accordion",
    "avatar",
    "cover-image-picker",
    "field",
    "input",
    "seo-preview",
    "switch",
    "taxonomy-picker",
    "textarea",
    "word-count",
    "publish-panel",
  ],
  dependencies: ["lucide-react"],
  example:
    '<PostSettingsPanel\n  postTitle={title}\n  siteUrl="https://paper.blog"\n  tagTerms={tags}\n  onCreateTag={createTag}\n  authors={team}\n  value={settings}\n  onValueChange={setSettings}\n/>',
});
