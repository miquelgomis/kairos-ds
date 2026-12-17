import * as React from "react";
import { render, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RichTextEditor, type Editor } from "../src/editor.ts";
import { truncateForPreview } from "../src/components/seo-preview.tsx";

async function mount(props: Partial<React.ComponentProps<typeof RichTextEditor>>) {
  let editor: Editor | null = null;
  render(<RichTextEditor label="Body" onEditorReady={(e) => { if (e) editor = e; }} {...props} />);
  await waitFor(() => expect(editor).not.toBeNull());
  return editor as unknown as Editor;
}

describe("Editor character counting", () => {
  it("initial content over characterLimit is kept whole, not trimmed", async () => {
    const editor = await mount({ defaultValue: "<p>one</p><p>1234567890</p>", characterLimit: 5 });
    expect(editor.getText()).toContain("one");
    expect(editor.getText()).toContain("1234567890");
  });

  it("counts an emoji as one character, like countCharacters", async () => {
    const editor = await mount({ defaultValue: "<p>😀😀😀 hola</p>", characterLimit: 20 });
    expect((editor.storage as unknown as { characterCount: { characters: () => number } }).characterCount.characters()).toBe(8);
  });

  it("SeoPreview truncation never splits an emoji", () => {
    const out = truncateForPreview("😀".repeat(31), 30);
    expect(out).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
    expect(Array.from(out).length).toBeLessThanOrEqual(30);
  });
});
