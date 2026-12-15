import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  CoverImagePicker,
  PostStatusBadge,
  PublishPanel,
  RevisionHistory,
  SaveStatus,
  SeoPreview,
  TaxonomyPicker,
  WordCount,
  countWords,
  diffText,
  slugify,
  truncateForPreview,
} from "../src/index.ts";
import {
  CommentComposerLite,
  EditorImageBlock,
  EditorOutline,
  EmbedBlock,
  LinkEditor,
  MentionPicker,
  RichTextEditor,
  SlashCommandMenu,
  defaultEditorFeatures,
  defaultSlashCommandItems,
  editorToMarkdown,
  filterSlashCommandItems,
  markdownToHtml,
  normalizeLinkUrl,
  parseEmbedUrl,
  type Editor,
} from "../src/editor.ts";
import {
  MarkdownEditor,
} from "../src/code.ts";
import { axeViolations } from "./axe.ts";

async function mountEditor(
  props: Partial<React.ComponentProps<typeof RichTextEditor>> = {}
) {
  let editor: Editor | null = null;
  const utils = render(
    <RichTextEditor
      label="Body"
      onEditorReady={(e) => {
        if (e) editor = e;
      }}
      {...props}
    />
  );
  await waitFor(() => expect(editor).not.toBeNull());
  return { ...utils, editor: editor as unknown as Editor };
}

describe("RichTextEditor", () => {
  it("renders a labelled textbox and emits HTML", async () => {
    const onChange = vi.fn();
    const { editor } = await mountEditor({
      defaultValue: "<p>Hello</p>",
      onValueChange: onChange,
    });
    const box = screen.getByRole("textbox", { name: "Body" });
    expect(box).toHaveAttribute("aria-multiline", "true");
    expect(box).toHaveTextContent("Hello");
    act(() => {
      editor.commands.focus("end");
      editor.commands.insertContent(" world");
    });
    expect(onChange).toHaveBeenLastCalledWith("<p>Hello world</p>", editor);
  });

  it("round-trips Markdown in and out", async () => {
    const onChange = vi.fn();
    const md =
      "## Plan\n\nSome **bold** and _italic_ text with [a link](https://kairos.dev).\n\n- [x] Done\n- [ ] Next\n\n| a | b |\n| --- | --- |\n| 1 | 2 |";
    const { editor } = await mountEditor({
      format: "markdown",
      defaultValue: md,
      onValueChange: onChange,
    });
    expect(editor.getHTML()).toContain("<h2>Plan</h2>");
    expect(editor.getHTML()).toContain('data-type="taskList"');
    expect(editor.getHTML()).toContain("<table");
    const out = editorToMarkdown(editor);
    expect(out).toContain("## Plan");
    expect(out).toContain("**bold**");
    expect(out).toContain("- [x] Done");
    expect(out).toContain("| 1 | 2 |");
  });

  it("escapes raw HTML and refuses javascript: links in Markdown", () => {
    const html = markdownToHtml(
      "<script>x</script> [bad](javascript:alert(1))"
    );
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("javascript:");
  });

  it("applies a controlled value without echoing and honours readOnly", async () => {
    const onChange = vi.fn();
    function Harness() {
      const [v, setV] = React.useState("<p>One</p>");
      const [ro, setRo] = React.useState(false);
      return (
        <>
          <button onClick={() => setV("<p>Two</p>")}>swap</button>
          <button onClick={() => setRo(true)}>lock</button>
          <RichTextEditor
            label="Body"
            value={v}
            onValueChange={onChange}
            readOnly={ro}
          />
        </>
      );
    }
    render(<Harness />);
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Body" })).toHaveTextContent(
        "One"
      )
    );
    await userEvent.click(screen.getByText("swap"));
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Body" })).toHaveTextContent(
        "Two"
      )
    );
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText("lock"));
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Body" })).toHaveAttribute(
        "contenteditable",
        "false"
      )
    );
    expect(screen.queryByRole("toolbar", { name: "Formatting" })).toBeNull();
  });

  it("toolbar buttons follow the selection and are axe-clean", async () => {
    const { editor, container } = await mountEditor({
      defaultValue: "<p>Hello</p>",
    });
    const bold = screen.getByRole("button", { name: "Bold" });
    expect(bold).toHaveAttribute("aria-pressed", "false");
    expect(bold).toHaveAttribute("aria-keyshortcuts", "Control+B Meta+B");
    act(() => {
      editor.commands.selectAll();
    });
    await userEvent.click(bold);
    await waitFor(() => expect(bold).toHaveAttribute("aria-pressed", "true"));
    expect(editor.getHTML()).toContain("<strong>Hello</strong>");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows a character limit meter", async () => {
    await mountEditor({
      defaultValue: "<p>Twelve chars</p>",
      characterLimit: 13,
    });
    const meter = screen.getByRole("meter", { name: "Characters used" });
    expect(meter).toHaveAttribute("aria-valuenow", "12");
    expect(screen.getByText("12 / 13")).toBeInTheDocument();
  });
});

