import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Attachment } from "../src/components/attachment.tsx";
import { Citation } from "../src/components/citation.tsx";
import { AttachmentLightbox, MessageFile, MessageImageGrid } from "../src/components/message-attachments.tsx";
import { Sources } from "../src/components/sources.tsx";

// Audit 12 (Conversation) #1: Citation, Sources, MessageAttachments and Attachment rendered
// data:/javascript: URLs from the model or the network as live links and image sources.

const evil = "data:text/html,<script>alert(1)</script>";

describe("Citation and Sources", () => {
  it("never link a data: or vbscript: href", () => {
    const { container } = render(
      <>
        <Citation index={1} href={evil} title="Evil" />
        <Citation index={2} href="https://example.com/a" title="Good" />
      </>,
    );
    const links = [...container.querySelectorAll('[data-slot="citation"]')];
    expect(links[0]!.hasAttribute("href")).toBe(false);
    expect(links[0]!.hasAttribute("target")).toBe(false);
    expect(links[1]!.getAttribute("href")).toBe("https://example.com/a");
  });

  it("Sources shows an unsafe source's title without a link", () => {
    const { container } = render(
      <Sources
        defaultOpen
        sources={[
          { href: "vbscript:msgbox(1)", title: "Bad" },
          { href: "https://example.com", title: "Fine" },
        ]}
      />,
    );
    const anchors = [...container.querySelectorAll('[data-slot="source"] a')];
    expect(anchors[0]!.hasAttribute("href")).toBe(false);
    expect(anchors[1]!.getAttribute("href")).toBe("https://example.com");
  });
});

describe("MessageAttachments", () => {
  it("MessageFile offers no open or download for a data: URL, and keeps blob: URLs", () => {
    const { container, rerender } = render(<MessageFile item={{ name: "a.pdf", url: evil }} />);
    expect(container.querySelector("a")).toBeNull();
    rerender(<MessageFile item={{ name: "a.pdf", url: "blob:https://app.test/123" }} />);
    expect([...container.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual([
      "blob:https://app.test/123",
      "blob:https://app.test/123",
    ]);
  });

  it("image tiles and the lightbox never load a javascript: or data:text/html source", () => {
    const item = { name: "x.png", url: "javascript:alert(1)" };
    const { container } = render(<MessageImageGrid items={[item]} />);
    expect(container.querySelector("img")!.hasAttribute("src")).toBe(false);
    render(<AttachmentLightbox items={[{ name: "y.png", url: evil }]} index={0} onIndexChange={() => {}} />);
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector("img")!.hasAttribute("src")).toBe(false);
    expect(dialog.querySelector("a[download]")).toBeNull();
  });
});

describe("Attachment", () => {
  it("does not put a javascript: previewUrl in an img", () => {
    const { container } = render(<Attachment name="a.png" type="image/png" previewUrl="javascript:alert(1)" />);
    expect(container.querySelector("img")).toBeNull();
    const ok = render(<Attachment name="b.png" type="image/png" previewUrl="blob:https://app.test/1" />);
    expect(ok.container.querySelector("img")!.getAttribute("src")).toBe("blob:https://app.test/1");
  });
});
