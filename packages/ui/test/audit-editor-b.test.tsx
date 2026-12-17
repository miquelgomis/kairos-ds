import * as React from "react";
import { act, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RichTextEditor, type Editor } from "../src/editor.ts";

const hostile = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "click", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }],
    },
  ],
};

describe("RichTextEditor JSON format never hands out dangerous URLs", () => {
  it("drops a javascript: link both when read and when emitted", async () => {
    const onChange = vi.fn();
    let editor: Editor | null = null;
    render(
      <RichTextEditor label="Body" format="json" defaultValue={hostile} onValueChange={onChange} onEditorReady={(e) => { if (e) editor = e; }} />,
    );
    await waitFor(() => expect(editor).not.toBeNull());
    const ed = editor as unknown as Editor;
    // Content set straight on the editor (bypassing the value parser) is cleaned on the way out too.
    act(() => {
      ed.commands.setContent(hostile);
      ed.commands.focus("end");
      ed.commands.insertContent("!");
    });
    const emitted = JSON.stringify(onChange.mock.lastCall![0]);
    expect(emitted).toContain("click");
    expect(emitted).not.toContain("javascript:");
  });
});
