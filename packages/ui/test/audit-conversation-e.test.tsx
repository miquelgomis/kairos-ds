import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Conversation, ConversationContent } from "../src/components/conversation.tsx";

// Audit 12 (Conversation) #5: wheeling up inside a nested scroller (a code block) released
// following although the transcript itself did not move.

describe("Conversation wheel", () => {
  it("keeps following when a nested scroller takes the wheel, releases otherwise", () => {
    const onFollowingChange = vi.fn();
    render(
      <Conversation onFollowingChange={onFollowingChange} style={{ height: 300 }}>
        <ConversationContent>
          <pre data-testid="code" style={{ overflowY: "auto", height: 40 }}>
            {"a\nb\nc\nd\ne\nf"}
          </pre>
          <p data-testid="text">Text</p>
        </ConversationContent>
      </Conversation>,
    );
    const code = screen.getByTestId("code");
    Object.defineProperty(code, "scrollHeight", { configurable: true, value: 200 });
    Object.defineProperty(code, "clientHeight", { configurable: true, value: 40 });
    code.scrollTop = 50;
    fireEvent.wheel(code, { deltaY: -40 });
    expect(onFollowingChange).not.toHaveBeenCalled();
    // At the top of the code block the gesture chains to the transcript: release.
    code.scrollTop = 0;
    fireEvent.wheel(code, { deltaY: -40 });
    expect(onFollowingChange).toHaveBeenLastCalledWith(false);
  });
});
