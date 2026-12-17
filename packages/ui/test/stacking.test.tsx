import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { zIndex } from "@kairos-ds/tokens";
import { describe, expect, it } from "vitest";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AppShellHeader,
  Combobox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SiteHeader,
  Sticky,
  Toaster,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  cn,
  toast,
} from "../src/index.ts";

type Layer = keyof typeof zIndex;
const layers = Object.keys(zIndex) as Layer[];

/** The layer an element sits on, read from its z-* utility. */
function layerOf(el: Element | null): Layer {
  expect(el, "element is rendered").not.toBeNull();
  const found = el!.className.toString().split(/\s+/).map((c) => /^z-([a-z]+)$/.exec(c)?.[1]).filter((c): c is Layer => !!c && layers.includes(c as Layer));
  expect(found, `${el!.getAttribute("data-slot")} has exactly one layer utility`).toHaveLength(1);
  return found[0]!;
}
const z = (el: Element | null) => zIndex[layerOf(el)];
const slot = (name: string) => document.querySelector(`[data-slot="${name}"]`);

describe("no raw page-level z-index in components", () => {
  const root = join(__dirname, "../src");
  const files = ["components", "lib"].flatMap((dir) =>
    readdirSync(join(root, dir)).filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".meta.ts")).map((f) => join(dir, f)),
  );
  /**
   * z-0…z-20 and z-[1]…z-[5] layer things inside one component (an icon over an image, a pinned table column).
   * These files use a higher local step that never leaves the component's own stacking context.
   */
  const localOnly: Record<string, RegExp> = {
    "components/story-viewer.tsx": /^z-30$/, // progress bars, header and footer over the story media
    "components/prompt-input.tsx": /^z-30$/, // the drop hint over the textarea
  };
  const pageLevel = /(?<![\w-])-?z-(?:[3-9]\d|\d{3,}|\[(?:[1-9]\d+|[6-9])\]|\(--z-[a-z-]+\))(?![\w-])/g;

  it.each(files)("%s", (file) => {
    const source = readFileSync(join(root, file), "utf8");
    const raw = [...source.matchAll(pageLevel)].map((m) => m[0]).filter((c) => !localOnly[file]?.test(c));
    expect(raw, "use a layer utility: z-sticky, z-header, z-overlay, z-modal, z-popover, z-tooltip, z-toast or z-max").toEqual([]);
    // Inline numeric stacking orders above the local steps (zIndex={60}, zIndex: 9999) bypass the scale too.
    expect([...source.matchAll(/zIndex(?:=\{|:\s*)(\d{2,})/g)].map((m) => m[0])).toEqual([]);
  });
});

describe("layer utilities", () => {
  it("tailwind-merge knows the layer utilities as z-index", () => {
    expect(cn("z-50", "z-modal")).toBe("z-modal");
    expect(cn("z-popover", "z-10")).toBe("z-10");
  });

  it("puts page chrome under every overlay", () => {
    render(
      <>
        <Sticky data-testid="sticky">Filters</Sticky>
        <AppShellHeader data-testid="app-header">App</AppShellHeader>
        <SiteHeader data-testid="site-header" />
      </>,
    );
    expect(layerOf(screen.getByTestId("sticky"))).toBe("sticky");
    expect(layerOf(screen.getByTestId("app-header"))).toBe("header");
    expect(z(screen.getByTestId("sticky"))).toBeLessThan(z(screen.getByTestId("app-header")));
    expect(z(screen.getByTestId("app-header"))).toBeLessThan(zIndex.overlay);
  });
});

