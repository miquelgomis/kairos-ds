import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WebPreview } from "../src/components/web-preview.tsx";
import { Artifact, ArtifactActions, ArtifactDownload, ArtifactHeader, ArtifactOpen, ArtifactTitle } from "../src/components/artifact.tsx";

// Audit 13 (Execution) #1: WebPreview and Artifact passed data:/javascript: URLs to the frame, links and onNavigate.

describe("WebPreview refuses dangerous schemes", () => {
  it("renders no frame and no open link for a data: src, and says why", () => {
    const { container } = render(<WebPreview src="data:text/html,<script>alert(1)</script>" title="Preview" />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector('[data-slot="web-preview-open"]')).toBeNull();
    expect(container.querySelector('[data-slot="web-preview"]')!.getAttribute("data-state")).toBe("blocked");
    expect(screen.getByRole("alert").textContent).toMatch(/can't be shown/);
  });

  it("still loads an https page", () => {
    const { container } = render(<WebPreview src="https://shop.example.com/" title="Preview" />);
    expect(container.querySelector("iframe")!.getAttribute("src")).toBe("https://shop.example.com/");
    expect(container.querySelector('[data-slot="web-preview-open"]')!.getAttribute("href")).toBe("https://shop.example.com/");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("never hands a typed javascript: address to onNavigate", () => {
    const onNavigate = vi.fn();
    render(<WebPreview src="https://shop.example.com/" title="Preview" onNavigate={onNavigate} />);
    const input = screen.getByLabelText("Address");
    fireEvent.change(input, { target: { value: "javascript:alert(1)" } });
    fireEvent.submit(input.closest("form")!);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.change(input, { target: { value: "https://other.example.com/" } });
    fireEvent.submit(input.closest("form")!);
    expect(onNavigate).toHaveBeenCalledWith("https://other.example.com/");
  });
});

describe("Artifact links refuse dangerous schemes", () => {
  const wrap = (children: React.ReactNode) => (
    <Artifact>
      <ArtifactHeader>
        <ArtifactTitle>page.html</ArtifactTitle>
        <ArtifactActions>{children}</ArtifactActions>
      </ArtifactHeader>
    </Artifact>
  );

  it("ArtifactOpen renders no link for a data: href", () => {
    const { container } = render(wrap(<ArtifactOpen href="data:text/html,<script>alert(1)</script>" />));
    expect(container.querySelector('[data-slot="artifact-open"]')).toBeNull();
  });

  it("ArtifactOpen keeps an https href", () => {
    const { container } = render(wrap(<ArtifactOpen href="https://example.com/page" />));
    expect(container.querySelector('[data-slot="artifact-open"]')!.getAttribute("href")).toBe("https://example.com/page");
  });

  it("ArtifactDownload never follows a javascript: href", () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(wrap(<ArtifactDownload filename="x.html" href="javascript:alert(1)" />));
    const button = screen.getByRole("button", { name: "Download x.html" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
  });
});
