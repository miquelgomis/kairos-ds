import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as React from "react";
import { Calendar } from "../src/components/calendar.tsx";
import { DateField, TimeField } from "../src/components/date-field.tsx";
import { DatePicker } from "../src/components/date-picker.tsx";
import { DateRangePicker } from "../src/components/date-range-picker.tsx";
import { DateTimePicker } from "../src/components/date-time-picker.tsx";
import { Field, FieldLabel } from "../src/components/field.tsx";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import { MonthPicker, PeriodGrid } from "../src/components/month-picker.tsx";
import { TimeList, TimePicker } from "../src/components/time-picker.tsx";
import { TimeRangePicker } from "../src/components/time-range-picker.tsx";
import { WeekPicker, getWeekOf } from "../src/components/week-picker.tsx";
import { YearPicker } from "../src/components/year-picker.tsx";
import * as helpers from "../src/lib/date-helpers.ts";
import * as formsArea from "../src/areas/forms-inputs.ts";
import { fromZonedWallTime, toZonedWallTime } from "../src/lib/format.ts";

const bad = new Date("x");

/** Renders on the server and in the client; fails on a throw (React reports render errors through console.error). */
function renderBoth(ui: React.ReactElement) {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    expect(() => renderToString(ui)).not.toThrow();
    const result = render(ui);
    expect(errors.mock.calls.flat().join(" ")).not.toMatch(/Invalid time value|Invalid time zone|RangeError/);
    return result;
  } finally {
    errors.mockRestore();
    warn.mockRestore();
  }
}

const hidden = (container: HTMLElement, name: string) => (container.querySelector(`input[name="${name}"]`) as HTMLInputElement | null)?.value;
const segment = (container: HTMLElement, type: string, nth = 0) => container.querySelectorAll<HTMLElement>(`[role=spinbutton][data-type=${type}]`)[nth]!;

describe("A1: invalid month, today and time zone never crash", () => {
  it("Calendar with an invalid month, defaultMonth or today renders", () => {
    renderBoth(<Calendar mode="single" month={bad} />);
    renderBoth(<Calendar mode="single" defaultMonth={bad} />);
    renderBoth(<Calendar mode="single" today={bad} />);
  });

  it("an invalid time zone falls back instead of throwing", () => {
    renderBoth(<Calendar mode="single" timeZone="Foo/Bar" today={new Date(2026, 2, 1)} />);
    renderBoth(<DateTimePicker timeZone="Foo/Bar" defaultValue={new Date(Date.UTC(2026, 2, 1, 10, 30))} />);
    renderBoth(<DateField granularity="minute" timeZone="Foo/Bar" defaultValue={new Date(2026, 2, 1, 10, 30)} />);
    renderBoth(
      <LocaleProvider timeZone="Foo/Bar">
        <DatePicker granularity="minute" defaultValue={new Date(2026, 2, 1, 10, 30)} />
      </LocaleProvider>,
    );
  });

  it("zone helpers keep years below 100", () => {
    const wall = new Date(2000, 2, 1, 10, 30);
    wall.setFullYear(99);
    const instant = fromZonedWallTime(wall, "UTC");
    expect(instant.getUTCFullYear()).toBe(99);
    expect(toZonedWallTime(instant, "UTC").getFullYear()).toBe(99);
  });
});

describe("A2: pure helpers are server-safe and presets are plain data", () => {
  it("lib/date-helpers has no client boundary, and the area entry exports its functions directly", () => {
    const source = readFileSync(join(process.cwd(), "src/lib/date-helpers.ts"), "utf8");
    expect(source).not.toMatch(/^\s*["']use client["']/m);
    expect(formsArea.dateRangePresets).toBe(helpers.dateRangePresets);
    expect(formsArea.formatMonthValue).toBe(helpers.formatMonthValue);
    expect(formsArea.getWeekOf).toBe(helpers.getWeekOf);
    expect(formsArea.formatTimeValue).toBe(helpers.formatTimeValue);
    expect(formsArea.formatTimeSpan).toBe(helpers.formatTimeSpan);
    expect(formsArea.resolvePreset).toBe(helpers.resolvePreset);
  });

  it("dateRangePresets and datePresets survive serialisation (no functions) and resolve from the clock", () => {
    const presets = [
      helpers.dateRangePresets.lastDays(7),
      helpers.dateRangePresets.today(),
      helpers.dateRangePresets.thisMonth(),
      helpers.dateRangePresets.lastMonth(),
      helpers.dateRangePresets.yearToDate(),
    ];
    expect(JSON.parse(JSON.stringify(presets))).toEqual(presets);
    const now = new Date(2026, 2, 15, 13);
    expect(helpers.resolvePreset(presets[0]!.value, "range", now)).toEqual({ from: new Date(2026, 2, 9), to: new Date(2026, 2, 15) });
    expect(helpers.resolvePreset(presets[3]!.value, "range", now)).toEqual({ from: new Date(2026, 1, 1), to: new Date(2026, 1, 28) });
    const today = helpers.datePresets.today();
    expect(JSON.parse(JSON.stringify(today))).toEqual(today);
    expect(helpers.resolvePreset(today.value, "date", now)).toEqual(new Date(2026, 2, 15));
    expect(helpers.resolvePreset(helpers.datePresets.inDays(3).value, "date", now)).toEqual(new Date(2026, 2, 18));
  });

  it("a DatePicker preset given as plain data picks its day", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<DatePicker presets={[helpers.datePresets.today()]} onValueChange={onValueChange} />);
    await userEvent.click(container.querySelector("[data-slot=date-picker-button]")!);
    await userEvent.click(screen.getByRole("button", { name: "Today" }));
    const picked = onValueChange.mock.calls[0]![0] as Date;
    const now = new Date();
    expect([picked.getFullYear(), picked.getMonth(), picked.getDate()]).toEqual([now.getFullYear(), now.getMonth(), now.getDate()]);
  });
});

