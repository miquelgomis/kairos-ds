import * as React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { EmojiPicker, EmojiShortcodeAutocomplete, InlineEdit, Rating, loadEmojiData, useEmojiDataState, type EmojiData } from "../src/index.ts";
import { DragHandle } from "../src/components/drag-handle.tsx";
import { SortableTree, TransferList, type SortableTreeNode } from "../src/dnd.ts";
import { AvatarUpload } from "../src/areas/dnd-files.ts";

async function flush(ms = 80) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

let data: EmojiData;
beforeAll(async () => {
  data = await loadEmojiData();
});

afterEach(() => vi.restoreAllMocks());

// ── M15 ──────────────────────────────────────────────────────────────────
describe("M15 emoji data that fails to load", () => {
  it("EmojiPicker shows an alert with a retry instead of loading forever", async () => {
    let fail = true;
    const loader = vi.fn(async () => {
      if (fail) throw new Error("cdn down");
      return data;
    });
    const { container } = render(<EmojiPicker data={loader} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Emoji couldn’t load.");
    expect(container.querySelector("[data-slot=emoji-picker]")).toHaveAttribute("data-state", "error");
    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(container.querySelector("[data-slot=emoji-picker]")).toHaveAttribute("data-state", "browsing"));
    expect(loader).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("grid", { name: "Emoji" })).toBeInTheDocument();
  });

  it("a loader that throws synchronously or resolves to garbage also ends in error", async () => {
    function Probe({ source }: { source: () => Promise<EmojiData> }) {
      return <span data-testid="status">{useEmojiDataState(source).status}</span>;
    }
    const throws = () => {
      throw new Error("sync");
    };
    const { unmount } = render(<Probe source={throws as unknown as () => Promise<EmojiData>} />);
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("error"));
    unmount();
    render(<Probe source={async () => null as unknown as EmojiData} />);
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("error"));
  });

  it("EmojiShortcodeAutocomplete retries a failed loader on the next focus", async () => {
    let fail = true;
    const loader = vi.fn(async () => {
      if (fail) throw new Error("cdn down");
      return data;
    });
    render(
      <EmojiShortcodeAutocomplete data={loader}>
        <textarea aria-label="Comment" />
      </EmojiShortcodeAutocomplete>,
    );
    const field = screen.getByRole("textbox", { name: "Comment" });
    act(() => field.focus());
    await flush();
    expect(loader).toHaveBeenCalledTimes(1);
    act(() => field.blur());
    fail = false;
    act(() => field.focus());
    await flush();
    expect(loader).toHaveBeenCalledTimes(2);
    await userEvent.type(field, ":fir");
    expect(await screen.findByRole("listbox", { name: "Emoji suggestions" })).toBeInTheDocument();
  });
});

// ── M18 ──────────────────────────────────────────────────────────────────
describe("M18 Escape dismisses the list for this shortcode", () => {
  it("typing on in the same shortcode keeps it closed; a new one opens", async () => {
    const user = userEvent.setup();
    render(
      <EmojiShortcodeAutocomplete data={data}>
        <textarea aria-label="Comment" />
      </EmojiShortcodeAutocomplete>,
    );
    const field = screen.getByRole("textbox", { name: "Comment" });
    await user.type(field, ":hea");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    await user.type(field, "r");
    expect(screen.queryByRole("listbox")).toBeNull();
    await user.keyboard("{Tab}");
    expect(field).toHaveValue(":hear");
    act(() => field.focus());
    await user.type(field, " :fir");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });
});

// ── M16 ──────────────────────────────────────────────────────────────────
describe("M16 SortableTree keyboard respects maxDepth", () => {
  it("never moves a subtree deeper than maxDepth", async () => {
    const onChange = vi.fn();
    const tree: SortableTreeNode[] = [
      { id: "a", label: "A", children: [{ id: "b", label: "B" }] },
      { id: "c", label: "C", children: [{ id: "d", label: "D" }] },
    ];
    render(<SortableTree items={tree} onChange={onChange} maxDepth={1} />);
    screen.getByRole("button", { name: "Move C" }).focus();
    await userEvent.keyboard(" {ArrowUp} ");
    expect(onChange).toHaveBeenCalled();
    const next = onChange.mock.lastCall![0] as SortableTreeNode[];
    const depthOf = (nodes: SortableTreeNode[], d = 0): number =>
      Math.max(d, ...nodes.map((n) => (n.children ? depthOf(n.children, d + 1) : d)));
    expect(depthOf(next)).toBeLessThanOrEqual(1);
    // It skips past the forbidden spot under A to the top.
    expect(next.map((n) => n.id)).toEqual(["c", "a"]);
    expect(next[0]!.children!.map((n) => n.id)).toEqual(["d"]);
  });
});

