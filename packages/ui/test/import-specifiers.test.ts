import { describe, expect, it } from "vitest";
import { importSpecifiers } from "../scripts/import-specifiers.ts";

describe("importSpecifiers", () => {
  it("reads import and export statements, side-effect and dynamic imports", () => {
    const source = [
      'import * as React from "react";',
      'import type { X } from "./x.tsx";',
      "import {\n  a,\n  b,\n} from \"radix-ui\";",
      'export { y } from "../lib/y.ts";',
      'import "./styles.css";',
      'const m = await import("shiki");',
    ].join("\n");
    expect(importSpecifiers(source).sort()).toEqual(["../lib/y.ts", "./styles.css", "./x.tsx", "radix-ui", "react", "shiki"]);
  });

  it("ignores comments, strings and JSX that only look like imports", () => {
    const source = [
      '/** "PDF" from "report.pdf" or "application/pdf". */',
      '/** "images, PDF" from "image/*,.pdf". */',
      '  /** Default true from "md". */',
      'const label = kind === "from" ? (<span className="x">a</span>) : null;',
    ].join("\n");
    expect(importSpecifiers(source)).toEqual([]);
  });
});