describe("A3: TimeList step is guarded", () => {
  const count = (container: HTMLElement) => container.querySelectorAll("[role=option]").length;
  it("0, NaN and negative steps fall back to 30; tiny steps to one minute", () => {
    for (const step of [0, Number.NaN, -30, Number.POSITIVE_INFINITY]) {
      const { container, unmount } = render(<TimeList value={null} onSelect={() => {}} step={step} />);
      expect(count(container)).toBe(48);
      unmount();
    }
    const { container } = render(<TimeList value={null} onSelect={() => {}} step={0.001} />);
    expect(count(container)).toBe(1440);
  });
});

describe("M1: TimeRangePicker reads invalid ends as empty", () => {
  it("NaN and 25:99 are not shown nor sent", () => {
    const { container } = renderBoth(
      <TimeRangePicker name="tr" defaultValue={{ start: { hour: Number.NaN, minute: Number.NaN }, end: { hour: 25, minute: 99 } }} />,
    );
    expect(hidden(container, "tr.start")).toBe("");
    expect(hidden(container, "tr.end")).toBe("");
    expect(container.querySelector("[data-slot=time-range-picker-duration]")).toBeNull();
  });

  it("a fractional hour is empty, so no duration from an empty-looking start", () => {
    const { container } = render(<TimeRangePicker name="tr" value={{ start: { hour: 9.5, minute: 0 }, end: { hour: 17, minute: 0 } }} />);
    expect(hidden(container, "tr.start")).toBe("");
    expect(hidden(container, "tr.end")).toBe("17:00");
    expect(container.querySelector("[data-slot=time-range-picker-duration]")).toBeNull();
  });
});

describe("M2: disabled is honoured inline and while open", () => {
  it("inline MonthPicker, YearPicker and WeekPicker don't pick when disabled", async () => {
    const onMonth = vi.fn();
    const { unmount } = render(<MonthPicker variant="inline" disabled defaultValue={{ year: 2026, month: 1 }} onValueChange={onMonth} />);
    await userEvent.click(screen.getByRole("button", { name: /April 2026/ }));
    expect(onMonth).not.toHaveBeenCalled();
    unmount();

    const onYear = vi.fn();
    const year = render(<YearPicker variant="inline" disabled defaultValue={2026} onValueChange={onYear} />);
    await userEvent.click(screen.getByRole("button", { name: "2027" }));
    expect(onYear).not.toHaveBeenCalled();
    year.unmount();

    const onWeek = vi.fn();
    const week = render(<WeekPicker variant="inline" disabled defaultValue={getWeekOf(new Date(2026, 2, 10))} onValueChange={onWeek} />);
    const day = week.container.querySelector<HTMLButtonElement>('button[data-day="2026-03-18"]')!;
    fireEvent.click(day);
    expect(onWeek).not.toHaveBeenCalled();
  });

  it.each([
    ["MonthPicker", (d: boolean) => <MonthPicker disabled={d} />, "[data-slot=month-picker]", "[data-slot=month-picker-content]"],
    ["YearPicker", (d: boolean) => <YearPicker disabled={d} />, "[data-slot=year-picker]", "[data-slot=year-picker-content]"],
    ["WeekPicker", (d: boolean) => <WeekPicker disabled={d} />, "[data-slot=week-picker]", "[data-slot=week-picker-content]"],
    ["TimePicker", (d: boolean) => <TimePicker disabled={d} />, "[data-slot=time-picker-button]", "[data-slot=time-picker-content]"],
    ["DateTimePicker", (d: boolean) => <DateTimePicker disabled={d} />, "[data-slot=date-picker-button]", "[data-slot=date-time-picker-content]"],
  ])("%s closes when it becomes disabled while open", async (_name, ui, trigger, content) => {
    const { container, rerender } = render(ui(false));
    await userEvent.click(container.querySelector(trigger)!);
    expect(document.querySelector(content)).not.toBeNull();
    rerender(ui(true));
    expect(document.querySelector(content)).toBeNull();
  });
});

