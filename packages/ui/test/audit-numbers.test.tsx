import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { parseNumberInput } from "../src/lib/format.ts";
import { NumberField } from "../src/components/number-field.tsx";
import { CurrencyInput } from "../src/components/currency-input.tsx";
import { PercentInput } from "../src/components/percent-input.tsx";
import { UnitInput } from "../src/components/unit-input.tsx";
import { Combobox } from "../src/components/combobox.tsx";
import { SearchInput } from "../src/components/search-input.tsx";
import { PasswordInput } from "../src/components/password-input.tsx";
import { SecretField } from "../src/components/secret-field.tsx";
import { InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS } from "../src/components/input-otp.tsx";

function paste(el: Element, text: string) {
  fireEvent.paste(el, { clipboardData: { getData: () => text } });
}

async function resetForm(form: HTMLFormElement) {
  await act(async () => {
    form.reset();
  });
}

// ── M11: one parse rule for typed and pasted numbers, whatever the locale ──
//
// Both "." and ",": the last one is the decimal point. One mark repeated: grouping (last group of 3).
// One mark once: grouping only when it is the locale's own group separator followed by exactly three
// digits; otherwise the decimal point. Spaces and apostrophes before three digits group.
const PARSE_TABLE: [locale: string, text: string, expected: number | null][] = [
  // es-ES: "," decimal, "." group
  ["es-ES", "12,5", 12.5],
  ["es-ES", "12.5", 12.5], // numpad dot: decimal, not 125
  ["es-ES", "1.234", 1234], // the locale's own grouping
  ["es-ES", "1.234,56", 1234.56],
  ["es-ES", "1,234.56", 1234.56], // pasted from en-US
  ["es-ES", "1234.56", 1234.56], // pasted from a spreadsheet
  ["es-ES", "1.234.567", 1234567],
  ["es-ES", "0.125", 0.125],
  // en-US: "." decimal, "," group
  ["en-US", "12.5", 12.5],
  ["en-US", "1,234", 1234],
  ["en-US", "1,234.56", 1234.56],
  ["en-US", "1.234,56", 1234.56], // pasted from de-DE
  ["en-US", "12,5", 12.5],
  ["en-US", "1.2.3", null],
  ["en-US", "12abc34", null],
  // de-DE
  ["de-DE", "1.234,5 €", 1234.5],
  ["de-DE", "12.5", 12.5],
  ["de-DE", "1,234.56", 1234.56],
  // fr-FR: narrow no-break space groups, "," decimal
  ["fr-FR", "1 234,56", 1234.56],
  ["fr-FR", "1 234,56", 1234.56],
  ["fr-FR", "1 234 567", 1234567],
  ["fr-FR", "12.5", 12.5],
  ["fr-FR", "1,234.56", 1234.56],
  // de-CH: apostrophe groups, "." decimal
  ["de-CH", "1'234.5", 1234.5],
  ["de-CH", "1’234.5", 1234.5],
  ["de-CH", "12,5", 12.5],
  ["de-CH", "1.234,56", 1234.56],
  // en-IN: lakh grouping
  ["en-IN", "12,34,567.5", 1234567.5],
  ["en-IN", "1,00,000", 100000],
  ["en-IN", "12,5", 12.5],
];

describe("M11 parseNumberInput: the other locale's decimal separator keeps the size", () => {
  it.each(PARSE_TABLE)("%s reads %j as %s", (locale, text, expected) => {
    expect(parseNumberInput(text, locale)).toBe(expected);
  });

  it.each(PARSE_TABLE.filter(([, , n]) => n !== null))("NumberField in %s commits typed %j as %s", async (locale, text, expected) => {
    const onChange = vi.fn();
    render(<NumberField aria-label="n" locale={locale} step={0.001} stepper={false} onValueChange={onChange} />);
    const input = screen.getByRole("spinbutton");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: text } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(Number(expected!.toFixed(3)));
  });

  it("NumberField in es-ES: the numpad dot typed key by key is a decimal point", async () => {
    const onChange = vi.fn();
    render(<NumberField aria-label="n" locale="es-ES" step={0.1} onValueChange={onChange} />);
    const input = screen.getByRole("spinbutton");
    await userEvent.click(input);
    await userEvent.keyboard("12.5{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(12.5);
  });

  it.each([
    ["es-ES", "1234.56", 1234.56],
    ["es-ES", "1,234.56", 1234.56],
    ["en-US", "1.234,56", 1234.56],
    ["fr-FR", "1 234,56", 1234.56],
    ["de-CH", "1'234.56", 1234.56],
    ["en-IN", "12,34,567.50", 1234567.5],
  ])("CurrencyInput in %s keeps the size of pasted %j", (locale, text, expected) => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Amount" locale={locale} currency="EUR" onValueChange={onChange} />);
    const input = screen.getByRole("textbox");
    input.focus();
    paste(input, text);
    expect(onChange).toHaveBeenLastCalledWith(expected);
  });

  it("CurrencyInput in es-ES: a typed numpad dot is the decimal point", async () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Amount" locale="es-ES" currency="EUR" onValueChange={onChange} />);
    await userEvent.click(screen.getByRole("textbox"));
    await userEvent.keyboard("12.5");
    expect(onChange).toHaveBeenLastCalledWith(12.5);
  });
});

