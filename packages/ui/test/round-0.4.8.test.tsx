import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu.tsx";
import { Tabs, TabsList, TabsTrigger } from "../src/components/tabs.tsx";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import { BlogCardDate } from "../src/components/blog-card.tsx";
import { compactRepeaterFormData } from "../src/components/repeater-field.tsx";
import { ChoiceCard, ChoiceCardGroup } from "../src/components/choice-card.tsx";
import { NumberField } from "../src/components/number-field.tsx";
import { TagInput } from "../src/components/tag-input.tsx";
import { editorToMarkdown } from "../src/components/rich-text-editor.tsx";

describe("0.4.8 fixes", () => {
  it("DropdownMenuItem and TabsTrigger render asChild links with their icons inside", async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem asChild startIcon={<svg />}>
            <a href="/es">Español</a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    const link = await screen.findByRole("menuitem", { name: "Español" });
    expect(link.tagName).toBe("A");
    expect(link.querySelector("[data-slot=dropdown-menu-item-icon]")).not.toBeNull();

    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a" asChild startIcon={<svg />}>
            <a href="#a">A</a>
          </TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expect(screen.getByRole("tab", { name: "A" }).tagName).toBe("A");
  });

  it("BlogCardDate prints in the provider's zone", () => {
    render(
      <LocaleProvider locale="es-ES" timeZone="Europe/Madrid">
        <BlogCardDate date="2026-12-14T23:30:00Z" />
      </LocaleProvider>,
    );
    expect(document.querySelector("[data-slot=blog-card-date]")?.textContent).toMatch(/15/);
  });

  it("RepeaterField keeps a row whose only values sit in hidden inputs", () => {
    const fd = new FormData();
    fd.append("items[0].note", "");
    fd.append("items[0].date", "2026-12-15");
    fd.append("items[1].note", "");
    fd.append("items[1].date", "");
    fd.append("items[1].amount.currency", "EUR");
    compactRepeaterFormData(fd, "items", undefined, new Set(["items[1].amount.currency"]));
    expect(fd.get("items[0].date")).toBe("2026-12-15");
    expect(fd.has("items[1].note")).toBe(false);
  });

  it("ChoiceCardGroup type=checkbox posts the checked cards and keeps its grid", async () => {
    const { container } = render(
      <form>
        <ChoiceCardGroup type="checkbox" name="extras" defaultValue={["wifi"]} className="mt-2">
          <ChoiceCard value="wifi" title="Wi-Fi" />
          <ChoiceCard value="parking" title="Parking" />
        </ChoiceCardGroup>
      </form>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: /Parking/ }));
    expect(new FormData(container.querySelector("form")!).getAll("extras")).toEqual(["wifi", "parking"]);
    const group = container.querySelector("[data-slot=choice-card-group]")!;
    expect(group.className).toContain("grid");
    expect(group.className).toContain("mt-2");
  });

  it("form.reset() brings NumberField and TagInput back to their defaults", async () => {
    const { container } = render(
      <form>
        <NumberField name="qty" aria-label="Qty" defaultValue={2} />
        <TagInput name="tags" aria-label="Tags" defaultValue={["a"]} />
      </form>,
    );
    const form = container.querySelector("form")!;
    const qty = screen.getByRole("spinbutton", { name: "Qty" });
    await userEvent.clear(qty);
    await userEvent.type(qty, "9");
    fireEvent.blur(qty);
    await userEvent.type(screen.getByRole("textbox", { name: "Tags" }), "b{Enter}");
    expect(new FormData(form).get("qty")).toBe("9");
    expect(new FormData(form).getAll("tags")).toEqual(["a", "b"]);
    form.reset();
    await waitFor(() => expect(new FormData(form).get("qty")).toBe("2"));
    expect(new FormData(form).getAll("tags")).toEqual(["a"]);
  });

  it("editorToMarkdown escapes alt text and drops unsafe links and embeds", () => {
    const md = editorToMarkdown({
      type: "doc",
      content: [
        { type: "imageBlock", attrs: { src: "/a.png", alt: "x](javascript:alert(2))![y" } },
        { type: "paragraph", content: [{ type: "text", text: "go", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] },
        { type: "embed", attrs: { url: "https://ok.example\n<script>alert(1)</script>" } },
      ],
    });
    expect(md).not.toMatch(/(?<!\\)\]\(javascript:/);
    expect(md).not.toContain("<script>");
    expect(md).toContain("x\\](javascript:alert(2))!\\[y");
  });
});
