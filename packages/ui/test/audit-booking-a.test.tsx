import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BookingWidget, BookingWidgetBar, CancellationPolicy, CountdownHold } from "../src/areas/booking.ts";

// Audit 0.4.17, theme 17 (Booking): reversed dates, NaN and refunds over 100% never reach the screen.

describe("BookingWidget: reversed dates and non-finite prices", () => {
  it("reads a reversed range as no dates: no negative nights, no total, no Reserve", () => {
    const { container } = render(
      <BookingWidget nightlyPrice={100} currency="USD" locale="en-US" sticky={false} dates={{ from: new Date(2030, 11, 22), to: new Date(2030, 11, 20) }} />,
    );
    expect(container.textContent).not.toMatch(/-\s?\d|−\$|-\$/);
    expect(container.querySelector("[data-slot=booking-widget-breakdown]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reserve" })).toBeNull();
    expect(screen.getByRole("button", { name: "Check availability" })).toBeInTheDocument();
  });

  it("never prints NaN for a non-finite nightly price", () => {
    const { container } = render(
      <BookingWidget nightlyPrice={Number.NaN} currency="USD" locale="en-US" sticky={false} dates={{ from: new Date(2030, 11, 20), to: new Date(2030, 11, 22) }} />,
    );
    expect(container.textContent).not.toContain("NaN");
  });

  it("BookingWidgetBar never prints NaN", () => {
    const { container } = render(<BookingWidgetBar nightlyPrice={Number.NaN} total={Number.NaN} nights={2} position="static" currency="USD" locale="en-US" />);
    expect(container.textContent).not.toContain("NaN");
  });
});

describe("CancellationPolicy: refunds held to 0–100%, invalid dates and totals", () => {
  const now = new Date(2030, 0, 1);
  it("caps a refund share above 1 at a full refund of what was paid", () => {
    const { container } = render(
      <CancellationPolicy now={now} checkIn={new Date(2030, 0, 30)} tiers={[{ until: new Date(2030, 0, 10), refund: 1.5 }]} total={100} currency="USD" locale="en-US" />,
    );
    expect(container.textContent).not.toContain("$150");
    expect(container.textContent).toContain("You get back $100");
  });

  it("never prints NaN for NaN dates, shares or totals", () => {
    const { container } = render(
      <CancellationPolicy
        now={now}
        checkIn={new Date(Number.NaN)}
        tiers={[{ until: new Date(Number.NaN), refund: Number.NaN }]}
        total={Number.NaN}
        currency="USD"
        locale="en-US"
      />,
    );
    expect(container.textContent).not.toContain("NaN");
  });

  it("drops a NaN total and a NaN tier with a valid check-in", () => {
    const { container } = render(
      <CancellationPolicy
        now={now}
        checkIn={new Date(2030, 0, 30)}
        tiers={[{ until: new Date(2030, 0, 10), refund: Number.NaN }, { until: new Date(Number.NaN), refund: 1 }]}
        total={Number.NaN}
        currency="USD"
        locale="en-US"
      />,
    );
    expect(container.textContent).not.toContain("NaN");
  });
});

describe("CountdownHold: an invalid expiresAt shows no countdown", () => {
  it("renders nothing and never calls onExpire", async () => {
    const onExpire = vi.fn();
    const { container } = render(<CountdownHold expiresAt={new Date(Number.NaN)} onExpire={onExpire} />);
    await new Promise((r) => setTimeout(r, 20));
    expect(container.textContent).not.toContain("NaN");
    expect(container.querySelector("[data-slot=countdown-hold]")).toBeNull();
    expect(onExpire).not.toHaveBeenCalled();
  });
});
