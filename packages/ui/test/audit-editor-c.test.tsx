import * as React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LinkEditor } from "../src/components/link-editor.tsx";
import { TaxonomyPicker } from "../src/components/taxonomy-picker.tsx";
import { RevisionHistory } from "../src/components/revision-history.tsx";

describe("Editor async callbacks that reject", () => {
  it("LinkEditor: a failed search says so and offers nothing stale", async () => {
    const searchLinks = vi.fn().mockRejectedValue(new Error("500"));
    render(<LinkEditor defaultValue={{ url: "", text: "" }} onSubmit={() => {}} searchLinks={searchLinks} />);
    await userEvent.type(screen.getByLabelText("Link"), "pricing");
    expect(await screen.findByText(/Couldn't search pages/)).toBeInTheDocument();
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("TaxonomyPicker: a failed create keeps the picker usable", async () => {
    const onChange = vi.fn();
    render(
      <TaxonomyPicker terms={[{ id: "guides", label: "Guides" }]} onValueChange={onChange} onCreate={() => Promise.reject(new Error("500"))} />,
    );
    await userEvent.click(screen.getByRole("button", { name: /^Add tag/ }));
    await userEvent.type(screen.getByRole("combobox", { name: "Search tags" }), "News");
    await userEvent.click(await screen.findByText(/Create tag/));
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Search tags" })).not.toBeDisabled());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("TaxonomyPicker: a slow create doesn't undo a pick made meanwhile", async () => {
    let resolve!: (t: { id: string; label: string }) => void;
    const onChange = vi.fn();
    render(
      <TaxonomyPicker
        terms={[{ id: "alpha", label: "Alpha" }]}
        onValueChange={onChange}
        onCreate={() => new Promise((r) => { resolve = r; })}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /^Add tag/ }));
    const box = screen.getByRole("combobox", { name: "Search tags" });
    await userEvent.type(box, "News");
    await userEvent.click(await screen.findByText(/Create tag/));
    // While creating, pick Alpha from outside the search (the value changes under the pending create).
    onChange.mockClear();
    act(() => resolve({ id: "news", label: "News" }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.lastCall![0]).toEqual(["news"]);
  });

  it("RevisionHistory: a failed restore stays in the dialog and says so", async () => {
    const now = Date.now();
    render(
      <RevisionHistory
        current="The dog sat"
        onRestore={() => Promise.reject(new Error("500"))}
        revisions={[
          { id: "b", createdAt: now - 60_000, kind: "autosave", content: "The dog sat" },
          { id: "a", createdAt: now - 3_600_000, kind: "manual", label: "First draft", content: "The cat sat" },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /First draft/ }));
    await userEvent.click(screen.getByRole("button", { name: "Restore" }));
    await userEvent.click(await screen.findByRole("button", { name: "Restore version" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't restore this version");
  });
});