describe("M3: form reset works without a name", () => {
  const resetForm = (container: HTMLElement) => act(() => container.querySelector("form")!.reset());

  it("DateField and TimeField go back to their default", async () => {
    const { container } = render(
      <form>
        <DateField aria-label="Date" defaultValue={new Date(2026, 2, 1)} />
        <TimeField aria-label="Time" defaultValue={{ hour: 9, minute: 0 }} />
      </form>,
    );
    segment(container, "month").focus();
    await userEvent.keyboard("{ArrowUp}");
    segment(container, "hour").focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(segment(container, "month").textContent).toBe("04");
    resetForm(container);
    expect(segment(container, "month").textContent).toBe("03");
    expect(segment(container, "hour").getAttribute("aria-valuenow")).toBe("9");
  });

  it("MonthPicker, YearPicker and WeekPicker (inline) go back to their default", async () => {
    const { container } = render(
      <form>
        <MonthPicker variant="inline" defaultValue={{ year: 2026, month: 1 }} />
        <YearPicker variant="inline" defaultValue={2026} />
        <WeekPicker variant="inline" defaultValue={getWeekOf(new Date(2026, 2, 10))} />
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: /April 2026/ }));
    await userEvent.click(screen.getByRole("button", { name: "2027" }));
    fireEvent.click(container.querySelector<HTMLButtonElement>('button[data-day="2026-03-18"]')!);
    expect(screen.getByRole("button", { name: /April 2026/ })).toHaveAttribute("aria-pressed", "true");
    resetForm(container);
    expect(screen.getByRole("button", { name: /January 2026/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "2026" })).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector('button[data-day="2026-03-10"]')).toHaveAttribute("data-range-middle");
  });

  it("DateRangePicker, TimeRangePicker and the DatePicker button variant go back to their default", async () => {
    const { container } = render(
      <form>
        <DateRangePicker defaultValue={{ from: new Date(2026, 2, 1), to: new Date(2026, 2, 5) }} />
        <TimeRangePicker defaultValue={{ start: { hour: 9, minute: 0 }, end: { hour: 17, minute: 0 } }} />
        <DatePicker variant="button" defaultValue={new Date(2026, 2, 1)} presets={[{ label: "Fixed", value: new Date(2026, 5, 1) }]} />
      </form>,
    );
    // DateRangePicker: the start's month up.
    segment(container, "month", 0).focus();
    await userEvent.keyboard("{ArrowUp}");
    // TimeRangePicker: the start's hour up.
    segment(container, "hour", 0).focus();
    await userEvent.keyboard("{ArrowUp}");
    // DatePicker button: a preset.
    await userEvent.click(container.querySelector("[data-slot=date-picker-trigger]")!);
    await userEvent.click(screen.getByRole("button", { name: "Fixed" }));
    expect(container.querySelector("[data-slot=date-picker-trigger]")!.textContent).toMatch(/Jun/);
    resetForm(container);
    expect(segment(container, "month", 0).textContent).toBe("03");
    expect(segment(container, "hour", 0).getAttribute("aria-valuenow")).toBe("9");
    expect(container.querySelector("[data-slot=date-picker-trigger]")!.textContent).toMatch(/Mar/);
  });
});

