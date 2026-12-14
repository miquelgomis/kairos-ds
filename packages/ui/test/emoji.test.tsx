import * as React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Emoji,
  EmojiPicker,
  EmojiPickerPopover,
  EmojiReactions,
  EmojiShortcodeAutocomplete,
  Rating,
  defaultEmojiReactionsLabels,
  emojiWithSkin,
  findEmoji,
  fromEmojiMart,
  fromEmojibase,
  indexEmojiData,
  loadEmojiData,
  rankEmojiUse,
  readEmojiPreferences,
  searchEmoji,
  type EmojiData,
  type Reaction,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

let data: EmojiData;

beforeEach(async () => {
  localStorage.clear();
  data ??= await loadEmojiData();
});

const search = () => screen.getByRole("combobox", { name: "Search emoji" });
const activeCell = () => {
  const id = search().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id) : null;
};

describe("emoji data and search", () => {
  it("ships the Unicode set with CLDR names, categories and skin tones", () => {
    const index = indexEmojiData(data);
    expect(index.all.length).toBeGreaterThan(1800);
    expect(data.categories.map((c) => c.id)).toEqual(["smileys", "people", "animals", "food", "travel", "activities", "objects", "symbols", "flags"]);
    const thumbs = findEmoji(index, ":+1:")!;
    expect(thumbs.name).toBe("thumbs up");
    expect(thumbs.shortcodes).toContain("thumbs_up");
    expect(emojiWithSkin(thumbs, 3)).toBe("👍🏽");
    expect(emojiWithSkin(findEmoji(index, "technologist")!, 5)).toBe("🧑🏿‍💻");
    expect(findEmoji(index, "👍🏾")?.id).toBe("thumbs_up");
  });

  it("matches names, aliases, keywords and pasted glyphs", () => {
    const all = indexEmojiData(data).all;
    expect(searchEmoji(all, "thumbs")[0]?.native).toBe("👍");
    expect(searchEmoji(all, "+1")[0]?.native).toBe("👍");
    expect(searchEmoji(all, "heart")[0]?.native).toBe("❤️");
    expect(searchEmoji(all, "fire")[0]?.native).toBe("🔥");
    expect(searchEmoji(all, ":tada")[0]?.native).toBe("🎉");
    expect(searchEmoji(all, "🔥")[0]?.native).toBe("🔥");
    expect(searchEmoji(all, "zzqx")).toEqual([]);
    // the version cap hides glyphs older systems cannot draw
    expect(searchEmoji(all, "face", { maxVersion: 1 }).every((e) => (e.version ?? 0) <= 1)).toBe(true);
  });

  it("converts emoji-mart and emojibase data", () => {
    const mart = fromEmojiMart({
      categories: [{ id: "people", emojis: ["wave"] }],
      emojis: { wave: { id: "wave", name: "Waving Hand", keywords: ["hello"], skins: [{ native: "👋" }, { native: "👋🏻" }, { native: "👋🏼" }, { native: "👋🏽" }, { native: "👋🏾" }, { native: "👋🏿" }] } },
    });
    expect(mart.categories[0]?.id).toBe("smileys");
    expect(mart.categories[0]?.emojis[0]?.skins?.[2]).toBe("👋🏽");
    const base = fromEmojibase([{ label: "cara sonriente", unicode: "😀", hexcode: "1F600", group: 0, order: 1, tags: ["cara"] }], {
      shortcodes: { "1F600": ["grinning"] },
    });
    expect(base.categories[0]?.emojis[0]).toMatchObject({ id: "grinning", name: "cara sonriente", category: "smileys" });
  });
});

describe("Emoji", () => {
  it("is an image with a label, or hidden when decorative", () => {
    render(
      <p>
        Shipped <Emoji emoji="🚀" label="rocket" /> <Emoji emoji="🎉" data-testid="deco" />
      </p>,
    );
    expect(screen.getByRole("img", { name: "rocket" })).toHaveTextContent("🚀");
    expect(screen.getByTestId("deco")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws from an image set template and falls back to the glyph", () => {
    const { container } = render(<Emoji emoji="👍🏽" label="thumbs up" imageUrl="/emoji/{code}.svg" variant="tile" size="lg" />);
    const img = container.querySelector("img")!;
    expect(img).toHaveAttribute("src", "/emoji/1f44d-1f3fd.svg");
    fireEvent.error(img);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("img", { name: "thumbs up" })).toHaveTextContent("👍🏽");
  });
});

