import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PercentInput } from "../../src/components/percent-input.tsx";
import { UnitInput } from "../../src/components/unit-input.tsx";
import { DateField, TimeField } from "../../src/components/date-field.tsx";
import { Slider } from "../../src/components/slider.tsx";

const fd = (form: HTMLFormElement) => Object.fromEntries(new FormData(form).entries());

describe("form.reset() gaps", () => {
  it("PercentInput valueMode=percent: reset posts the default again", async () => {
    const { container } = render(
      <form>
        <PercentInput name="pct" aria-label="Pct" valueMode="percent" defaultValue={25} />
      </form>,
    );
    const form = container.querySelector("form")!;
    const input = screen.getByRole("spinbutton", { name: "Pct" });
    await userEvent.clear(input);
    await userEvent.type(input, "40");
    fireEvent.blur(input);
    expect(fd(form).pct).toBe("40");
    act(() => form.reset());
    await new Promise((r) => setTimeout(r, 20));
    // A native field (and PercentInput in ratio mode) goes back to its default.
    expect(fd(form).pct).toBe("25");
  });

  it("UnitInput: reset brings the amount back to its default", async () => {
    const { container } = render(
      <form>
        <UnitInput name="dist" aria-label="Distance" units={["kilometer"]} defaultValue={{ amount: 5, unit: "kilometer" }} />
      </form>,
    );
    const form = container.querySelector("form")!;
    const input = screen.getByRole("spinbutton", { name: "Distance" });
    await userEvent.clear(input);
    await userEvent.type(input, "9");
    fireEvent.blur(input);
    expect(fd(form).dist).toBe("9");
    act(() => form.reset());
    await new Promise((r) => setTimeout(r, 20));
    expect(fd(form).dist).toBe("5");
  });

  it("DateField: reset brings the date back to its default", async () => {
    const { container } = render(
      <form>
        <DateField name="d" aria-label="Date" locale="en-US" defaultValue={new Date(2026, 4, 10)} />
      </form>,
    );
    const form = container.querySelector("form")!;
    expect(fd(form).d).toBe("2026-05-10");
    const day = container.querySelector('[data-type="day"]') as HTMLElement;
    fireEvent.keyDown(day, { key: "ArrowUp" });
    expect(fd(form).d).toBe("2026-05-11");
    act(() => form.reset());
    await new Promise((r) => setTimeout(r, 20));
    expect(fd(form).d).toBe("2026-05-10");
  });

  it("TimeField: reset brings the time back to its default", async () => {
    const { container } = render(
      <form>
        <TimeField name="t" aria-label="Time" locale="es-ES" defaultValue={{ hour: 9, minute: 0 }} />
      </form>,
    );
    const form = container.querySelector("form")!;
    const hour = container.querySelector('[data-type="hour"]') as HTMLElement;
    fireEvent.keyDown(hour, { key: "ArrowUp" });
    expect(fd(form).t).toBe("10:00");
    act(() => form.reset());
    await new Promise((r) => setTimeout(r, 20));
    expect(fd(form).t).toBe("09:00");
  });

});

import { LocaleProvider } from "../../src/components/locale-provider.tsx";
import { WeekPicker } from "../../src/components/week-picker.tsx";
import { DatePicker } from "../../src/components/date-picker.tsx";

// A zone west of the test machine, so local midnight there falls on the previous day.
const WEST = "Etc/GMT+12";
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The Wednesday of the calendar's third row, and the Monday and Sunday of its week. */
function midWeek(container: HTMLElement) {
  const days = [...container.querySelectorAll<HTMLButtonElement>("button[data-day]")];
  const button = days.find((b, i) => i >= 14 && new Date(`${b.dataset.day}T12:00:00`).getDay() === 3)!;
  const [y, m, d] = button.dataset.day!.split("-").map(Number) as [number, number, number];
  return { button, monday: new Date(y, m - 1, d - 2), sunday: new Date(y, m - 1, d + 4) };
}