describe("M4: paste and label click in segmented fields", () => {
  const paste = (el: HTMLElement, text: string) => fireEvent.paste(el, { clipboardData: { getData: () => text } });

  it("pasting a whole date fills every segment, in the locale's order or ISO", () => {
    const onValueChange = vi.fn();
    const { container } = render(<DateField aria-label="Date" onValueChange={onValueChange} />);
    paste(segment(container, "month"), "03/01/2026");
    expect(onValueChange).toHaveBeenLastCalledWith(new Date(2026, 2, 1));
    paste(segment(container, "day"), "2026-12-24");
    expect(onValueChange).toHaveBeenLastCalledWith(new Date(2026, 11, 24));
  });

  it("es-ES order and a time with pm", () => {
    const onDate = vi.fn();
    const onTime = vi.fn();
    const { container } = render(
      <LocaleProvider locale="es-ES">
        <DateField aria-label="Fecha" onValueChange={onDate} />
        <TimeField aria-label="Hora" onValueChange={onTime} hourCycle="h12" />
      </LocaleProvider>,
    );
    paste(segment(container, "day"), "3.1.2026");
    expect(onDate).toHaveBeenLastCalledWith(new Date(2026, 0, 3));
    paste(segment(container, "hour"), "9:05 pm");
    expect(onTime).toHaveBeenLastCalledWith({ hour: 21, minute: 5 });
  });

  it("text that isn't a date changes nothing", () => {
    const onValueChange = vi.fn();
    const { container } = render(<DateField aria-label="Date" onValueChange={onValueChange} />);
    paste(segment(container, "month"), "hello");
    paste(segment(container, "month"), "13/45/2026");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("clicking the FieldLabel focuses the first segment", async () => {
    const { container } = render(
      <Field>
        <FieldLabel>Start</FieldLabel>
        <DateField />
      </Field>,
    );
    await userEvent.click(screen.getByText("Start"));
    expect(document.activeElement).toBe(container.querySelectorAll("[role=spinbutton]")[0]);
  });
});

describe("M5: small years", () => {
  it("MonthPicker shows year 99 and pads the hidden year", () => {
    const { container } = render(<MonthPicker defaultValue={{ year: 99, month: 3 }} name="m" />);
    expect(container.querySelector("[data-slot=month-picker]")!.textContent).not.toMatch(/1999/);
    expect(hidden(container, "m")).toBe("0099-03");
    const r = render(<MonthPicker defaultValue={{ year: 999, month: 3 }} name="m2" />);
    expect(hidden(r.container, "m2")).toBe("0999-03");
  });

  it("YearPicker shows year 5 as 5, not 1905", () => {
    const { container } = render(<YearPicker defaultValue={5} />);
    expect(container.querySelector("[data-slot=year-picker]")!.textContent).not.toMatch(/1905/);
  });

  it("DateField emits a date in year 999", async () => {
    const onValueChange = vi.fn();
    const start = new Date(2000, 2, 1);
    start.setFullYear(999);
    const { container } = render(<DateField aria-label="Date" defaultValue={start} onValueChange={onValueChange} />);
    segment(container, "month").focus();
    await userEvent.keyboard("{ArrowUp}");
    const got = onValueChange.mock.calls.at(-1)![0] as Date;
    expect(got).not.toBeNull();
    expect([got.getFullYear(), got.getMonth(), got.getDate()]).toEqual([999, 3, 1]);
  });

  it("typing a year short then leaving commits it; mid-typing emits no date", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<DateField aria-label="Date" onValueChange={onValueChange} />);
    segment(container, "month").focus();
    await userEvent.keyboard("0301");
    await userEvent.keyboard("99");
    expect(onValueChange.mock.calls.every(([v]) => v === null)).toBe(true);
    await userEvent.tab();
    const got = onValueChange.mock.calls.at(-1)![0] as Date;
    expect(got?.getFullYear()).toBe(99);
  });
});

describe("M6: weeks, presets and spans are range-checked", () => {
  const week = (w: Partial<helpers.WeekValue>) => ({ ...getWeekOf(new Date(2026, 2, 10)), ...w });
  it.each([
    ["week 99", week({ week: 99 })],
    ["week 0.5", week({ week: 0.5 })],
    ["week 0", week({ week: 0 })],
    ["week 53 in a 52-week year", week({ year: 2025, week: 53 })],
    ["from after to", week({ from: new Date(2026, 2, 15), to: new Date(2026, 2, 9) })],
    ["a fractional year", week({ year: 2026.5 })],
  ])("WeekPicker reads %s as no week", (_name, value) => {
    const { container } = render(<WeekPicker defaultValue={value} name="w" />);
    expect(hidden(container, "w")).toBe("");
  });

  it("week 53 is kept in a year that has it (ISO 2026)", () => {
    const w = getWeekOf(new Date(2026, 11, 31));
    expect(w.week).toBe(53);
    const { container } = render(<WeekPicker defaultValue={w} name="w" />);
    expect(hidden(container, "w")).toBe("2026-W53");
  });

  it("lastDays below 1 is never an inverted or invalid range", () => {
    const now = new Date(2026, 2, 15);
    for (const n of [0, -3, Number.NaN]) {
      const range = helpers.resolvePreset(helpers.dateRangePresets.lastDays(n).value, "range", now) as { from: Date; to: Date };
      expect(range.from.getTime()).not.toBeNaN();
      expect(range.from.getTime()).toBeLessThanOrEqual(range.to.getTime());
    }
  });

  it("an inverted preset is put in order before it is confirmed", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <DateRangePicker
        name="r"
        onValueChange={onValueChange}
        presets={[{ label: "Backwards", value: { from: new Date(2026, 2, 20), to: new Date(2026, 2, 10) } }]}
      />,
    );
    await userEvent.click(container.querySelector("[data-slot=date-picker-button]")!);
    await userEvent.click(screen.getByRole("button", { name: "Backwards" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 2, 10), to: new Date(2026, 2, 20) });
    expect(hidden(container, "r.from")).toBe("2026-03-10");
    expect(hidden(container, "r.to")).toBe("2026-03-20");
  });

  it("formatTimeSpan never throws", () => {
    expect(() => helpers.formatTimeSpan(90.5)).not.toThrow();
    expect(helpers.formatTimeSpan(Number.POSITIVE_INFINITY)).toBe("");
    expect(helpers.formatTimeSpan(Number.NaN)).toBe("");
    const negative = helpers.formatTimeSpan(-90);
    expect(negative.startsWith("-")).toBe(true);
    expect(negative).toMatch(/1/);
    expect(negative).not.toMatch(/2/);
  });
});

