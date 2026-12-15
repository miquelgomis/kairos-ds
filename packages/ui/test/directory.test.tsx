import * as React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  DirectoryListing,
  DirectoryListingAside,
  DirectoryListingBody,
  DirectoryListingCard,
  DirectoryListingExcerpt,
  DirectoryListingFeatures,
  DirectoryListingHeader,
  DirectoryListingList,
  DirectoryListingLogo,
  DirectoryListingTitle,
  sentenceExcerpt,
  VoteButton,
} from "../src/areas/directory.ts";
import { Avatar, AvatarFallback, hashSeed, monogramOf, monogramTone } from "../src/components/avatar.tsx";
import {
  FilterBar,
  FilterBarEmpty,
  filterElements,
  filterItems,
  parseFilters,
  serializeFilters,
  withFacetCounts,
  type FilterFacet,
} from "../src/components/filter-panel.tsx";
import { axeViolations } from "./axe.ts";

describe("Avatar brand kind (logo tiles)", () => {
  it("frames brands as rounded tiles with a seeded, stable monogram tone", () => {
    render(
      <Avatar kind="brand" size="lg" data-testid="a">
        <AvatarFallback seed="northwind">{monogramOf("Northwind Cloud")}</AvatarFallback>
      </Avatar>,
    );
    const root = screen.getByTestId("a");
    expect(root).toHaveAttribute("data-kind", "brand");
    expect(root).toHaveAttribute("data-shape", "rounded");
    expect(root.className).toContain("rounded-lg");
    expect(screen.getByText("NC").className).toContain(monogramTone("northwind").split(" ")[0]);
    expect(hashSeed("northwind")).toBe(hashSeed("northwind"));
  });

  it("keeps people round by default and makes muted fallbacks grey", () => {
    render(
      <>
        <Avatar data-testid="p"><AvatarFallback>AR</AvatarFallback></Avatar>
        <Avatar kind="brand"><AvatarFallback muted seed="x">X</AvatarFallback></Avatar>
      </>,
    );
    expect(screen.getByTestId("p").className).toContain("rounded-full");
    expect(screen.getByText("X")).toHaveAttribute("data-muted");
  });

  it("builds monograms from words and ignores punctuation", () => {
    expect(monogramOf("fieldkit")).toBe("F");
    expect(monogramOf("Café & Co.")).toBe("CC");
    expect(monogramOf("Northwind Cloud", 1)).toBe("N");
  });
});