describe("LocaleProvider timeZone with day-based pickers", () => {
  it("WeekPicker: the picked week's label shows the days that were picked", async () => {
    const { container } = render(
      <LocaleProvider locale="en-GB" timeZone={WEST}>
        <form>
          <WeekPicker variant="inline" name="w" />
        </form>
      </LocaleProvider>,
    );
    const { button, monday, sunday } = midWeek(container);
    fireEvent.click(button);
    const footer = container.querySelector("tfoot, [class*='pt-3']")!.textContent!;
    // en-GB weeks run Monday to Sunday: the label must start on that Monday and end on that Sunday.
    expect(footer).toMatch(new RegExp(`\\b${monday.getDate()}\\b.*\\b${sunday.getDate()}\\b`));
  });

  it("WeekPicker: the calendar highlights the picked week from Monday", async () => {
    const { container } = render(
      <LocaleProvider locale="en-GB" timeZone={WEST}>
        <WeekPicker variant="inline" />
      </LocaleProvider>,
    );
    const { button, monday } = midWeek(container);
    fireEvent.click(button);
    const start = container.querySelector("button[data-range-start]")?.getAttribute("data-day");
    expect(start).toBe(iso(monday));
  });

  it("DatePicker: a typed date is the one selected in the calendar", async () => {
    const { container } = render(
      <LocaleProvider locale="en-GB" timeZone={WEST}>
        <form>
          <DatePicker name="d" aria-label="Date" defaultValue={new Date(2026, 11, 16)} />
        </form>
      </LocaleProvider>,
    );
    expect(new FormData(container.querySelector("form")!).get("d")).toBe("2026-12-16");
    await userEvent.click(screen.getByRole("button", { name: "Choose from calendar" }));
    const selected = await waitFor(() => {
      const el = document.querySelector("button[data-selected-single]");
      expect(el).not.toBeNull();
      return el!;
    });
    expect(selected.getAttribute("data-day")).toBe("2026-12-16");
  });

});

import { MonthPicker } from "../../src/components/month-picker.tsx";
import { YearPicker } from "../../src/components/year-picker.tsx";

describe("PeriodGrid keyboard reach", () => {
  it("MonthPicker: with maxValue before this month, a month can still be reached with Tab", async () => {
    const now = new Date();
    // Last month: this month and later are disabled.
    const max = now.getMonth() === 0 ? { year: now.getFullYear() - 1, month: 12 } : { year: now.getFullYear(), month: now.getMonth() };
    render(<MonthPicker aria-label="Month" maxValue={max} />);
    await userEvent.click(screen.getByRole("button", { name: "Month" }));
    await waitFor(() => expect(document.querySelectorAll("[data-slot=period-grid-cell]").length).toBe(12));
    const cells = [...document.querySelectorAll<HTMLButtonElement>("[data-slot=period-grid-cell]")];
    // The one tab stop of the grid must be a month that can be picked.
    const stop = cells.find((c) => c.tabIndex === 0)!;
    expect(stop.disabled).toBe(false);
  });

  it("YearPicker: with maxValue last year, a year can still be reached with Tab", async () => {
    const thisYear = new Date().getFullYear();
    render(<YearPicker aria-label="Year" maxValue={thisYear - 1} />);
    await userEvent.click(screen.getByRole("button", { name: "Year" }));
    await waitFor(() => expect(document.querySelectorAll("[data-slot=period-grid-cell]").length).toBeGreaterThan(0));
    const cells = [...document.querySelectorAll<HTMLButtonElement>("[data-slot=period-grid-cell]")];
    const stop = cells.find((c) => c.tabIndex === 0)!;
    expect(stop.disabled).toBe(false);
  });
});

import { DateRangePicker } from "../../src/components/date-range-picker.tsx";
import type { DateRange } from "react-day-picker";

describe("DateRangePicker controlled contract", () => {
  it("clearing the controlled value (onValueChange's own undefined) empties the picker", async () => {
    function Demo() {
      const [range, setRange] = React.useState<DateRange | undefined>(undefined);
      return (
        <form>
          <DateRangePicker name="r" aria-label="Dates" value={range} onValueChange={setRange} />
          <button type="button" onClick={() => setRange(undefined)}>Clear</button>
        </form>
      );
    }
    const { container } = render(<Demo />);
    const form = container.querySelector("form")!;
    await userEvent.click(screen.getByRole("button", { name: "Choose from calendar" }));
    const days = await waitFor(() => {
      const all = [...document.querySelectorAll<HTMLButtonElement>("button[data-day]")];
      expect(all.length).toBeGreaterThan(20);
      return all;
    });
    const from = days[15]!.dataset.day!;
    await userEvent.click(days[15]!);
    await userEvent.click(document.querySelector(`button[data-day="${days[17]!.dataset.day}"]`) as HTMLButtonElement);
    expect(new FormData(form).get("r.from")).toBe(from);
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(new FormData(form).get("r.from")).toBe("");
    expect(new FormData(form).get("r.to")).toBe("");
  });
});

import { ChoiceCard, ChoiceCardGroup } from "../../src/components/choice-card.tsx";

