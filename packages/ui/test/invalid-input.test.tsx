import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import * as React from "react";
import { DateField, TimeField } from "../src/components/date-field.tsx";
import { DatePicker } from "../src/components/date-picker.tsx";
import { DateRangePicker } from "../src/components/date-range-picker.tsx";
import { TimePicker, formatTimeValue } from "../src/components/time-picker.tsx";
import { DateTimePicker } from "../src/components/date-time-picker.tsx";
import { RelativeTime } from "../src/components/relative-time.tsx";
import { MonthPicker, formatMonthValue } from "../src/components/month-picker.tsx";
import { WeekPicker } from "../src/components/week-picker.tsx";
import { YearPicker } from "../src/components/year-picker.tsx";
import { BookingWidget } from "../src/components/booking-widget.tsx";
import { QrCode } from "../src/components/qr-code.tsx";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../src/components/input-otp.tsx";
import {
  formatDate,
  formatDateRange,
  formatDateTime,
  formatRelativeTime,
  formatTime,
  formatTimeZone,
  hiddenDateValue,
  toIsoDate,
} from "../src/lib/format.ts";

const bad = new Date("x");

// input-otp probes for password managers with elementFromPoint, which jsdom lacks.
document.elementFromPoint ??= () => null;

/** Renders on the server and in the client; fails on a throw or a re-render loop (React reports both as errors). */
function renderBoth(ui: React.ReactElement) {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(() => renderToString(ui)).not.toThrow();
    const result = render(ui);
    expect(errors.mock.calls.flat().join(" ")).not.toMatch(/Too many re-renders|Invalid time value|Maximum update depth/);
    return result;
  } finally {
    errors.mockRestore();
  }
}

const segmentsFilled = (container: HTMLElement) =>
  [...container.querySelectorAll("[role=spinbutton][data-type]")].filter((s) => !s.hasAttribute("data-placeholder")).length;

describe("invalid dates render empty, never throw", () => {
  it("format helpers return an empty string for Invalid Date and NaN", () => {
    expect(formatDate(bad)).toBe("");
    expect(formatDate(Number.NaN)).toBe("");
    expect(formatTime(bad)).toBe("");
    expect(formatDateTime(bad)).toBe("");
    expect(formatRelativeTime(bad)).toBe("");
    expect(formatTimeZone(bad)).toBe("");
    expect(toIsoDate(bad)).toBe("");
    expect(hiddenDateValue(bad, "minute")).toBe("");
    expect(hiddenDateValue(bad)).toBe("");
    expect(formatDateRange(bad, bad)).toBe("");
    expect(formatDateRange(new Date(2026, 0, 2), bad)).toBe(formatDate(new Date(2026, 0, 2)));
    expect(formatTimeValue({ hour: Number.NaN, minute: 0 })).toBe("");
    expect(formatMonthValue({ year: Number.NaN, month: 1 })).toBe("");
  });

  it("DateField with an invalid value or defaultValue renders empty segments", () => {
    const { container } = renderBoth(
      <form>
        <DateField aria-label="Controlled" value={bad} name="a" />
        <DateField aria-label="Default" defaultValue={bad} name="b" minValue={bad} maxValue={bad} />
        <DateField aria-label="Minute" granularity="minute" timeZone="Europe/Madrid" value={bad} name="c" />
      </form>,
    );
    expect(segmentsFilled(container)).toBe(0);
    const data = new FormData(container.querySelector("form")!);
    expect([data.get("a"), data.get("b"), data.get("c")]).toEqual(["", "", ""]);
  });

  it("a controlled DateField re-rendered with a new Invalid Date does not loop", () => {
    const { rerender, container } = renderBoth(<DateField aria-label="Date" value={new Date("x")} />);
    expect(() => rerender(<DateField aria-label="Date" value={new Date("y")} />)).not.toThrow();
    expect(() => rerender(<DateField aria-label="Date" value={new Date(2026, 4, 3)} />)).not.toThrow();
    expect(segmentsFilled(container)).toBe(3);
    expect(() => rerender(<DateField aria-label="Date" value={new Date(Number.NaN)} />)).not.toThrow();
    expect(segmentsFilled(container)).toBe(0);
  });

  it("TimeField and TimePicker with NaN times render empty", () => {
    const { container } = renderBoth(
      <>
        <TimeField aria-label="T" value={{ hour: Number.NaN, minute: Number.NaN }} />
        <TimePicker aria-label="P" defaultValue={{ hour: Number.NaN, minute: 5 }} minTime={{ hour: Number.NaN, minute: 0 }} />
      </>,
    );
    expect(segmentsFilled(container)).toBe(0);
  });

  it("DatePicker (field and button) with defaultValue={new Date('x')} renders empty", () => {
    const { container } = renderBoth(
      <>
        <DatePicker aria-label="Field" defaultValue={bad} />
        <DatePicker variant="button" value={bad} placeholder="Pick one" name="d" />
      </>,
    );
    expect(segmentsFilled(container)).toBe(0);
    expect(screen.getByText("Pick one")).toBeInTheDocument();
  });

  it("DateRangePicker drops invalid ends", () => {
    const { container } = renderBoth(
      <>
        <DateRangePicker aria-label="Range" defaultValue={{ from: new Date(2026, 0, 2), to: bad }} minValue={bad} />
        <DateRangePicker variant="button" value={{ from: bad, to: bad }} placeholder="Dates" />
      </>,
    );
    expect(segmentsFilled(container)).toBe(3);
    expect(screen.getByText("Dates")).toBeInTheDocument();
  });

  it("DateTimePicker with an invalid value renders empty", () => {
    const { container } = renderBoth(<DateTimePicker aria-label="When" value={bad} timeZone="Europe/Madrid" name="when" />);
    expect(segmentsFilled(container)).toBe(0);
    expect((container.querySelector("input[name=when]") as HTMLInputElement).value).toBe("");
  });

  it("RelativeTime with an unparsable date renders an empty <time>", () => {
    const { container } = renderBoth(
      <>
        <RelativeTime date="x" />
        <RelativeTime date={Number.NaN} now={Date.now()} />
      </>,
    );
    const times = container.querySelectorAll("time");
    expect(times).toHaveLength(2);
    for (const t of times) {
      expect(t.textContent).toBe("");
      expect(t.hasAttribute("datetime")).toBe(false);
    }
  });

  it("MonthPicker, WeekPicker and YearPicker with invalid values show their placeholders", () => {
    renderBoth(
      <>
        <MonthPicker value={{ year: Number.NaN, month: 13 }} placeholder="Month" minValue={{ year: Number.NaN, month: 1 }} />
        <WeekPicker value={{ year: 2026, week: 1, from: bad, to: bad }} placeholder="Week" />
        <YearPicker value={Number.NaN} placeholder="Year" />
      </>,
    );
    expect(screen.getByText("Month")).toBeInTheDocument();
    expect(screen.getByText("Week")).toBeInTheDocument();
    expect(screen.getByText("Year")).toBeInTheDocument();
  });

  it("BookingWidget with invalid dates shows them as not picked", () => {
    renderBoth(<BookingWidget nightlyPrice={100} currency="EUR" dates={{ from: bad, to: bad }} />);
    expect(screen.getAllByText("Add date")).toHaveLength(2);
  });
});

