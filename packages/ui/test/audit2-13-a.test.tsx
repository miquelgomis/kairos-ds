import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Checkpoint } from "../src/components/checkpoint.tsx";
import { Thinking } from "../src/components/thinking.tsx";
import { ToolCall } from "../src/components/tool-call.tsx";
import { describeDuration, formatDuration, formatTimecode, isoDuration } from "../src/lib/time.ts";

describe("time helpers never print NaN or Infinity", () => {
  it("non-finite durations and timecodes print a dash", () => {
    for (const n of [NaN, Infinity, -Infinity]) {
      expect(formatDuration(n)).toBe("—");
      expect(formatTimecode(n)).toBe("—");
      expect(describeDuration(n)).not.toMatch(/NaN|Infinity/);
      expect(isoDuration(n)).toBe("PT0.0S");
    }
    // valid input unchanged
    expect(formatDuration(64_000)).toBe("1 min 04 s");
    expect(formatTimecode(3_900)).toBe("T+00:03.9");
  });

  it("Thinking, ToolCall and Checkpoint render no NaN/Infinity", () => {
    for (const n of [NaN, Infinity]) {
      const { container, unmount } = render(
        <>
          <Thinking active={false} duration={n} />
          <ToolCall name="read_file" status="success" duration={n} />
          <Checkpoint label="Saved" at={n} />
        </>,
      );
      expect(container.textContent).not.toMatch(/NaN|Infinity/);
      unmount();
    }
  });
});