// ── M17 ──────────────────────────────────────────────────────────────────
describe("M17 TransferList Enter keeps focus", () => {
  function Picker() {
    const all = ["Alpha", "Beta", "Gamma"].map((label) => ({ id: label.toLowerCase(), label }));
    const [source, setSource] = React.useState(all);
    const [target, setTarget] = React.useState<typeof all>([]);
    return <TransferList source={source} target={target} onChange={(s, t) => (setSource(s), setTarget(t))} sourceTitle="Columns" targetTitle="Export" />;
  }

  it("focuses the next item in the source pane, then follows the last one to the target", async () => {
    render(<Picker />);
    const [sourceList, targetList] = screen.getAllByRole("listbox");
    within(sourceList!).getByRole("option", { name: "Alpha" }).focus();
    await userEvent.keyboard(" {Enter}");
    await flush(40);
    expect(within(targetList!).getByRole("option", { name: "Alpha" })).toBeInTheDocument();
    expect(document.activeElement).toBe(within(sourceList!).getByRole("option", { name: "Beta" }));
    await userEvent.keyboard("{End}{Enter}");
    await flush(40);
    expect(document.activeElement).toBe(within(sourceList!).getByRole("option", { name: "Beta" }));
    await userEvent.keyboard("{Enter}");
    await flush(40);
    expect(within(sourceList!).queryAllByRole("option")).toHaveLength(0);
    expect(document.activeElement).toBe(within(targetList!).getByRole("option", { name: "Beta" }));
  });
});

// ── M19 ──────────────────────────────────────────────────────────────────
describe("M19 AvatarUpload with an image that does not decode", () => {
  it("closes the editor, shows an alert and reports the rejection", async () => {
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => "blob:broken");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const onFilesRejected = vi.fn();
    const { container } = render(<AvatarUpload onChange={() => {}} onFilesRejected={onFilesRejected} />);
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
    await userEvent.upload(input, new File([new Uint8Array(100)], "broken.png", { type: "image/png" }));
    const img = container.querySelector<HTMLImageElement>("[data-slot=avatar-upload-crop] img")!;
    fireEvent.error(img);
    expect(screen.queryByRole("group", { name: "Picture framing" })).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("broken.png can't be opened as an image. Try another file.");
    expect(onFilesRejected).toHaveBeenCalledWith([expect.objectContaining({ reason: "type", message: expect.stringContaining("broken.png") })]);
  });
});

// ── M20 ──────────────────────────────────────────────────────────────────
describe("M20 read-only Rating keeps its value in the name", () => {
  it("composes aria-label with the value", () => {
    render(<Rating value={4.5} step={0.5} readOnly aria-label="Rate your stay" />);
    expect(screen.getByRole("img", { name: "Rate your stay: 4.5 out of 5 stars" })).toBeInTheDocument();
  });
  it("appends the value to aria-labelledby", () => {
    render(
      <>
        <span id="stay">Your stay</span>
        <Rating value={3} disabled aria-labelledby="stay" />
      </>,
    );
    expect(screen.getByRole("img", { name: "Your stay 3 out of 5 stars" })).toBeInTheDocument();
  });
});

// ── M21 ──────────────────────────────────────────────────────────────────
describe("M21 InlineEdit ignores Enter and Escape during IME composition", () => {
  it("does not save or close while composing", async () => {
    const onSave = vi.fn();
    render(<InlineEdit value="Tokyo" onSave={onSave} label="City" />);
    await userEvent.click(screen.getByRole("button"));
    const field = screen.getByRole("textbox", { name: "City" });
    fireEvent.change(field, { target: { value: "東京" } });
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    fireEvent.keyDown(field, { key: "Enter", keyCode: 229 });
    fireEvent.keyDown(field, { key: "Escape", isComposing: true });
    expect(screen.getByRole("textbox", { name: "City" })).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onSave).toHaveBeenCalledWith("東京");
  });
});

// ── M22 ──────────────────────────────────────────────────────────────────
describe("M22 DragHandle asChild on a non-interactive element", () => {
  it("becomes a focusable button activated by Enter and Space", async () => {
    const onClick = vi.fn();
    render(
      <DragHandle label="Reorder X" asChild onClick={onClick}>
        <div>card</div>
      </DragHandle>,
    );
    const handle = screen.getByRole("button", { name: "Reorder X" });
    expect(handle.tagName).toBe("DIV");
    expect(handle).toHaveAttribute("tabindex", "0");
    await userEvent.tab();
    expect(document.activeElement).toBe(handle);
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("leaves interactive children alone", () => {
    render(
      <DragHandle label="Reorder Y" asChild>
        <a href="/y">y</a>
      </DragHandle>,
    );
    const link = screen.getByRole("link", { name: "Reorder Y" });
    expect(link).not.toHaveAttribute("role");
    expect(link).not.toHaveAttribute("tabindex");
  });
});
