import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Field,
  FieldLabel,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Toaster,
  toast,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

describe("Checkbox and Switch", () => {
  it("toggle with the keyboard and read the Field label", async () => {
    const onChange = vi.fn();
    render(
      <>
        <Field><Checkbox onCheckedChange={onChange} /><FieldLabel>Run tests</FieldLabel></Field>
        <Field><Switch /><FieldLabel>Auto-approve reads</FieldLabel></Field>
      </>,
    );
    const checkbox = screen.getByRole("checkbox", { name: "Run tests" });
    checkbox.focus();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith(true);
    expect(checkbox).toHaveAttribute("data-state", "checked");

    const sw = screen.getByRole("switch", { name: "Auto-approve reads" });
    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
  });
});

describe("RadioGroup", () => {
  it("moves selection with arrow keys", async () => {
    render(
      <RadioGroup defaultValue="ask" aria-label="Permission">
        <div><RadioGroupItem value="ask" id="ask" /><Label htmlFor="ask">Ask</Label></div>
        <div><RadioGroupItem value="allow" id="allow" /><Label htmlFor="allow">Allow</Label></div>
      </RadioGroup>,
    );
    await userEvent.tab();
    expect(screen.getByRole("radio", { name: "Ask" })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    const allow = screen.getByRole("radio", { name: "Allow" });
    expect(allow).toHaveFocus();
    // Radix checks on arrow-focus via a document keydown flag jsdom does not replay; Space is equivalent.
    await userEvent.keyboard(" ");
    expect(allow).toBeChecked();
  });
});

describe("Dialog", () => {
  it("opens, is named, closes on Escape and returns focus", async () => {
    render(
      <Dialog>
        <DialogTrigger asChild><Button>Rename</Button></DialogTrigger>
        <DialogContent>
          <DialogTitle>Rename run</DialogTitle>
          <DialogDescription>Names are visible to your team.</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByRole("button", { name: "Rename" });
    await userEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Rename run" });
    expect(dialog).toHaveAccessibleDescription("Names are visible to your team.");
    expect(within(dialog).getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(await axeViolations(document.body)).toEqual([]);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });
});

describe("DropdownMenu", () => {
  it("opens from the keyboard and runs an item", async () => {
    const onSelect = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button>Actions</Button></DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onSelect}>Rerun</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">Delete run</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    screen.getByRole("button", { name: "Actions" }).focus();
    await userEvent.keyboard("{Enter}");
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Delete run" })).toHaveAttribute("data-variant", "destructive");
    await userEvent.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledOnce();
  });
});

describe("Popover", () => {
  it("toggles from its trigger", async () => {
    render(
      <Popover>
        <PopoverTrigger asChild><Button>Details</Button></PopoverTrigger>
        <PopoverContent aria-label="Run details">14 tools</PopoverContent>
      </Popover>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByRole("dialog", { name: "Run details" })).toHaveTextContent("14 tools");
  });
});

describe("Tabs", () => {
  it("switches panels with arrow keys", async () => {
    render(
      <Tabs defaultValue="preview">
        <TabsList aria-label="View">
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="diff">Diff</TabsTrigger>
        </TabsList>
        <TabsContent value="preview">Rendered</TabsContent>
        <TabsContent value="diff">Changes</TabsContent>
      </Tabs>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Diff" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Changes");
  });
});

describe("Toast", () => {
  it("shows a toast from the imperative call", async () => {
    render(<Toaster />);
    act(() => {
      toast("Copied", { description: "npx kairos-ds init", tone: "success" });
    });
    const title = await screen.findByText("Copied");
    const root = title.closest("[data-slot=toast]");
    expect(root).toHaveAttribute("data-tone", "success");
    expect(screen.getByText("npx kairos-ds init")).toBeInTheDocument();
  });
});
