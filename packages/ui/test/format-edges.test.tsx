import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider, useLocale } from "../src/components/locale-provider.tsx";
import { formatBytes, formatPercent, parseNumberInput } from "../src/lib/format.ts";

describe("format edges", () => {
  it("formatBytes promotes when rounding reaches the next unit and skips non-numbers", () => {
    expect(formatBytes(999_999, "en")).toBe("1 MB");
    expect(formatBytes(999_999, "es-ES")).toMatch(/^1 MB$/);
    expect(formatBytes(999, "en")).toBe("999 B");
    expect(formatBytes(1_500, "en")).toBe("1.5 kB");
    expect(formatBytes(Number.NaN)).toBe("");
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe("");
  });

  it("parseNumberInput rejects garbage instead of gluing digits", () => {
    expect(parseNumberInput("12abc34", "en-US")).toBeNull();
    expect(parseNumberInput("1.2.3", "en-US")).toBeNull();
    expect(parseNumberInput("1,234.5", "en-US")).toBe(1234.5);
    expect(parseNumberInput("1.234,5 €", "de-DE")).toBe(1234.5);
    expect(parseNumberInput("-12 kg", "en")).toBe(-12);
    expect(parseNumberInput("(5.00)", "en")).toBe(-5);
    expect(parseNumberInput("45%", "en", true)).toBe(0.45);
  });

  it("formatPercent keeps one decimal, as documented", () => {
    expect(formatPercent(0.256, "en")).toBe("25.6%");
  });

  it("LocaleProvider survives an underscore or an invalid tag", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let seen = "";
    function Probe() {
      seen = useLocale().locale;
      return null;
    }
    render(
      <LocaleProvider locale="es_ES">
        <Probe />
      </LocaleProvider>,
    );
    expect(seen).toBe("es-ES");
    render(
      <LocaleProvider locale="not a locale!!">
        <Probe />
      </LocaleProvider>,
    );
    expect(seen).toBe("en-US");
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