// ── M10: documented decimals survive without a step ──

describe("M10 PercentInput and UnitInput keep their decimals", () => {
  it.each([
    [2, "12.34", 0.1234],
    [1, "12.5", 0.125],
  ])("PercentInput fractionDigits=%s keeps typed %s", (fractionDigits, typed, ratio) => {
    const onChange = vi.fn();
    render(<PercentInput aria-label="p" locale="en-US" fractionDigits={fractionDigits} onValueChange={onChange} />);
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: typed } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(ratio);
    expect(input.value).toBe(`${typed}%`);
  });

  it("PercentInput in percent mode keeps 12.34", () => {
    const onChange = vi.fn();
    render(<PercentInput aria-label="p" locale="en-US" valueMode="percent" fractionDigits={2} onValueChange={onChange} />);
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "12.34" } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(12.34);
    expect(input.value).toBe("12.34%");
  });

  it("PercentInput arrows still move by 1% and keep the digits", async () => {
    const onChange = vi.fn();
    render(<PercentInput aria-label="p" locale="en-US" fractionDigits={2} defaultValue={0.1234} onValueChange={onChange} />);
    const input = screen.getByRole("spinbutton");
    input.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith(0.1334);
  });

  it("UnitInput keeps 1.5 with the default two digits", () => {
    const onChange = vi.fn();
    render(<UnitInput aria-label="d" locale="en-US" units={["kilometer"]} onValueChange={onChange} />);
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "1.5" } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith({ amount: 1.5, unit: "kilometer" });
  });

  it("a hostile digit count does not throw", () => {
    expect(() => render(<PercentInput aria-label="p" fractionDigits={-3} />)).not.toThrow();
    expect(() => render(<UnitInput aria-label="d" units={["meter"]} maximumFractionDigits={Number.NaN} />)).not.toThrow();
  });
});

// ── M3: form reset without a name, derived state, composed values ──

describe("M3 form reset", () => {
  it("NumberField without a name goes back to defaultValue", async () => {
    const { container } = render(
      <form>
        <NumberField aria-label="n" defaultValue={5} locale="en-US" />
      </form>,
    );
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "9" } });
    fireEvent.blur(input);
    expect(input.value).toBe("9");
    await resetForm(container.querySelector("form")!);
    expect(input.value).toBe("5");
  });

  it("CurrencyInput without a name goes back to defaultValue", async () => {
    const { container } = render(
      <form>
        <CurrencyInput aria-label="a" defaultValue={10} locale="en-US" currency="USD" />
      </form>,
    );
    const input = screen.getByRole("textbox") as HTMLInputElement;
    input.focus();
    fireEvent.change(input, { target: { value: "25", selectionStart: 2 } });
    fireEvent.blur(input);
    expect(input.value).toBe("25.00");
    await resetForm(container.querySelector("form")!);
    expect(input.value).toBe("10.00");
  });

  it.each(["ratio", "percent"] as const)("PercentInput (%s) without a name goes back to defaultValue", async (valueMode) => {
    const { container } = render(
      <form>
        <PercentInput aria-label="p" locale="en-US" valueMode={valueMode} defaultValue={valueMode === "ratio" ? 0.2 : 20} />
      </form>,
    );
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "50" } });
    fireEvent.blur(input);
    expect(input.value).toBe("50%");
    await resetForm(container.querySelector("form")!);
    expect(input.value).toBe("20%");
  });

  it("UnitInput without a name goes back to defaultValue", async () => {
    const { container } = render(
      <form>
        <UnitInput aria-label="d" locale="en-US" units={["kilometer"]} defaultValue={{ amount: 10, unit: "kilometer" }} />
      </form>,
    );
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "11" } });
    fireEvent.blur(input);
    await resetForm(container.querySelector("form")!);
    expect(input.value).toBe("10");
  });

  it("UnitInput with a name resets amount and unit together, without emitting", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <form>
        <UnitInput aria-label="d" name="dist" locale="en-US" units={["kilometer", "mile"]} defaultValue={{ amount: 10, unit: "kilometer" }} onValueChange={onChange} />
      </form>,
    );
    const form = container.querySelector("form")!;
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "11" } });
    fireEvent.blur(input);
    // Radix's native select inside the form: the same path autofill takes.
    fireEvent.change(container.querySelector("select")!, { target: { value: "mile" } });
    await waitFor(() => expect(new FormData(form).get("dist.unit")).toBe("mile"));
    expect(new FormData(form).get("dist")).toBe("11");
    onChange.mockClear();
    await resetForm(form);
    expect(new FormData(form).get("dist")).toBe("10");
    expect(new FormData(form).get("dist.unit")).toBe("kilometer");
    expect(input.value).toBe("10");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("Combobox without a name goes back to defaultValue", async () => {
    const { container } = render(
      <form>
        <Combobox aria-label="Fruit" defaultValue="apple" options={[{ value: "apple", label: "Apple" }, { value: "pear", label: "Pear" }]} />
      </form>,
    );
    const trigger = screen.getByRole("combobox");
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("option", { name: "Pear" }));
    expect(trigger).toHaveTextContent("Pear");
    await resetForm(container.querySelector("form")!);
    expect(trigger).toHaveTextContent("Apple");
  });

  it("SearchInput goes back to defaultValue and posts it", async () => {
    const { container } = render(
      <form>
        <SearchInput name="q" defaultValue="tea" aria-label="Search" />
      </form>,
    );
    const form = container.querySelector("form")!;
    const input = screen.getByRole("searchbox") as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, "coffee");
    expect(new FormData(form).get("q")).toBe("coffee");
    await resetForm(form);
    expect(input.value).toBe("tea");
    expect(new FormData(form).get("q")).toBe("tea");
  });

  it("PasswordInput's strength meter resets with the field", async () => {
    const { container } = render(
      <form>
        <PasswordInput aria-label="Password" strength />
      </form>,
    );
    const input = container.querySelector("input")!;
    await userEvent.type(input, "Correct-Horse-Battery-9");
    expect(container.querySelector("[data-slot=password-input-meter]")).not.toBeNull();
    await resetForm(container.querySelector("form")!);
    expect(input.value).toBe("");
    expect(container.querySelector("[data-slot=password-input-meter]")).toBeNull();
    expect(screen.queryByText("Strong")).toBeNull();
  });
});

