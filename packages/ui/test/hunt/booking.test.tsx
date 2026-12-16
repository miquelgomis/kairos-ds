import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { AvailabilityCalendar } from "../../src/components/availability-calendar.tsx";
import { BookingCalendarTimeline } from "../../src/components/booking-calendar-timeline.tsx";
import { BookingWidget } from "../../src/components/booking-widget.tsx";
import { LocaleProvider } from "../../src/components/locale-provider.tsx";

const day = (iso: string) => document.querySelector<HTMLButtonElement>(`button[data-day="${iso}"]`)!;

// Run with TZ=Asia/Tokyo: a visitor east of the site's zone (LocaleProvider timeZone="Europe/Madrid").
describe("hunt: civil dates shift a day when the device is east of the provider's time zone [TZ=Asia/Tokyo]", () => {
  it("AvailabilityCalendar highlights and summarises the nights the guest clicked", async () => {
    const onChange = vi.fn();
    const month = new Date(2030, 4, 1);
    render(
      <LocaleProvider locale="en-GB" timeZone="Europe/Madrid">
        <AvailabilityCalendar defaultMonth={month} fromDate={month} onValueChange={onChange} currency="EUR" />
      </LocaleProvider>,
    );
    await userEvent.click(day("2030-05-10"));
    await userEvent.click(day("2030-05-13"));
    const last = onChange.mock.calls.at(-1)![0];
    expect(last.from.getDate()).toBe(10); // the value itself is right…
    const selected = [...document.querySelectorAll("[aria-selected=true]")].map((e) => e.querySelector("button")?.getAttribute("data-day") ?? e.getAttribute("data-day"));
    expect(selected[0]).toBe("2030-05-10"); // …but the grid highlights 9–12
    expect(document.querySelector('[data-slot="availability-calendar-footer"]')!.textContent).toContain("10 – 13 May"); // and the summary says 9 – 12 May
  });

  it("BookingWidget shows the check-in and checkout it was given", () => {
    render(
      <LocaleProvider locale="en-GB" timeZone="Europe/Madrid">
        <BookingWidget nightlyPrice={100} currency="EUR" dates={{ from: new Date(2030, 4, 10), to: new Date(2030, 4, 13) }} sticky={false} />
      </LocaleProvider>,
    );
    expect(screen.getByText("10/05/2030")).toBeInTheDocument();
    expect(screen.getByText("13/05/2030")).toBeInTheDocument();
  });

  it("BookingCalendarTimeline labels its first column with the start day", () => {
    render(
      <LocaleProvider locale="en-GB" timeZone="Europe/Madrid">
        <BookingCalendarTimeline start={new Date(2030, 4, 10)} days={3} listings={[{ id: "a", title: "Flat" }]} reservations={[]} today={new Date(2030, 4, 10)} />
      </LocaleProvider>,
    );
    const headers = [...document.querySelectorAll('[data-slot="booking-calendar-timeline-day"]')].map((e) => e.textContent);
    expect(headers[0]).toBe("Fri10"); // 10 May 2030 is a Friday
  });
});

import { PricingRulesEditor } from "../../src/components/pricing-rules-editor.tsx";

describe("hunt: PricingRulesEditor", () => {
  it("previews the extra-guest fee for the threshold the field shows", () => {
    render(
      <PricingRulesEditor
        value={{ basePrice: 100, extraGuestFee: 20 }}
        onValueChange={() => {}}
        currency="EUR"
        locale="en-IE"
        guestFeeRate={0}
        hostFeeRate={0}
        previewStays={[{ id: "family", label: "Family", nights: 1, weekendNights: 0, guests: 4 }]}
      />,
    );
    // The "After this many guests" field reads 2…
    expect(screen.getByLabelText("After this many guests")).toHaveValue("2");
    // …so a 4-guest night should carry 2 × €20 of extra-guest fees and the guest pays €140.
    const preview = document.querySelector('[data-slot="pricing-rules-preview"]')!;
    expect(preview.textContent).toContain("Extra guests");
    expect(preview.textContent).toContain("€140.00");
  });
});

import { act } from "@testing-library/react";
import { CountdownHold } from "../../src/components/countdown-hold.tsx";

describe("hunt: CountdownHold", () => {
  it("calls onExpire once, even when the parent re-renders after the hold ended", async () => {
    const onExpire = vi.fn();
    const ended = Date.now() - 1000;
    function Checkout() {
      const [, setTick] = React.useState(0);
      return (
        <>
          <button onClick={() => setTick((t) => t + 1)}>rerender</button>
          {/* a Date built from a stored timestamp on each render, as apps do */}
          <CountdownHold expiresAt={new Date(ended)} onExpire={onExpire} />
        </>
      );
    }
    render(<Checkout />);
    await act(async () => {});
    expect(onExpire).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByText("rerender"));
    await userEvent.click(screen.getByText("rerender"));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });
});

