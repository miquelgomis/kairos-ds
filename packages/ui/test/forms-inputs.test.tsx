import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Calendar,
  Combobox,
  DatePicker,
  DateRangePicker,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadList,
  Form,
  FormActions,
  FormErrorSummary,
  FormSection,
  Input,
  LocaleProvider,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  NumberField,
  PasswordInput,
  Rating,
  SearchInput,
  SegmentedControl,
  SegmentedControlItem,
  Slider,
  TagInput,
  estimatePasswordStrength,
  formatFileSize,
  parseNumberInput,
} from "../src/index.ts";
import {
  CurrencyInput,
  DateField,
  DateTimePicker,
  MonthPicker,
  NumberFormat,
  PercentInput,
  PriceRange,
  RangeSlider,
  RelativeTime,
  TimeField,
  TimePicker,
  TimeRangePicker,
  UnitInput,
  WeekPicker,
  YearPicker,
  formatNumberAsTyped,
  getWeekOf,
  useLocale,
} from "../src/index.ts";
import * as fmt from "../src/lib/format.ts";
import { axeViolations } from "./axe.ts";

// input-otp probes the layout for password-manager badges; jsdom has no layout.
document.elementFromPoint ??= () => null;

const models = [
  { value: "swift", label: "Swift", description: "128k context", group: "Hosted" },
  { value: "deep", label: "Deep", description: "1M context", group: "Hosted" },
  { value: "local", label: "Local 8B", group: "Self-hosted", keywords: ["ollama"] },
];

