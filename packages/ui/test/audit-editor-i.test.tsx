import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { normalizeLinkUrl } from "../src/components/link-editor.tsx";
import { parseEmbedUrl, EmbedBlock } from "../src/components/embed-block.tsx";
import { EditorImageBlock } from "../src/components/editor-image-block.tsx";
import { OgPreview, checkOgImage } from "../src/components/og-preview.tsx";
import { PostSettingsPanel } from "../src/components/post-settings-panel.tsx";

describe("Editor URLs: normalized, or refused out loud", () => {
  it("LinkEditor keeps typed schemes and accepts hosts with query, fragment, port or IDN", () => {
    expect(normalizeLinkUrl("mailto:ana@example.com")).toBe("mailto:ana@example.com");
    expect(normalizeLinkUrl("ana@example.com")).toBe("mailto:ana@example.com");
    expect(normalizeLinkUrl("example.com?ref=a")).toBe("https://example.com?ref=a");
    expect(normalizeLinkUrl("example.com#top")).toBe("https://example.com#top");
    expect(normalizeLinkUrl("localhost:3000?x=1")).toBe("https://localhost:3000?x=1");
    expect(normalizeLinkUrl("münchen.de/karte")).toBe("https://münchen.de/karte");
    expect(normalizeLinkUrl("javascript:alert(1)")).toBeNull();
  });

  it("EmbedBlock reads YouTube start times like 1m30s", () => {
    expect(parseEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=1m30s").embedUrl).toContain("start=90");
    expect(parseEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=90").embedUrl).toContain("start=90");
  });

  it("EmbedBlock's form refuses another scheme with a message", async () => {
    const onUrlChange = vi.fn();
    render(<EmbedBlock url="" editable onUrlChange={onUrlChange} />);
    await userEvent.type(screen.getByLabelText("Link to embed"), "httpx://youtube.com/watch?v=dQw4w9WgXcQ{Enter}");
    expect(onUrlChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Link to embed")).toHaveAttribute("aria-invalid", "true");
  });

  it("EditorImageBlock adds a bare address and says why it refuses javascript:", async () => {
    const onChange = vi.fn();
    const attrs = { src: "", alt: "", caption: "", size: "medium" as const, align: "center" as const, decorative: false };
    render(<EditorImageBlock attrs={attrs} onChange={onChange} />);
    const box = screen.getByLabelText("Image address");
    await userEvent.type(box, "example.com/x.jpg{Enter}");
    expect(onChange).toHaveBeenLastCalledWith({ src: "https://example.com/x.jpg" });
    await userEvent.clear(box);
    await userEvent.type(box, "javascript:alert(1){Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a full image address");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("OgPreview never puts a javascript: image in an <img>, and the check says there is none", () => {
    const { container } = render(<OgPreview title="T" description="D" url="https://example.com" image="javascript:alert(1)" />);
    expect(container.querySelector('img[src^="javascript"]')).toBeNull();
    expect(checkOgImage({ src: "javascript:alert(1)", width: 1200, height: 630 })).toEqual(["noImage"]);
  });

  it("PostSettingsPanel refuses a canonical URL that isn't https:// with a host", () => {
    for (const bad of ["http://example.com/post", "https:evil.com"]) {
      const { unmount } = render(
        <PostSettingsPanel siteUrl="https://paper.blog/" defaultOpen={["advanced"]} defaultValue={{ canonicalUrl: bad }} />,
      );
      expect(screen.getByText("Enter a full address starting with https://")).toBeInTheDocument();
      unmount();
    }
  });
});