describe("form.reset() with Radix-based choices", () => {
  it("ChoiceCardGroup checkbox: reset restores the default cards", async () => {
    const { container } = render(
      <form>
        <ChoiceCardGroup type="checkbox" name="f" aria-label="Features" defaultValue={["a"]}>
          <ChoiceCard value="a" title="A" />
          <ChoiceCard value="b" title="B" />
          <ChoiceCard value="c" title="C" />
        </ChoiceCardGroup>
      </form>,
    );
    const form = container.querySelector("form")!;
    await userEvent.click(screen.getByRole("checkbox", { name: "B" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "C" }));
    expect(new FormData(form).getAll("f")).toEqual(["a", "b", "c"]);
    act(() => form.reset());
    await new Promise((r) => setTimeout(r, 20));
    expect(new FormData(form).getAll("f")).toEqual(["a"]);
    expect(screen.getByRole("checkbox", { name: "B" })).toHaveAttribute("aria-checked", "false");
  });

});

import { CheckboxMatrix } from "../../src/components/checkbox-matrix.tsx";

describe("CheckboxMatrix inside a form", () => {
  it("form.reset() never leaves a combination the person never had", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <CheckboxMatrix
          caption="Notifications"
          columns={[{ id: "email", label: "Email" }, { id: "push", label: "Push" }]}
          groups={[{ id: "g", rows: [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }] }]}
          groupToggles={false}
          onValueChange={onValueChange}
        />
        <button type="reset">Cancel</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "A, Email" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "B, Email" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "C, Email" }));
    const before = { a: ["email"], b: ["email"], c: ["email"] };
    expect(onValueChange).toHaveBeenLastCalledWith(before);
    act(() => container.querySelector("form")!.reset());
    await new Promise((r) => setTimeout(r, 20));
    const checked = ["A", "B", "C"].filter((n) => screen.getByRole("checkbox", { name: `${n}, Email` }).getAttribute("aria-checked") === "true");
    // Either back to nothing (the default) or untouched; never a mix.
    expect([[], ["A", "B", "C"]]).toContainEqual(checked);
  });
});

import { ColorPicker } from "../../src/components/color-picker.tsx";

describe("ColorPicker typing", () => {
  it("typing a six-digit hex code character by character gives that colour", async () => {
    const onValueChange = vi.fn();
    render(<ColorPicker defaultValue="#000000" onValueChange={onValueChange} formats={["hex"]} eyedropper={false} />);
    const input = screen.getByRole("textbox");
    await userEvent.clear(input);
    await userEvent.type(input, "#123456");
    expect(input).toHaveValue("#123456");
    expect(onValueChange).toHaveBeenLastCalledWith("#123456");
  });
});



import { TimePicker } from "../../src/components/time-picker.tsx";
import { TimeRangePicker } from "../../src/components/time-range-picker.tsx";
import { DateTimePicker } from "../../src/components/date-time-picker.tsx";
import { TaxonomyPicker } from "../../src/components/taxonomy-picker.tsx";
import { NotificationPreferences } from "../../src/components/notification-preferences.tsx";
import { PermissionsMatrix } from "../../src/components/permissions-matrix.tsx";

