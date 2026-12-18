// Audit 14 · Trust & control: HumanCallComposer (ALTA 1, MEDIA 1).
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { HumanCallComposer, hasUnbalancedConfidential } from "../src/dnd.ts";

const valid = { to: "+34600111412", message: "Your code is 482913." };

describe("ALTA 1: HumanCallComposer ignores submits while pending", () => {
  it("Enter in a field while pending does not place a second call", () => {
    const submit = vi.fn();
    const { container } = render(<HumanCallComposer pending onSubmit={submit} defaultValue={valid} />);
    const form = container.querySelector("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(submit).not.toHaveBeenCalled();
  });

  it("submits once pending is over", () => {
    const submit = vi.fn();
    const { container, rerender } = render(<HumanCallComposer pending onSubmit={submit} defaultValue={valid} />);
    rerender(<HumanCallComposer pending={false} onSubmit={submit} defaultValue={valid} />);
    fireEvent.submit(container.querySelector("form")!);
    expect(submit).toHaveBeenCalledTimes(1);
  });
});

describe("MEDIA 1: HumanCallComposer validates what it sends", () => {
  it("hasUnbalancedConfidential spots a [[ without ]] and the reverse", () => {
    expect(hasUnbalancedConfidential("Code [[4829")).toBe(true);
    expect(hasUnbalancedConfidential("Code 4829]]")).toBe(true);
    expect(hasUnbalancedConfidential("Code [[4829]] and [[12]]")).toBe(false);
    expect(hasUnbalancedConfidential("No markers")).toBe(false);
  });

  it("an unclosed [[ in the message is an error, not sent in the clear", async () => {
    const submit = vi.fn();
    render(<HumanCallComposer onSubmit={submit} defaultValue={{ to: "+34600111412", message: "Code [[4829" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(submit).not.toHaveBeenCalled();
    const message = screen.getByRole("textbox", { name: "What they hear" });
    expect(message).toHaveAttribute("aria-invalid", "true");
    expect(message).toHaveFocus();
  });

  it("an unclosed [[ in an option reply is an error", async () => {
    const submit = vi.fn();
    render(
      <HumanCallComposer
        onSubmit={submit}
        defaultValue={{ ...valid, options: [{ label: "Approve", reply: "PIN [[12" }, { label: "Decline" }] }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Place call" }));
    expect(submit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/Close every \[\[/);
  });

  it("caps out-of-range defaults and replaces an unknown language", () => {
    const submit = vi.fn();
    const { container } = render(
      <HumanCallComposer
        onSubmit={submit}
        defaultValue={{ ...valid, options: [{ label: "Yes" }, { label: "No" }], retries: 99, retry_delay_seconds: 99999, language: "xx" }}
      />,
    );
    fireEvent.submit(container.querySelector("form")!);
    expect(submit).toHaveBeenCalledTimes(1);
    const payload = submit.mock.calls[0]![0];
    expect(payload.retries).toBe(5);
    expect(payload.retry_delay_seconds).toBe(3600);
    expect(payload.language).toBe("en");
  });

  it("NaN defaults fall back instead of sending NaN", () => {
    const submit = vi.fn();
    const { container } = render(
      <HumanCallComposer onSubmit={submit} defaultValue={{ ...valid, options: [{ label: "Yes" }], retries: Number.NaN, retry_delay_seconds: Number.NaN }} />,
    );
    fireEvent.submit(container.querySelector("form")!);
    const payload = submit.mock.calls[0]![0];
    expect(payload.retries).toBe(2);
    expect(payload.retry_delay_seconds).toBe(300);
  });
});