describe("VoteButton", () => {
  it("toggles the person's vote, names it from the visible text and describes the count", async () => {
    const onChange = vi.fn();
    render(<VoteButton count={128} itemName="Northwind" onPressedChange={onChange} />);
    // WCAG 2.5.3: the accessible name starts with the visible count.
    const button = screen.getByRole("button", { name: "128, Upvote Northwind" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAccessibleDescription("128 upvotes");
    await userEvent.click(button);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAttribute("data-state", "on");
    expect(button).toHaveAccessibleDescription("129 upvotes");
    await userEvent.click(button);
    expect(button).toHaveAccessibleDescription("128 upvotes");
  });

  it("rolls back an optimistic vote that fails", async () => {
    let reject: (e: Error) => void = () => {};
    const onChange = vi.fn(() => new Promise((_, r) => (reject = r)));
    render(<VoteButton count={5} onPressedChange={onChange} />);
    const button = screen.getByRole("button");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAccessibleDescription("6 upvotes");
    await act(async () => reject(new Error("offline")));
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "false"));
    expect(button).toHaveAccessibleDescription("5 upvotes");
    expect(button).not.toHaveAttribute("aria-busy");
  });

  it("hides counts below the threshold and renders read-only without a control", () => {
    const { rerender } = render(<VoteButton count={2} minVisible={3} />);
    expect(screen.queryByText("2")).toBeNull();
    expect(screen.getByText("Vote")).toBeInTheDocument();
    rerender(<VoteButton count={56} readOnly />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("56 upvotes")).toBeInTheDocument();
  });

  it("follows live counts in controlled mode", () => {
    const { rerender } = render(<VoteButton count={10} pressed={false} />);
    rerender(<VoteButton count={14} pressed={false} />);
    expect(screen.getByRole("button")).toHaveAccessibleDescription("14 upvotes");
  });

  it("is axe-clean in every size", async () => {
    const { container } = render(
      <div>
        <VoteButton count={3} itemName="A" />
        <VoteButton size="compact" count={3} itemName="B" />
        <VoteButton size="inline" count={3} itemName="C" defaultPressed />
        <VoteButton readOnly count={3} />
      </div>,
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("DirectoryListingCard", () => {
  const item = {
    id: "northwind",
    name: "Northwind",
    href: "/tools/northwind",
    tagline: "Project planning for small teams.",
    description: "Plan sprints on a shared board. Track time per task. Invite clients as guests with read-only access to the boards you choose.",
    features: ["Boards", "Time tracking"],
    meta: [{ label: "Lisbon, Portugal" }, { label: "Free plan" }],
    rank: 1,
  };

  it("has one stretched link and shows excerpt and features only in the card layout", () => {
    const { rerender } = render(
      <DirectoryListingList ordered>
        <DirectoryListing item={item} />
      </DirectoryListingList>,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Northwind" })).toHaveAttribute("href", "/tools/northwind");
    expect(screen.getAllByRole("list")[0]!.tagName).toBe("OL");
    expect(screen.getByText("Rank").parentElement).toHaveTextContent("Rank 1");
    expect(screen.queryByText("Boards")).toBeNull();
    rerender(
      <DirectoryListingList layout="card">
        <DirectoryListing item={item} />
      </DirectoryListingList>,
    );
    expect(screen.getByText("Boards")).toBeInTheDocument();
  });

  it("labels sponsored items, drops their rank and marks the link rel=sponsored", () => {
    render(<DirectoryListing item={{ ...item, sponsored: true }} />);
    expect(screen.getByText("Sponsored")).toBeInTheDocument();
    expect(screen.queryByText("Rank")).toBeNull();
    expect(screen.getByRole("link")).toHaveAttribute("rel", "sponsored");
  });

  it("keeps actions outside the link and supports another heading level", async () => {
    const vote = vi.fn();
    render(
      <DirectoryListingCard href="/x">
        <DirectoryListingLogo name="X" />
        <DirectoryListingBody>
          <DirectoryListingHeader>
            <DirectoryListingTitle as="h2">X</DirectoryListingTitle>
          </DirectoryListingHeader>
          <DirectoryListingExcerpt showIn={["row"]} text="One. Two." />
          <DirectoryListingFeatures items={["Hidden in rows"]} />
        </DirectoryListingBody>
        <DirectoryListingAside>
          <VoteButton count={1} onPressedChange={vote} />
        </DirectoryListingAside>
      </DirectoryListingCard>,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("X");
    expect(screen.getByRole("link").contains(screen.getByRole("button"))).toBe(false);
    expect(screen.getByText("One. Two.")).toBeInTheDocument();
    expect(screen.queryByText("Hidden in rows")).toBeNull();
    await userEvent.click(screen.getByRole("button"));
    expect(vote).toHaveBeenCalledWith(true);
  });

  it("shortens excerpts at sentence boundaries", () => {
    expect(sentenceExcerpt("First sentence here. Second one is longer than the limit allows.", 30)).toBe("First sentence here.");
    expect(sentenceExcerpt("A single very long sentence without any stop at all", 20)).toMatch(/^A single very long…$/);
    expect(sentenceExcerpt("Short.", 50)).toBe("Short.");
  });

  it("is axe-clean in all layouts", async () => {
    const { container } = render(
      <div>
        {(["row", "compact", "card", "mini"] as const).map((layout) => (
          <DirectoryListingList key={layout} layout={layout} aria-label={layout}>
            <DirectoryListing item={{ ...item, id: layout, actions: <VoteButton size="compact" count={4} itemName="Northwind" /> }} />
          </DirectoryListingList>
        ))}
      </div>,
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});

const facets: FilterFacet[] = [
  { key: "free", label: "Free plan", type: "toggle", count: 12 },
  { key: "oss", label: "Open source", type: "toggle", count: 0 },
  { key: "team", label: "Team size", type: "chips", options: [{ value: "solo", label: "Solo", count: 4 }, { value: "small", label: "2–10", count: 9 }] },
  { key: "country", label: "Country", type: "select", options: [{ value: "PT", label: "Portugal", count: 3 }, { value: "DE", label: "Germany", count: 7 }] },
];

describe("FilterBar", () => {
  it("toggles chips, shows active filters and resets", async () => {
    const onChange = vi.fn();
    function Harness() {
      const [value, setValue] = React.useState<Record<string, unknown>>({});
      return (
        <FilterBar
          facets={facets}
          value={value as never}
          onValueChange={(v) => {
            onChange(v);
            setValue(v as never);
          }}
          total={48}
          shown={12}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByText("Showing 12 of 48")).toBeInTheDocument();
    const free = screen.getByText("Free plan").closest("button")!;
    expect(free).toHaveAttribute("aria-pressed", "false");
    expect(free.textContent).toBe("Free plan, 12 results");
    await userEvent.click(free);
    expect(onChange).toHaveBeenLastCalledWith({ free: true });
    await userEvent.click(screen.getByText("2–10").closest("button")!);
    expect(onChange).toHaveBeenLastCalledWith({ free: true, team: ["small"] });
    expect(screen.getByRole("button", { name: "Remove filter Team size: 2–10" })).toBeInTheDocument();
    expect(screen.getByText("Open source").closest("button")).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Remove filter Team size: 2–10" }));
    expect(onChange).toHaveBeenLastCalledWith({ free: true, team: [] });
    await userEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(onChange).toHaveBeenLastCalledWith({});
  });

  it("names selects by label and value and is axe-clean", async () => {
    const { container } = render(<FilterBar facets={facets} defaultValue={{ country: "DE" }} total={48} shown={7} sort={{ options: [{ value: "name", label: "Name" }] }} />);
    expect(screen.getAllByRole("combobox", { name: /Country Germany/ }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Remove filter Country: Germany" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("explains an empty result", async () => {
    const reset = vi.fn();
    render(<FilterBarEmpty facets={facets} value={{ free: true, country: "PT" }} onReset={reset} />);
    expect(screen.getByText(/Filtered by Free plan and Portugal/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(reset).toHaveBeenCalled();
  });
});

describe("filter state helpers", () => {
  it("round-trips the URL and keeps unknown params", () => {
    const qs = serializeFilters({ free: true, team: ["solo", "small"], country: "DE" }, facets, "page=2", { sort: "name" });
    expect(qs).toBe("page=2&free=1&team=solo%2Csmall&country=DE&sort=name");
    expect(parseFilters(`?${qs}`, facets)).toEqual({ free: true, team: ["solo", "small"], country: "DE" });
    expect(parseFilters("country=XX&team=nope", facets)).toEqual({});
  });

  it("filters arrays, counts options against other facets and hides server rows", () => {
    const items = [
      { id: 1, free: true, team: "solo", country: "PT" },
      { id: 2, free: false, team: "small", country: "DE" },
      { id: 3, free: true, team: "small", country: "DE" },
    ];
    expect(filterItems(items, { free: true, country: "DE" }, facets).map((i) => i.id)).toEqual([3]);
    const counted = withFacetCounts(items, { country: "DE" }, facets);
    const country = counted.find((f) => f.key === "country");
    expect(country && "options" in country ? country.options.map((o) => o.count) : []).toEqual([1, 2]);
    const team = counted.find((f) => f.key === "team");
    expect(team && "options" in team ? team.options.map((o) => o.count) : []).toEqual([0, 2]);

    document.body.innerHTML = `<ul><li data-filter-item data-country="DE" data-team="small solo"></li><li data-filter-item data-country="PT"></li></ul>`;
    expect(filterElements(document.body, { country: "DE", team: ["solo"] }, facets)).toBe(1);
    expect(document.querySelectorAll("li")[1]).toHaveProperty("hidden", true);
    document.body.innerHTML = "";
  });
});
