import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PublishPanel } from "../src/components/publish-panel.tsx";
import { PostSettingsPanel } from "../src/components/post-settings-panel.tsx";
import { OgPreview } from "../src/components/og-preview.tsx";
import { markdownToHtml } from "../src/components/rich-text-editor.tsx";

describe("Editor summaries match what is sent", () => {
  it("PublishPanel: a segment that's gone sends no email in the payload either", async () => {
    const onPublish = vi.fn();
    render(
      <PublishPanel
        siteUrl="https://paper.blog"
        postTitle="T"
        defaultValue={{ slug: "t", email: true, segment: "ghost" }}
        segments={[{ value: "all", label: "All", count: 3 }]}
        onPublish={onPublish}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await userEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => expect(onPublish).toHaveBeenCalled());
    expect(onPublish.mock.lastCall![0].email).toBe(false);
  });

  it("PostSettingsPanel: the address shown is the slug sent; two panels don't share ids", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <>
        <PostSettingsPanel siteUrl="https://paper.blog/" postTitle="Hello world" defaultOpen={["general", "taxonomy"]} onValueChange={onChange} />
        <PostSettingsPanel siteUrl="https://paper.blog/" postTitle="Other" defaultOpen={["taxonomy"]} />
      </>,
    );
    fireEvent.change(screen.getAllByRole("textbox")[1]!, { target: { value: "An excerpt" } });
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.lastCall![0].slug).toBe("hello-world");
    const ids = [...container.querySelectorAll("[id]")].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("OgPreview: one onViewChange per click, and formats=[] shows none", async () => {
    const onViewChange = vi.fn();
    const { unmount } = render(<OgPreview title="T" description="D" url="https://example.com" onViewChange={onViewChange} />);
    await userEvent.click(screen.getByRole("tab", { name: "Large card" }));
    expect(onViewChange).toHaveBeenCalledTimes(1);
    unmount();
    render(<OgPreview title="T" description="D" url="https://example.com" formats={[]} />);
    expect(screen.queryByRole("tab", { name: "Large card" })).toBeNull();
  });

  it("Markdown: a data: image written out reads back in", () => {
    const src = "data:image/png;base64,iVBORw0KGgo=";
    expect(markdownToHtml(`![dot](${src})`)).toContain(src);
  });
});