import { filterItems, withFacetCounts, type FilterFacet } from "../../src/components/filter-panel.tsx";

describe("hunt: filterItems / withFacetCounts", () => {
  const facets: FilterFacet[] = [
    { key: "city", label: "City", type: "select", options: [{ value: "New York", label: "New York" }, { value: "Boston", label: "Boston" }] },
  ];
  const items = [
    { id: 1, city: "New York" },
    { id: 2, city: "New York" },
    { id: 3, city: "Boston" },
  ];
  it("keeps items whose field equals an option value that contains a space", () => {
    expect(filterItems(items, { city: "New York" }, facets).map((i) => i.id)).toEqual([1, 2]);
  });
  it("counts them for the option (a 0 count disables the option)", () => {
    const [city] = withFacetCounts(items, {}, facets);
    expect((city as Extract<FilterFacet, { type: "select" }>).options.find((o) => o.value === "New York")!.count).toBe(2);
  });
});

import { fireEvent } from "@testing-library/react";

describe("hunt: BookingCalendarTimeline in right-to-left", () => {
  it("dragging a stay towards earlier days (rightwards in RTL) moves it earlier", () => {
    const onChange = vi.fn();
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <BookingCalendarTimeline
          editable
          start={new Date(2030, 4, 1)}
          days={14}
          listings={[{ id: "a", title: "Flat" }]}
          reservations={[{ id: "r", listingId: "a", guest: "Lina", checkIn: new Date(2030, 4, 5), checkOut: new Date(2030, 4, 8) }]}
          onReservationChange={onChange}
          today={new Date(2030, 4, 1)}
        />
      </div>,
    );
    const bar = screen.getByRole("button", { name: /Lina/ });
    // jsdom has no layout: give the day columns their 72px width.
    for (const cell of document.querySelectorAll<HTMLElement>('[data-slot="booking-calendar-timeline-day"]')) Object.defineProperty(cell, "offsetWidth", { value: 72 });
    // Keyboard agrees with the layout: in RTL, ArrowRight is "earlier".
    fireEvent.keyDown(bar, { key: "ArrowRight" });
    expect(onChange.mock.calls.at(-1)![1].checkIn.getDate()).toBe(4);
    // A pointer drag of two columns to the right must do the same (2 days earlier), not the reverse.
    fireEvent.pointerDown(bar, { clientX: 500, pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: 500 + 2 * 72, pointerId: 1 });
    fireEvent.pointerUp(bar, { clientX: 500 + 2 * 72, pointerId: 1 });
    expect(onChange.mock.calls.at(-1)![1].checkIn.getDate()).toBe(3);
  });
});

import { GuestPicker } from "../../src/components/guest-picker.tsx";

describe("hunt: GuestPicker", () => {
  it("never reports more guests than maxGuests when a child brings an adult along", async () => {
    const onChange = vi.fn();
    // A single-occupancy room; the guest took the adult off to start over.
    render(<GuestPicker maxGuests={1} defaultValue={{ adults: 0, children: 0, infants: 0, pets: 0 }} onValueChange={onChange} />);
    // Children's + is enabled (max = 1 − 0 adults); pressing it adds the child and an adult.
    await userEvent.click(screen.getByRole("button", { name: "Add one to children" }));
    const last = onChange.mock.calls.at(-1)![0];
    expect(last.adults + last.children).toBeLessThanOrEqual(1);
  });
});

import { PromoCodeField } from "../../src/components/order-summary.tsx";

describe("hunt: PromoCodeField", () => {
  it("keeps keyboard focus in the field after removing an applied code", async () => {
    function Promo() {
      const [code, setCode] = React.useState<string | undefined>("SPRING10");
      return <PromoCodeField appliedCode={code} onApply={(c) => setCode(c)} onRemove={() => setCode(undefined)} />;
    }
    render(<Promo />);
    const remove = screen.getByRole("button", { name: "Remove code SPRING10" });
    remove.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByLabelText("Promo code")).toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
  });
});

import { BookingWidgetBar } from "../../src/components/booking-widget.tsx";

describe("hunt: BookingWidgetBar", () => {
  it("shows the stay total to the cent, as BookingWidget does", () => {
    // 3 nights × €99.50 + €51 cleaning = €349.50
    render(
      <>
        <BookingWidget nightlyPrice={99.5} currency="EUR" locale="en-IE" dates={{ from: new Date(2030, 4, 1), to: new Date(2030, 4, 4) }} fees={[{ id: "c", label: "Cleaning fee", amount: 51 }]} sticky={false} />
        <BookingWidgetBar nightlyPrice={99.5} total={349.5} nights={3} currency="EUR" locale="en-IE" position="static" />
      </>,
    );
    expect(document.querySelector('[data-slot="booking-widget"]')!.textContent).toContain("€349.50");
    expect(document.querySelector('[data-slot="booking-widget-bar"]')!.textContent).toContain("€349.50");
  });
});