describe("nested overlays", () => {
  it("a Select, Popover, DropdownMenu and Tooltip inside a Dialog open above it", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Edit</DialogTitle>
          <DialogDescription>Nested</DialogDescription>
          <Select open defaultValue="a">
            <SelectTrigger aria-label="Pick"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="a">A</SelectItem></SelectContent>
          </Select>
          <Popover open><PopoverTrigger>More</PopoverTrigger><PopoverContent>Popover</PopoverContent></Popover>
          <DropdownMenu open modal={false}>
            <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
            <DropdownMenuContent><DropdownMenuItem>Item</DropdownMenuItem></DropdownMenuContent>
          </DropdownMenu>
          <TooltipProvider>
            <Tooltip open><TooltipTrigger>Hint</TooltipTrigger><TooltipContent>Tip</TooltipContent></Tooltip>
          </TooltipProvider>
        </DialogContent>
      </Dialog>,
    );
    const dialog = z(slot("dialog-content"));
    expect(layerOf(slot("dialog-overlay"))).toBe("overlay");
    expect(layerOf(slot("dialog-content"))).toBe("modal");
    expect(z(slot("dialog-overlay"))).toBeLessThanOrEqual(dialog);
    for (const s of ["select-content", "popover-content", "dropdown-menu-content"]) {
      expect(layerOf(slot(s)), s).toBe("popover");
      expect(z(slot(s)), s).toBeGreaterThan(dialog);
    }
    expect(layerOf(slot("tooltip-content"))).toBe("tooltip");
    expect(z(slot("tooltip-content"))).toBeGreaterThan(zIndex.popover);
  });

  it("a Popover inside a Sheet, and a Dialog opened from the Sheet, stack in order", () => {
    render(
      <Sheet open>
        <SheetContent>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Nested</SheetDescription>
          <Popover open><PopoverTrigger>More</PopoverTrigger><PopoverContent>Popover</PopoverContent></Popover>
          <Dialog open>
            <DialogContent>
              <DialogTitle>Confirm</DialogTitle>
              <DialogDescription>From the sheet</DialogDescription>
            </DialogContent>
          </Dialog>
        </SheetContent>
      </Sheet>,
    );
    const sheet = slot("sheet-content")!;
    const dialog = slot("dialog-content")!;
    expect(layerOf(slot("sheet-overlay"))).toBe("overlay");
    expect(layerOf(sheet)).toBe("modal");
    expect(z(slot("popover-content"))).toBeGreaterThan(z(sheet));
    // Same step: the dialog wins by DOM order, because it portals after the sheet.
    expect(z(dialog)).toBe(z(sheet));
    expect(sheet.compareDocumentPosition(dialog) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("an AlertDialog sits on the modal layer", () => {
    render(
      <AlertDialog open>
        <AlertDialogContent>
          <AlertDialogTitle>Delete</AlertDialogTitle>
          <AlertDialogDescription>Sure?</AlertDialogDescription>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(layerOf(slot("alert-dialog-overlay"))).toBe("overlay");
    expect(layerOf(slot("alert-dialog-content"))).toBe("modal");
  });

  it("a Combobox inside a Dialog opens above it", async () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Assign</DialogTitle>
          <DialogDescription>Nested</DialogDescription>
          <Combobox aria-label="Owner" options={[{ value: "a", label: "Ana" }, { value: "b", label: "Bo" }]} />
        </DialogContent>
      </Dialog>,
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Owner" }));
    expect(layerOf(slot("combobox-content"))).toBe("popover");
    expect(z(slot("combobox-content"))).toBeGreaterThan(z(slot("dialog-content")));
  });

  it("toasts sit above an open dialog", () => {
    render(
      <>
        <Toaster />
        <Dialog open>
          <DialogContent>
            <DialogTitle>Edit</DialogTitle>
            <DialogDescription>Nested</DialogDescription>
          </DialogContent>
        </Dialog>
      </>,
    );
    act(() => void toast("Saved"));
    expect(layerOf(slot("toast-viewport"))).toBe("toast");
    expect(z(slot("toast-viewport"))).toBeGreaterThan(z(slot("dialog-content")));
    expect(z(slot("toast-viewport"))).toBeGreaterThan(zIndex.tooltip);
  });
});