describe("QrCode with a value too long to encode", () => {
  it("renders the text fallback instead of throwing", () => {
    const value = "x".repeat(3000);
    const { container } = renderBoth(<QrCode value={value} />);
    const figure = container.querySelector("[data-slot=qr-code]")!;
    expect(figure).toHaveAttribute("data-fallback");
    expect(figure.querySelector("svg")).toBeNull();
    expect(screen.getByText(value)).toBeInTheDocument();
  });

  it("still draws a code for a normal value", () => {
    const { container } = render(<QrCode value="https://example.com" />);
    expect(container.querySelector("[data-slot=qr-code]")).not.toHaveAttribute("data-fallback");
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

describe("InputOTP in a form", () => {
  it("form.reset() brings it back to defaultValue", async () => {
    const { container } = render(
      <form>
        <InputOTP name="code" maxLength={6} defaultValue="123456" aria-label="Code">
          <InputOTPGroup>
            {Array.from({ length: 6 }, (_, i) => (
              <InputOTPSlot key={i} index={i} />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </form>,
    );
    const form = container.querySelector("form")!;
    const input = container.querySelector("input[name=code]") as HTMLInputElement;
    expect(new FormData(form).get("code")).toBe("123456");
    await userEvent.clear(input);
    await userEvent.type(input, "987654");
    expect(new FormData(form).get("code")).toBe("987654");
    form.reset();
    await waitFor(() => expect(new FormData(form).get("code")).toBe("123456"));
    expect(input.value).toBe("123456");
  });

  it("stays controlled when value is passed", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <InputOTP maxLength={4} value="12" onChange={onChange} aria-label="Code">
        <InputOTPGroup>
          <InputOTPSlot index={0} />
        </InputOTPGroup>
      </InputOTP>,
    );
    const input = container.querySelector("input")!;
    await userEvent.type(input, "3");
    expect(onChange).toHaveBeenCalledWith("123");
    expect(input.value).toBe("12");
  });
});
