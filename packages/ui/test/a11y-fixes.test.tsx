import * as React from "react";
import { renderToString } from "react-dom/server";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "./axe.ts";
import { BookingCalendarTimeline } from "../src/components/booking-calendar-timeline.tsx";
import { Calendar } from "../src/components/calendar.tsx";
import { CartSheet, CartSheetTrigger } from "../src/components/cart-sheet.tsx";
import { DataTable } from "../src/components/data-table.tsx";
import type { DataTableColumn } from "../src/components/data-table-core.tsx";
import { DiffView } from "../src/components/diff-view.tsx";
import { MonthPicker } from "../src/components/month-picker.tsx";
import { Rating } from "../src/components/rating.tsx";
import { RatingBadge } from "../src/components/rating-badge.tsx";
import { RelativeTime } from "../src/components/relative-time.tsx";
import { Table, TableBody, TableCaption, TableCell, TableRow } from "../src/components/table.tsx";
import { UserMenu } from "../src/components/user-menu.tsx";
import { WishlistButton } from "../src/components/wishlist-button.tsx";

/* ---------------------------------------------------------------- */
/* Hydration-safe relative time                                      */
/* ---------------------------------------------------------------- */

describe("relative time without hydration mismatches", () => {
  const HOUR = 3_600_000;

  it("RelativeTime prints the deterministic UTC date on the server and relative text after mount", () => {
    const date = new Date(Date.UTC(2026, 11, 14, 10, 0));
    const html = renderToString(<RelativeTime date={date} />);
    expect(html).toContain("Dec 14, 2026");
    expect(html).toContain("10:00");
    expect(html).not.toMatch(/ago|in \d/);
    vi.useFakeTimers({ now: date.valueOf() + 3 * HOUR });
    try {
      render(<RelativeTime date={date} live={false} />);
      expect(screen.getByText("3 hours ago")).toHaveAttribute("dateTime", date.toISOString());
    } finally {
      vi.useRealTimers();
    }
  });

  it("RelativeTime takes a pinned now, the same on server and client", () => {
    const date = Date.UTC(2026, 0, 1);
    const html = renderToString(<RelativeTime date={date} now={date - 2 * 86_400_000} />);
    expect(html).toContain("in 2 days");
    render(<RelativeTime date={date} now={date - 2 * 86_400_000} />);
    expect(screen.getByText("in 2 days")).toBeInTheDocument();
  });

  type Row = { name: string; seen: Date };
  const columns: DataTableColumn<Row>[] = [
    { id: "name", header: "Name", accessor: (r) => r.name, primary: true },
    { id: "seen", header: "Last seen", accessor: (r) => r.seen, type: "date", format: "relative" },
  ];

  it("DataTable relative columns prerender an absolute date, then switch to relative text", () => {
    const seen = new Date(Date.now() - 5 * HOUR);
    const data = [{ name: "Ines", seen }];
    const html = renderToString(<DataTable label="Users" columns={columns} data={data} toolbar={false} />);
    expect(html).not.toContain("hours ago");
    render(<DataTable label="Users" columns={columns} data={data} toolbar={false} />);
    expect(screen.getAllByText("5 hours ago").length).toBeGreaterThan(0);
  });

  it("DataTable takes a pinned now for relative columns", () => {
    const now = Date.UTC(2026, 5, 1, 12);
    const data = [{ name: "Ines", seen: new Date(now - 2 * HOUR) }];
    const html = renderToString(<DataTable label="Users" columns={columns} data={data} toolbar={false} now={now} />);
    expect(html).toContain("2 hours ago");
  });
});

/* ---------------------------------------------------------------- */
/* Rating as phrasing content                                        */
/* ---------------------------------------------------------------- */

describe("read-only Rating inside text", () => {
  it("renders spans only, so it is valid inside a paragraph", () => {
    const { container } = render(
      <p>
        Rated <Rating readOnly value={4.5} step={0.5} /> by guests, and <RatingBadge rating={4.8} count={120} size="inline" />.
      </p>,
    );
    const p = container.querySelector("p")!;
    expect(p.querySelectorAll("div, p, ul, ol, section")).toHaveLength(0);
    expect(container.querySelector("[data-slot=rating]")?.tagName).toBe("SPAN");
    expect(screen.getByRole("img", { name: "4.5 out of 5 stars" }).tagName).toBe("SPAN");
  });

  it("keeps the interactive rating a div-based slider", () => {
    render(<Rating aria-label="Your rating" defaultValue={3} />);
    expect(screen.getByRole("slider").tagName).toBe("DIV");
  });
});

/* ---------------------------------------------------------------- */
/* Keyboard-reachable scroll regions                                 */
/* ---------------------------------------------------------------- */