describe("EmojiPicker", () => {
  it("searches and picks the best match with Enter", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<EmojiPicker data={data} onSelect={onSelect} />);
    await user.type(search(), "fire");
    expect(activeCell()).toHaveAttribute("aria-label", "Fire");
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ native: "🔥", shortcode: ":fire:", name: "Fire" }), expect.anything());
    expect(readEmojiPreferences().recent[0]).toBe("fire");
  });

  it("walks the grid with arrows, Home and End", async () => {
    const user = userEvent.setup();
    render(<EmojiPicker data={data} frequent={false} />);
    search().focus();
    await user.keyboard("{ArrowDown}");
    expect(activeCell()).toHaveAttribute("aria-label", "Grinning face");
    await user.keyboard("{ArrowRight}");
    expect(activeCell()).toHaveAttribute("aria-label", "Grinning face with big eyes");
    await user.keyboard("{End}");
    expect(activeCell()).toHaveAttribute("aria-colindex", "8");
    await user.keyboard("{Home}{ArrowDown}");
    expect(activeCell()).toHaveAttribute("aria-colindex", "1");
    expect(activeCell()?.closest("[role=row]")).toHaveAttribute("aria-rowindex", "2");
    await user.keyboard("{Control>}{End}{/Control}");
    expect(activeCell()?.closest("[role=gridcell]")).toBeInTheDocument();
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe(activeCell()?.closest("[role=row]")?.getAttribute("aria-rowindex"));
  });

  it("shows an empty state and clears the search with Escape", async () => {
    const user = userEvent.setup();
    render(<EmojiPicker data={data} />);
    await user.type(search(), "zzqx");
    expect(screen.getByText("No emoji for “zzqx”")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(search()).toHaveValue("");
  });

  it("persists the skin tone and applies it", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<EmojiPicker data={data} onSelect={onSelect} />);
    await user.click(screen.getByRole("button", { name: "Skin tone: Default" }));
    await user.click(screen.getByRole("radio", { name: "Medium" }));
    expect(readEmojiPreferences().skinTone).toBe(3);
    expect(screen.getByRole("button", { name: "Skin tone: Medium" })).toBeInTheDocument();
    await user.type(search(), "thumbs up{Enter}");
    expect(onSelect.mock.calls[0]?.[0]).toMatchObject({ native: "👍🏽", skinTone: 3 });
  });

  it("offers custom image emoji as a category and in search", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<EmojiPicker data={data} custom={[{ id: "acme", name: "Acme logo", src: "/acme.png", keywords: ["company"] }]} onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: "Custom" })).toBeInTheDocument();
    await user.type(search(), "company{Enter}");
    expect(onSelect.mock.calls[0]?.[0]).toMatchObject({ id: "acme", src: "/acme.png", custom: true, shortcode: ":acme:" });
  });

  it("ranks frequently used first", () => {
    expect(rankEmojiUse({ recent: ["a", "b"], counts: { a: 1, b: 5 }, skinTone: 0 }, "frequent")).toEqual(["b", "a"]);
  });

  it("loads the built-in data lazily and is axe-clean", async () => {
    const { container } = render(<EmojiPicker />);
    expect(container.querySelector("[data-slot=emoji-picker]")).toHaveAttribute("data-state", "loading");
    await waitFor(() => expect(container.querySelector("[data-slot=emoji-picker]")).toHaveAttribute("data-state", "browsing"));
    expect(screen.getAllByRole("gridcell").length).toBeGreaterThan(8);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("opens in a popover and closes after a pick", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <EmojiPickerPopover data={data} onSelect={onSelect}>
        <button type="button">Add emoji</button>
      </EmojiPickerPopover>,
    );
    await user.click(screen.getByRole("button", { name: "Add emoji" }));
    await waitFor(() => expect(search()).toHaveFocus());
    await user.keyboard("tada{Enter}");
    expect(onSelect.mock.calls[0]?.[0].native).toBe("🎉");
    await waitFor(() => expect(screen.queryByRole("combobox")).toBeNull());
  });

  it("renders on the server without touching storage", () => {
    expect(() => renderToString(<EmojiPicker />)).not.toThrow();
    expect(renderToString(<EmojiReactions defaultReactions={[{ emoji: "👍", count: 2 }]} />)).toContain("emoji-reactions-pill");
  });
});

