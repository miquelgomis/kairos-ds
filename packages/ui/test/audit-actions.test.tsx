import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AddToCalendar, Button, CopyButton, buildIcs, calendarEventError, googleCalendarUrl, outlookCalendarUrl, yahooCalendarUrl } from "../src/index.ts";

/**
 * Function-valued props anywhere in a rendered element tree. A Server Component can only hand
 * serialisable props to the client, so a Button rendered on the server must produce none.
 */
function functionProps(node: React.ReactNode, path = "root"): string[] {
  if (Array.isArray(node)) return node.flatMap((child, i) => functionProps(child, `${path}[${i}]`));
  if (!React.isValidElement(node)) return [];
  const props = node.props as Record<string, unknown>;
  const found = Object.entries(props)
    .filter(([key, value]) => key !== "children" && typeof value === "function")
    .map(([key]) => `${path}.${key}`);
  return [...found, ...functionProps(props.children as React.ReactNode, `${path}.children`)];
}

describe("Button pending is server-safe (audit Actions #1)", () => {
  it("creates no event handler when only pending is set", () => {
    const element = Button({ variant: "outline", pending: true, children: "Saving" });
    expect(functionProps(element)).toEqual([]);
  });

  it("creates no handler for asChild + disabled either", () => {
    const element = Button({ asChild: true, disabled: true, children: <a href="/docs">Docs</a> });
    expect(functionProps(element)).toEqual([]);
  });

  it("still ignores clicks, keyboard activation and form submission while pending", async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" pending onClick={onClick}>Saving</Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Saving" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button);
    button.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("passes onClick through when not pending", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Button asChild disabled / pending (audit Actions #2)", () => {
  it("marks a disabled slotted link and blocks its onClick and navigation", () => {
    const onClick = vi.fn();
    render(
      <Button asChild disabled>
        <a href="https://example.com" onClick={onClick}>Go</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Go" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("tabindex", "-1");
    expect(link).toHaveAttribute("data-disabled");
    // fireEvent returns false when the default action (navigation) was prevented
    expect(fireEvent.click(link)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps the disabled link out of the tab order even when tabIndex is passed", async () => {
    render(
      <>
        <Button asChild disabled tabIndex={0}>
          <a href="/a">A</a>
        </Button>
        <button type="button">Next</button>
      </>,
    );
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
  });

  it("does not run the child's onClick while pending", () => {
    const onClick = vi.fn();
    render(
      <Button asChild pending>
        <a href="/save" onClick={onClick}>Saving</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Saving" });
    expect(link).toHaveAttribute("aria-busy", "true");
    expect(link).not.toHaveAttribute("tabindex", "-1");
    expect(fireEvent.click(link)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("leaves an enabled slotted link alone", () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <Button asChild>
        <a href="/go" onClick={onClick}>Go</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Go" });
    expect(link).not.toHaveAttribute("aria-disabled");
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("CopyButton with a rejecting value (audit Actions #3)", () => {
  it("treats a rejected value as a failed copy", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const onError = vi.fn();
    const onCopy = vi.fn();
    render(
      <CopyButton
        label="Copy token"
        value={async () => {
          throw new Error("no");
        }}
        onCopy={onCopy}
        onError={onError}
      />,
    );
    const button = screen.getByRole("button", { name: "Copy token" });
    await userEvent.click(button);
    await waitFor(() => expect(onError).toHaveBeenCalledOnce());
    expect(button).toHaveAttribute("data-state", "error");
    expect(onCopy).not.toHaveBeenCalled();
    expect(writeText).not.toHaveBeenCalled();
    const region = document.querySelector("[data-kairos-announcer]");
    expect(region).toHaveAttribute("aria-live", "assertive");
    await waitFor(() => expect(region?.textContent).toBe("Could not copy. Select the text and copy it manually."));
  });

  it("treats a value function that throws synchronously the same way", async () => {
    const onError = vi.fn();
    render(
      <CopyButton
        label="Copy id"
        value={() => {
          throw new Error("no");
        }}
        onError={onError}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Copy id" }));
    await waitFor(() => expect(onError).toHaveBeenCalledOnce());
  });
});

describe("AddToCalendar with invalid dates (audit Actions #4)", () => {
  it("throws a clear RangeError from every helper instead of writing NaN", () => {
    const bad = { title: "x", start: "not-a-date" };
    expect(() => buildIcs(bad)).toThrow(RangeError);
    expect(() => buildIcs(bad)).toThrow(/start is not a valid date/);
    expect(() => googleCalendarUrl(bad)).toThrow(RangeError);
    expect(() => outlookCalendarUrl(bad)).toThrow(RangeError);
    expect(() => yahooCalendarUrl(bad)).toThrow(RangeError);
    expect(() => buildIcs({ title: "x", start: "2027-01-01T10:00:00Z", end: "later" })).toThrow(/end is not a valid date/);
    expect(() => buildIcs({ title: "x", start: new Date(Number.NaN) })).toThrow(RangeError);
  });

  it("reports the problem without throwing", () => {
    expect(calendarEventError({ title: "x", start: "not-a-date" })).toMatch(/start/);
    expect(calendarEventError({ title: "x", start: "2027-01-02T10:00:00Z", end: "2027-01-01T10:00:00Z" })).toMatch(/before start/);
    expect(calendarEventError({ title: "x", start: "2027-01-01T10:00:00Z" })).toBeNull();
  });

  it("renders a disabled button with no menu instead of throwing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<AddToCalendar event={{ title: "x", start: "not-a-date" }} />);
    const button = screen.getByRole("button", { name: "Add to calendar" });
    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute("aria-haspopup");
    warn.mockRestore();
  });

  it("still builds a valid event", () => {
    const ics = buildIcs({ title: "Talk", start: "2027-01-01T10:00:00Z" }, new Date("2026-12-14T10:00:00Z"));
    expect(ics).toContain("DTSTART:20270101T100000Z");
    expect(ics).not.toContain("NaN");
    render(<AddToCalendar event={{ title: "Talk", start: "2027-01-01T10:00:00Z" }} />);
    expect(screen.getByRole("button", { name: "Add to calendar" })).toHaveAttribute("aria-haspopup", "menu");
  });
});
