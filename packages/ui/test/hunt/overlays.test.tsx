import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { TreeItem, TreeView } from "../../src/components/tree-view.tsx";
import { Fab } from "../../src/components/fab.tsx";
import { ErrorRecoveryRetryWithChanges } from "../../src/components/error-recovery.tsx";
import { PaginationNext } from "../../src/components/pagination.tsx";
import {
  HeroCarousel,
  HeroCarouselNext,
  HeroCarouselSlide,
  HeroCarouselViewport,
} from "../../src/components/hero-carousel.tsx";

describe("hunt: overlays/navigation", () => {
  it("TreeView: * expands every sibling branch", async () => {
    const user = userEvent.setup();
    render(
      <TreeView aria-label="Files">
        <TreeItem value="a" label="A"><TreeItem value="a1" label="A1" /></TreeItem>
        <TreeItem value="b" label="B"><TreeItem value="b1" label="B1" /></TreeItem>
        <TreeItem value="c" label="C"><TreeItem value="c1" label="C1" /></TreeItem>
      </TreeView>,
    );
    await user.tab();
    await user.keyboard("*");
    const items = screen.getAllByRole("treeitem").filter((el) => el.getAttribute("aria-level") === "1");
    expect(items.map((el) => el.getAttribute("aria-expanded"))).toEqual(["true", "true", "true"]);
  });

  it("TreeView: a disabled item cannot be selected with the keyboard", async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    render(
      <TreeView aria-label="Files" onSelectedChange={onSelectedChange}>
        <TreeItem value="a" label="Archived" disabled />
        <TreeItem value="b" label="B" />
      </TreeView>,
    );
    await user.tab();
    await user.keyboard(" ");
    await user.keyboard("{Enter}");
    expect(onSelectedChange).not.toHaveBeenCalled();
  });

  it("Fab asChild keeps its label and icon (the link has a name)", () => {
    render(
      <Fab asChild label="New message" icon={<svg data-testid="icon" />}>
        <a href="/compose" />
      </Fab>,
    );
    expect(screen.getByRole("link", { name: "New message" })).toBeTruthy();
  });


  it("PaginationNext asChild renders the router link (does not crash)", () => {
    const RouterLink = (props: React.ComponentProps<"a">) => <a data-router="" {...props} />;
    render(
      <PaginationNext asChild>
        <RouterLink href="?page=2" />
      </PaginationNext>,
    );
    const link = screen.getByRole("link", { name: "Go to next page" });
    expect(link.getAttribute("href")).toBe("?page=2");
  });

  it("HeroCarouselNext still moves to the next slide when given an onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onIndexChange = vi.fn();
    render(
      <HeroCarousel label="Featured" autoplay={false} onIndexChange={onIndexChange}>
        <HeroCarouselViewport>
          <HeroCarouselSlide>One</HeroCarouselSlide>
          <HeroCarouselSlide>Two</HeroCarouselSlide>
        </HeroCarouselViewport>
        <HeroCarouselNext onClick={onClick} />
      </HeroCarousel>,
    );
    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(onClick).toHaveBeenCalled();
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it("ErrorRecoveryRetryWithChanges still opens its field when given an onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ErrorRecoveryRetryWithChanges onSubmit={() => {}} onClick={onClick} />);
    await user.click(screen.getByRole("button", { name: "Try differently" }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).not.toBeNull();
  });


});