describe("EmojiReactions", () => {
  const start: Reaction[] = [
    { emoji: "👍", count: 4, reacted: true, users: ["You", "Ana", "Leo", "Marta"], label: "thumbs up" },
    { emoji: "🎉", count: 1, users: ["Joan"], label: "party popper" },
  ];

  it("toggles your reaction with counts and aria-pressed", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<EmojiReactions defaultReactions={start} onReactionsChange={onChange} />);
    const party = screen.getByRole("button", { name: "party popper: 1 reaction" });
    expect(party).toHaveAttribute("aria-pressed", "false");
    await user.click(party);
    expect(screen.getByRole("button", { name: "party popper: 2 reactions, including you" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: /thumbs up/ }));
    expect(screen.getByRole("button", { name: "thumbs up: 3 reactions" })).toHaveAttribute("aria-pressed", "false");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("removes a reaction that drops to zero", async () => {
    const user = userEvent.setup();
    render(<EmojiReactions defaultReactions={[{ emoji: "👀", count: 1, reacted: true, label: "eyes" }]} />);
    await user.click(screen.getByRole("button", { name: /eyes/ }));
    expect(screen.queryByRole("button", { name: /eyes/ })).toBeNull();
  });

  it("rolls back when saving fails", async () => {
    const user = userEvent.setup();
    let reject!: () => void;
    render(<EmojiReactions defaultReactions={start} onToggle={() => new Promise((_, r) => (reject = () => r(new Error("x"))))} />);
    await user.click(screen.getByRole("button", { name: /party popper/ }));
    expect(screen.getByRole("button", { name: /party popper: 2/ })).toBeInTheDocument();
    await act(async () => reject());
    expect(screen.getByRole("button", { name: "party popper: 1 reaction" })).toBeInTheDocument();
  });

  it("names who reacted with plurals", () => {
    const text = (n: string[], others: number) => defaultEmojiReactionsLabels.reactedBy(n, others, start[0]!, "en");
    expect(text(["Ana", "Leo"], 3)).toBe("Ana, Leo, and 3 others reacted with thumbs up");
    expect(text(["Ana"], 1)).toBe("Ana and 1 other reacted with thumbs up");
  });

  it("folds extra reactions into +n and opens the picker", async () => {
    const user = userEvent.setup();
    const many: Reaction[] = ["😀", "😂", "🔥", "🚀", "👀"].map((emoji) => ({ emoji, count: 1 }));
    render(<EmojiReactions defaultReactions={many} max={3} pickerProps={{ data }} />);
    await user.click(screen.getByRole("button", { name: "Show 2 more reactions" }));
    expect(await screen.findByRole("button", { name: "👀: 1 reaction" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Add reaction" }));
    await waitFor(() => expect(search()).toHaveFocus());
    await user.keyboard("heart{Enter}");
    // the new reaction joins the end of the list, here inside the overflow
    expect(await screen.findByRole("button", { name: "Show 3 more reactions" })).toBeInTheDocument();
  });

  it("is axe-clean", async () => {
    const { container } = render(<EmojiReactions defaultReactions={start} />);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("EmojiShortcodeAutocomplete", () => {
  function Composer({ onValue }: { onValue?: (v: string) => void }) {
    const [value, setValue] = React.useState("");
    return (
      <EmojiShortcodeAutocomplete data={data}>
        <textarea
          aria-label="Comment"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            onValue?.(e.target.value);
          }}
        />
      </EmojiShortcodeAutocomplete>
    );
  }

  it("suggests at ':fi' and inserts into a controlled textarea", async () => {
    const onValue = vi.fn();
    const user = userEvent.setup();
    render(<Composer onValue={onValue} />);
    const field = screen.getByRole("textbox", { name: "Comment" });
    await user.type(field, "Ship it :fir");
    const list = await screen.findByRole("listbox", { name: "Emoji suggestions" });
    expect(field).toHaveAttribute("aria-controls", list.id);
    expect(field.getAttribute("aria-activedescendant")).toBe(screen.getAllByRole("option")[0]!.id);
    expect(screen.getAllByRole("option")[0]).toHaveTextContent("Fire");
    await user.keyboard("{Enter}");
    expect(field).toHaveValue("Ship it 🔥");
    expect(onValue).toHaveBeenLastCalledWith("Ship it 🔥");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("replaces a complete :shortcode: and ignores times", async () => {
    const user = userEvent.setup();
    render(<Composer />);
    const field = screen.getByRole("textbox", { name: "Comment" });
    await user.click(field);
    await user.type(field, "at 10:30 :tada:");
    expect(field).toHaveValue("at 10:30 🎉");
  });

  it("dismisses with Escape and moves with arrows", async () => {
    const user = userEvent.setup();
    render(<Composer />);
    const field = screen.getByRole("textbox", { name: "Comment" });
    await user.type(field, ":smi");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field).toHaveValue(":smi");
  });
});

describe("Rating variant emoji", () => {
  it("is a slider over faces with labels", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<Rating variant="emoji" max={3} aria-label="Was this article helpful?" onValueChange={onChange} showLabel name="helpful" />);
    const slider = screen.getByRole("slider", { name: "Was this article helpful?" });
    expect(slider).toHaveAttribute("aria-valuetext", "No rating");
    expect(container.querySelectorAll("[data-slot=rating-item]")).toHaveLength(3);
    slider.focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(slider).toHaveAttribute("aria-valuetext", "3 out of 3, Very helpful");
    expect(container.querySelector("input[name=helpful]")).toHaveValue("3");
    expect(container.querySelectorAll("[data-state=on]")).toHaveLength(1);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("reads as one image when read-only", () => {
    render(<Rating variant="emoji" value={4} readOnly />);
    expect(screen.getByRole("img", { name: "4 out of 5, Happy" })).toBeInTheDocument();
  });
});
