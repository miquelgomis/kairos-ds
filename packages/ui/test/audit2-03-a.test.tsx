import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider, resolveLocale } from "../src/components/locale-provider.tsx";
import { TimeField } from "../src/components/date-field.tsx";
import type { DayOfWeek, HourCycle } from "../src/lib/format.ts";

describe("LocaleProvider validates week and hour settings", () => {
  it("an invalid hourCycle falls back to the locale's, with a warning, and the time field renders", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveLocale({ locale: "es-ES", hourCycle: "h99" as HourCycle }).hourCycle).toBe("h23");
    expect(warn).toHaveBeenCalled();
    expect(() =>
      render(
        <LocaleProvider locale="es-ES" hourCycle={"h99" as HourCycle}>
          <TimeField aria-label="t" defaultValue={{ hour: 13, minute: 30 }} />
        </LocaleProvider>,
      ),
    ).not.toThrow();
    warn.mockRestore();
  });

  it("h11/h24 map onto 12/24-hour; valid values are kept", () => {
    expect(resolveLocale({ locale: "es-ES", hourCycle: "h11" as HourCycle }).hourCycle).toBe("h12");
    expect(resolveLocale({ locale: "en-US", hourCycle: "h24" as HourCycle }).hourCycle).toBe("h23");
    expect(resolveLocale({ locale: "es-ES", hourCycle: "h12" }).hourCycle).toBe("h12");
    expect(resolveLocale({ locale: "es-ES", weekStartsOn: 0, firstWeekContainsDate: 1 })).toMatchObject({ weekStartsOn: 0, firstWeekContainsDate: 1 });
  });

  it("weekStartsOn 7 and firstWeekContainsDate 7 fall back to the locale's", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = resolveLocale({ locale: "es-ES", weekStartsOn: 7 as DayOfWeek, firstWeekContainsDate: 7 as 1 | 4 });
    expect(r.weekStartsOn).toBe(1);
    expect(r.firstWeekContainsDate).toBe(4);
    expect(resolveLocale({ locale: "en-US", weekStartsOn: 1.5 as DayOfWeek }).weekStartsOn).toBe(0);
    warn.mockRestore();
  });
});
