import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RevisionHistory, diffText } from "../src/components/revision-history.tsx";

const now = Date.now();
const revisions = [
  { id: "b", createdAt: now - 60_000, kind: "autosave" as const, content: "The dog sat" },
  { id: "a", createdAt: now - 3_600_000, kind: "manual" as const, label: "First draft", content: "The cat sat" },
];

describe("RevisionHistory: stale ids and the oldest version", () => {
  it("a selected id that isn't in the list shows the newest version, not an empty detail", () => {
    render(<RevisionHistory current="The dog sat" revisions={revisions} selectedId="ghost" />);
    expect(screen.queryByText("No versions yet")).toBeNull();
  });

  it("revisions that arrive after mounting with none get a detail", () => {
    const { rerender } = render(<RevisionHistory current="The dog sat" revisions={[]} />);
    rerender(<RevisionHistory current="The dog sat" revisions={revisions} />);
    expect(screen.queryByText("No versions yet")).toBeNull();
  });
});

describe("diffText stays cheap on a rewritten long paragraph", () => {
  it("diffs 8,000 changed words quickly and keeps the text", () => {
    const before = Array.from({ length: 8000 }, (_, i) => `a${i}`).join(" ");
    const after = Array.from({ length: 8000 }, (_, i) => `b${i}`).join(" ");
    const t0 = performance.now();
    const out = diffText(before, after);
    expect(performance.now() - t0).toBeLessThan(500);
    const text = (type: "add" | "remove") => out.flat().filter((p) => p.type !== (type === "add" ? "remove" : "add")).map((p) => p.text).join("");
    expect(text("remove")).toBe(before);
    expect(text("add")).toBe(after);
  });

  it("small edits still diff word by word", () => {
    expect(diffText("The cat sat", "The dog sat")[0]).toEqual([
      { type: "same", text: "The " },
      { type: "remove", text: "cat" },
      { type: "add", text: "dog" },
      { type: "same", text: " sat" },
    ]);
  });
});
