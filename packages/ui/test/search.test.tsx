import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createLocalSuggestions,
  filterSuggestions,
  groupSuggestions,
  SearchAutocomplete,
  type SearchSuggestion,
} from "../src/areas/search.ts";
import { axeViolations } from "./axe.ts";

const items: SearchSuggestion[] = [
  { id: "1", label: "Notebook app", kind: "product", href: "/p/notebook", description: "Notes for teams" },
  { id: "2", label: "Note taking guide", kind: "doc", href: "/docs/notes", meta: "5 min" },
  { id: "3", label: "Kanban notes", kind: "product", href: "/p/kanban" },
  { id: "4", label: "Nora Lind", kind: "person", href: "/people/nora", keywords: ["Norge"] },
];
const groups = [
  { kind: "doc", label: "Docs" },
  { kind: "product", label: "Products" },
];

beforeEach(() => window.localStorage.clear());

describe("SearchAutocomplete", () => {
  it("server-renders a plain GET search form with no combobox claims", () => {
    const html = renderToString(<SearchAutocomplete action="/find" getSuggestions={() => items} />);
    expect(html).toContain('role="search"');
    expect(html).toContain('action="/find"');
    expect(html).toContain('method="get"');
    expect(html).toContain('name="q"');
    expect(html).not.toContain("combobox");
  });

  it("groups async suggestions by kind, marks matches and navigates on Enter", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<SearchAutocomplete debounce={0} groups={groups} getSuggestions={(q) => filterSuggestions(items, q)} onNavigate={onNavigate} />);
    const input = screen.getByRole("combobox", { name: "Search" });
    expect(input).toHaveAttribute("aria-expanded", "false");
    await user.type(input, "no");
    const list = await screen.findByRole("listbox");
    await waitFor(() => expect(input).toHaveAttribute("aria-expanded", "true"));
    const groupEls = within(list).getAllByRole("group");
    expect(groupEls[0]).toHaveAccessibleName("Docs");
    expect(groupEls[1]).toHaveAccessibleName("Products");
    expect(list.querySelectorAll("mark").length).toBeGreaterThan(0);
    expect(within(list).getByRole("option", { name: /See all results for/ })).toBeInTheDocument();
    await user.keyboard("{ArrowDown}");
    const first = within(list).getAllByRole("option")[0]!;
    expect(input).toHaveAttribute("aria-activedescendant", first.id);
    expect(first).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{End}");
    expect(within(list).getAllByRole("option").at(-1)).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Home}{Enter}");
    expect(onNavigate).toHaveBeenCalledWith("/docs/notes");
  });

  it("aborts stale requests and shows the error state with a retry", async () => {
    const user = userEvent.setup();
    const signals: AbortSignal[] = [];
    let fail = true;
    const source = vi.fn(async (_q: string, signal: AbortSignal) => {
      signals.push(signal);
      if (fail) throw new Error("down");
      return items.slice(0, 1);
    });
    render(<SearchAutocomplete debounce={0} getSuggestions={source} />);
    const input = screen.getByRole("combobox");
    await user.type(input, "no");
    expect(signals[0]?.aborted).toBe(true);
    expect(await screen.findByText(/Suggestions are not available/)).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole("option", { name: "Try again" }));
    expect(await screen.findByRole("option", { name: /Notebook app/ })).toBeInTheDocument();
  });

  it("says when nothing matches and still offers the full search", async () => {
    const user = userEvent.setup();
    render(<SearchAutocomplete debounce={0} getSuggestions={() => []} />);
    await user.type(screen.getByRole("combobox"), "zzz");
    expect(await screen.findByText("No quick matches for “zzz”.")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /See all results for/ })).toBeInTheDocument();
  });

  it("remembers searches, lists them on focus and clears them", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<SearchAutocomplete debounce={0} getSuggestions={() => []} onSearch={onSearch} />);
    const input = screen.getByRole("combobox");
    await user.type(input, "invoices{Enter}");
    expect(onSearch).toHaveBeenCalledWith("invoices");
    expect(JSON.parse(window.localStorage.getItem("kairos:recent-searches")!)).toEqual(["invoices"]);
    await user.clear(input);
    const recent = await screen.findByRole("listbox", { name: "Recent searches" });
    expect(within(recent).getByRole("option", { name: "invoices" })).toBeInTheDocument();
    await user.click(within(recent).getByRole("option", { name: "invoices" }));
    expect(onSearch).toHaveBeenCalledTimes(2);
    await user.clear(input);
    await user.click(await screen.findByRole("option", { name: "Clear recent searches" }));
    expect(window.localStorage.getItem("kairos:recent-searches")).toBeNull();
  });

  it("Escape closes the list, then clears the text", async () => {
    const user = userEvent.setup();
    render(<SearchAutocomplete debounce={0} getSuggestions={(q) => filterSuggestions(items, q)} />);
    const input = screen.getByRole("combobox");
    await user.type(input, "no");
    await waitFor(() => expect(input).toHaveAttribute("aria-expanded", "true"));
    await user.keyboard("{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{Escape}");
    expect(input).toHaveValue("");
  });

  it("an empty submit does not leave the page", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<SearchAutocomplete onSearch={onSearch} />);
    await user.type(screen.getByRole("combobox"), "{Enter}");
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("has no axe violations open or closed", async () => {
    const user = userEvent.setup();
    const { container } = render(<SearchAutocomplete debounce={0} groups={groups} getSuggestions={(q) => filterSuggestions(items, q)} />);
    expect(await axeViolations(container)).toEqual([]);
    await user.type(screen.getByRole("combobox"), "no");
    await screen.findByRole("option", { name: /Notebook app/ });
    await user.keyboard("{ArrowDown}");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("search helpers", () => {
  it("ranks prefix over word start over contains, ignoring accents, and matches keywords", () => {
    const ranked = filterSuggestions(
      [
        { id: "a", label: "Piano notes" },
        { id: "b", label: "Annotate" },
        { id: "c", label: "Nótes" },
        { id: "d", label: "Norge alias", keywords: [] },
      ],
      "not",
    );
    expect(ranked.map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(filterSuggestions(items, "norge").map((r) => r.id)).toEqual(["4"]);
  });

  it("groups by the given order and respects limits", () => {
    const out = groupSuggestions(items, [{ kind: "product", label: "Products", limit: 1 }], 2);
    expect(out.map((g) => [g.kind, g.items.length])).toEqual([["product", 1], ["doc", 1]]);
  });

  it("loads a local index once", async () => {
    const load = vi.fn(async () => items);
    const source = createLocalSuggestions(load);
    await act(async () => {
      await source("no", new AbortController().signal);
      await source("kan", new AbortController().signal);
    });
    expect(load).toHaveBeenCalledTimes(1);
  });
});
