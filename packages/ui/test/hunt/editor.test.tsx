import { act, render, waitFor } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import {
  RichTextEditor,
  editorToMarkdown,
  markdownToHtml,
  type Editor,
} from "../../src/components/rich-text-editor.tsx";

function md(doc: unknown) {
  return editorToMarkdown(doc as never);
}
const p = (...content: unknown[]) => ({ type: "paragraph", content });
const t = (text: string, marks?: unknown[]) => ({ type: "text", text, ...(marks ? { marks } : {}) });
const doc = (...content: unknown[]) => ({ type: "doc", content });

/** Markdown -> HTML -> text, the way an app that stores Markdown reloads it. */
function reloadText(markdown: string) {
  const el = document.createElement("div");
  el.innerHTML = markdownToHtml(markdown);
  return el;
}

describe("hunt: rich-text-editor markdown round-trip", () => {
  it("text with '<' does not gain a backslash on each save/reload", () => {
    const out = md(doc(p(t("if x < 5 then"))));
    expect(reloadText(out).textContent).toBe("if x < 5 then");
  });

  it("a paragraph that starts with '# ' stays a paragraph", () => {
    const out = md(doc(p(t("# 1 priority"))));
    const el = reloadText(out);
    expect(el.querySelector("h1")).toBeNull();
    expect(el.textContent).toBe("# 1 priority");
  });

  it("a paragraph that starts with '1. ' or '- ' stays a paragraph", () => {
    const el = reloadText(md(doc(p(t("2024. A good year")))));
    expect(el.querySelector("ol")).toBeNull();
    expect(el.textContent).toBe("2024. A good year");
  });

  it("a paragraph that starts with '> ' stays a paragraph", () => {
    const el = reloadText(md(doc(p(t("> not a quote")))));
    expect(el.querySelector("blockquote")).toBeNull();
  });

  it("bold text with a trailing space keeps its bold and shows no asterisks", () => {
    const out = md(doc(p(t("Hello "), t("bold ", [{ type: "bold" }]), t("world"))));
    const el = reloadText(out);
    expect(el.textContent).toBe("Hello bold world");
    expect(el.querySelector("strong")?.textContent?.trim()).toBe("bold");
  });

  it("inline code containing a backtick survives", () => {
    const out = md(doc(p(t("use "), t("a`b", [{ type: "code" }]), t(" here"))));
    const el = reloadText(out);
    expect(el.querySelector("code")?.textContent).toBe("a`b");
    expect(el.textContent).toBe("use a`b here");
  });

  it("a code block containing a ``` line keeps all its lines", () => {
    const code = "Write:\n```js\nconsole.log(1)\n```\nDone";
    const out = md(doc({ type: "codeBlock", attrs: { language: "md" }, content: [t(code)] }));
    const el = reloadText(out);
    expect(el.querySelectorAll("pre").length).toBe(1);
    expect(el.querySelector("pre code")?.textContent).toBe(code);
  });

  it("a hard line break inside a table cell does not break the table", () => {
    const cell = (type: string, ...c: unknown[]) => ({ type, content: [p(...c)] });
    const table = {
      type: "table",
      content: [
        { type: "tableRow", content: [cell("tableHeader", t("A")), cell("tableHeader", t("B"))] },
        { type: "tableRow", content: [cell("tableCell", t("one"), { type: "hardBreak" }, t("two")), cell("tableCell", t("x"))] },
      ],
    };
    const el = reloadText(md(doc(table)));
    expect(el.querySelectorAll("table").length).toBe(1);
    expect(el.querySelectorAll("tr").length).toBe(2);
    expect(el.querySelector("table")?.textContent).toContain("x");
  });

  it("a list item with two paragraphs keeps both paragraphs", () => {
    const list = {
      type: "bulletList",
      content: [{ type: "listItem", content: [p(t("First")), p(t("Second"))] }],
    };
    const el = reloadText(md(doc(list)));
    expect(el.querySelectorAll("li p").length).toBe(2);
  });
});

describe("hunt: RichTextEditor keeps typed content", () => {
  it("uncontrolled editor keeps what the user typed when mention sources arrive later", async () => {
    let editor: Editor | null = null;
    function App({ mentions }: { mentions: React.ComponentProps<typeof RichTextEditor>["mentions"] }) {
      return (
        <RichTextEditor
          label="Body"
          defaultValue="<p>Draft</p>"
          mentions={mentions}
          onEditorReady={(e) => {
            if (e) editor = e;
          }}
        />
      );
    }
    const { rerender } = render(<App mentions={[]} />);
    await waitFor(() => expect(editor).not.toBeNull());
    act(() => {
      editor!.commands.focus("end");
      editor!.commands.insertContent(" typed by the user");
    });
    expect(editor!.getText()).toBe("Draft typed by the user");
    const first = editor;
    rerender(<App mentions={[{ char: "@", label: "People", items: () => [] }]} />);
    await waitFor(() => expect(editor).not.toBe(first));
    expect(editor!.getText()).toBe("Draft typed by the user");
  });
});

import { fireEvent, screen } from "@testing-library/react";
import { vi } from "vitest";
import { PromptInput, PromptInputTextarea, PromptInputSubmit } from "../../src/components/prompt-input.tsx";
import { Markdown } from "../../src/components/markdown.tsx";

describe("hunt: PromptInput", () => {
  it("pasting text copied from a spreadsheet (text plus an image rendition) keeps the text", () => {
    const onChange = vi.fn();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview");
    render(
      <PromptInput onSubmit={() => {}} onValueChange={onChange}>
        <PromptInputTextarea />
        <PromptInputSubmit />
      </PromptInput>,
    );
    const box = screen.getByRole("textbox");
    const image = new File(["png"], "image.png", { type: "image/png" });
    // Excel, Word and PowerPoint put text/plain, text/html and an image of the selection on the clipboard.
    const event = fireEvent.paste(box, {
      clipboardData: {
        files: [image],
        types: ["text/plain", "text/html", "Files"],
        getData: (type: string) => (type === "text/plain" ? "Q3 revenue\t1200" : ""),
      },
    });
    // The browser's default (inserting the text) must not be cancelled.
    expect(event).toBe(true);
  });

  it("Enter that confirms an IME composition (Safari: keyCode 229) does not send", () => {
    const onSubmit = vi.fn();
    render(
      <PromptInput onSubmit={onSubmit} defaultValue="にほん">
        <PromptInputTextarea />
        <PromptInputSubmit />
      </PromptInput>,
    );
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter", keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("hunt: Markdown / CodeBlock", () => {
  it("a fenced block whose meta asks to highlight a huge line range does not crash the message", () => {
    const md = "Here:\n\n```js {1-20000000}\nconsole.log(1)\n```\n";
    expect(() => render(<Markdown>{md}</Markdown>)).not.toThrow();
  }, 60000);
});

import { normalizeLinkUrl } from "../../src/components/link-editor.tsx";

describe("hunt: LinkEditor", () => {
  it("accepts an address with a port typed without the scheme", () => {
    expect(normalizeLinkUrl("example.com:8443/docs")).toBe("https://example.com:8443/docs");
    expect(normalizeLinkUrl("localhost:3000")).toBe("https://localhost:3000");
  });
});

describe("heading round trip", () => {
  it("keeps a # at the end of a heading", async () => {
    const { markdownToHtml } = await import("../../src/components/rich-text-editor.tsx");
    expect(markdownToHtml("# C#")).toContain(">C#</h1>");
    expect(markdownToHtml("## Item \\#")).toContain(">Item #</h2>");
  });
});
