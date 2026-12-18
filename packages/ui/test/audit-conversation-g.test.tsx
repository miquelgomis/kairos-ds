import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Message, MessageContent } from "../src/components/message.tsx";
import { Reasoning, ReasoningStep } from "../src/components/reasoning.tsx";

// Audit 12 (Conversation) #7: the user bubble and the Reasoning rail used physical sides,
// so under dir="rtl" they sat on the wrong side.

describe("RTL logical sides", () => {
  it("Message from the user is pushed to the inline end with a logical corner", () => {
    const { container } = render(
      <Message from="user">
        <MessageContent>Hi</MessageContent>
      </Message>,
    );
    const article = container.querySelector('[data-slot="message"]')!;
    expect(article.className).toMatch(/\bms-auto\b/);
    expect(article.className).not.toMatch(/\bml-auto\b/);
    expect(container.innerHTML).not.toContain("rounded-br-");
    expect(container.innerHTML).toContain("rounded-ee-md");
  });

  it("Reasoning's rail is placed from the inline start", () => {
    const { container } = render(
      <Reasoning defaultOpen>
        <ReasoningStep title="One" />
        <ReasoningStep title="Two" />
      </Reasoning>,
    );
    const step = container.querySelector('[data-slot="reasoning-step"]')!;
    expect(step.className).toMatch(/before:start-/);
    expect(step.className).not.toMatch(/before:left-/);
  });
});
