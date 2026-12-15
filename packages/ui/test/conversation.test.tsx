import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Attachment,
  Attachments,
  ChatWidget,
  ChatWidgetBody,
  ChatWidgetFooter,
  ChatWidgetHeader,
  ChatWidgetPanel,
  ChatWidgetTrigger,
  ContextWindow,
  Conversation,
  ConversationContent,
  ConversationScrollButton,
  Feedback,
  Message,
  MessageBranch,
  MessageBranchContent,
  MessageBranchPicker,
  MessageContent,
  ModelSelector,
  Reasoning,
  ReasoningStep,
  Sources,
  Suggestion,
  Suggestions,
  TypingIndicator,
  VoiceInput,
  formatBytes,
} from "../src/index.ts";
import {
  CodeBlock,
  Markdown,
  completeMarkdown,
  parseLineRanges,
  safeUrl,
} from "../src/code.ts";
import { axeViolations } from "./axe.ts";

const announcer = () => document.querySelector("[data-kairos-announcer]");
const flushAnnounce = () => new Promise((r) => setTimeout(r, 80));

/* ------------------------------------------------------------------------ */

function Transcript({ count, streaming = false }: { count: number; streaming?: boolean }) {
  return (
    <Conversation streaming={streaming} style={{ height: 300 }}>
      <ConversationContent>
        {Array.from({ length: count }, (_, i) => (
          <Message key={i} from="agent">
            <MessageContent>Turn {i + 1}</MessageContent>
          </Message>
        ))}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  );
}

/** jsdom has no layout: fake a 1000px tall transcript in a 300px viewport. */
function fakeLayout(el: HTMLElement) {
  Object.defineProperty(el, "scrollHeight", { configurable: true, get: () => 1000 });
  Object.defineProperty(el, "clientHeight", { configurable: true, get: () => 300 });
}

describe("Conversation", () => {
  it("is a focusable log, busy while streaming", async () => {
    render(<main><Transcript count={2} streaming /></main>);
    const log = screen.getByRole("log", { name: "Conversation" });
    expect(log).toHaveAttribute("aria-busy", "true");
    expect(log).toHaveAttribute("tabindex", "0");
    expect(log.closest("[data-slot=conversation]")).toHaveAttribute("data-state", "following");
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it("releases on scroll up, counts new messages, and jumps back", async () => {
    const { rerender } = render(<main><Transcript count={2} /></main>);
    const log = screen.getByRole("log");
    fakeLayout(log);
    log.scrollTop = 700;
    fireEvent.scroll(log);
    log.scrollTop = 200;
    fireEvent.scroll(log);
    expect(log.closest("[data-slot=conversation]")).toHaveAttribute("data-state", "released");

    rerender(<main><Transcript count={5} /></main>);
    const jump = await screen.findByRole("button", { name: "Jump to latest, 3 new messages" });
    expect(await axeViolations(document.body)).toEqual([]);
    jump.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.queryByRole("button", { name: /Jump to latest/ })).toBeNull();
    expect(document.activeElement).toBe(log);
  });
});

/* ------------------------------------------------------------------------ */

describe("CodeBlock", () => {
  it("shows plain code at once, then highlights with token colours", async () => {
    const { container } = render(
      <CodeBlock filename="src/a.ts" language="ts" showLineNumbers highlightLines="2" code={'const a = "x";\n// note\nexport {};\n'} />,
    );
    const figure = screen.getByRole("figure", { name: "src/a.ts, ts" });
    expect(figure.querySelectorAll("[data-slot=code-block-line]")).toHaveLength(3);
    expect(screen.getByText("Line 2 highlighted")).toHaveClass("sr-only");
    expect(container.querySelector('[data-line="2"]')).toHaveAttribute("data-highlighted", "true");
    expect(container.querySelector("[data-slot=code-block-line-number]")).toHaveAttribute("aria-hidden", "true");
    await waitFor(() => expect(figure).toHaveAttribute("data-state", "highlighted"), { timeout: 5000 });
    const keyword = Array.from(container.querySelectorAll("span[style]")).find((s) => s.textContent === "const");
    expect(keyword?.getAttribute("style")).toContain("--kairos-syntax-token-keyword");
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it("falls back to plain text for unknown languages", async () => {
    render(<CodeBlock language="not-a-language" code="hello" />);
    await waitFor(() => expect(screen.getByRole("figure")).toHaveAttribute("data-state", "plain"));
  });

  it("wraps and copies with feedback", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<CodeBlock language="text" code="echo hi" />);
    const wrap = screen.getByRole("button", { name: "Wrap lines" });
    await user.click(wrap);
    expect(wrap).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("figure")).toHaveAttribute("data-wrap", "true");
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith("echo hi");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    await flushAnnounce();
    expect(announcer()).toHaveTextContent("Code copied to clipboard");
  });

  it("parses line ranges", () => {
    expect([...parseLineRanges("3-5, 8")]).toEqual([3, 4, 5, 8]);
  });
});

