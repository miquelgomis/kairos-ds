import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AvailabilityCalendar } from "../src/components/availability-calendar.tsx";
import { Calendar } from "../src/components/calendar.tsx";
import { DatePicker } from "../src/components/date-picker.tsx";
import { MonthPicker } from "../src/components/month-picker.tsx";
import { YearPicker } from "../src/components/year-picker.tsx";

// Next.js with cacheComponents refuses to prerender a Client Component that reads the clock.
describe("server render reads no clock", () => {
  afterEach(() => vi.useRealTimers());

  it("draws a placeholder grid, and the real one when given today", () => {
    expect(renderToString(<Calendar mode="single" />)).toContain("data-pending");
    const html = renderToString(<Calendar mode="single" today={new Date(2026, 0, 15)} month={new Date(2026, 0, 1)} />);
    expect(html).not.toContain("data-pending");
    expect(html).toContain("2026");
  });

  it("never calls Date.now or new Date() while rendering on the server", () => {
    const now = vi.spyOn(Date, "now");
    const RealDate = Date;
    let bare = 0;
    globalThis.Date = class extends RealDate {
      constructor(...args: ConstructorParameters<DateConstructor> | []) {
        if (args.length === 0) bare++;
        super(...(args as ConstructorParameters<DateConstructor>));
      }
    } as DateConstructor;
    try {
      renderToString(
        <>
          <Calendar mode="single" />
          <AvailabilityCalendar getDay={() => ({ price: 100 })} minNights={2} currency="EUR" />
          <DatePicker />
          <MonthPicker />
          <YearPicker />
        </>,
      );
    } finally {
      globalThis.Date = RealDate;
    }
    expect(bare).toBe(0);
    expect(now).not.toHaveBeenCalled();
  });
});