// ── M12: readOnly cannot be bypassed ──

describe("M12 readOnly", () => {
  it("SearchInput: Escape and Clear leave read-only text alone", async () => {
    const onChange = vi.fn();
    render(<SearchInput aria-label="Search" defaultValue="tea" readOnly onValueChange={onChange} />);
    const input = screen.getByRole("searchbox") as HTMLInputElement;
    input.focus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Clear search" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe("tea");
  });

  it("CurrencyInput: the currency selector is locked and the numpad dot edits nothing", async () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="a" readOnly defaultValue={5} locale="es-ES" currency="EUR" currencies={["EUR", "USD"]} onValueChange={onChange} />);
    expect(screen.getByRole("combobox", { name: "Currency" })).toBeDisabled();
    const input = screen.getByRole("textbox");
    input.focus();
    fireEvent.keyDown(input, { key: "." });
    paste(input, "9");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("UnitInput: the unit selector is locked and the amount is read-only", () => {
    render(<UnitInput aria-label="d" readOnly units={["kilometer", "mile"]} />);
    expect(screen.getByRole("combobox", { name: "Unit" })).toBeDisabled();
    expect(screen.getByRole("spinbutton")).toHaveAttribute("readonly");
  });
});

// ── M13: once after mount ──

describe("M13 SecretField once", () => {
  it("turning `once` on after mount reveals the secret", () => {
    const { rerender, container } = render(<SecretField label="Secret key" value="secretvalue1234" />);
    expect(container.querySelector("[data-slot=secret-field]")).toHaveAttribute("data-state", "masked");
    rerender(<SecretField label="Secret key" value="secretvalue1234" once />);
    expect(container.querySelector("[data-slot=secret-field]")).toHaveAttribute("data-state", "revealed");
    expect(container.querySelector("[data-slot=secret-field-value]")).toHaveTextContent("secretvalue1234");
  });
});

// ── M14: pasted codes with separators ──

describe("M14 InputOTP paste", () => {
  it.each(["123 456", "123-456", " 123456 ", "123–456"])("accepts %j", (text) => {
    const onChange = vi.fn();
    const { container } = render(
      <InputOTP maxLength={6} pattern={REGEXP_ONLY_DIGITS} onChange={onChange} aria-label="Code">
        <InputOTPGroup>
          {Array.from({ length: 6 }, (_, i) => (
            <InputOTPSlot key={i} index={i} />
          ))}
        </InputOTPGroup>
      </InputOTP>,
    );
    const input = container.querySelector("input")!;
    input.focus();
    paste(input, text);
    expect(onChange).toHaveBeenLastCalledWith("123456");
  });

  it("still rejects a code that breaks the pattern", () => {
    const onChange = vi.fn();
    const { container } = render(
      <InputOTP maxLength={6} pattern={REGEXP_ONLY_DIGITS} onChange={onChange} aria-label="Code">
        <InputOTPGroup>
          <InputOTPSlot index={0} />
        </InputOTPGroup>
      </InputOTP>,
    );
    const input = container.querySelector("input")!;
    input.focus();
    paste(input, "12a456");
    expect(onChange).not.toHaveBeenCalled();
  });
});