/* ------------------------------------------------------------------------ */

describe("Markdown", () => {
  it("repairs streaming syntax", () => {
    expect(completeMarkdown("Some **bold")).toBe("Some **bold**");
    expect(completeMarkdown("Use `npm")).toBe("Use `npm`");
    expect(completeMarkdown("a *b ~~c")).toBe("a *b ~~c~~*");
    expect(completeMarkdown("```ts\nconst a")).toBe("```ts\nconst a\n```");
    expect(completeMarkdown("See [the docs](https://exa")).toBe("See the docs");
    expect(completeMarkdown("Trailing **")).toBe("Trailing ");
    expect(completeMarkdown("- item\n* ")).toBe("- item\n* ");
    expect(completeMarkdown("| a | b |\n| -")).toBe("");
    expect(completeMarkdown("2 * 3 = 6")).toBe("2 * 3 = 6");
    expect(completeMarkdown("snake_case **done**")).toBe("snake_case **done**");
  });

  it("keeps only safe URLs", () => {
    expect(safeUrl("https://example.com")).toBe("https://example.com");
    expect(safeUrl("/docs")).toBe("/docs");
    expect(safeUrl("javascript:alert(1)")).toBeUndefined();
  });

  it("renders GFM with Kairos parts", async () => {
    const md = [
      "## Changes",
      "",
      "- [x] Move parsing",
      "- [ ] Update tests",
      "",
      "| File | Lines |",
      "| --- | ---: |",
      "| session.ts | 12 |",
      "",
      "Read [the RFC](https://example.com/rfc) and [this](javascript:alert(1)).",
      "",
      '```ts title="src/session.ts" {1}',
      "export const a = 1;",
      "```",
    ].join("\n");
    render(<main><Markdown>{md}</Markdown></main>);
    expect(screen.getByRole("heading", { level: 2, name: "Changes" })).toBeInTheDocument();
    expect(screen.getByText("Done:")).toHaveClass("sr-only");
    expect(screen.getByRole("region", { name: "Table" })).toContainElement(screen.getByRole("table"));
    expect(screen.getByRole("link", { name: /the RFC.*opens in a new tab/ })).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("this").closest("a")).not.toHaveAttribute("href");
    expect(screen.getByRole("figure", { name: "src/session.ts, ts" })).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it("renders an unclosed fence as a code block while streaming", () => {
    render(<Markdown streaming>{"Here:\n\n```bash\npnpm test"}</Markdown>);
    expect(screen.getByRole("figure")).toHaveTextContent("pnpm test");
  });
});

/* ------------------------------------------------------------------------ */

describe("Attachment", () => {
  it("shows progress and hands focus on removal", async () => {
    function Demo() {
      const [files, setFiles] = React.useState(["a.pdf", "b.png"]);
      return (
        <Attachments>
          {files.map((f, i) => (
            <Attachment
              key={f}
              name={f}
              size={2_400_000}
              status={i === 0 ? "uploading" : "ready"}
              progress={0.42}
              onRemove={() => setFiles((x) => x.filter((n) => n !== f))}
            />
          ))}
        </Attachments>
      );
    }
    render(<main><Demo /></main>);
    expect(screen.getByRole("progressbar", { name: "Uploading a.pdf" })).toHaveAttribute("aria-valuenow", "42");
    expect(screen.getByText("Uploading 42%")).toBeInTheDocument();
    expect(screen.getByText("PNG · 2.4 MB")).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Remove a.pdf" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove b.png" })));
    expect(formatBytes(820)).toBe("820 B");
  });
});

