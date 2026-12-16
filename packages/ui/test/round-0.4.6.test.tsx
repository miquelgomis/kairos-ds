import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import * as React from "react";
import { fromZonedWallTime, toZonedWallTime } from "../src/lib/format.ts";
import { isExternalUrl } from "../src/lib/url.ts";
import { EmbedBlock } from "../src/components/embed-block.tsx";
import { Form } from "../src/components/form.tsx";
import { Progress } from "../src/components/progress.tsx";
import { Slider } from "../src/components/slider.tsx";
import { DateField } from "../src/components/date-field.tsx";
import { DateTimePicker } from "../src/components/date-time-picker.tsx";

describe("0.4.6 fixes", () => {
  it("zone wall time round-trips", () => {
    const d = new Date("2026-12-15T09:30:00Z");
    const wall = toZonedWallTime(d, "America/New_York");
    expect([wall.getHours(), wall.getMinutes()]).toEqual([4, 30]);
    expect(fromZonedWallTime(wall, "America/New_York").toISOString()).toBe(d.toISOString());
    expect(toZonedWallTime(d, undefined)).toBe(d);
  });

  it("treats any http(s): URL as external", () => {
    expect(isExternalUrl("https:evil.example")).toBe(true);
    expect(isExternalUrl("/local")).toBe(false);
  });

  it("EmbedBlock never links a javascript: or data: URL", () => {
    const { container } = render(<EmbedBlock url="data:text/html,<script>alert(1)</script>" />);
    expect(container.querySelector("a[href^='data:']")).toBeNull();
    const js = render(<EmbedBlock url="javascript:alert(1)" />);
    expect(js.container.querySelector("a[href^='javascript:']")).toBeNull();
  });

  it("Form passes a synchronous throw to onSubmitError", () => {
    const onSubmitError = vi.fn();
    render(
      <Form
        onSubmit={() => {
          throw new Error("sync");
        }}
        onSubmitError={onSubmitError}
      >
        <button type="submit">Send</button>
      </Form>,
    );
    fireEvent.click(screen.getByText("Send"));
    expect(onSubmitError).toHaveBeenCalledTimes(1);
  });

  it("Progress never prints NaN and clamps the value", () => {
    const { container, rerender } = render(<Progress value={0} max={0} label="X" />);
    expect(container.textContent).not.toContain("NaN");
    rerender(<Progress value={150} label="X" />);
    expect(container.textContent).toContain("100");
  });

  it("a disabled Slider posts nothing; an enabled one posts its real values", () => {
    const { container, rerender } = render(
      <form>
        <Slider name="s" defaultValue={[30]} disabled aria-label="s" />
      </form>,
    );
    const form = container.querySelector("form")!;
    expect([...new FormData(form).entries()]).toEqual([]);
    rerender(
      <form>
        <Slider name="s" defaultValue={[30]} aria-label="s" />
      </form>,
    );
    expect([...new FormData(form).entries()]).toEqual([["s", "30"]]);
  });

  it("DateField without a zone renders no value on the server", () => {
    const html = renderToString(<DateField name="d" defaultValue={new Date(2026, 11, 15)} aria-label="d" />);
    expect(html).not.toContain("2026-12-15");
  });

  it("DateTimePicker types the time in its zone", async () => {
    const { container } = render(
      <form>
        <DateTimePicker name="dt" timeZone="America/New_York" locale="en-GB" defaultValue={new Date("2026-12-15T15:30:00Z")} aria-label="dt" />
      </form>,
    );
    await waitFor(() => expect(container.querySelector("[data-type=hour]")?.textContent).toBe("10"));
    expect(container.querySelector("[data-type=minute]")?.textContent).toBe("30");
    expect(new FormData(container.querySelector("form")!).get("dt")).toBe("2026-12-15T15:30:00.000Z");
  });
});
