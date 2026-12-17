import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MarkdownEditor } from "../src/code.ts";
import { TaxonomyPicker } from "../src/components/taxonomy-picker.tsx";
import { EditorImageBlock } from "../src/components/editor-image-block.tsx";

describe("readOnly and disabled really block", () => {
  it("MarkdownEditor readOnly: Enter in a list doesn't continue it", () => {
    const onChange = vi.fn();
    render(<MarkdownEditor label="Body" readOnly defaultValue="- one" onValueChange={onChange} />);
    const box = screen.getByRole("textbox") as HTMLTextAreaElement;
    box.setSelectionRange(5, 5);
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
    expect(box.value).toBe("- one");
  });

  it("TaxonomyPicker disabled while open closes and picks nothing", async () => {
    const onChange = vi.fn();
    const terms = [{ id: "a", label: "Alpha" }];
    const { rerender } = render(<TaxonomyPicker terms={terms} onValueChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: /^Add tag/ }));
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    rerender(<TaxonomyPicker terms={terms} onValueChange={onChange} disabled />);
    expect(screen.queryByText("Alpha")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("EditorImageBlock not editable has no Retry", () => {
    render(<EditorImageBlock attrs={{ src: "https://example.com/x.jpg", alt: "", caption: "", size: "medium", align: "center", decorative: false }} error="Upload failed" onRetry={() => {}} editable={false} />);
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });
});