describe("Slash command menu", () => {
  it("ranks label prefixes first and renders grouped options", async () => {
    const items = defaultSlashCommandItems(defaultEditorFeatures);
    const found = filterSlashCommandItems(items, "head");
    expect(found[0]?.label).toBe("Heading 2");
    expect(filterSlashCommandItems(items, "youtube").map((i) => i.id)).toEqual([
      "embed",
    ]);
    const onSelect = vi.fn();
    const { container } = render(
      <SlashCommandMenu
        items={items.slice(0, 4)}
        activeIndex={1}
        onSelect={onSelect}
      />
    );
    const options = screen.getAllByRole("option");
    expect(options[1]).toHaveAttribute("aria-selected", "true");
    await userEvent.click(options[2]!);
    expect(onSelect).toHaveBeenCalledWith(items[2]);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("says when nothing matches", () => {
    render(<SlashCommandMenu items={[]} query="zzz" onSelect={() => {}} />);
    expect(screen.getByText("No blocks match “zzz”.")).toBeInTheDocument();
  });
});

describe("MentionPicker", () => {
  it("lists people and reports searching", async () => {
    const onSelect = vi.fn();
    const { rerender, container } = render(
      <MentionPicker
        label="People"
        items={[{ id: "1", label: "Ana López", description: "Editor" }]}
        onSelect={onSelect}
      />
    );
    expect(screen.getByRole("listbox", { name: "People" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: /Ana López/ }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }));
    expect(await axeViolations(container)).toEqual([]);
    rerender(<MentionPicker items={[]} loading onSelect={onSelect} />);
    expect(screen.getByText("Searching…")).toBeInTheDocument();
  });
});

describe("LinkEditor", () => {
  it("normalises addresses", () => {
    expect(normalizeLinkUrl("kairos.dev/docs")).toBe("https://kairos.dev/docs");
    expect(normalizeLinkUrl("ana@paper.blog")).toBe("mailto:ana@paper.blog");
    expect(normalizeLinkUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeLinkUrl("not a link")).toBeNull();
  });

  it("validates, submits and removes", async () => {
    const onSubmit = vi.fn();
    const onRemove = vi.fn();
    render(
      <LinkEditor
        defaultValue={{ url: "", text: "Docs" }}
        onSubmit={onSubmit}
        onRemove={onRemove}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Add link" }));
    expect(screen.getByText("Enter a web address")).toBeInTheDocument();
    expect(screen.getByLabelText("Link")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    await userEvent.type(screen.getByLabelText("Link"), "kairos.dev{Enter}");
    expect(onSubmit).toHaveBeenCalledWith({
      url: "https://kairos.dev",
      text: "Docs",
      newTab: false,
    });
    expect(screen.queryByRole("button", { name: "Remove link" })).toBeNull();
  });
});

describe("EmbedBlock", () => {
  it("parses providers with privacy-enhanced URLs", () => {
    expect(parseEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=42").embedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=42"
    );
    expect(parseEmbedUrl("https://vimeo.com/76979871").provider).toBe("vimeo");
    expect(
      parseEmbedUrl("https://x.com/kairos/status/1234567890").provider
    ).toBe("x");
    expect(parseEmbedUrl("https://paper.blog/post").provider).toBe("link");
  });

  it("asks before loading a third party", async () => {
    const onConsent = vi.fn();
    const { container } = render(
      <EmbedBlock
        url="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
        onConsent={onConsent}
      />
    );
    expect(container.querySelector("iframe")).toBeNull();
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Load video" }));
    const frame = container.querySelector("iframe")!;
    expect(frame.getAttribute("src")).toContain("youtube-nocookie.com");
    expect(frame).toHaveAttribute("title", "YouTube embed");
    expect(frame.getAttribute("sandbox")).toContain("allow-scripts");
    expect(onConsent).toHaveBeenCalledWith("YouTube", false);
  });

  it("renders links as bookmark cards", () => {
    render(
      <EmbedBlock
        url="https://paper.blog/post"
        metadata={{ title: "A post", siteName: "Paper" }}
      />
    );
    expect(screen.getByRole("link", { name: /A post/ })).toHaveAttribute(
      "href",
      "https://paper.blog/post"
    );
  });
});

describe("EditorImageBlock", () => {
  it("asks for alt text until written or marked decorative", async () => {
    const onChange = vi.fn();
    render(
      <EditorImageBlock
        attrs={{
          src: "/a.png",
          alt: "",
          caption: "",
          size: "large",
          align: "center",
          decorative: false,
        }}
        onChange={onChange}
      />
    );
    const ask = screen.getByRole("button", { name: "Add alt text" });
    expect(ask).toHaveAttribute("data-missing");
    await userEvent.click(ask);
    await userEvent.type(screen.getByLabelText("Alt text"), "A red bicycle");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onChange).toHaveBeenCalledWith({
      alt: "A red bicycle",
      decorative: false,
    });
  });
});

describe("WordCount and SaveStatus", () => {
  it("counts words in any script", () => {
    expect(countWords("Hola, ¿qué tal?")).toBe(3);
    expect(countWords("")).toBe(0);
    render(<WordCount text={"one two three"} />);
    expect(screen.getByText("3 words")).toBeInTheDocument();
    expect(screen.getByText("1 min read")).toBeInTheDocument();
  });

  it("warns near the limit", () => {
    const { container } = render(
      <WordCount text={"x".repeat(95)} limit={100} />
    );
    expect(container.querySelector("[data-slot=word-count]")).toHaveAttribute(
      "data-status",
      "near"
    );
  });

  it("shows each save state with retry", async () => {
    const onRetry = vi.fn();
    const { rerender, container } = render(<SaveStatus status="saving" />);
    expect(container.firstChild).toHaveAttribute("aria-busy", "true");
    rerender(<SaveStatus status="error" onRetry={onRetry} />);
    expect(screen.getByText("Couldn’t save")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<SaveStatus status="saved" savedAt={Date.now() - 120_000} />);
    expect(container.querySelector("time")).toBeInTheDocument();
  });
});

describe("PostStatusBadge", () => {
  it("says the status and visibility", () => {
    render(
      <PostStatusBadge
        status="scheduled"
        date={new Date(2026, 11, 20, 9, 0)}
        visibility="paid"
        locale="en-GB"
      />
    );
    expect(screen.getByText("Scheduled")).toBeInTheDocument();
    expect(screen.getByText("Paid")).toBeInTheDocument();
    expect(screen.getByText(/20 Dec 2026/)).toBeInTheDocument();
  });
});

describe("TaxonomyPicker", () => {
  it("picks, creates and makes primary", async () => {
    const onChange = vi.fn();
    const terms = [
      { id: "guides", label: "Guides" },
      { id: "billing", label: "Billing", parentId: "guides" },
    ];
    render(
      <TaxonomyPicker
        terms={terms}
        defaultValue={["guides"]}
        onValueChange={onChange}
        onCreate={(label) => ({ id: slugify(label), label })}
        primary
      />
    );
    expect(screen.getByText("Primary")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add tag" }));
    await userEvent.type(
      screen.getByRole("combobox", { name: "Search tags" }),
      "Release notes"
    );
    await userEvent.click(await screen.findByText(/Create tag/));
    expect(onChange).toHaveBeenLastCalledWith(["guides", "release-notes"]);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(
      screen.getByRole("button", { name: "Make Release notes the primary tag" })
    );
    expect(onChange).toHaveBeenLastCalledWith(["release-notes", "guides"]);
  });
});

describe("SeoPreview", () => {
  it("truncates and measures", async () => {
    expect(
      truncateForPreview("word ".repeat(30), 30).length
    ).toBeLessThanOrEqual(30);
    const { container } = render(
      <SeoPreview
        title={"A".repeat(70)}
        description="Short"
        url="https://paper.blog/a/b"
        siteName="Paper"
      />
    );
    const title = screen.getByRole("meter", { name: "Title length" });
    expect(title).toHaveAttribute(
      "aria-valuetext",
      "70 characters, will be cut off"
    );
    expect(screen.getByText(/paper\.blog › a › b/)).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("PublishPanel", () => {
  it("reviews consequences, then publishes", async () => {
    const onPublish = vi.fn().mockResolvedValue(undefined);
    render(
      <PublishPanel
        siteUrl="https://paper.blog"
        postTitle="Build time"
        defaultValue={{ slug: "build-time" }}
        segments={[{ value: "all", label: "All subscribers", count: 1204 }]}
        onPublish={onPublish}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      screen.getByRole("heading", { name: "Publish this post?" })
    ).toHaveFocus();
    expect(screen.getByText("1,204")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Publish and send" })
    );
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Published" })
      ).toBeInTheDocument()
    );
    expect(onPublish).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "build-time",
        email: true,
        segment: "all",
        when: "now",
      })
    );
  });

  it("keeps the panel and shows the error when publishing fails", async () => {
    render(
      <PublishPanel
        siteUrl="paper.blog"
        defaultValue={{ slug: "x" }}
        onPublish={() => Promise.reject(new Error("Server said no"))}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await userEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Server said no"
    );
  });

  it("slugifies", () => {
    expect(slugify("Qué es un café?")).toBe("que-es-un-cafe");
  });
});

describe("RevisionHistory", () => {
  it("diffs words and restores after confirming", async () => {
    expect(diffText("The cat sat", "The dog sat")[0]).toEqual([
      { type: "same", text: "The " },
      { type: "remove", text: "cat" },
      { type: "add", text: "dog" },
      { type: "same", text: " sat" },
    ]);
    const onRestore = vi.fn();
    const now = Date.now();
    render(
      <RevisionHistory
        current={"The dog sat"}
        onRestore={onRestore}
        revisions={[
          {
            id: "b",
            createdAt: now - 60_000,
            kind: "autosave",
            content: "The dog sat",
          },
          {
            id: "a",
            createdAt: now - 3_600_000,
            kind: "manual",
            label: "First draft",
            author: { name: "Ana López" },
            content: "The cat sat",
          },
        ]}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: /First draft/ }));
    expect(screen.getByText("cat").tagName).toBe("DEL");
    await userEvent.click(screen.getByRole("button", { name: "Restore" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Restore version" })
    );
    await waitFor(() =>
      expect(onRestore).toHaveBeenCalledWith(
        expect.objectContaining({ id: "a" })
      )
    );
  });
});

describe("EditorOutline", () => {
  it("lists headings and flags skipped levels", () => {
    render(
      <EditorOutline
        headings={[
          { id: 1, level: 2, text: "Intro" },
          { id: 2, level: 4, text: "Deep" },
        ]}
      />
    );
    const nav = screen.getByRole("navigation", { name: "Outline" });
    expect(within(nav).getAllByRole("button")).toHaveLength(2);
    expect(
      within(nav).getByText(", skips a heading level")
    ).toBeInTheDocument();
  });

  it("reads live headings from an editor", async () => {
    let editor: Editor | null = null;
    render(
      <RichTextEditor
        label="Body"
        defaultValue="<h2>One</h2><p>x</p><h3>Two</h3>"
        onEditorReady={(e) => {
          if (e) editor = e;
        }}
      >
        <EditorOutline />
      </RichTextEditor>
    );
    await waitFor(() => expect(editor).not.toBeNull());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Two" })).toBeInTheDocument()
    );
  });
});

describe("MarkdownEditor", () => {
  it("wraps the selection, continues lists and previews", async () => {
    const onChange = vi.fn();
    render(<MarkdownEditor defaultValue="hello" onValueChange={onChange} />);
    const area = screen.getByRole("textbox", {
      name: "Markdown",
    }) as HTMLTextAreaElement;
    area.setSelectionRange(0, 5);
    await userEvent.click(screen.getByRole("button", { name: "Bold" }));
    expect(area.value).toBe("**hello**");
    fireEvent.change(area, { target: { value: "- one" } });
    area.setSelectionRange(5, 5);
    fireEvent.keyDown(area, { key: "Enter" });
    expect(area.value).toBe("- one\n- ");
    await userEvent.click(screen.getByRole("radio", { name: "Preview" }));
    expect(screen.getByRole("region", { name: "Preview" })).toHaveTextContent(
      "one"
    );
  });
});

describe("CommentComposerLite", () => {
  it("posts and clears", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    let editor: Editor | null = null;
    const { container } = render(<CommentComposerLite onSubmit={onSubmit} />);
    const box = await screen.findByRole("textbox", { name: "Comment" });
    // reach the editor through the ProseMirror view
    editor = (box as HTMLElement & { editor?: Editor }).editor ?? null;
    const post = screen.getByRole("button", { name: "Comment" });
    expect(post).toBeDisabled();
    act(() => {
      editor!.commands.insertContent("Nice **work**");
    });
    await waitFor(() => expect(post).toBeEnabled());
    await userEvent.click(post);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0].text).toContain("Nice");
    await waitFor(() => expect(post).toBeDisabled());
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("CoverImagePicker", () => {
  it("moves the focal point with the keyboard", async () => {
    const onChange = vi.fn();
    render(
      <CoverImagePicker
        defaultValue={{
          src: "/c.png",
          alt: "Harbour",
          focalX: 0.5,
          focalY: 0.5,
        }}
        onValueChange={onChange}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Focal point" }));
    const marker = screen.getByRole("button", {
      name: /Focal point, 50% across, 50% down/,
    });
    marker.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ focalX: 0.52, focalY: 0.5 })
    );
  });

  it("offers upload and library when empty", () => {
    render(<CoverImagePicker onBrowse={() => {}} />);
    expect(
      screen.getByRole("button", { name: "Upload cover" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Choose from library" })
    ).toBeInTheDocument();
  });
});

describe("Editor regressions", () => {
  it("pairs changed paragraphs by position", () => {
    const parts = diffText("One a.\n\nTwo b.", "One c.\n\nTwo d.");
    expect(parts).toHaveLength(2);
    expect(parts[0]!.find((p) => p.type === "remove")?.text).toBe("a.");
    expect(parts[1]!.find((p) => p.type === "add")?.text).toBe("d.");
  });

  it("splits a list that mixes tasks and plain items", () => {
    const html = markdownToHtml("- plain\n- [ ] task\n- [x] done");
    expect(html).toContain("<ul><li><p>plain</p></li></ul>");
    expect(html).toContain('<ul data-type="taskList">');
    expect(html).toContain('data-checked="true"');
  });
});
