import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperText,
  StepperTitle,
  StepperTrigger,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  TreeItem,
  TreeView,
  getPaginationRange,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

describe("Accordion", () => {
  function Faq() {
    return (
      <Accordion type="single" collapsible defaultValue="a">
        <AccordionItem value="a">
          <AccordionTrigger>Is my data used for training?</AccordionTrigger>
          <AccordionContent>No.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>What are the limits?</AccordionTrigger>
          <AccordionContent>Five hundred runs a month.</AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  }

  it("moves between headings with arrows and toggles with Enter", async () => {
    render(<Faq />);
    const first = screen.getByRole("button", { name: "Is my data used for training?" });
    const second = screen.getByRole("button", { name: "What are the limits?" });
    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(first.closest("h3")).not.toBeNull();
    first.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(second).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("region", { name: "What are the limits?" })).toHaveTextContent("Five hundred");
  });

  it("is axe-clean", async () => {
    const { container } = render(<Faq />);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Collapsible", () => {
  it("toggles with Space and is axe-clean", async () => {
    const { container } = render(
      <Collapsible>
        <CollapsibleTrigger>Show payload</CollapsibleTrigger>
        <CollapsibleContent>{"{ }"}</CollapsibleContent>
      </Collapsible>,
    );
    const trigger = screen.getByRole("button", { name: "Show payload" });
    trigger.focus();
    await userEvent.keyboard(" ");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector('[data-slot="collapsible-content"]')).toHaveAttribute("data-state", "open");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("AlertDialog", () => {
  it("focuses Cancel first, confirms with the action, cancels on Escape", async () => {
    const onConfirm = vi.fn();
    render(
      <AlertDialog>
        <AlertDialogTrigger asChild><Button>Revoke key</Button></AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke the production key?</AlertDialogTitle>
            <AlertDialogDescription>Agents using it stop immediately.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep key</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onConfirm}>Revoke</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const trigger = screen.getByRole("button", { name: "Revoke key" });
    await userEvent.click(trigger);
    const dialog = screen.getByRole("alertdialog", { name: "Revoke the production key?" });
    expect(dialog).toHaveAccessibleDescription("Agents using it stop immediately.");
    expect(within(dialog).getByRole("button", { name: "Keep key" })).toHaveFocus();
    expect(await axeViolations(dialog)).toEqual([]);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(trigger).toHaveFocus();

    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole("button", { name: "Revoke" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});

describe("Sheet", () => {
  it("opens from a side, is named, closes on Escape", async () => {
    render(
      <Sheet>
        <SheetTrigger asChild><Button>Settings</Button></SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>Run settings</SheetTitle>
            <SheetDescription>Applies to the next run.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Settings" }));
    const dialog = screen.getByRole("dialog", { name: "Run settings" });
    expect(dialog).toHaveAttribute("data-side", "left");
    expect(await axeViolations(dialog)).toEqual([]);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("bottom sheet closes when its handle is dragged down", async () => {
    const onOpenChange = vi.fn();
    render(
      <Sheet defaultOpen onOpenChange={onOpenChange}>
        <SheetContent side="bottom">
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Narrow the list.</SheetDescription>
        </SheetContent>
      </Sheet>,
    );
    const handle = document.querySelector<HTMLElement>('[data-slot="sheet-handle"]')!;
    expect(handle).toHaveAttribute("aria-hidden", "true");
    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 400, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 400, pointerId: 1 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("HoverCard", () => {
  it("opens when the trigger is focused and is axe-clean", async () => {
    render(
      <HoverCard openDelay={0}>
        <HoverCardTrigger href="/models/kairos-1">kairos-1</HoverCardTrigger>
        <HoverCardContent>200k context window</HoverCardContent>
      </HoverCard>,
    );
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "kairos-1" })).toHaveFocus();
    const content = await screen.findByText("200k context window");
    expect(await axeViolations(content)).toEqual([]);
  });
});

describe("ContextMenu", () => {
  it("opens on contextmenu and navigates with arrows", async () => {
    const onDelete = vi.fn();
    render(
      <ContextMenu>
        <ContextMenuTrigger>Run 1042</ContextMenuTrigger>
        <ContextMenuContent aria-label="Run actions">
          <ContextMenuItem>Open</ContextMenuItem>
          <ContextMenuItem variant="destructive" onSelect={onDelete}>Delete</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText("Run 1042"));
    const menu = await screen.findByRole("menu");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(within(menu).getByRole("menuitem", { name: "Delete" })).toHaveFocus();
    expect(await axeViolations(menu)).toEqual([]);
    await userEvent.keyboard("{Enter}");
    expect(onDelete).toHaveBeenCalledOnce();
  });
});

describe("Menubar", () => {
  it("moves between menus with arrows and opens with ArrowDown", async () => {
    const { container } = render(
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>File</MenubarTrigger>
          <MenubarContent><MenubarItem>New run</MenubarItem></MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>View</MenubarTrigger>
          <MenubarContent><MenubarItem>Show logs</MenubarItem></MenubarContent>
        </MenubarMenu>
      </Menubar>,
    );
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.tab();
    expect(screen.getByRole("menuitem", { name: "File" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    const view = screen.getByRole("menuitem", { name: "View" });
    expect(view).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menuitem", { name: "Show logs" })).toBeInTheDocument();
    expect(view).toHaveAttribute("data-state", "open");
  });
});

describe("NavigationMenu", () => {
  it("opens a panel with Enter and exposes links", async () => {
    const { container } = render(
      <NavigationMenu aria-label="Main">
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Product</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="/agents">Agents</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="/pricing" active>Pricing</NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.tab();
    const trigger = screen.getByRole("button", { name: "Product" });
    expect(trigger).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(await screen.findByRole("link", { name: "Agents" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "page");
  });
});

describe("Command", () => {
  it("filters, moves the highlight with arrows and runs with Enter", async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Command label="Commands">
        <CommandInput placeholder="Search" aria-label="Search commands" />
        <CommandList>
          <CommandEmpty>No matches.</CommandEmpty>
          <CommandGroup heading="Agents">
            <CommandItem onSelect={() => onSelect("triage")}>Start triage agent<CommandShortcut>⌘T</CommandShortcut></CommandItem>
            <CommandItem onSelect={() => onSelect("review")}>Start review agent</CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Settings">
            <CommandItem>API keys</CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>,
    );
    expect(await axeViolations(container)).toEqual([]);
    const input = screen.getByRole("combobox");
    await userEvent.click(input);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("review");
    await userEvent.type(input, "zzz");
    expect(screen.getByText("No matches.")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="command-separator"]')).toBeNull();
  });

  it("CommandDialog has an accessible name", async () => {
    render(
      <CommandDialog open title="Search everything">
        <CommandInput aria-label="Search" />
        <CommandList><CommandItem>Open settings</CommandItem></CommandList>
      </CommandDialog>,
    );
    const dialog = screen.getByRole("dialog", { name: "Search everything" });
    expect(screen.getByRole("combobox")).toHaveFocus();
    expect(await axeViolations(dialog)).toEqual([]);
  });
});

describe("Breadcrumb", () => {
  it("marks the current page and hides separators", async () => {
    const { container } = render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink href="/acme">Acme</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbEllipsis /></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>Run 1042</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getByText("Run 1042")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("More levels")).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Acme" })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Pagination", () => {
  it("computes a stable range", () => {
    expect(getPaginationRange(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPaginationRange(1, 20)).toEqual([1, 2, 3, 4, 5, "end-ellipsis", 20]);
    expect(getPaginationRange(10, 20)).toEqual([1, "start-ellipsis", 9, 10, 11, "end-ellipsis", 20]);
    expect(getPaginationRange(20, 20)).toEqual([1, "start-ellipsis", 16, 17, 18, 19, 20]);
    for (let p = 1; p <= 20; p++) expect(getPaginationRange(p, 20)).toHaveLength(7);
  });

  it("names its links and marks the current page", async () => {
    const { container } = render(
      <Pagination>
        <PaginationContent>
          <PaginationItem><PaginationPrevious href="?p=1" /></PaginationItem>
          <PaginationItem><PaginationLink href="?p=1">1</PaginationLink></PaginationItem>
          <PaginationItem><PaginationLink href="?p=2" isActive>2</PaginationLink></PaginationItem>
          <PaginationItem><PaginationEllipsis /></PaginationItem>
          <PaginationItem><PaginationNext href="?p=3" /></PaginationItem>
        </PaginationContent>
      </Pagination>,
    );
    expect(screen.getByRole("link", { name: "2" })).toHaveAttribute("aria-current", "page");
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Go to previous page" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Go to next page" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Sidebar", () => {
  function App({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
    return (
      <SidebarProvider onOpenChange={onOpenChange} storageKey="test:sidebar">
        <Sidebar collapsible="icon" aria-label="App">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive tooltip="Runs"><a href="/runs"><span>Runs</span></a></SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Approvals"><span>Approvals</span></SidebarMenuButton>
                  <SidebarMenuBadge tone="moment">2</SidebarMenuBadge>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>
        <SidebarInset><SidebarTrigger /></SidebarInset>
      </SidebarProvider>
    );
  }

  it("toggles with the trigger and with ⌘B / Ctrl+B, and persists", async () => {
    const onOpenChange = vi.fn();
    const { container } = render(<App onOpenChange={onOpenChange} />);
    const sidebar = container.querySelector('[data-slot="sidebar"]')!;
    const trigger = container.querySelector<HTMLElement>('[data-slot="sidebar-trigger"]')!;
    expect(trigger).toHaveAccessibleName("Toggle sidebar");
    expect(sidebar).toHaveAttribute("data-state", "expanded");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-keyshortcuts", "Meta+B Control+B");
    expect(document.getElementById(trigger.getAttribute("aria-controls")!)).not.toBeNull();

    await userEvent.click(trigger);
    expect(sidebar).toHaveAttribute("data-state", "collapsed");
    expect(sidebar).toHaveAttribute("data-collapsible", "icon");
    expect(window.localStorage.getItem("test:sidebar")).toBe("false");

    await userEvent.keyboard("{Meta>}b{/Meta}");
    expect(sidebar).toHaveAttribute("data-state", "expanded");
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(sidebar).toHaveAttribute("data-state", "collapsed");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    expect(screen.getByRole("link", { name: "Runs" })).toHaveAttribute("aria-current", "page");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("restores the persisted state", () => {
    window.localStorage.setItem("test:sidebar", "false");
    const { container } = render(<App />);
    expect(container.querySelector('[data-slot="sidebar"]')).toHaveAttribute("data-state", "collapsed");
    window.localStorage.clear();
  });
});

describe("Stepper", () => {
  function Checkout({ onValueChange }: { onValueChange?: (s: number) => void }) {
    return (
      <Stepper defaultValue={2} onValueChange={onValueChange}>
        {["Cart", "Shipping", "Payment"].map((title, i) => (
          <StepperItem key={title} step={i + 1} disabled={i === 2}>
            <StepperTrigger>
              <StepperIndicator />
              <StepperText><StepperTitle>{title}</StepperTitle></StepperText>
            </StepperTrigger>
            <StepperSeparator />
          </StepperItem>
        ))}
      </Stepper>
    );
  }

  it("derives statuses and marks the current step", async () => {
    const { container } = render(<Checkout />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((li) => li.dataset.status)).toEqual(["complete", "current", "upcoming"]);
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).toHaveTextContent("Completed:");
    expect(screen.queryByRole("button")).toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("is navigable with the keyboard when onValueChange is passed", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<Checkout onValueChange={onValueChange} />);
    expect(screen.getAllByRole("button")).toHaveLength(2);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith(1);
    expect(screen.getAllByRole("listitem")[0]).toHaveAttribute("aria-current", "step");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("TreeView", () => {
  function Files({ onSelectedChange }: { onSelectedChange?: (v: string) => void }) {
    return (
      <TreeView aria-label="Files" defaultExpanded={["src"]} onSelectedChange={onSelectedChange}>
        <TreeItem value="src" label="src">
          <TreeItem value="src/app.tsx" label="app.tsx" />
          <TreeItem value="src/lib" label="lib">
            <TreeItem value="src/lib/agent.ts" label="agent.ts" />
          </TreeItem>
        </TreeItem>
        <TreeItem value="package.json" label="package.json" />
      </TreeView>
    );
  }

  it("follows the WAI-ARIA tree keyboard pattern", async () => {
    const onSelected = vi.fn();
    const { container } = render(<Files onSelectedChange={onSelected} />);
    const item = (name: string) => screen.getByRole("treeitem", { name: new RegExp(`^${name}`) });
    await userEvent.tab();
    expect(item("src")).toHaveFocus();
    expect(item("src")).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);

    await userEvent.keyboard("{ArrowDown}");
    expect(item("app.tsx")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(item("lib")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(item("lib")).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{ArrowRight}");
    expect(item("agent.ts")).toHaveFocus();
    expect(item("agent.ts")).toHaveAttribute("aria-level", "3");
    await userEvent.keyboard("{ArrowLeft}");
    expect(item("lib")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(item("lib")).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{End}");
    expect(item("package.json")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(item("src")).toHaveFocus();
    await userEvent.keyboard("p");
    expect(item("package.json")).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(onSelected).toHaveBeenCalledWith("package.json");
    expect(item("package.json")).toHaveAttribute("aria-selected", "true");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Toggle and ToggleGroup", () => {
  it("toggle reports aria-pressed", async () => {
    const { container } = render(<Toggle>Wrap lines</Toggle>);
    const toggle = screen.getByRole("button", { name: "Wrap lines" });
    toggle.focus();
    await userEvent.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("group has one tab stop and arrows move focus", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ToggleGroup type="single" defaultValue="list" aria-label="View" onValueChange={onValueChange}>
        <ToggleGroupItem value="list">List</ToggleGroupItem>
        <ToggleGroupItem value="board">Board</ToggleGroupItem>
      </ToggleGroup>,
    );
    await userEvent.tab();
    expect(screen.getByRole("radio", { name: "List" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    const board = screen.getByRole("radio", { name: "Board" });
    expect(board).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(onValueChange).toHaveBeenCalledWith("board");
    expect(board).toHaveAttribute("aria-checked", "true");
    expect(await axeViolations(container)).toEqual([]);
  });
});

