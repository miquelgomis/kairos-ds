import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Message, MessageContent } from "../src/components/message.tsx";
import { MessageBranch, MessageBranchContent, MessageBranchPicker } from "../src/components/message-branch.tsx";

// Audit 12 (Conversation) #2: MessageBranch rendered the first branch on the server whatever
// defaultIndex said, and a negative index left the content empty with a "0 / 2" picker.

const tree = (index: number) => (
  <MessageBranch defaultIndex={index}>
    <MessageBranchContent>
      <Message><MessageContent>First answer</MessageContent></Message>
      <Message><MessageContent>Second answer</MessageContent></Message>
    </MessageBranchContent>
    <MessageBranchPicker />
  </MessageBranch>
);

describe("MessageBranch", () => {
  it("server-renders the chosen branch", () => {
    const html = renderToString(tree(1));
    expect(html).toContain("Second answer");
    expect(html).not.toContain("First answer");
  });

  it("clamps a negative or NaN index to the first branch", () => {
    const { unmount } = render(tree(-1));
    expect(screen.getByText("First answer")).toBeInTheDocument();
    expect(screen.getByText("Response 1 of 2")).toBeInTheDocument();
    unmount();
    render(tree(Number.NaN));
    expect(screen.getByText("First answer")).toBeInTheDocument();
    expect(screen.getByText("Response 1 of 2")).toBeInTheDocument();
  });

  it("clamps an index past the end to the last branch on the server too", () => {
    expect(renderToString(tree(7))).toContain("Second answer");
  });
});
