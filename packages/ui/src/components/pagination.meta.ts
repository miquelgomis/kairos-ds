import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Pagination",
  slug: "pagination",
  kind: "core",
  group: "Navigation",
  summary: "Links between the pages of a long, ordered list, with a stable-width range helper.",
  use: ["Tables and result lists where people need to reach a specific page or share a page URL", "Catalogues and search results"],
  avoid: ["Feeds people read top to bottom: load more as they scroll", "Short lists that fit on one page"],
  parts: [
    { name: "Pagination", slot: "pagination", description: "The nav landmark, labelled \"Pagination\"." },
    { name: "PaginationContent", slot: "pagination-content", description: "The list." },
    { name: "PaginationItem", slot: "pagination-item", description: "One entry." },
    { name: "PaginationLink", slot: "pagination-link", description: "A page link. isActive sets aria-current=page." },
    { name: "PaginationPrevious", slot: "pagination-previous", description: "Previous page." },
    { name: "PaginationNext", slot: "pagination-next", description: "Next page." },
    { name: "PaginationEllipsis", slot: "pagination-ellipsis", description: "Skipped pages, decorative." },
  ],
  variants: [{ name: "size", values: ["icon", "default"], default: "icon", description: "On PaginationLink: square number, or padded text." }],
  props: [
    { name: "isActive", type: "boolean", description: "On PaginationLink: the current page." },
    { name: "asChild", type: "boolean", description: "On links: render your router's link." },
    { name: "aria-disabled", type: "boolean", description: "On Previous/Next at the ends: dims and blocks the link." },
    { name: "getPaginationRange(page, total, siblings?)", type: "(number | \"start-ellipsis\" | \"end-ellipsis\")[]", description: "Pages to render; constant length so the control never shifts." },
    { name: "labels", type: "Partial<PaginationLabels>", description: "Every string, for translation: on Pagination (the landmark name; aria-label wins) and on PaginationPrevious / PaginationNext (text and Go to \u2026 page names; children win for the text). Defaults in defaultPaginationLabels." },
  ],
  states: ["data-active", "aria-current=page", "aria-disabled"],
  tokens: ["foreground", "accent", "accent-foreground", "highlight", "highlight-foreground", "muted-foreground", "ring", "text-label", "radius-full"],
  motion: ["hover"],
  accessibility: {
    role: "navigation",
    keyboard: [
      { keys: "Tab", action: "Moves through the page links" },
      { keys: "Enter", action: "Follows the link" },
    ],
    notes: ["Previous and Next have explicit accessible names.", "Page numbers use tabular figures so widths stay fixed."],
  },
  registryDependencies: ["utils", "slot", "icons"],
  dependencies: [],
  example: `<Pagination>\n  <PaginationContent>\n    <PaginationItem><PaginationPrevious href="?page=3" /></PaginationItem>\n    {getPaginationRange(4, 20).map((p) =>\n      typeof p === "number" ? (\n        <PaginationItem key={p}><PaginationLink href={\`?page=\${p}\`} isActive={p === 4}>{p}</PaginationLink></PaginationItem>\n      ) : (\n        <PaginationItem key={p}><PaginationEllipsis /></PaginationItem>\n      ),\n    )}\n    <PaginationItem><PaginationNext href="?page=5" /></PaginationItem>\n  </PaginationContent>\n</Pagination>`,
});
