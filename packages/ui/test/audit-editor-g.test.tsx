import * as React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CommentComposerLite, type Editor } from "../src/editor.ts";

describe("CommentComposerLite while posting", () => {
  it("is read-only, so nothing typed meanwhile is lost; Escape doesn't cancel", async () => {
    let resolve!: () => void;
    const onSubmit = vi.fn(() => new Promise<void>((r) => { resolve = r; }));
    const onCancel = vi.fn();
    render(<CommentComposerLite onSubmit={onSubmit} onCancel={onCancel} />);
    const box = await screen.findByRole("textbox", { name: "Comment" });
    const editor = (box as HTMLElement & { editor?: Editor }).editor!;
    act(() => {
      editor.commands.insertContent("first");
    });
    const post = screen.getByRole("button", { name: "Comment" });
    await waitFor(() => expect(post).toBeEnabled());
    await userEvent.click(post);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(editor.isEditable).toBe(false);
    await userEvent.keyboard("{Escape}");
    expect(onCancel).not.toHaveBeenCalled();
    await act(async () => resolve());
    await waitFor(() => expect(editor.isEditable).toBe(true));
    expect(editor.getText()).toBe("");
  });
});
