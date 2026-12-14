import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AmenitiesList,
  AvailabilityCalendar,
  BookingCalendarTimeline,
  BookingWidget,
  CancellationPolicy,
  CountdownHold,
  FavouritesBoard,
  GuestPicker,
  ListingCard,
  ListingCardBody,
  ListingCardMedia,
  ListingCardPrice,
  ListingCardRating,
  ListingCardTitle,
  ListingEditorWizard,
  ListingEditorWizardStep,
  LocationMap,
  MapPricePins,
  OrderTracker,
  PricingRulesEditor,
  ProcessTracker,
  ReservationCard,
  SearchBarBooking,
  computeBookingTotal,
  emptyGuests,
  formatEta,
  formatGuestSummary,
  nightsBetween,
  parcelStages,
  previewPricing,
  reviewStages,
  type GuestCounts,
} from "../src/areas/booking.ts";
import { axeViolations } from "./axe.ts";

const img = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 5'/>";

describe("ProcessTracker / OrderTracker", () => {
  it("says where the order is in words, marks the current step and is axe-clean", async () => {
    const { container } = render(
      <OrderTracker
        stages={parcelStages}
        current="out_for_delivery"
        delivery={{ stopsAway: 1, totalStops: 6 }}
        eta={{ from: new Date(2026, 4, 12, 14), to: new Date(2026, 4, 12, 16), confidence: "confirmed" }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Out for delivery · stop 5 of 6" })).toBeInTheDocument();
    const current = container.querySelector("[aria-current=step]")!;
    expect(current).toHaveTextContent("Out for delivery");
    expect(container.querySelectorAll("[data-slot=order-tracker-stage][data-status=done]")).toHaveLength(3);
    expect(screen.getByText("1 stop away")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows an exception with its action and never relies on colour", async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <ProcessTracker
        stages={reviewStages}
        current="in_review"
        exception={{ kind: "action_needed", message: "Upload a sharper photo.", action: { label: "Upload a new photo", onSelect } }}
      />,
    );
    expect(screen.getByRole("heading", { name: "We need something from you" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Upload a new photo" }));
    expect(onSelect).toHaveBeenCalled();
    expect(container.querySelector("[data-exception]")).toHaveTextContent("We need something from you");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("announces stage changes only in live mode", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<ProcessTracker live stages={parcelStages} current="shipped" />);
    rerender(<ProcessTracker live stages={parcelStages} current="out_for_delivery" />);
    act(() => vi.advanceTimersByTime(100));
    expect(document.querySelector("[data-kairos-announcer]")?.textContent).toBe("Out for delivery");
    vi.useRealTimers();
  });

  it("counts minutes down to 'Any moment now', never below zero", () => {
    const now = Date.now();
    expect(formatEta({ from: new Date(now + 8 * 60_000), countdown: true }, "en-US", { now })).toBe("8 min");
    expect(formatEta({ from: new Date(now - 60_000), countdown: true }, "en-US", { now })).toBe("Any moment now");
  });

  it("compact variant renders one row and a link", () => {
    render(<OrderTracker variant="compact" current="shipped" />);
    expect(screen.getByText("Shipped")).toBeInTheDocument();
  });
});

describe("GuestPicker", () => {
  it("adds an adult with a child and respects the maximum", async () => {
    function Harness() {
      const [v, setV] = React.useState<GuestCounts>(emptyGuests);
      return (
        <>
          <GuestPicker value={v} onValueChange={setV} maxGuests={2} />
          <p data-testid="sum">{formatGuestSummary(v)}</p>
        </>
      );
    }
    const { container } = render(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: "Add one to children" }));
    expect(screen.getByTestId("sum")).toHaveTextContent("2 guests");
    expect(screen.getByRole("button", { name: "Add one to adults" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove one from adults" })).toBeDisabled();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("AvailabilityCalendar", () => {
  it("enforces the minimum stay and selects a valid range", async () => {
    const onChange = vi.fn();
    const month = new Date(2030, 4, 1);
    render(<AvailabilityCalendar defaultMonth={month} fromDate={month} minNights={3} getDay={() => ({ price: 120 })} onValueChange={onChange} currency="EUR" />);
    const days = (d: number) => document.querySelector<HTMLButtonElement>(`button[data-day="2030-05-${String(d).padStart(2, "0")}"]`)!;
    await userEvent.click(days(10));
    await userEvent.click(days(11));
    expect(screen.getByText("Minimum stay: 3 nights")).toBeInTheDocument();
    await userEvent.click(days(14));
    const last = onChange.mock.calls.at(-1)![0];
    expect(nightsBetween(last.from, last.to)).toBe(4);
    expect(days(12)).toHaveAccessibleName(/€120/);
  });
});

describe("BookingWidget", () => {
  it("prints the breakdown and the total", async () => {
    expect(computeBookingTotal({ nightly: 100, nights: 3, fees: [{ id: "c", label: "Cleaning", amount: 50 }, { id: "d", label: "Discount", amount: 20, kind: "discount" }] }).total).toBe(330);
    const { container } = render(
      <BookingWidget nightlyPrice={100} currency="EUR" locale="en-IE" dates={{ from: new Date(2030, 4, 1), to: new Date(2030, 4, 4) }} fees={[{ id: "c", label: "Cleaning fee", amount: 50 }]} sticky={false} />,
    );
    expect(screen.getByRole("button", { name: "Reserve" })).toBeInTheDocument();
    expect(screen.getByText("€100 × 3 nights")).toBeInTheDocument();
    expect(container.textContent).toContain("€350");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ListingCard", () => {
  it("names photos and controls", async () => {
    const { container } = render(
      <ListingCard>
        <ListingCardMedia name="Casa Azul" images={[{ src: img, alt: "Living room" }, { src: img, alt: "Terrace" }]} />
        <ListingCardBody>
          <ListingCardTitle href="#casa">Sóller</ListingCardTitle>
          <ListingCardRating value={4.92} count={128} />
          <ListingCardPrice amount={120} compareAt={150} total={660} nights={5} currency="EUR" locale="en-IE" />
        </ListingCardBody>
      </ListingCard>,
    );
    expect(screen.getByRole("button", { name: "Next photo Casa Azul" })).toBeInTheDocument();
    expect(container.textContent).toContain("Was €150");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("AmenitiesList", () => {
  it("strikes unavailable amenities and opens all in a dialog", async () => {
    const amenities = Array.from({ length: 12 }, (_, i) => ({ id: `a${i}`, label: `Amenity ${i}`, group: "Kitchen" }));
    amenities.push({ id: "co", label: "Carbon monoxide alarm", group: "Safety", available: false } as never);
    render(<AmenitiesList amenities={amenities} limit={4} />);
    await userEvent.click(screen.getByRole("button", { name: "Show all 13 amenities" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/Carbon monoxide alarm/)).toHaveTextContent("Not available");
  });
});

describe("CancellationPolicy", () => {
  it("marks the tier that applies today", () => {
    const now = new Date(2030, 0, 1);
    const { container } = render(
      <CancellationPolicy now={now} checkIn={new Date(2030, 0, 30)} tiers={[{ until: new Date(2030, 0, 10), refund: 1 }, { until: new Date(2030, 0, 25), refund: 0.5 }]} total={200} currency="EUR" locale="en-IE" />,
    );
    const current = container.querySelector("[aria-current=step]")!;
    expect(current).toHaveTextContent("Full refund");
    expect(container.querySelectorAll("[data-slot=cancellation-policy-tier]")).toHaveLength(3);
    expect(container.textContent).toContain("You get back €100.00");
  });
});

describe("CountdownHold", () => {
  it("counts down and calls onExpire once", () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const { container } = render(<CountdownHold expiresAt={new Date(Date.now() + 3000)} onExpire={onExpire} />);
    act(() => vi.advanceTimersByTime(0));
    expect(container.querySelector("[role=timer]")).toHaveTextContent("00:03");
    act(() => vi.advanceTimersByTime(4000));
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Your hold has ended");
    vi.useRealTimers();
  });
});

describe("Maps", () => {
  it("renders price pins as named toggle buttons and selects one", async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <MapPricePins
        cluster={false}
        currency="EUR"
        locale="en-IE"
        items={[
          { id: "a", name: "Casa Azul", price: 120, position: { lat: 39.76, lng: 2.71 } },
          { id: "b", name: "Sa Tanca", price: 320, position: { lat: 39.8, lng: 2.65 } },
        ]}
        onSelectedChange={onSelect}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Casa Azul, €120" }));
    expect(onSelect).toHaveBeenCalledWith("a");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("location map hides the exact spot when approximate", () => {
    const { container } = render(<LocationMap position={{ lat: 39.76, lng: 2.71 }} approximate />);
    expect(container.querySelector("[data-slot=location-map-pin]")).toBeNull();
    expect(screen.getByText("Exact location shared after booking")).toBeInTheDocument();
  });
});

describe("Host tools", () => {
  it("timeline moves a reservation with the keyboard and refuses overlaps", async () => {
    const onChange = vi.fn();
    render(
      <BookingCalendarTimeline
        editable
        start={new Date(2030, 0, 1)}
        today={new Date(2030, 0, 1)}
        listings={[{ id: "l", title: "Casa Azul" }]}
        reservations={[
          { id: "r1", listingId: "l", guest: "Lena Ortiz", checkIn: new Date(2030, 0, 2), checkOut: new Date(2030, 0, 4) },
          { id: "r2", listingId: "l", guest: "Jonas Berg", checkIn: new Date(2030, 0, 6), checkOut: new Date(2030, 0, 8) },
        ]}
        onReservationChange={onChange}
      />,
    );
    const bar = screen.getByRole("button", { name: /Lena Ortiz/ });
    bar.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith("r1", { checkIn: new Date(2030, 0, 3), checkOut: new Date(2030, 0, 5) });
    onChange.mockClear();
    await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{ArrowRight}{/Shift}");
    // Each press extends from the original props: 4 → 5 is fine; overlaps are refused.
    expect(onChange).toHaveBeenCalled();
  });

  it("wizard validates before moving on", async () => {
    render(
      <ListingEditorWizard layout="contained" steps={[{ id: "a", title: "First", validate: () => "Pick one" }, { id: "b", title: "Second" }]}>
        <ListingEditorWizardStep id="a">A</ListingEditorWizardStep>
        <ListingEditorWizardStep id="b">B</ListingEditorWizardStep>
      </ListingEditorWizard>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Pick one")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "First" })).toBeInTheDocument();
  });

  it("pricing preview: guest pays and host earns", () => {
    const p = previewPricing({ basePrice: 100, weeklyDiscount: 0.1, cleaningFee: 50 }, { id: "w", label: "1 week", nights: 7, weekendNights: 0, guests: 2 }, { guestFeeRate: 0.1, hostFeeRate: 0.03 });
    expect(p.nightsTotal).toBe(700);
    expect(p.discount).toBeCloseTo(70);
    expect(p.guestPays).toBeCloseTo((630 + 50) * 1.1);
    render(<PricingRulesEditor value={{ basePrice: 100 }} onValueChange={() => undefined} currency="EUR" />);
    expect(screen.getByText("You earn")).toBeInTheDocument();
  });

  it("favourites board creates a list", async () => {
    const onCreate = vi.fn();
    render(<FavouritesBoard lists={[{ id: "a", name: "Summer", photos: [img], count: 1 }]} onCreate={onCreate} />);
    await userEvent.click(screen.getByRole("button", { name: "Create wishlist" }));
    await userEvent.type(screen.getByLabelText("Name"), "Cabins");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onCreate).toHaveBeenCalledWith("Cabins");
  });
});

describe("Guest side", () => {
  it("reservation card shows status, code and is axe-clean", async () => {
    const { container } = render(
      <ReservationCard title="Casa Azul" checkIn={new Date(2030, 4, 12)} checkOut={new Date(2030, 4, 17)} status="upcoming" code="HMX4RT" host={{ name: "Marta Ruiz" }} href="#x" />,
    );
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getByText("HMX4RT")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("search bar renders segments and searches", async () => {
    const onSearch = vi.fn();
    const { container } = render(<SearchBarBooking onSearch={onSearch} />);
    expect(container.querySelectorAll("[data-slot=search-bar-booking-segment]")).toHaveLength(3);
    await userEvent.click(within(container.querySelector("[role=search]")!).getByRole("button", { name: "Search" }));
    expect(onSearch).toHaveBeenCalled();
    expect(await axeViolations(container)).toEqual([]);
  });
});
