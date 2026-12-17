import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TaxonomyPicker } from "../src/components/taxonomy-picker.tsx";

describe("TaxonomyPicker: unknown ids and deep trees", () => {
  it("an unknown id isn't a pick: options stay available and it isn't submitted", async () => {
    const { container } = render(
      <form>
        <TaxonomyPicker name="tags" terms={[{ id: "a", label: "Alpha" }]} value={["zzz"]} max={1} onValueChange={() => {}} />
      </form>,
    );
    expect(container.querySelector('input[type=hidden][value="zzz"]')).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /^Add tag/ }));
    expect(screen.getByRole("option", { name: /Alpha/ })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("lists every level of a deep chain, and terms in a parent cycle", async () => {
    const chain = Array.from({ length: 12 }, (_, i) => ({ id: `l${i}`, label: `Level ${i}`, parentId: i ? `l${i - 1}` : undefined }));
    const cycle = [
      { id: "x", label: "Loop X", parentId: "y" },
      { id: "y", label: "Loop Y", parentId: "x" },
    ];
    render(<TaxonomyPicker terms={[...chain, ...cycle]} onValueChange={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: /^Add tag/ }));
    expect(screen.getByText("Level 11")).toBeInTheDocument();
    expect(screen.getByText("Loop X")).toBeInTheDocument();
    expect(screen.getByText("Loop Y")).toBeInTheDocument();
  });
});
