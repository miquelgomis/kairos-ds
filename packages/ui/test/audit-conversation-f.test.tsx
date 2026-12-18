import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Attachment } from "../src/components/attachment.tsx";
import { ContextWindow } from "../src/components/context-window.tsx";
import { Reasoning, ReasoningStep } from "../src/components/reasoning.tsx";
import { VoiceInput } from "../src/components/voice-input.tsx";

// Audit 12 (Conversation) #6: NaN and negative numbers printed "NaN" or negative shares,
// bars={-1} threw a RangeError in render, and disabled locked a recording in progress.

describe("ContextWindow", () => {
  it("never prints NaN or a negative share", () => {
    const { container } = render(
      <ContextWindow
        max={0}
        segments={[
          { id: "a", label: "A", value: Number.NaN },
          { id: "b", label: "B", value: -5 },
        ]}
      />,
    );
    expect(container.textContent).not.toMatch(/NaN|-\d/);
    expect(screen.getByRole("meter").getAttribute("aria-valuenow")).toBe("0");
  });
});

describe("Attachment", () => {
  it("treats a NaN progress as unknown", () => {
    const { container } = render(<Attachment name="a.pdf" status="uploading" progress={Number.NaN} />);
    expect(container.textContent).not.toContain("NaN");
    expect(screen.getByRole("progressbar").hasAttribute("aria-valuenow")).toBe(false);
  });
});

describe("Reasoning", () => {
  it("shows no NaN duration or timecode", () => {
    const { container } = render(
      <Reasoning duration={Number.NaN} defaultOpen>
        <ReasoningStep title="Step" at={Number.NaN} />
      </Reasoning>,
    );
    expect(container.textContent).not.toContain("NaN");
    expect(container.querySelector("time")).toBeNull();
  });
});

describe("VoiceInput", () => {
  it("survives a negative or non-finite bar count", () => {
    expect(() => render(<VoiceInput status="recording" bars={-1} />)).not.toThrow();
    expect(() => render(<VoiceInput status="recording" bars={Number.POSITIVE_INFINITY} />)).not.toThrow();
  });

  it("disabled stops a new recording, not one in progress", () => {
    const onStop = vi.fn();
    const { rerender } = render(<VoiceInput status="recording" disabled onStop={onStop} />);
    const main = screen.getByRole("button", { name: "Dictate" });
    expect(main).not.toBeDisabled();
    fireEvent.click(main);
    expect(onStop).toHaveBeenCalledOnce();
    rerender(<VoiceInput status="idle" disabled onStop={onStop} />);
    expect(screen.getByRole("button", { name: "Dictate" })).toBeDisabled();
  });
});
