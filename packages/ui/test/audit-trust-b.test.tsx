// Audit 14 · Trust & control: DiffView / ChangeReview parsing (MEDIA 2) and RTL (MEDIA 8).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { ChangeReview, DiffView, parseUnifiedDiff, splitHunks } from "../src/index.ts";
import * as lib from "../src/lib/diff.ts";

const patch = [
  "diff --git a/a b/a",
  "index 83db48f..bf269f4 100644",
  "--- a/a",
  "+++ b/a",
  "@@ -1,2 +1,2 @@",
  " keep",
  "-old",
  "\\ No newline at end of file",
  "+new",
  "\\ No newline at end of file",
  "",
].join("\n");

describe("MEDIA 2: a real git patch parses cleanly", () => {
  it("skips the git headers and the no-newline marker", () => {
    expect(parseUnifiedDiff(patch)).toEqual([
      { type: "context", content: "keep", oldNumber: 1, newNumber: 1 },
      { type: "remove", content: "old", oldNumber: 2 },
      { type: "add", content: "new", newNumber: 2 },
    ]);
  });

  it("an empty diff has no lines and no hunks", () => {
    expect(parseUnifiedDiff("")).toEqual([]);
    expect(splitHunks("a", "")).toEqual([]);
  });

  it("a binary or mode-only file has no reviewable hunk", () => {
    const binary = "diff --git a/logo.png b/logo.png\nindex 1..2 100644\nBinary files a/logo.png and b/logo.png differ\n";
    expect(splitHunks("logo.png", binary)).toEqual([]);
    const mode = "diff --git a/run.sh b/run.sh\nold mode 100644\nnew mode 100755\n";
    expect(splitHunks("run.sh", mode)).toEqual([]);
  });

  it("splitHunks drops the header and counts only the hunk", () => {
    const hunks = splitHunks("a", patch);
    expect(hunks.map((h) => [h.key, h.header, h.added, h.removed])).toEqual([["a#0", "-1,2 +1,2", 1, 1]]);
  });

  it("a second file in the same patch does not leak into the hunk", () => {
    const two = `${patch}diff --git a/b b/b\n--- a/b\n+++ b/b\n@@ -1 +1 @@\n-x\n+y\n`;
    const hunks = splitHunks("a", two);
    expect(hunks.map((h) => [h.added, h.removed])).toEqual([
      [1, 1],
      [1, 1],
    ]);
  });

  it("a removed line that starts with -- inside a hunk stays a removal", () => {
    expect(parseUnifiedDiff("@@ -1,1 +1,1 @@\n--- comment\n+++ comment\n")).toEqual([
      { type: "remove", content: "-- comment", oldNumber: 1 },
      { type: "add", content: "++ comment", newNumber: 1 },
    ]);
  });

  it("DiffView of a git patch counts +1 −1", () => {
    render(<DiffView file="a" lines={parseUnifiedDiff(patch)} />);
    expect(screen.getByText("1 line added, 1 removed")).toBeInTheDocument();
  });

  it("ChangeReview with a binary file offers nothing to apply", () => {
    render(<ChangeReview files={[{ path: "logo.png", diff: "Binary files a/logo.png and b/logo.png differ" }]} />);
    expect(document.querySelectorAll("[data-slot=change-review-hunk]")).toHaveLength(0);
  });

  it("the parsers live in a server-safe module the barrels export directly", () => {
    const source = readFileSync(join(process.cwd(), "src/lib/diff.ts"), "utf8");
    expect(source).not.toMatch(/^\s*["']use client["']/m);
    expect(parseUnifiedDiff).toBe(lib.parseUnifiedDiff);
    expect(splitHunks).toBe(lib.splitHunks);
    const root = readFileSync(join(process.cwd(), "src/index.ts"), "utf8");
    expect(root).toMatch(/export \{[^}]*\bparseUnifiedDiff\b[^}]*\} from "\.\/lib\/diff\.ts";/);
    const area = readFileSync(join(process.cwd(), "src/areas/execution-trust.ts"), "utf8");
    expect(area).toMatch(/export \{[^}]*\bsplitHunks\b[^}]*\} from "\.\.\/lib\/diff\.ts";/);
  });
});

describe("MEDIA 8: DiffView and ChangeReview use logical sides (RTL)", () => {
  const physical = /(^|\s)(?:[a-z]+:)*(?:text-left|text-right|ml-[\w.]+|mr-[\w.]+|pl-[\w.]+|pr-[\w.]+|left-[\w.]+|right-[\w.]+)(?=\s|$)/;

  it("DiffView has no physical alignment or spacing, and mirrors its accent bar", () => {
    const { container } = render(<DiffView file="a" lines={parseUnifiedDiff("-a\n+b")} />);
    for (const el of container.querySelectorAll("[class]")) expect(el.getAttribute("class"), el.outerHTML.slice(0, 80)).not.toMatch(physical);
    const add = container.querySelector("ins")!;
    expect(add.className).toMatch(/rtl:shadow-\[inset_-2px_0_0_var\(--success\)\]/);
  });

  it("ChangeReview has no physical alignment or spacing", () => {
    const { container } = render(<ChangeReview files={[{ path: "src/a.ts", diff: "@@ -1 +1 @@\n-a\n+b" }]} />);
    for (const el of container.querySelectorAll("[class]")) expect(el.getAttribute("class"), el.outerHTML.slice(0, 80)).not.toMatch(physical);
  });
});
