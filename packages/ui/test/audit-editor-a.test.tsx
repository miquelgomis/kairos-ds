import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PublishPanel } from "../src/components/publish-panel.tsx";

describe("PublishPanel: schedules only a real future date", () => {
  it("an Invalid Date can't be scheduled", () => {
    render(
      <PublishPanel siteUrl="https://paper.blog" postTitle="T" defaultValue={{ slug: "t", when: "schedule", scheduledAt: new Date("invalid") }} onPublish={() => {}} />,
    );
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("a time that passes during review sends them back instead of publishing", async () => {
    const onPublish = vi.fn();
    const soon = new Date(Date.now() + 60_000);
    render(<PublishPanel siteUrl="https://paper.blog" postTitle="T" defaultValue={{ slug: "t", when: "schedule", scheduledAt: soon }} onPublish={onPublish} />);
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    const realNow = Date.now;
    Date.now = () => soon.valueOf() + 1000;
    try {
      await userEvent.click(screen.getByRole("button", { name: "Schedule" }));
    } finally {
      Date.now = realNow;
    }
    expect(onPublish).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
  });
});

import { EmbedBlock } from "../src/components/embed-block.tsx";

describe("EmbedBlock: consent belongs to one embed", () => {
  it("a new url from another provider asks again", async () => {
    const { rerender, container } = render(<EmbedBlock url="https://www.youtube.com/watch?v=dQw4w9WgXcQ" />);
    await userEvent.click(screen.getByRole("button", { name: /load/i }));
    expect(container.querySelector("iframe")).not.toBeNull();
    rerender(<EmbedBlock url="https://vimeo.com/76979871" />);
    expect(container.querySelector("iframe")).toBeNull();
  });
});

import { EditorRoot } from "../src/components/rich-text-editor.tsx";
import { EditorBlockTypeMenu, EditorToolbar, EditorToolbarButton } from "../src/components/editor-toolbar.tsx";
import { EditorTableMenu } from "../src/components/editor-bubble-menu.tsx";

describe("Editor toolbar pieces on their own", () => {
  it("render in EditorRoot without EditorToolbar instead of throwing", () => {
    render(
      <EditorRoot editor={null}>
        <EditorToolbarButton command="bold" />
        <EditorBlockTypeMenu />
        <EditorTableMenu />
      </EditorRoot>,
    );
    expect(screen.getAllByRole("toolbar")).toHaveLength(3);
  });

  it("inside EditorToolbar they don't add a toolbar of their own", () => {
    render(
      <EditorRoot editor={null}>
        <EditorToolbar groups={[{ id: "marks", label: "Text style", items: ["bold"] }]} />
      </EditorRoot>,
    );
    expect(screen.getAllByRole("toolbar")).toHaveLength(1);
  });
});