describe("scroll containers become focusable regions only while they overflow", () => {
  const restore: (() => void)[] = [];
  afterEach(() => {
    restore.splice(0).forEach((fn) => fn());
  });
  /** Pretend elements matching `selector` are 900px of content in a 300px box. */
  function fakeOverflow(selector: string) {
    for (const [prop, value] of [["scrollWidth", 900], ["clientWidth", 300]] as const) {
      // jsdom defines these on Element.prototype; shadow them on HTMLElement and delete the shadow after.
      const original = Object.getOwnPropertyDescriptor(Element.prototype, prop)!;
      Object.defineProperty(HTMLElement.prototype, prop, {
        configurable: true,
        get(this: HTMLElement) {
          return this.matches(selector) ? value : original.get!.call(this);
        },
      });
      restore.push(() => delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop]);
    }
  }

  const table = (props: React.ComponentProps<typeof Table> = {}) => (
    <Table {...props}>
      <TableCaption>Invoices this month</TableCaption>
      <TableBody>
        <TableRow>
          <TableCell>INV-1</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );

  it("leaves a table that fits as a plain box", () => {
    const { container } = render(table());
    const box = container.querySelector("[data-slot=table-container]")!;
    expect(box).not.toHaveAttribute("tabindex");
    expect(box).not.toHaveAttribute("role");
  });

  it("names an overflowing table container after its caption and makes it focusable", async () => {
    fakeOverflow("[data-slot=table-container]");
    const { container } = render(table());
    const region = screen.getByRole("region", { name: "Invoices this month" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveAttribute("data-overflowing");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("takes an explicit scroll label", () => {
    fakeOverflow("[data-slot=table-container]");
    render(table({ scrollLabel: "Invoices, scroll sideways" }));
    expect(screen.getByRole("region", { name: "Invoices, scroll sideways" })).toBeInTheDocument();
  });

  it("makes a diff with long lines a focusable region named after the file", () => {
    fakeOverflow("[data-slot=diff-view-code]");
    render(<DiffView file="src/auth.ts" lines={[{ type: "add", content: "export const a = 1;", newNumber: 1 }]} />);
    expect(screen.getByRole("region", { name: "Diff of src/auth.ts" })).toHaveAttribute("tabindex", "0");
  });
});

/* ---------------------------------------------------------------- */
/* Label in name (WCAG 2.5.3)                                        */
/* ---------------------------------------------------------------- */

describe("accessible names start with the visible text", () => {
  it("calendar days with content", () => {
    render(
      <Calendar
        mode="single"
        defaultMonth={new Date(2027, 0, 1)}
        dayContent={(d) => (d.getDate() === 1 ? <>€164</> : null)}
        labels={{ labelDayButton: (d) => `${d.toDateString()}, €164` }}
      />,
    );
    const day = screen.getAllByRole("button").find((b) => b.getAttribute("data-day") === "2027-01-01")!;
    expect(day).toHaveAccessibleName("1 €164, Fri Jan 01 2027");
  });

  it("month cells lead with the short month", () => {
    render(<MonthPicker variant="inline" locale="en-US" defaultValue={{ year: 2028, month: 3 }} />);
    expect(screen.getByRole("button", { name: "Mar, March 2028" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "May 2028" })).toBeInTheDocument();
  });

  it("the cart trigger leads with its visible count or label", () => {
    const { rerender } = render(
      <CartSheet>
        <CartSheetTrigger count={4} />
      </CartSheet>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("4 items in cart");
    rerender(
      <CartSheet>
        <CartSheetTrigger count={1} label="Cart" />
      </CartSheet>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Cart 1 item");
  });

  it("the labelled wishlist button follows its visible word", () => {
    render(<WishlistButton variant="button" productName="Brass Loupe" defaultPressed />);
    expect(screen.getByRole("button")).toHaveAccessibleName("Saved Brass Loupe");
    expect(screen.getByRole("button")).toHaveTextContent("Saved");
  });

  it("the avatar trigger of the user menu has no visible initials text to repeat", () => {
    render(<UserMenu user={{ name: "Ines Rocha", email: "ines@example.com" }} />);
    const trigger = screen.getByRole("button", { name: "Account menu for Ines Rocha" });
    expect(trigger.textContent).toBe("");
    expect(trigger.querySelector("[data-initials=IR]")).not.toBeNull();
  });

  it("booking bars lead with the guest", async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 10).valueOf(), shouldAdvanceTime: true });
    try {
      render(
        <BookingCalendarTimeline
          start={new Date(2026, 11, 10)}
          days={14}
          listings={[{ id: "a", title: "Casa Azul" }]}
          reservations={[{ id: "r", listingId: "a", guest: "Lena Ortiz", checkIn: new Date(2026, 11, 12), checkOut: new Date(2026, 11, 16), status: "confirmed" }]}
        />,
      );
      await act(async () => {});
      const bar = screen.getByRole("button", { name: /^Lena Ortiz, Casa Azul, / });
      expect(bar.textContent).toBe("Lena Ortiz");
    } finally {
      vi.useRealTimers();
    }
  });
});