describe("Slider", () => {
  it("moves with the keyboard, reads its Field label and formats aria-valuetext", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Field>
        <FieldLabel>Daily budget</FieldLabel>
        <Slider defaultValue={[40]} step={10} ticks={10} formatValue={(v) => `$${v}`} onValueChange={onChange} />
        <FieldDescription>Runs pause when it is spent.</FieldDescription>
      </Field>,
    );
    const thumb = await screen.findByRole("slider", { name: "Daily budget" });
    expect(thumb).toHaveAttribute("aria-valuetext", "$40");
    expect(thumb).toHaveAccessibleDescription("Runs pause when it is spent.");
    thumb.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith([50]);
    await userEvent.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith([100]);
    expect(container.querySelectorAll("[data-slot=slider-tick]")).toHaveLength(11);
    expect(container.querySelectorAll("[data-slot=slider-tick][data-state=active]")).toHaveLength(11);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("names both thumbs of a range", async () => {
    const { container } = render(<Slider aria-label="Price" defaultValue={[20, 80]} />);
    expect(screen.getByRole("slider", { name: "Price, minimum" })).toHaveAttribute("aria-valuenow", "20");
    expect(screen.getByRole("slider", { name: "Price, maximum" })).toHaveAttribute("aria-valuenow", "80");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("InputOTP", () => {
  it("fills slots from typing and calls onComplete", async () => {
    const onComplete = vi.fn();
    const { container } = render(
      <Field>
        <FieldLabel>Verification code</FieldLabel>
        <InputOTP maxLength={4} onComplete={onComplete}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot index={2} />
            <InputOTPSlot index={3} />
          </InputOTPGroup>
        </InputOTP>
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Verification code" });
    await userEvent.click(input);
    await userEvent.keyboard("4821");
    expect(onComplete).toHaveBeenCalledWith("4821");
    expect(container.querySelectorAll("[data-slot=input-otp-slot][data-filled]")).toHaveLength(4);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Calendar", () => {
  it("selects a day with the keyboard", async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Calendar mode="single" defaultMonth={new Date(2026, 2, 1)} onSelect={onSelect} />,
    );
    const day = screen.getByRole("button", { name: /March 10, 2026/ });
    day.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: /March 11, 2026/ })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onSelect.mock.calls[0]?.[0]).toEqual(new Date(2026, 2, 11));
    expect(await axeViolations(container)).toEqual([]);
  });

  it.each([
    ["en-US", "Sun"],
    ["es-ES", "lun"],
    ["de-DE", "Mo"],
    ["ja-JP", "日"],
    ["ar-EG", "س"],
  ])("starts the week where %s does", (locale, first) => {
    const { container } = render(
      <LocaleProvider locale={locale}>
        <Calendar mode="single" defaultMonth={new Date(2026, 2, 1)} />
      </LocaleProvider>,
    );
    const weekdays = container.querySelectorAll("thead th");
    expect(weekdays[0]?.textContent).toContain(first);
    // Arabic short names are too wide for a cell: narrow text, full name as the label.
    if (locale === "ar-EG") expect(weekdays[0]).toHaveAttribute("aria-label", "السبت");
  });

  it("prints days in the locale's digits", () => {
    render(
      <LocaleProvider locale="ar-EG">
        <Calendar mode="single" defaultMonth={new Date(2026, 2, 1)} />
      </LocaleProvider>,
    );
    expect(screen.getAllByRole("button", { name: /٢٠٢٦/ }).length).toBeGreaterThan(27);
  });
});

describe("DatePicker", () => {
  it("types a date in segments and picks presets from the calendar", async () => {
    const onChange = vi.fn();
    const { baseElement } = render(
      <Field>
        <FieldLabel>Run on</FieldLabel>
        <DatePicker presets={[{ label: "Launch day", value: new Date(2026, 5, 1) }]} onValueChange={onChange} />
      </Field>,
    );
    const group = await screen.findByRole("group", { name: "Run on" });
    const [month, day, year] = within(group).getAllByRole("spinbutton");
    expect(month).toHaveAccessibleName("month");
    month!.focus();
    await userEvent.keyboard("3");
    expect(day).toHaveFocus();
    await userEvent.keyboard("14");
    expect(year).toHaveFocus();
    await userEvent.keyboard("2026");
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 2, 14));

    await userEvent.click(screen.getByRole("button", { name: "Choose from calendar" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Launch day" }));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 5, 1));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(month).toHaveTextContent("06");
    expect(await axeViolations(baseElement)).toEqual([]);
  });

  it("keeps the button variant", async () => {
    render(<DatePicker variant="button" aria-label="Due" defaultValue={new Date(2026, 5, 1)} />);
    expect(screen.getByRole("button", { name: "Due" })).toHaveTextContent("Jun 1, 2026");
  });
});

describe("DateRangePicker", () => {
  it("commits a range only after two picks", async () => {
    const onChange = vi.fn();
    const { baseElement } = render(
      <DateRangePicker aria-label="Period" numberOfMonths={1} defaultValue={{ from: new Date(2026, 2, 2), to: new Date(2026, 2, 3) }} onValueChange={onChange} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Choose from calendar" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /March 10, 2026/ }));
    expect(onChange).not.toHaveBeenCalled();
    expect(dialog).toHaveTextContent("Pick an end date");
    await userEvent.click(within(dialog).getByRole("button", { name: /March 6, 2026/ }));
    expect(onChange).toHaveBeenCalledWith({ from: new Date(2026, 2, 6), to: new Date(2026, 2, 10) });
    expect(await axeViolations(baseElement)).toEqual([]);
  });

  it("lets its Field label and error reach the dates", async () => {
    const { container } = render(
      <Field invalid>
        <FieldLabel>Stay</FieldLabel>
        <DateRangePicker />
        <FieldError>Pick your dates.</FieldError>
      </Field>,
    );
    const label = container.querySelector("label")!;
    const target = document.getElementById(label.htmlFor);
    expect(target).not.toBeNull();
    expect(container.querySelector("[data-slot=date-range-picker]")!.contains(target)).toBe(true);
    await waitFor(() => expect(screen.getByRole("group", { name: "Stay" })).toHaveAccessibleDescription("Pick your dates."));
    for (const el of container.querySelectorAll("[data-slot=date-range-picker] [aria-invalid]")) expect(el).toHaveAttribute("aria-invalid", "true");
    expect(container.querySelectorAll("[data-slot=date-range-picker] [aria-invalid=true]").length).toBeGreaterThan(0);
  });

  it("types both ends", async () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="es-ES">
        <DateRangePicker aria-label="Periodo" onValueChange={onChange} />
      </LocaleProvider>,
    );
    const start = screen.getByRole("group", { name: "Start date" });
    const [day] = within(start).getAllByRole("spinbutton");
    day!.focus();
    await userEvent.keyboard("05042026");
    expect(onChange).toHaveBeenLastCalledWith({ from: new Date(2026, 3, 5), to: undefined });
  });
});

describe("Combobox", () => {
  it("filters and picks a single value with the keyboard", async () => {
    const onChange = vi.fn();
    const { baseElement } = render(
      <Field>
        <FieldLabel>Model</FieldLabel>
        <Combobox options={models} placeholder="Choose a model" onValueChange={onChange} />
      </Field>,
    );
    const trigger = screen.getByRole("combobox", { name: "Model" });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    const search = await screen.findByRole("combobox", { name: "Search…" });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.keyboard("ollama");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith("local");
    await waitFor(() => expect(trigger).toHaveTextContent("Local 8B"));
    expect(await axeViolations(baseElement)).toEqual([]);
  });

  it("keeps multiple picks as chips and removes the last with Backspace", async () => {
    const onChange = vi.fn();
    const { baseElement } = render(
      <Combobox multiple aria-label="Models" options={models} defaultValue={["swift"]} onValueChange={onChange} />,
    );
    expect(screen.getByRole("button", { name: "Remove Swift" })).toBeInTheDocument();
    const trigger = screen.getByRole("combobox", { name: "Models" });
    await userEvent.click(trigger);
    await screen.findByRole("listbox");
    await userEvent.click(screen.getByRole("option", { name: /Deep/ }));
    expect(onChange).toHaveBeenLastCalledWith(["swift", "deep"]);
    // Picking with the pointer keeps focus in the search field.
    expect(screen.getByRole("combobox", { name: "Search…" })).toHaveFocus();
    expect(screen.getByRole("option", { name: /Deep/ })).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith(["swift"]);
    expect(await axeViolations(baseElement)).toEqual([]);
  });
});

describe("InputGroup", () => {
  it("wires the Field and focuses the control from an addon", async () => {
    const onClick = vi.fn();
    const { container } = render(
      <Field invalid>
        <FieldLabel>Webhook</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput />
          <InputGroupAddon align="inline-end">
            <InputGroupButton onClick={onClick}>Test</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <FieldError>Use a public host.</FieldError>
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Webhook" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    await userEvent.click(screen.getByText("https://"));
    expect(input).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Test" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledOnce();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ButtonGroup", () => {
  it("groups buttons in tab order", async () => {
    const { container } = render(
      <ButtonGroup aria-label="Run">
        <ButtonGroupText>3 queued</ButtonGroupText>
        <Button>Run</Button>
        <ButtonGroupSeparator />
        <Button aria-label="More">⋯</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole("group", { name: "Run" })).toHaveAttribute("data-orientation", "horizontal");
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Run" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "More" })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("NumberField", () => {
  it("steps with keys, clamps typed values and formats currency", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Field>
        <FieldLabel>Spend cap</FieldLabel>
        <NumberField
          defaultValue={100}
          min={0}
          max={500}
          step={10}
          formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          onValueChange={onChange}
        />
      </Field>,
    );
    const input = screen.getByRole("spinbutton", { name: "Spend cap" });
    expect(input).toHaveValue("$100");
    input.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith(110);
    await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(onChange).toHaveBeenLastCalledWith(210);
    await userEvent.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith(500);
    expect(input).toHaveAttribute("aria-valuetext", "$500");
    await userEvent.clear(input);
    await userEvent.type(input, "1,234{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(500);
    await userEvent.clear(input);
    await userEvent.type(input, "47");
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(50);
    expect(screen.getByRole("button", { name: "Decrease" })).not.toBeDisabled();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("parses localized and percent input", () => {
    expect(parseNumberInput("$1,200.50")).toBe(1200.5);
    expect(parseNumberInput("1.200,5", "de")).toBe(1200.5);
    expect(parseNumberInput("15%", "en", true)).toBe(0.15);
    expect(parseNumberInput("-3")).toBe(-3);
    expect(parseNumberInput("")).toBeNull();
  });
});

describe("FileUpload", () => {
  it("accepts dropped files, rejects others and shows bytes and elapsed time", async () => {
    const added = vi.fn();
    const rejected = vi.fn();
    const { container } = render(
      <FileUpload accept=".pdf" maxSize={1000} onFilesAdded={added} onFilesRejected={rejected}>
        <FileUploadDropzone />
        <FileUploadList>
          <FileUploadItem name="plan.pdf" size={4_800_000} loaded={1_200_000} status="uploading" startedAt={Date.now() - 3000} onRemove={() => {}} />
        </FileUploadList>
      </FileUpload>,
    );
    const dropzone = screen.getByRole("button", { name: /Drop files or browse/ });
    const ok = new File(["x"], "brief.pdf", { type: "application/pdf" });
    const wrong = new File(["x"], "notes.txt", { type: "text/plain" });
    fireEvent.drop(dropzone, { dataTransfer: { files: [ok, wrong] } });
    expect(added).toHaveBeenCalledWith([ok]);
    expect(rejected.mock.calls[0]?.[0]?.[0]).toMatchObject({ reason: "type" });
    expect(screen.getByText(/1\.2 MB of 4\.8 MB · 3\.0 s/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Uploading plan.pdf" })).toHaveAttribute("aria-valuetext", expect.stringContaining("25%"));
    expect(screen.getByRole("button", { name: "Cancel plan.pdf" })).toBeInTheDocument();
    dropzone.focus();
    expect(dropzone).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("formats sizes", () => {
    expect(formatFileSize(18)).toBe("18 B");
    expect(formatFileSize(312_000)).toBe("312 kB");
    expect(formatFileSize(4_800_000)).toBe("4.8 MB");
  });
});

describe("TagInput", () => {
  it("adds on Enter and comma, removes with a double Backspace", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Field>
        <FieldLabel>Allowed domains</FieldLabel>
        <TagInput defaultValue={["docs.example.com"]} onValueChange={onChange} />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Allowed domains" });
    await userEvent.type(input, "api.example.com{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(["docs.example.com", "api.example.com"]);
    await userEvent.type(input, "cdn.example.com,");
    expect(onChange).toHaveBeenLastCalledWith(["docs.example.com", "api.example.com", "cdn.example.com"]);
    await userEvent.keyboard("{Backspace}");
    expect(container.querySelector("[data-state=armed]")).toHaveTextContent("cdn.example.com");
    await userEvent.keyboard("{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith(["docs.example.com", "api.example.com"]);
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "Remove api.example.com" })).toHaveFocus();
    await userEvent.keyboard("{Delete}");
    expect(onChange).toHaveBeenLastCalledWith(["docs.example.com"]);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("refuses duplicates", async () => {
    const onChange = vi.fn();
    render(<TagInput aria-label="Tags" defaultValue={["a"]} onValueChange={onChange} />);
    await userEvent.type(screen.getByRole("textbox", { name: "Tags" }), "a{Enter}");
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("Form", () => {
  it("focuses the first invalid field after submit", async () => {
    function Demo() {
      const [error, setError] = React.useState<string>();
      return (
        <Form
          aria-label="New agent"
          onSubmit={(event) => {
            event.preventDefault();
            setError("Name the agent.");
          }}
        >
          <FormSection legend="Basics">
            <Field invalid={!!error}>
              <FieldLabel>Name</FieldLabel>
              <Input name="name" />
              <FieldError>{error}</FieldError>
            </Field>
          </FormSection>
          <FormErrorSummary errors={error ? [{ target: "name", message: error }] : []} />
          <FormActions>
            <Button type="submit">Create</Button>
          </FormActions>
        </Form>
      );
    }
    const { container } = render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    const input = screen.getByRole("textbox", { name: "Name" });
    await waitFor(() => expect(input).toHaveFocus());
    expect(input).toHaveAccessibleDescription("Name the agent.");
    expect(screen.getByRole("alert")).toHaveTextContent("1 problem to fix");
    expect(screen.getByRole("group", { name: "Basics" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("SegmentedControl", () => {
  it("moves the choice with arrow keys and reads its Field label", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Field>
        <FieldLabel>Autonomy</FieldLabel>
        <SegmentedControl defaultValue="ask" onValueChange={onChange}>
          <SegmentedControlItem value="ask">Ask first</SegmentedControlItem>
          <SegmentedControlItem value="edits">Auto-edit</SegmentedControlItem>
          <SegmentedControlItem value="full">Full auto</SegmentedControlItem>
        </SegmentedControl>
      </Field>,
    );
    await screen.findByRole("radiogroup", { name: "Autonomy" });
    await userEvent.tab();
    expect(screen.getByRole("radio", { name: "Ask first" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    const edits = screen.getByRole("radio", { name: "Auto-edit" });
    expect(edits).toHaveFocus();
    // Radix checks on arrow-focus via a document keydown flag jsdom does not replay; Space is equivalent.
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith("edits");
    expect(screen.getByRole("radio", { name: "Auto-edit" })).toHaveAttribute("data-state", "checked");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Rating", () => {
  it("says it is required in the slider's description", () => {
    render(<Rating aria-label="Your rating" aria-describedby="hint" required />);
    const slider = screen.getByRole("slider", { name: "Your rating" });
    expect(slider).not.toHaveAttribute("aria-required");
    expect(slider.getAttribute("aria-describedby")).toMatch(/^hint /);
    expect(slider).toHaveAccessibleDescription("Required.");
  });

  it("is a slider with half steps", async () => {
    const onChange = vi.fn();
    const { container } = render(<Rating aria-label="Rate this answer" step={0.5} defaultValue={3} onValueChange={onChange} />);
    const slider = screen.getByRole("slider", { name: "Rate this answer" });
    slider.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith(3.5);
    await userEvent.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith(5);
    await userEvent.keyboard("2");
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(slider).toHaveAttribute("aria-valuetext", "2 out of 5 stars");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("reads as one image when read-only", async () => {
    const { container } = render(<Rating value={4.5} readOnly showValue count={128} />);
    expect(screen.getByRole("img", { name: "4.5 out of 5 stars" })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-fill=half]")).toHaveLength(1);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("SearchInput", () => {
  it("focuses on the shortcut, clears on Escape and searches on Enter", async () => {
    const onSearch = vi.fn();
    const { container } = render(<SearchInput aria-label="Search runs" shortcut="k" onSearch={onSearch} />);
    const input = screen.getByRole("searchbox", { name: "Search runs" });
    await userEvent.keyboard("{Control>}k{/Control}");
    expect(input).toHaveFocus();
    await userEvent.keyboard("deploy{Enter}");
    expect(onSearch).toHaveBeenCalledWith("deploy");
    expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(input).toHaveValue("");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("PasswordInput", () => {
  it("toggles visibility and describes strength", async () => {
    const { container } = render(
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput strength />
      </Field>,
    );
    const input = screen.getByLabelText("New password");
    expect(input).toHaveAttribute("type", "password");
    await userEvent.type(input, "short");
    expect(input).toHaveAccessibleDescription(expect.stringContaining("Strength:"));
    await userEvent.tab();
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(toggle).toHaveAccessibleName("Hide password");
    expect(input).toHaveAttribute("type", "text");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("estimates strength", () => {
    expect(estimatePasswordStrength("").score).toBe(0);
    expect(estimatePasswordStrength("password123").score).toBe(0);
    expect(estimatePasswordStrength("Tall-Ocean-Lamp-42").score).toBe(4);
  });
});



const LOCALES = ["en-US", "es-ES", "de-DE", "fr-FR", "ja-JP", "ar-EG"] as const;
const plain = (t: string) => fmt.toLatinDigits(t.replace(/[\u200e\u200f\u061c]/g, "")).replace(/[\u00a0\u202f\u2009]/g, " ");

describe("lib/format", () => {
  it.each([
    ["en-US", 0, 1, "h12", "ltr"],
    ["es-ES", 1, 4, "h23", "ltr"],
    ["de-DE", 1, 4, "h23", "ltr"],
    ["fr-FR", 1, 4, "h23", "ltr"],
    ["ja-JP", 0, 1, "h23", "ltr"],
    ["ar-EG", 6, 1, "h12", "rtl"],
  ] as const)("%s: week starts on %i, minimal days %i, %s, %s", (locale, firstDay, minimalDays, cycle, dir) => {
    expect(fmt.getWeekInfo(locale).firstDay).toBe(firstDay);
    expect(fmt.getWeekInfo(locale).minimalDays).toBe(minimalDays);
    expect(fmt.getHourCycle(locale)).toBe(cycle);
    expect(fmt.getDirection(locale)).toBe(dir);
  });

  it.each([
    ["en-US", "month day year"],
    ["es-ES", "day month year"],
    ["de-DE", "day month year"],
    ["fr-FR", "day month year"],
    ["ja-JP", "year month day"],
    ["ar-EG", "day month year"],
  ])("orders date segments for %s", (locale, order) => {
    expect(fmt.getDateFieldOrder(locale).filter((s) => s.type !== "literal").map((s) => s.type).join(" ")).toBe(order);
  });

  it("formats currency with each currency's minor units", () => {
    expect(fmt.formatCurrency(1234.5, "USD", "en-US")).toBe("$1,234.50");
    expect(plain(fmt.formatCurrency(1234.5, "EUR", "de-DE"))).toBe("1.234,50 €");
    expect(plain(fmt.formatCurrency(1234.5, "EUR", "fr-FR"))).toBe("1 234,50 €");
    expect(fmt.formatCurrency(1234.5, "JPY", "ja-JP")).toBe("￥1,235");
    expect(plain(fmt.formatCurrency(1.2345, "KWD", "en-US"))).toBe("KWD 1.235");
    expect(fmt.formatCurrency(-5, "USD", "en-US", { accounting: true })).toBe("($5.00)");
    expect(fmt.formatCurrency(1234, "USD", "en-US", { compact: true })).toBe("$1.2K");
    expect(plain(fmt.formatCurrency(1234.5, "EGP", "ar-EG"))).toContain("1٬234٫50".replace(/\d/g, (d) => d));
    expect(fmt.getCurrencyDigits("JPY")).toBe(0);
    expect(fmt.getCurrencyDigits("KWD")).toBe(3);
    expect(fmt.getDefaultCurrency("es-ES")).toBe("EUR");
    expect(fmt.getDefaultCurrency("ja-JP")).toBe("JPY");
  });

  it("formats numbers, percent, compact, units and bytes", () => {
    expect(fmt.formatNumber(1234.5, "en-US")).toBe("1,234.5");
    expect(plain(fmt.formatNumber(1234.5, "de-DE"))).toBe("1.234,5");
    expect(plain(fmt.formatNumber(1234.5, "ar-EG"))).toBe("1٬234٫5");
    expect(fmt.formatPercent(0.256, "en-US")).toBe("25.6%");
    expect(plain(fmt.formatPercent(0.256, "es-ES"))).toBe("25,6 %");
    expect(fmt.formatCompact(1_234_567, "en-US")).toBe("1.2M");
    expect(fmt.formatCompact(1_234_567, "ja-JP")).toBe("123.5万");
    expect(fmt.formatUnit(12, "kilometer", "en-US")).toBe("12 km");
    expect(fmt.formatBytes(18)).toBe("18 B");
    expect(fmt.formatBytes(4_800_000, "en-US")).toBe("4.8 MB");
    expect(plain(fmt.formatBytes(4_800_000, "de-DE"))).toBe("4,8 MB");
  });

  it.each(LOCALES)("parses what %s prints", (locale) => {
    for (const n of [0, 7, -1234.5, 1234567.25]) {
      expect(fmt.parseNumberInput(fmt.formatNumber(n, locale), locale)).toBe(n);
    }
    expect(fmt.parseNumberInput(fmt.formatPercent(0.25, locale), locale, true)).toBe(0.25);
    expect(fmt.parseNumberInput(fmt.formatCurrency(1234.5, "EUR", locale), locale)).toBe(1234.5);
  });

  it("formats dates, times, ranges, relative times and lists", () => {
    const d = new Date(2026, 10, 23, 13, 5);
    expect(fmt.formatDate(d, "en-US")).toBe("Nov 23, 2026");
    expect(fmt.formatDate(d, "es-ES", "short")).toBe("23/11/26");
    expect(fmt.formatDate(d, "ja-JP", "short")).toBe("2026/11/23");
    expect(plain(fmt.formatTime(d, "en-US"))).toBe("1:05 PM");
    expect(fmt.formatTime(d, "de-DE")).toBe("13:05");
    expect(fmt.formatTime(d, "en-US", { hourCycle: "h23" })).toBe("13:05");
    expect(plain(fmt.formatDateRange(new Date(2026, 10, 3), new Date(2026, 10, 9), "en-US"))).toBe("Nov 3 – 9, 2026");
    expect(fmt.formatRelativeTime(d.getTime() + 3 * 86_400_000, "en-US", { now: d })).toBe("in 3 days");
    expect(fmt.formatRelativeTime(d.getTime() - 86_400_000, "es-ES", { now: d })).toBe("ayer");
    expect(fmt.formatRelativeTime(d.getTime() - 5 * 60_000, "de-DE", { now: d })).toBe("vor 5 Minuten");
    expect(fmt.formatList(["a", "b", "c"], "en-US")).toBe("a, b, and c");
    expect(fmt.formatList(["a", "b", "c"], "es-ES")).toBe("a, b y c");
  });

  it("numbers weeks the ISO way in Europe and the US way in the US", () => {
    const jan1 = new Date(2027, 0, 1); // a Friday
    expect(fmt.getWeekNumber(jan1, 1, 4)).toEqual({ week: 53, year: 2026 });
    expect(fmt.getWeekNumber(jan1, 0, 1)).toEqual({ week: 1, year: 2027 });
    expect(getWeekOf(new Date(2026, 10, 25), 1, 4)).toMatchObject({ week: 48, from: new Date(2026, 10, 23), to: new Date(2026, 10, 29) });
    expect(getWeekOf(new Date(2026, 10, 25), 0, 1)).toMatchObject({ week: 48, from: new Date(2026, 10, 22) });
  });
});

describe("LocaleProvider", () => {
  it("derives settings from the locale and accepts overrides", () => {
    let seen: ReturnType<typeof useLocale> | undefined;
    function Probe() {
      seen = useLocale();
      return null;
    }
    render(<LocaleProvider locale="es-ES"><Probe /></LocaleProvider>);
    expect(seen).toMatchObject({ locale: "es-ES", currency: "EUR", weekStartsOn: 1, firstWeekContainsDate: 4, hourCycle: "h23", dir: "ltr" });
    render(<LocaleProvider locale="en-US" weekStartsOn={1} hourCycle="h23" currency="EUR"><Probe /></LocaleProvider>);
    expect(seen).toMatchObject({ weekStartsOn: 1, hourCycle: "h23", currency: "EUR" });
  });
});

describe("DateField and TimeField", () => {
  it("marks each segment invalid, not the group", () => {
    render(<DateField aria-label="Due" aria-invalid />);
    expect(screen.getByRole("group", { name: "Due" })).not.toHaveAttribute("aria-invalid");
    for (const segment of screen.getAllByRole("spinbutton")) expect(segment).toHaveAttribute("aria-invalid", "true");
  });

  it.each([
    ["en-US", ["month", "day", "year"]],
    ["es-ES", ["día", "mes", "año"]],
    ["ja-JP", ["年", "月", "日"]],
  ] as const)("orders and names segments for %s", (locale, names) => {
    render(<DateField aria-label="Date" locale={locale} />);
    expect(screen.getAllByRole("spinbutton").map((el) => el.getAttribute("aria-label"))).toEqual(names);
  });

  it("steps with arrows, clears with Backspace and moves with arrow keys", async () => {
    const onChange = vi.fn();
    const { container } = render(<DateField aria-label="Due" locale="en-GB" defaultValue={new Date(2026, 0, 31)} onValueChange={onChange} />);
    const [day, month] = screen.getAllByRole("spinbutton");
    month!.focus();
    await userEvent.keyboard("{ArrowUp}");
    // 31 January + 1 month clamps the day to 28 February.
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 1, 28));
    await userEvent.keyboard("{ArrowLeft}");
    expect(day).toHaveFocus();
    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(day).toHaveAttribute("aria-valuetext", "Empty");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("uses AM/PM where the locale does and 24 h where it does not", async () => {
    const onChange = vi.fn();
    render(<TimeField aria-label="Start" locale="en-US" onValueChange={onChange} />);
    const segs = screen.getAllByRole("spinbutton");
    expect(segs).toHaveLength(3);
    segs[0]!.focus();
    await userEvent.keyboard("930p");
    expect(onChange).toHaveBeenLastCalledWith({ hour: 21, minute: 30 });
    render(<TimeField aria-label="Inicio" locale="es-ES" />);
    expect(within(screen.getByRole("group", { name: "Inicio" })).getAllByRole("spinbutton")).toHaveLength(2);
  });
});

describe("TimePicker and TimeRangePicker", () => {
  it("picks from the list of times", async () => {
    const onChange = vi.fn();
    const { baseElement } = render(<TimePicker aria-label="Daily run" locale="en-US" step={60} onValueChange={onChange} defaultValue={{ hour: 9, minute: 0 }} />);
    await userEvent.click(screen.getByRole("button", { name: "Choose from list" }));
    const list = await screen.findByRole("listbox");
    await waitFor(() => expect(within(list).getByRole("option", { name: /9:00 AM/ })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith({ hour: 10, minute: 0 });
    expect(await axeViolations(baseElement)).toEqual([]);
  });

  it("shows the span and reads an earlier end as overnight", () => {
    const { container } = render(
      <TimeRangePicker aria-label="Quiet hours" locale="de-DE" defaultValue={{ start: { hour: 22, minute: 0 }, end: { hour: 6, minute: 30 } }} />,
    );
    const duration = container.querySelector("[data-slot=time-range-picker-duration]");
    expect(duration?.textContent).toMatch(/8.*30/);
    expect(duration?.textContent).toContain("+1");
  });
});

describe("DateTimePicker", () => {
  it("types date and time and shows the zone", async () => {
    const onChange = vi.fn();
    const { container } = render(<DateTimePicker aria-label="Publish at" locale="en-GB" timeZone="Europe/Madrid" onValueChange={onChange} />);
    const segs = screen.getAllByRole("spinbutton");
    expect(segs.map((s) => s.getAttribute("data-type"))).toEqual(["day", "month", "year", "hour", "minute"]);
    segs[0]!.focus();
    await userEvent.keyboard("241220261830");
    expect(onChange).toHaveBeenLastCalledWith(new Date("2026-12-24T17:30:00Z")) // 18:30 in Madrid;
    await waitFor(() => expect(container.querySelector("[data-slot=date-time-picker-zone]")?.textContent).toMatch(/CET|GMT\+1/));
  });
});

describe("MonthPicker, YearPicker and WeekPicker", () => {
  it("moves through months with arrows and picks one", async () => {
    const onChange = vi.fn();
    const { container } = render(<MonthPicker variant="inline" locale="es-ES" defaultValue={{ year: 2026, month: 3 }} onValueChange={onChange} />);
    const march = screen.getByRole("button", { name: /^\w+\.?, marzo de 2026$/ });
    expect(march).toHaveAttribute("aria-pressed", "true");
    march.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: /^\w+\.?, junio de 2026$/ })).toHaveFocus();
    await userEvent.keyboard("{PageDown}");
    await waitFor(() => expect(screen.getByRole("button", { name: /^\w+\.?, junio de 2027$/ })).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    expect(onChange).toHaveBeenLastCalledWith({ year: 2027, month: 6 });
    expect(await axeViolations(container)).toEqual([]);
  });

  it("pages years in twelves", async () => {
    const onChange = vi.fn();
    render(<YearPicker variant="inline" defaultValue={2026} onValueChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Next years" }));
    await userEvent.click(screen.getByRole("button", { name: "2030" }));
    expect(onChange).toHaveBeenCalledWith(2030);
  });

  it("numbers weeks per locale", async () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider locale="de-DE">
        <WeekPicker variant="inline" aria-label="Woche" onValueChange={onChange} />
      </LocaleProvider>,
    );
    const day = screen.getAllByRole("button").find((b) => b.getAttribute("data-day") === new Date().toISOString().slice(0, 0) + b.getAttribute("data-day"));
    await userEvent.click(day!);
    const w = onChange.mock.calls[0]![0];
    expect(w.from.getDay()).toBe(1);
    expect(fmt.getWeekNumber(w.from, 1, 4).week).toBe(w.week);
  });
});

describe("Slider scales and RangeSlider", () => {
  it("maps a log scale and reports real values", async () => {
    const onChange = vi.fn();
    render(<Slider aria-label="Max tokens" scale="log" min={100} max={100_000} defaultValue={[1000]} ticks={1} onValueChange={onChange} />);
    const thumb = screen.getByRole("slider", { name: "Max tokens" });
    expect(thumb).toHaveAttribute("aria-valuenow", "1000");
    expect(thumb).toHaveAttribute("aria-valuemax", "100000");
    thumb.focus();
    await userEvent.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith([100_000]);
  });

  it("draws a distribution and names several thumbs", () => {
    const { container } = render(<Slider aria-label="Stops" defaultValue={[10, 50, 90]} distribution={[1, 4, 9, 4, 1]} />);
    expect(screen.getAllByRole("slider")).toHaveLength(3);
    expect(screen.getByRole("slider", { name: "Stops, handle 2 of 3" })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-slot=slider-distribution] > span")).toHaveLength(5);
  });

  it("keeps typed inputs and thumbs in sync", async () => {
    const onChange = vi.fn();
    const { container } = render(<RangeSlider defaultValue={[20, 80]} minDistance={10} onValueChange={onChange} />);
    const low = screen.getByRole("spinbutton", { name: "Minimum" });
    await userEvent.clear(low);
    await userEvent.type(low, "75{Enter}");
    expect(onChange).toHaveBeenLastCalledWith([70, 80]);
    expect(screen.getByRole("slider", { name: "Minimum" })).toHaveAttribute("aria-valuenow", "70");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("formats a price range in the locale's currency", () => {
    const { container } = render(
      <LocaleProvider locale="de-DE">
        <PriceRange min={0} max={500} defaultValue={[50, 200]} resultCount={1284} />
      </LocaleProvider>,
    );
    expect(plain(screen.getByRole("slider", { name: "Minimum price" }).getAttribute("aria-valuetext")!)).toBe("50 €");
    expect(plain(container.querySelector("[data-slot=price-range-count]")!.textContent!)).toContain("1.284");
  });
});

describe("CurrencyInput", () => {
  it("formats as you type and keeps the caret", () => {
    expect(formatNumberAsTyped("1234567", 7, "en-US", 2)).toMatchObject({ text: "1,234,567", value: 1234567, caret: 9 });
    expect(formatNumberAsTyped("1234,5", 6, "de-DE", 2)).toMatchObject({ text: "1.234,5", value: 1234.5, caret: 7 });
    expect(formatNumberAsTyped("1,234", 1, "en-US", 2)).toMatchObject({ caret: 1 });
    expect(formatNumberAsTyped("12.345", 6, "en-US", 0)).toMatchObject({ text: "12,345", value: 12345 });
    expect(formatNumberAsTyped("1.239", 5, "en-US", 2)).toMatchObject({ text: "1.23", value: 1.23 });
    expect(plain(formatNumberAsTyped("1234", 4, "ar-EG", 2).text)).toBe("1٬234");
  });

  it("types money in de-DE with a numpad dot as decimal", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <LocaleProvider locale="de-DE">
        <Field>
          <FieldLabel>Budget</FieldLabel>
          <CurrencyInput onValueChange={onChange} />
        </Field>
      </LocaleProvider>,
    );
    const input = screen.getByRole("textbox", { name: "Budget" });
    await userEvent.type(input, "12345.67");
    expect(input).toHaveValue("12.345,67");
    expect(onChange).toHaveBeenLastCalledWith(12345.67);
    expect(container.querySelector("[data-slot=currency-input-symbol]")?.textContent).toBe("€");
    expect(input).toHaveAccessibleDescription("Euro");
    await userEvent.tab();
    expect(input).toHaveValue("12.345,67");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("uses the currency's minor units and clamps on blur", async () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Price" currency="JPY" locale="ja-JP" max={10_000} onValueChange={onChange} />);
    const input = screen.getByRole("textbox", { name: "Price" });
    await userEvent.type(input, "12345.6");
    // No minor units in yen: the dot is ignored.
    expect(input).toHaveValue("123,456");
    await userEvent.clear(input);
    await userEvent.type(input, "12345");
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(10_000);
    expect(input).toHaveValue("10,000");
  });
});

describe("PercentInput and UnitInput", () => {
  it("steps a percentage stored as a ratio", async () => {
    const onChange = vi.fn();
    render(<PercentInput aria-label="Discount" defaultValue={0.2} locale="es-ES" onValueChange={onChange} />);
    const input = screen.getByRole("spinbutton", { name: "Discount" });
    expect(plain((input as HTMLInputElement).value)).toBe("20 %");
    input.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith(0.21);
  });

  it("pairs an amount with a localized unit", async () => {
    const onChange = vi.fn();
    const { container } = render(<UnitInput aria-label="Distance" units={["kilometer", "mile"]} defaultValue={{ amount: 5, unit: "kilometer" }} onValueChange={onChange} />);
    expect(screen.getByRole("combobox", { name: "Unit" })).toHaveTextContent("km");
    const input = screen.getByRole("spinbutton", { name: "Distance" });
    input.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith({ amount: 6, unit: "kilometer" });
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("NumberFormat and RelativeTime", () => {
  it("renders a machine-readable number", () => {
    render(
      <LocaleProvider locale="ja-JP">
        <NumberFormat value={1234.5} format="currency" data-testid="n" />
      </LocaleProvider>,
    );
    const el = screen.getByTestId("n");
    expect(el.tagName).toBe("DATA");
    expect(el).toHaveAttribute("value", "1234.5");
    expect(el).toHaveTextContent("￥1,235");
  });

  it("prints relative time in a time element", async () => {
    const when = new Date(Date.now() - 3 * 60_000);
    render(<RelativeTime date={when} locale="es-ES" data-testid="t" />);
    const el = screen.getByTestId("t");
    expect(el).toHaveAttribute("dateTime", when.toISOString());
    await waitFor(() => expect(el).toHaveTextContent("hace 3 minutos"));
  });
});

void act;

describe("Slider direction", () => {
  it("follows the locale's direction", () => {
    const { container } = render(
      <LocaleProvider locale="ar-EG">
        <Slider defaultValue={[40]} aria-label="Volume" />
      </LocaleProvider>,
    );
    expect(container.querySelector("[data-slot=slider]")).toHaveAttribute("dir", "rtl");
  });
});