describe("M7: the same start and end is a zero-length span", () => {
  it("22:00–22:00 is not overnight, and not invalid without overnight", () => {
    const range = { start: { hour: 22, minute: 0 }, end: { hour: 22, minute: 0 } };
    const { container } = render(<TimeRangePicker value={range} allowOvernight={false} />);
    const root = container.querySelector("[data-slot=time-range-picker]")!;
    expect(root).not.toHaveAttribute("data-overnight");
    expect(root).not.toHaveAttribute("data-invalid");
    expect(container.querySelector("[data-slot=time-range-picker-duration]")!.textContent).not.toMatch(/24|\+1/);
  });
});

describe("M8: a controlled open never shows a stale draft", () => {
  it("reopening via `open` starts from the current range", async () => {
    const march = { from: new Date(2026, 2, 10), to: new Date(2026, 2, 12) };
    const june = { from: new Date(2026, 5, 1), to: new Date(2026, 5, 5) };
    const ui = (value: typeof march, open: boolean) => <DateRangePicker variant="button" numberOfMonths={1} value={value} open={open} onOpenChange={() => {}} />;
    const { rerender } = render(ui(march, true));
    fireEvent.click(document.querySelector<HTMLButtonElement>('button[data-day="2026-03-20"]')!);
    expect(document.querySelector("[data-slot=date-range-picker-content]")!.textContent).toMatch(/Pick an end date/);
    rerender(ui(march, false));
    rerender(ui(june, false));
    rerender(ui(june, true));
    const content = document.querySelector("[data-slot=date-range-picker-content]")!;
    expect(content.textContent).not.toMatch(/Pick an end date/);
    expect(document.querySelector('button[data-day="2026-06-03"]')).not.toBeNull();
  });
});

describe("M9: keyboard in TimeList and PeriodGrid", () => {
  it("PageDown jumps an hour whatever the step", () => {
    const { container } = render(<TimeList value={{ hour: 9, minute: 0 }} step={30} onSelect={() => {}} locale="es-ES" />);
    const list = container.querySelector("[role=listbox]")!;
    expect(document.activeElement?.textContent).toBe("9:00");
    fireEvent.keyDown(list, { key: "PageDown" });
    expect(document.activeElement?.textContent).toBe("10:00");
    fireEvent.keyDown(list, { key: "PageUp" });
    expect(document.activeElement?.textContent).toBe("9:00");
  });

  it("arrows skip disabled cells instead of stopping", () => {
    const cells = Array.from({ length: 12 }, (_, i) => ({ key: String(i), label: `C${i}`, fullLabel: `Cell ${i}`, disabled: i === 4 || i === 5 }));
    render(<PeriodGrid title="T" cells={cells} onSelect={() => {}} onPrevious={() => {}} onNext={() => {}} previousLabel="Prev" nextLabel="Next" canPrevious={false} canNext={false} />);
    const cell = (i: number) => screen.getByRole("button", { name: `C${i}, Cell ${i}` });
    cell(3).focus();
    fireEvent.keyDown(cell(3), { key: "ArrowRight" });
    expect(document.activeElement).toBe(cell(6));
    cell(1).focus();
    fireEvent.keyDown(cell(1), { key: "ArrowDown" });
    expect(document.activeElement).toBe(cell(7));
  });
});