/* ------------------------------------------------------------------------ */

const models = [
  { id: "sonnet", name: "Claude Sonnet", provider: "Anthropic", capabilities: ["vision", "tools"], context: 200_000, cost: { input: 3, output: 15 } },
  { id: "haiku", name: "Claude Haiku", provider: "Anthropic", capabilities: ["tools"], context: 200_000, cost: { input: 1, output: 5 }, description: "Fast and cheap." },
  { id: "local", name: "Llama 8B", provider: "Local", context: 8_000, disabled: true, disabledReason: "Not downloaded" },
] as const;

describe("ModelSelector", () => {
  it("filters, navigates and selects by keyboard", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<main><ModelSelector models={models} defaultValue="sonnet" onValueChange={onValueChange} /></main>);
    const trigger = screen.getByRole("button", { name: /Model: Claude Sonnet/ });
    await user.click(trigger);
    const search = await screen.findByPlaceholderText("Search models");
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(await axeViolations(document.body)).toEqual([]);
    await user.type(search, "haiku");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("haiku");
    await waitFor(() => expect(trigger).toHaveTextContent("Claude Haiku"));
  });
});

/* ------------------------------------------------------------------------ */

describe("Suggestions", () => {
  it("is one tab stop with arrow-key movement", async () => {
    const onSelect = vi.fn();
    render(
      <main>
        <Suggestions onSelect={onSelect}>
          <Suggestion>First</Suggestion>
          <Suggestion>Second</Suggestion>
          <Suggestion value="third-value">Third</Suggestion>
        </Suggestions>
      </main>,
    );
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByRole("button", { name: "Third" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "First" })).toHaveFocus();
    await userEvent.keyboard("{End}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("third-value");
    expect(screen.getAllByRole("button").filter((b) => b.tabIndex === 0)).toHaveLength(1);
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

/* ------------------------------------------------------------------------ */

describe("Feedback", () => {
  it("records a rating and an optional reason", async () => {
    const onSubmit = vi.fn();
    render(<main><Feedback onSubmit={onSubmit} /></main>);
    const down = screen.getByRole("button", { name: "Bad response" });
    await userEvent.click(down);
    expect(down).toHaveAttribute("aria-pressed", "true");
    expect(document.activeElement).toBe(down);
    expect(screen.getByRole("form", { name: "What went wrong?" })).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Incorrect" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Add a note (optional)" }), "Wrong file");
    await userEvent.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(onSubmit).toHaveBeenCalledWith({ value: "down", reasons: ["Incorrect"], comment: "Wrong file" });
    expect(screen.getByText("Thanks, noted.")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------------ */

describe("MessageBranch", () => {
  it("moves between branches and keeps focus at the ends", async () => {
    render(
      <main>
        <MessageBranch>
          <MessageBranchContent>
            <p>Answer one</p>
            <p>Answer two</p>
          </MessageBranchContent>
          <MessageBranchPicker />
        </MessageBranch>
      </main>,
    );
    expect(screen.getByText("Answer one")).toBeInTheDocument();
    const prev = screen.getByRole("button", { name: "Previous response" });
    expect(prev).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(screen.getByRole("button", { name: "Next response" }));
    expect(screen.getByText("Answer two")).toBeInTheDocument();
    expect(screen.getByText("Response 2 of 2")).toHaveClass("sr-only");
    await flushAnnounce();
    expect(announcer()).toHaveTextContent("Response 2 of 2");
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

/* ------------------------------------------------------------------------ */

describe("Sources, Reasoning, ContextWindow, TypingIndicator", () => {
  it("are labelled and expandable", async () => {
    render(
      <main>
        <Sources
          sources={[
            { href: "https://developer.mozilla.org/docs/Web/HTTP/Cookies", title: "Using HTTP cookies", snippet: "A cookie is…" },
            { href: "https://www.rfc-editor.org/rfc/rfc6265", title: "RFC 6265" },
          ]}
        />
        <Reasoning duration={12_400} conclusion="Extract a helper">
          <ReasoningStep title="Read both routes" at={1200} />
          <ReasoningStep title="Rename the cookie" at={5800} discarded />
        </Reasoning>
        <ContextWindow
          max={200_000}
          segments={[
            { id: "system", label: "System", value: 6_000 },
            { id: "conversation", label: "Conversation", value: 160_000 },
          ]}
          onCompact={() => {}}
        />
        <TypingIndicator name="Nora" />
      </main>,
    );
    await userEvent.click(screen.getByRole("button", { name: /Used 2 sources/ }));
    expect(screen.getByRole("link", { name: "1. Using HTTP cookies, developer.mozilla.org (opens in a new tab)" })).toBeInTheDocument();
    const reasoning = screen.getByRole("button", { name: /Reasoned for 12 seconds.*2 steps/ });
    await userEvent.click(reasoning);
    expect(screen.getByText("(discarded)", { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Context" })).toHaveAttribute("aria-valuetext", "166K of 200K tokens, 83%, nearly full");
    expect(screen.getByRole("button", { name: "Compact now" })).toBeInTheDocument();
    expect(screen.getByText(/Nora is writing/)).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it("opens the compact context gauge as a popover", async () => {
    render(<main><ContextWindow variant="compact" max={100} segments={[{ id: "c", label: "Conversation", value: 40 }]} /></main>);
    await userEvent.click(screen.getByRole("button", { name: "Context: 40 of 100 tokens, 40%. Show details" }));
    expect(await screen.findByRole("meter")).toHaveAttribute("aria-valuenow", "40");
    expect(await axeViolations(document.body)).toEqual([]);
  });
});

/* ------------------------------------------------------------------------ */

describe("VoiceInput", () => {
  it("keeps one control through every state and discards on Escape", async () => {
    const onStart = vi.fn();
    const onCancel = vi.fn();
    const { rerender } = render(<main><VoiceInput status="idle" onStart={onStart} onCancel={onCancel} /></main>);
    const button = screen.getByRole("button", { name: "Dictate" });
    await userEvent.click(button);
    expect(onStart).toHaveBeenCalled();
    rerender(<main><VoiceInput status="recording" level={0.6} onStart={onStart} onCancel={onCancel} /></main>);
    expect(screen.getByRole("button", { name: "Dictate" })).toBe(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(document.activeElement).toBe(button);
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalled();
    rerender(<main><VoiceInput status="transcribing" onCancel={onCancel} /></main>);
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Transcribing")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------------ */

describe("ChatWidget", () => {
  it("opens from the launcher, stays non-modal and returns focus on Escape", async () => {
    render(
      <main>
        <a href="#page">Page link</a>
        <ChatWidget unread={2}>
          <ChatWidgetTrigger />
          <ChatWidgetPanel>
            <ChatWidgetHeader name="Nora" statusText="Usually replies in 2 min" />
            <ChatWidgetBody>
              <p>Hello</p>
            </ChatWidgetBody>
            <ChatWidgetFooter>
              <button type="button">Send</button>
            </ChatWidgetFooter>
          </ChatWidgetPanel>
        </ChatWidget>
      </main>,
    );
    const launcher = screen.getByRole("button", { name: "Chat with us, 2 unread messages" });
    await userEvent.click(launcher);
    const dialog = await screen.findByRole("dialog", { name: "Nora" });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Online.", { exact: false })).toHaveClass("sr-only");
    await act(async () => {
      fireEvent.pointerDown(screen.getByRole("link", { name: "Page link" }));
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(launcher);
  });
});

/* ------------------------------------------------------------------------ */
/* Attachments flow                                                         */
/* ------------------------------------------------------------------------ */

import {
  MessageAttachments,
  MessageImageGrid,
  PromptInput,
  PromptInputAttach,
  PromptInputAttachments,
  PromptInputDropArea,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  fileKind,
  type PromptMessage,
} from "../src/index.ts";

const file = (name: string, type: string, size = 1000) => {
  const f = new File(["x"], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};
const filesDrag = (files: File[]) => ({ dataTransfer: { files, types: ["Files"], dropEffect: "none" } });

function Composer(props: Partial<React.ComponentProps<typeof PromptInput>> & { onSend?: (m: PromptMessage) => void }) {
  return (
    <PromptInput accept="image/*,.pdf,.log" maxSize={5_000} maxFiles={3} {...props}>
      <PromptInputAttachments />
      <PromptInputTextarea />
      <PromptInputToolbar>
        <PromptInputAttach />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

describe("PromptInput attachments", () => {
  beforeAllUrls();

  it("takes dropped files, explains rejections, and sends { text, attachments }", async () => {
    const onSend = vi.fn();
    render(<main><Composer onSend={onSend} /></main>);
    const form = screen.getByRole("textbox", { name: "Prompt" }).closest("form")!;
    fireEvent.dragEnter(form, filesDrag([]));
    expect(document.querySelector("[data-slot=drop-overlay]")).toHaveTextContent("Drop to attach");
    expect(document.querySelector("[data-slot=drop-overlay]")).toHaveTextContent("images, PDF, LOG · up to 5.0 KB each");
    fireEvent.drop(form, filesDrag([file("shot.png", "image/png"), file("big.pdf", "application/pdf", 9_000), file("a.exe", "application/x-msdownload")]));
    expect(document.querySelector("[data-slot=drop-overlay]")).toBeNull();
    expect(screen.getByRole("list", { name: "Files to send" })).toHaveTextContent("shot.png");
    const reasons = Array.from(document.querySelectorAll("[data-slot=prompt-input-rejections] li")).map((li) => li.getAttribute("data-reason"));
    expect(reasons).toEqual(["size", "type"]);
    expect(screen.getByText(/big.pdf is 9.0 KB; the limit is 5.0 KB/)).toBeInTheDocument();
    expect(screen.getByText(/a.exe can't be attached: only images, PDF, LOG are accepted/)).toBeInTheDocument();
    await flushAnnounce();
    expect(announcer()).toHaveTextContent("1 file attached.");
    expect(await axeViolations(document.body)).toEqual([]);

    await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), "See this{Enter}");
    expect(onSend).toHaveBeenCalledTimes(1);
    const message = onSend.mock.calls[0]![0] as PromptMessage;
    expect(message.text).toBe("See this");
    expect(message.attachments.map((a) => [a.name, a.status, !!a.previewUrl])).toEqual([["shot.png", "ready", true]]);
    expect(screen.queryByRole("list", { name: "Files to send" })).toBeNull();
  });

  it("turns pasted screenshots into attachments and enforces the file count", async () => {
    render(<Composer onSend={() => {}} />);
    const box = screen.getByRole("textbox", { name: "Prompt" });
    fireEvent.paste(box, { clipboardData: { files: [file("image.png", "image/png")], types: ["Files"] } });
    expect(screen.getByRole("list", { name: "Files to send" }).textContent).toMatch(/Screenshot \d\d\.\d\d\.\d\d\.png/);
    fireEvent.paste(box, { clipboardData: { files: [file("1.png", "image/png"), file("2.png", "image/png"), file("3.png", "image/png")] } });
    expect(screen.getAllByRole("listitem").filter((li) => li.dataset.slot === "attachment")).toHaveLength(3);
    expect(document.querySelector('[data-reason="count"]')).toHaveTextContent("3.png wasn't added: a message holds up to 3 files.");
  });

  it("blocks send while uploading, shows errors with retry, and announces removal", async () => {
    let fail = true;
    const resolvers: Array<() => void> = [];
    const onUpload = vi.fn(
      (_f: File, { onProgress }: { onProgress: (p: number) => void }) =>
        new Promise<{ url: string }>((resolve, reject) => {
          onProgress(0.5);
          resolvers.push(() => (fail ? reject(new Error("Network lost")) : resolve({ url: "https://cdn/x.log" })));
        }),
    );
    const onSend = vi.fn();
    render(<main><Composer onUpload={onUpload} onSend={onSend} /></main>);
    await userEvent.type(screen.getByRole("textbox", { name: "Prompt" }), "Logs");
    fireEvent.drop(screen.getByRole("textbox").closest("form")!, filesDrag([file("server.log", "text/plain")]));
    expect(screen.getByRole("progressbar", { name: "Uploading server.log" })).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    expect(screen.getByText("Waiting for 1 upload to finish.")).toBeInTheDocument();
    await act(async () => resolvers.shift()!());
    expect(screen.getByText("Network lost")).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Retry server.log" }));
    await act(async () => resolvers.shift()!());
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Remove server.log" }));
    await flushAnnounce();
    expect(announcer()).toHaveTextContent("server.log removed");
  });

  it("accepts drops anywhere in a PromptInputDropArea", () => {
    render(
      <PromptInputDropArea data-testid="area">
        <p>Conversation</p>
        <Composer />
      </PromptInputDropArea>,
    );
    const area = screen.getByTestId("area");
    fireEvent.dragEnter(screen.getByText("Conversation"), filesDrag([]));
    expect(area).toHaveAttribute("data-dragging", "true");
    fireEvent.drop(screen.getByText("Conversation"), filesDrag([file("notes.pdf", "application/pdf")]));
    expect(screen.getByRole("list", { name: "Files to send" })).toHaveTextContent("notes.pdf");
  });
});

function beforeAllUrls() {
  let n = 0;
  // Node's own createObjectURL cannot read jsdom Blobs.
  URL.createObjectURL = () => `blob:test/${n++}`;
  URL.revokeObjectURL = () => {};
}

describe("MessageAttachments", () => {
  const img = (i: number) => ({ name: `photo-${i}.jpg`, type: "image/jpeg", url: `https://img/${i}.jpg`, alt: i === 1 ? "Crushed box corner" : undefined });

  it("lays images out by count", () => {
    const layouts = [1, 2, 3, 4, 6].map((n) => {
      const { container, unmount } = render(<MessageImageGrid items={Array.from({ length: n }, (_, i) => img(i + 1))} />);
      const grid = container.querySelector("[data-slot=message-image-grid]")!;
      const result = [grid.getAttribute("data-layout"), grid.querySelectorAll("[data-slot=message-media]").length];
      unmount();
      return result;
    });
    expect(layouts).toEqual([["single", 1], ["pair", 2], ["mosaic", 3], ["square", 4], ["square", 4]]);
    render(<MessageImageGrid items={Array.from({ length: 6 }, (_, i) => img(i + 1))} />);
    expect(screen.getByRole("button", { name: "Open gallery, 3 more" })).toHaveTextContent("+3");
  });

  it("opens a lightbox with arrow navigation and returns focus", async () => {
    render(<main><MessageImageGrid items={[img(1), img(2)]} /></main>);
    const tile = screen.getByRole("button", { name: "Open Crushed box corner, 1 of 2" });
    await userEvent.click(tile);
    expect(await screen.findByRole("dialog", { name: "Crushed box corner" })).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("dialog", { name: "photo-2.jpg" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(tile);
  });

  it("renders file cards, audio and failed items", async () => {
    const onRetry = vi.fn();
    render(
      <main>
        <Message from="agent">
          <MessageAttachments
            onRetry={onRetry}
            items={[
              { name: "return-label.pdf", type: "application/pdf", url: "https://x/label.pdf", size: 48_200 },
              { name: "voice-note.m4a", type: "audio/mp4", url: "https://x/v.m4a", duration: 48 },
              { name: "export.csv", url: "https://x/e.csv", status: "failed", error: "Too large to send" },
            ]}
          />
        </Message>
      </main>,
    );
    expect(screen.getByRole("link", { name: "Download return-label.pdf" })).toHaveAttribute("download", "return-label.pdf");
    expect(screen.getByText("PDF · 48 KB")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play Voice message" })).toBeInTheDocument();
    expect(screen.getByText("0:48")).toBeInTheDocument();
    expect(document.querySelector('[data-slot=message-file][data-kind="sheet"]')).toHaveAttribute("data-status", "failed");
    await userEvent.click(screen.getByRole("button", { name: "Retry sending export.csv" }));
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ name: "export.csv" }), 2);
    expect(fileKind("build.tar", undefined)).toBe("archive");
    expect(await axeViolations(document.body)).toEqual([]);
  });
});
