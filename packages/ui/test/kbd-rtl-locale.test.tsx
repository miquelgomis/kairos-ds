import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { Combobox } from "../src/index.ts";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
];

describe("Combobox keyboard", () => {
  it("opens from the trigger with ArrowDown and ArrowUp", async () => {
    render(<Combobox aria-label="Fruit" options={fruits} />);
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
    trigger.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("Tab closes the list and moves on; Shift+Tab goes back to the trigger", async () => {
    render(
      <>
        <Combobox aria-label="Fruit" options={fruits} />
        <button type="button">After</button>
      </>,
    );
    const trigger = screen.getByRole("combobox", { name: "Fruit" });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    const search = await screen.findByRole("combobox", { name: "Search…" });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.keyboard("{Tab}");
    await waitFor(() => expect(screen.getByRole("button", { name: "After" })).toHaveFocus());
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Search…" })).toHaveFocus());
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("marks the chosen value with aria-checked, apart from the highlighted option", async () => {
    render(<Combobox aria-label="Fruit" options={fruits} defaultValue="banana" />);
    await userEvent.click(screen.getByRole("combobox", { name: "Fruit" }));
    await screen.findByRole("listbox");
    expect(screen.getByRole("option", { name: "Banana" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("option", { name: "Apple" })).toHaveAttribute("aria-checked", "false");
    // It opens highlighted on the value, not on the first option.
    await waitFor(() => expect(screen.getByRole("option", { name: "Banana" })).toHaveAttribute("aria-selected", "true"));
    expect(screen.getByRole("option", { name: "Apple" })).toHaveAttribute("aria-selected", "false");
  });
});

describe("forced colours", () => {
  it("gives buttons a system border and highlighted/selected rows the system highlight", async () => {
    const { Button, buttonVariants } = await import("../src/index.ts");
    const { menuItem } = await import("../src/lib/surface.ts");
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" }).className).toContain("forced-colors:border-[ButtonText]");
    expect(buttonVariants({ variant: "link" })).toContain("forced-colors:border-0");
    expect(menuItem).toContain("forced-colors:data-highlighted:bg-[Highlight]");
  });
});

describe("DataTablePagination", () => {
  it("marks the end buttons aria-disabled (focusable, so pressing Next onto the last page keeps focus) and localises the sizes", async () => {
    const { DataTablePagination, LocaleProvider } = await import("../src/index.ts");
    render(
      <LocaleProvider locale="ar-EG">
        <DataTablePagination pageIndex={0} pageSize={10} rowCount={20} pageSizeOptions={[10, 20]} onPageChange={() => {}} />
      </LocaleProvider>,
    );
    expect(screen.getByRole("button", { name: "Previous page" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Next page" })).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("option", { name: "١٠" })).toBeInTheDocument();
  });
});

describe("right-to-left", () => {
  it("puts the sidebar on the inline start with logical sides and mirrors its icon", async () => {
    const { SidebarProvider, Sidebar, SidebarTrigger, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarMenuAction } = await import("../src/index.ts");
    const { container } = render(
      <SidebarProvider>
        <Sidebar>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton>Home</SidebarMenuButton>
              <SidebarMenuAction aria-label="More" />
            </SidebarMenuItem>
          </SidebarMenu>
        </Sidebar>
        <SidebarTrigger />
      </SidebarProvider>,
    );
    const html = container.innerHTML;
    expect(html).toContain("start-0");
    expect(html).toContain("border-e");
    expect(html).not.toMatch(/\b(text-left|right-3|right-1\.5)\b/);
    expect(screen.getByRole("button", { name: "Home" }).className).toContain("text-start");
    expect(container.querySelector("[data-slot=sidebar-trigger] svg")?.getAttribute("class")).toContain("rtl:-scale-x-100");
  });
});

describe("LocaleProvider reaches Progress, Price and PricingTable", () => {
  it("formats the Progress percentage in the locale", async () => {
    const { Progress, LocaleProvider } = await import("../src/index.ts");
    render(
      <LocaleProvider locale="ar-EG">
        <Progress value={40} label="Upload" />
      </LocaleProvider>,
    );
    expect(document.body.textContent).toContain("٤٠");
  });

  it("takes the provider's currency when Price has none, and keeps EUR without a provider", async () => {
    const { Price, LocaleProvider } = await import("../src/index.ts");
    const { rerender, container } = render(
      <LocaleProvider locale="en-US">
        <Price amount={12} />
      </LocaleProvider>,
    );
    expect(container.textContent).toContain("$12");
    rerender(<Price amount={12} />);
    expect(container.textContent).toContain("€12");
    rerender(
      <LocaleProvider locale="en-US">
        <Price amount={12} currency="GBP" />
      </LocaleProvider>,
    );
    expect(container.textContent).toContain("£12");
  });
});

describe("singular counts in the English defaults", () => {
  it("says 1 row, 1 guest, 1 character, 1 seat and 1 review", async () => {
    const m = await import("../src/index.ts");
    const core = await import("../src/components/data-table-core.tsx");
    expect(core.defaultDataTableCoreLabels.exported(1)).toBe("Exported 1 row");
    expect(core.defaultDataTableCoreLabels.exported(3)).toBe("Exported 3 rows");
    expect(m.defaultGuestPickerLabels.maxGuests(1)).toContain("maximum of 1 guest,");
    expect(m.defaultFavouritesLabels.maxLength(1)).toBe("1 character maximum");
    expect(m.defaultInviteMembersLabels.seatsAfter("0", "1")).toBe("0 of 1 seat left after this.");
    expect(m.defaultReviewWallLabels.shown("1", 1)).toBe("1 more review shown.");
  });
});

describe("DataTable development hint", () => {
  it("warns once when thousands of rows render without pagination or virtualize", async () => {
    const { vi } = await import("vitest");
    const { DataTable } = await import("../src/index.ts");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const data = Array.from({ length: 1001 }, (_, i) => ({ id: String(i), name: `Row ${i}` }));
    render(<DataTable label="Rows" data={data} columns={[{ id: "name", header: "Name" }]} getRowId={(r) => r.id} pagination={false} />);
    expect(warn.mock.calls.some(([m]) => String(m).includes("1001 rows without pagination"))).toBe(true);
    warn.mockRestore();
  });
});
