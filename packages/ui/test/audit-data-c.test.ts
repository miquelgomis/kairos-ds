import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Pieces that read the table from context: copied alone they throw, so their example must bring it.
const pieces = ["data-table-column-header", "data-table-faceted-filter", "data-table-filter-builder", "data-table-view-options", "data-table-toolbar"];

describe("DataTable piece examples can be copied as they are", () => {
  it.each(pieces)("%s example sets up the engine and provider", (name) => {
    const meta = readFileSync(resolve(__dirname, `../src/components/${name}.meta.ts`), "utf8");
    const example = /"example":\s*"((?:[^"\\]|\\.)*)"/.exec(meta)![1]!;
    expect(example).toContain("useDataTableEngine(");
    expect(example).toContain("<DataTableProvider table={table}>");
  });
});