describe("form.reset() on the other pickers", () => {
  const resetForm = async (form: HTMLFormElement) => {
    act(() => form.reset());
    await new Promise((r) => setTimeout(r, 20));
  };

  it("MonthPicker, YearPicker and WeekPicker: reset posts the default again", async () => {
    const { container } = render(
      <form>
        <MonthPicker variant="inline" name="m" defaultValue={{ year: 2026, month: 5 }} />
        <YearPicker variant="inline" name="y" defaultValue={2026} />
        <WeekPicker variant="inline" name="w" locale="en-GB" defaultValue={{ year: 2026, week: 20, from: new Date(2026, 4, 11), to: new Date(2026, 4, 17) }} />
      </form>,
    );
    const form = container.querySelector("form")!;
    const grids = container.querySelectorAll("[data-slot=period-grid]");
    fireEvent.click(grids[0]!.querySelectorAll<HTMLButtonElement>("[data-slot=period-grid-cell]")[7]!);
    fireEvent.click([...grids[1]!.querySelectorAll<HTMLButtonElement>("[data-slot=period-grid-cell]")].find((c) => c.textContent !== "2026")!);
    fireEvent.click(container.querySelector<HTMLButtonElement>('button[data-day="2026-05-27"]')!);
    expect(fd(form).m).not.toBe("2026-05");
    expect(fd(form).y).not.toBe("2026");
    expect(fd(form).w).toBe("2026-W22");
    await resetForm(form);
    expect(fd(form)).toMatchObject({ m: "2026-05", y: "2026", w: "2026-W20" });
  });

  it("DatePicker, DateTimePicker and DateRangePicker: reset posts the default again", async () => {
    const { container } = render(
      <form>
        <DatePicker name="d" aria-label="Date" locale="en-US" defaultValue={new Date(2026, 4, 10)} />
        <DateTimePicker name="dt" aria-label="When" locale="en-US" timeZone="UTC" defaultValue={new Date(Date.UTC(2026, 4, 10, 9, 0))} />
        <DateRangePicker name="r" aria-label="Dates" locale="en-US" defaultValue={{ from: new Date(2026, 4, 10), to: new Date(2026, 4, 12) }} />
      </form>,
    );
    const form = container.querySelector("form")!;
    const before = fd(form);
    for (const day of container.querySelectorAll<HTMLElement>('[data-type="day"]')) fireEvent.keyDown(day, { key: "ArrowUp" });
    expect(fd(form).d).toBe("2026-05-11");
    expect(fd(form).dt).not.toBe(before.dt);
    expect(fd(form)["r.from"]).toBe("2026-05-11");
    await resetForm(form);
    expect(fd(form)).toEqual(before);
  });

  it("TimePicker and TimeRangePicker: reset posts the default again", async () => {
    const { container } = render(
      <form>
        <TimePicker name="t" aria-label="Time" locale="es-ES" defaultValue={{ hour: 9, minute: 0 }} />
        <TimeRangePicker name="tr" aria-label="Hours" locale="es-ES" defaultValue={{ start: { hour: 9, minute: 0 }, end: { hour: 17, minute: 0 } }} />
      </form>,
    );
    const form = container.querySelector("form")!;
    for (const hour of container.querySelectorAll<HTMLElement>('[data-type="hour"]')) fireEvent.keyDown(hour, { key: "ArrowUp" });
    expect(fd(form)).toMatchObject({ t: "10:00", "tr.start": "10:00", "tr.end": "18:00" });
    await resetForm(form);
    expect(fd(form)).toMatchObject({ t: "09:00", "tr.start": "09:00", "tr.end": "17:00" });
  });

  it("TaxonomyPicker: reset brings the default terms back", async () => {
    const { container } = render(
      <form>
        <TaxonomyPicker name="tags" terms={[{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }]} defaultValue={["a", "b"]} />
      </form>,
    );
    const form = container.querySelector("form")!;
    await userEvent.click(screen.getAllByRole("button", { name: /Alpha/ }).find((b) => b.closest("[data-slot=taxonomy-picker-chip]"))!);
    expect(new FormData(form).getAll("tags")).toEqual(["b"]);
    await resetForm(form);
    expect(new FormData(form).getAll("tags")).toEqual(["a", "b"]);
  });
});

describe("CheckboxMatrix wrappers inside a form", () => {
  it("NotificationPreferences: reset never leaves a mix", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <NotificationPreferences
          groups={[{ id: "g", label: "Updates", topics: [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }] }]}
          onValueChange={onValueChange}
        />
      </form>,
    );
    for (const n of ["A", "B", "C"]) await userEvent.click(screen.getByRole("checkbox", { name: `${n}, Email` }));
    const calls = onValueChange.mock.calls.length;
    act(() => container.querySelector("form")!.reset());
    await new Promise((r) => setTimeout(r, 20));
    const checked = ["A", "B", "C"].filter((n) => screen.getByRole("checkbox", { name: `${n}, Email` }).getAttribute("aria-checked") === "true");
    expect([[], ["A", "B", "C"]]).toContainEqual(checked);
    // No half-reset combination was reported either.
    for (const [v] of onValueChange.mock.calls.slice(calls)) expect([0, 3]).toContain(["a", "b", "c"].filter((k) => v[k]?.includes("email")).length);
  });

  it("PermissionsMatrix: reset never leaves a mix", async () => {
    const { container } = render(
      <form>
        <PermissionsMatrix
          roles={[{ id: "admin", label: "Admin" }, { id: "member", label: "Member" }]}
          groups={[{ id: "orders", label: "Orders", permissions: [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }] }]}
        />
      </form>,
    );
    for (const n of ["A", "B", "C"]) await userEvent.click(screen.getByRole("checkbox", { name: `${n}, Admin` }));
    act(() => container.querySelector("form")!.reset());
    await new Promise((r) => setTimeout(r, 20));
    const checked = ["A", "B", "C"].filter((n) => screen.getByRole("checkbox", { name: `${n}, Admin` }).getAttribute("aria-checked") === "true");
    expect([[], ["A", "B", "C"]]).toContainEqual(checked);
  });
});
