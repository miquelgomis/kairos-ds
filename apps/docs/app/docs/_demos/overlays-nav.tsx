"use client";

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
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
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
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Field,
  FieldDescription,
  FieldLabel,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Input,
  Kbd,
  KbdGroup,
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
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
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperText,
  StepperTitle,
  StepperTrigger,
  Switch,
  Textarea,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  TreeItem,
  TreeView,
  getPaginationRange,
  navigationMenuTriggerStyle,
  toast,
} from "@kairos-ds/ui";
import { BookOpen, Bot, Brain, ChartGantt, ChevronRight, ChevronsUpDown, Coins, Columns3, Ellipsis, File, Folder, FolderOpen, Hand, KeyRound, List, ListChecks, MessageSquare, Plus, Search, Settings, Trash2, WrapText, Archive, Braces, FileDown, Link2, Send, CircleCheck, CircleX, FlaskConical, Globe, Hammer, LoaderCircle, ShieldCheck, Wrench, CircleStop, Download, FolderInput, History, House, MessageSquareText, Package, Pencil, Pin, Play, Rocket, Share2, Slash, type LucideProps } from "lucide-react";
import { useEffect, useMemo, useState, type ComponentProps, type ComponentType, type MouseEvent, type ReactNode } from "react";

/* ---------------------------------------------------------------- icons -- */
// Demo icons come from lucide-react (any icon source works in Kairos icon hosts).

type IconProps = LucideProps;
function glyph(Icon: ComponentType<LucideProps>) {
  return function Glyph(props: IconProps) {
    return <Icon strokeWidth={1.75} aria-hidden="true" focusable="false" {...props} />;
  };
}

const ChatGlyph = glyph(MessageSquare);
const RunsGlyph = glyph(ListChecks);
const HandGlyph = glyph(Hand);
const AgentGlyph = glyph(Bot);
const BookGlyph = glyph(BookOpen);
const GearGlyph = glyph(Settings);
const FolderGlyph = glyph(Folder);
const FolderOpenGlyph = glyph(FolderOpen);
const FileGlyph = glyph(File);
const PlusGlyph = glyph(Plus);
const DotsGlyph = glyph(Ellipsis);
const ChevronGlyph = glyph(ChevronRight);
const UpDownGlyph = glyph(ChevronsUpDown);
const TrashGlyph = glyph(Trash2);
const KeyGlyph = glyph(KeyRound);
const ListGlyph = glyph(List);
const BoardGlyph = glyph(Columns3);
const TimelineGlyph = glyph(ChartGantt);
const WrapGlyph = glyph(WrapText);
const BrainGlyph = glyph(Brain);
const CoinGlyph = glyph(Coins);
const SearchGlyph = glyph(Search);

/* ------------------------------------------------------------ accordion -- */

export function AccordionDemo() {
  return (
    <div className="w-full max-w-lg">
      <p className="mb-1 text-overline text-muted-foreground">Data and privacy</p>
      <Accordion type="single" collapsible defaultValue="training">
        <AccordionItem value="training">
          <AccordionTrigger startIcon={<ShieldCheck strokeWidth={1.75} />}>Is my workspace data used to train models?</AccordionTrigger>
          <AccordionContent className="grid gap-2">
            <p>No. Prompts, files and run outputs stay in your workspace and are never used for training.</p>
            <p className="text-muted-foreground">Admins can export or delete everything from Settings → Data.</p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="retention">
          <AccordionTrigger startIcon={<History strokeWidth={1.75} />}>How long are run logs kept?</AccordionTrigger>
          <AccordionContent>
            30 days on Team, 365 days on Enterprise. Logs of runs that touched production keep their approval record for 7 years.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="tools">
          <AccordionTrigger startIcon={<Wrench strokeWidth={1.75} />}>Which tools can an agent call without asking?</AccordionTrigger>
          <AccordionContent>
            Read-only tools (search, read file, list issues) run on their own. Anything that writes, sends or spends waits for an approval.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="region">
          <AccordionTrigger startIcon={<Globe strokeWidth={1.75} />}>Where is data processed?</AccordionTrigger>
          <AccordionContent>In the region you chose when creating the workspace: EU (Frankfurt) or US (Oregon).</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

/* ---------------------------------------------------------- collapsible -- */

export function CollapsibleDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="grid gap-0.5">
          <p className="text-label">create_issue</p>
          <p className="text-caption text-muted-foreground">Opened “Checkout fails on Safari 17” in acme/web · 1.4 s</p>
        </div>
        <Badge variant="success">Done</Badge>
      </div>
      <Collapsible open={open} onOpenChange={setOpen} className="border-t border-border">
        <CollapsibleTrigger className="flex w-full items-center gap-1.5 rounded-b-2xl px-4 py-2.5 text-caption font-semibold text-muted-foreground transition-colors motion-hover hover:text-foreground">
          <ChevronGlyph className={`size-3.5 transition-[rotate] motion-release ${open ? "rotate-90" : ""}`} />
          {open ? "Hide request" : "Show request"}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <pre className="mx-4 mb-4 overflow-x-auto rounded-xl bg-ink p-4 font-mono text-code text-ink-foreground">
            {`{
  "repo": "acme/web",
  "title": "Checkout fails on Safari 17",
  "labels": ["bug", "checkout"],
  "assignee": null
}`}
          </pre>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

/* --------------------------------------------------------- alert-dialog -- */

export function AlertDialogDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline">
            <TrashGlyph /> Delete agent
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <AgentGlyph />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete “Support triage”?</AlertDialogTitle>
            <AlertDialogDescription>
              Its 12 scheduled runs are cancelled and its Zendesk and Linear connections are removed. Past run logs are kept. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep agent</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => toast("Support triage deleted")}>
              Delete agent
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost">
            <KeyGlyph /> Revoke key
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke sk-…f3a9?</AlertDialogTitle>
            <AlertDialogDescription>Two running jobs use it and will fail on their next call.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive">Revoke</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------------------------------------------------------------- sheet -- */

export function SheetDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">
            <GearGlyph /> Agent settings
          </Button>
        </SheetTrigger>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Support triage</SheetTitle>
            <SheetDescription>Changes apply from the next run.</SheetDescription>
          </SheetHeader>
          <SheetBody>
            <Field>
              <FieldLabel>Instructions</FieldLabel>
              <Textarea
                rows={5}
                defaultValue="Label incoming tickets by product area. Escalate anything mentioning refunds over €500 to a human."
              />
            </Field>
            <Field>
              <FieldLabel>Daily budget</FieldLabel>
              <Input defaultValue="€25.00" inputMode="decimal" />
              <FieldDescription>Runs pause when the budget is spent.</FieldDescription>
            </Field>
            <Field className="flex-row items-center justify-between">
              <FieldLabel>Ask before replying to customers</FieldLabel>
              <Switch defaultChecked />
            </Field>
          </SheetBody>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="ghost">Cancel</Button>
            </SheetClose>
            <SheetClose asChild>
              <Button onClick={() => toast("Settings saved")}>Save changes</Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">Projects</Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72">
          <SheetHeader>
            <SheetTitle>Projects</SheetTitle>
            <SheetDescription>Switch the workspace you are working in.</SheetDescription>
          </SheetHeader>
          <SheetBody className="gap-1">
            {["Checkout revamp", "Support automation", "Q1 board report", "Pricing experiments"].map((p, i) => (
              <SheetClose key={p} asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-body-sm transition-colors motion-hover hover:bg-accent focus-ring"
                >
                  <FolderGlyph className="text-muted-foreground" />
                  <span className="flex-1 truncate">{p}</span>
                  <span className="text-caption text-muted-foreground tabular-nums">{[14, 6, 3, 9][i]} runs</span>
                </button>
              </SheetClose>
            ))}
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">Share (mobile drawer)</Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="mx-auto max-w-lg">
          <SheetHeader className="pt-4">
            <SheetTitle>Share conversation</SheetTitle>
            <SheetDescription>Drag the handle down or press Escape to close.</SheetDescription>
          </SheetHeader>
          <SheetBody className="gap-1 pb-2">
            {(
              [
                ["Copy link", "Anyone in Acme can view", Link2],
                ["Export as Markdown", "Messages, tool calls and citations", FileDown],
                ["Send to Slack", "#support-ops", Send],
              ] as const
            ).map(([title, detail, Icon]) => (
              <SheetClose key={title} asChild>
                <button
                  type="button"
                  onClick={() => toast(title)}
                  className="grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-xl px-2.5 py-2.5 text-left transition-colors motion-hover hover:bg-accent focus-ring"
                >
                  <span aria-hidden className="row-span-2 grid size-9 place-content-center rounded-full bg-secondary text-secondary-foreground">
                    <Icon strokeWidth={1.75} className="size-4" />
                  </span>
                  <span className="text-label">{title}</span>
                  <span className="text-caption text-muted-foreground">{detail}</span>
                </button>
              </SheetClose>
            ))}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* ----------------------------------------------------------- hover-card -- */

export function HoverCardDemo() {
  return (
    <p className="max-w-md text-body text-pretty">
      The draft was reviewed by{" "}
      <HoverCard>
        <HoverCardTrigger href="#maya" className="rounded-xs font-semibold underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px] focus-ring">
          Maya Okafor
        </HoverCardTrigger>
        <HoverCardContent className="grid gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-content-center rounded-full bg-highlight text-caption font-semibold text-highlight-foreground" aria-hidden="true">
              MO
            </span>
            <div>
              <p className="text-label">Maya Okafor</p>
              <p className="text-caption text-muted-foreground">Support lead · Lisbon, 14:32</p>
            </div>
          </div>
          <p className="text-caption text-muted-foreground">Approved 41 agent actions this week. Usually replies within an hour.</p>
        </HoverCardContent>
      </HoverCard>{" "}
      and generated with{" "}
      <HoverCard>
        <HoverCardTrigger href="#model" className="rounded-xs font-mono text-code underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px] focus-ring">
          kairos-1
        </HoverCardTrigger>
        <HoverCardContent className="w-64">
          <p className="text-label">kairos-1</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-caption">
            <dt className="text-muted-foreground">Context</dt>
            <dd>200k</dd>
            <dt className="text-muted-foreground">Input</dt>
            <dd>€2.80 / M</dd>
            <dt className="text-muted-foreground">Output</dt>
            <dd>€11.20 / M</dd>
          </dl>
        </HoverCardContent>
      </HoverCard>
      .
    </p>
  );
}

/* --------------------------------------------------------- context-menu -- */

const threads = [
  { title: "Refund policy for annual plans", when: "2 min" },
  { title: "Summarise Q4 churn interviews", when: "1 h" },
  { title: "Draft release notes v2.14", when: "Yesterday" },
];

export function ContextMenuDemo() {
  const [pinned, setPinned] = useState<Record<string, boolean>>({ [threads[1]!.title]: true });
  return (
    <div className="w-full max-w-sm">
      <p className="mb-2 text-caption text-muted-foreground">Right-click a conversation, or focus it and press Shift+F10.</p>
      <ul className="grid gap-1 rounded-2xl border border-border bg-card p-1.5">
        {threads.map((t) => (
          <li key={t.title}>
            <ContextMenu>
              <ContextMenuTrigger
                tabIndex={0}
                className="flex items-center justify-between gap-3 rounded-md px-3 py-2.5 text-body-sm outline-none transition-colors hover:bg-accent focus-ring data-[state=open]:bg-accent"
              >
                <span className="truncate">
                  {pinned[t.title] ? <Pin aria-label="Pinned" strokeWidth={1.75} className="me-1.5 inline size-3.5 -translate-y-px text-muted-foreground" /> : null}
                  {t.title}
                </span>
                <span className="shrink-0 text-caption text-muted-foreground tabular-nums">{t.when}</span>
              </ContextMenuTrigger>
              <ContextMenuContent className="w-56">
                <ContextMenuItem>
                  <MessageSquareText strokeWidth={1.75} />
                  Open
                  <ContextMenuShortcut>↵</ContextMenuShortcut>
                </ContextMenuItem>
                <ContextMenuItem>
                  <Pencil strokeWidth={1.75} />
                  Rename
                  <ContextMenuShortcut>F2</ContextMenuShortcut>
                </ContextMenuItem>
                <ContextMenuCheckboxItem
                  checked={Boolean(pinned[t.title])}
                  onCheckedChange={(v) => setPinned((p) => ({ ...p, [t.title]: v }))}
                >
                  Pinned
                </ContextMenuCheckboxItem>
                <ContextMenuSub>
                  <ContextMenuSubTrigger>
                    <FolderInput strokeWidth={1.75} />
                    Move to project
                  </ContextMenuSubTrigger>
                  <ContextMenuSubContent className="w-48">
                    <ContextMenuLabel>Projects</ContextMenuLabel>
                    <ContextMenuItem>Checkout revamp</ContextMenuItem>
                    <ContextMenuItem>Support automation</ContextMenuItem>
                    <ContextMenuItem>Q1 board report</ContextMenuItem>
                  </ContextMenuSubContent>
                </ContextMenuSub>
                <ContextMenuSub>
                  <ContextMenuSubTrigger>
                    <Download strokeWidth={1.75} />
                    Export
                  </ContextMenuSubTrigger>
                  <ContextMenuSubContent>
                    <ContextMenuItem>Markdown</ContextMenuItem>
                    <ContextMenuItem>PDF</ContextMenuItem>
                    <ContextMenuItem>JSON (with tool calls)</ContextMenuItem>
                  </ContextMenuSubContent>
                </ContextMenuSub>
                <ContextMenuSeparator />
                <ContextMenuItem variant="destructive" onSelect={() => toast(`Deleted “${t.title}”`)}>
                  <TrashGlyph />
                  Delete
                  <ContextMenuShortcut>⌫</ContextMenuShortcut>
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------- menubar -- */

export function MenubarDemo() {
  const [model, setModel] = useState("kairos-1");
  const [tokens, setTokens] = useState(true);
  const [reasoning, setReasoning] = useState(false);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>File</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>
              <PlusGlyph />
              New eval<MenubarShortcut>⌘N</MenubarShortcut>
            </MenubarItem>
            <MenubarItem>
              <FolderOpenGlyph />
              Open dataset…<MenubarShortcut>⌘O</MenubarShortcut>
            </MenubarItem>
            <MenubarSub>
              <MenubarSubTrigger>
                <Download strokeWidth={1.75} />
                Export results
              </MenubarSubTrigger>
              <MenubarSubContent>
                <MenubarItem>CSV</MenubarItem>
                <MenubarItem>JSONL</MenubarItem>
              </MenubarSubContent>
            </MenubarSub>
            <MenubarSeparator />
            <MenubarItem>
              <Share2 strokeWidth={1.75} />
              Share<MenubarShortcut>⇧⌘S</MenubarShortcut>
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>
            <Play strokeWidth={1.75} />
            Run
          </MenubarTrigger>
          <MenubarContent>
            <MenubarItem onSelect={() => toast("Running 240 cases")}>
              <Play strokeWidth={1.75} />
              Run all cases<MenubarShortcut>⌘↵</MenubarShortcut>
            </MenubarItem>
            <MenubarItem>Run failed only</MenubarItem>
            <MenubarItem disabled>Resume</MenubarItem>
            <MenubarSeparator />
            <MenubarItem variant="destructive">
              <CircleStop strokeWidth={1.75} />
              Cancel all
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>Model</MenubarTrigger>
          <MenubarContent>
            <MenubarLabel>Grader</MenubarLabel>
            <MenubarRadioGroup value={model} onValueChange={setModel}>
              <MenubarRadioItem value="kairos-1">kairos-1</MenubarRadioItem>
              <MenubarRadioItem value="kairos-1-mini">kairos-1-mini</MenubarRadioItem>
              <MenubarRadioItem value="human">Human review</MenubarRadioItem>
            </MenubarRadioGroup>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>View</MenubarTrigger>
          <MenubarContent>
            <MenubarCheckboxItem checked={tokens} onCheckedChange={setTokens}>
              Token counts
            </MenubarCheckboxItem>
            <MenubarCheckboxItem checked={reasoning} onCheckedChange={setReasoning}>
              Reasoning traces
            </MenubarCheckboxItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      <p className="font-mono text-caption text-muted-foreground">
        support-replies.eval · grader {model} · tokens {tokens ? "on" : "off"} · traces {reasoning ? "on" : "off"}
      </p>
    </div>
  );
}

/* ------------------------------------------------------ navigation-menu -- */

const productLinks = [
  { title: "Agents", body: "Run multi-step work in the background, with approvals where it matters.", icon: AgentGlyph },
  { title: "Chat", body: "One assistant across your docs, tickets and code.", icon: ChatGlyph },
  { title: "Evals", body: "Score every prompt change against real cases before it ships.", icon: RunsGlyph },
  { title: "Knowledge", body: "Connect Drive, Notion and Confluence with permissions intact.", icon: BookGlyph },
];

export function NavigationMenuDemo() {
  return (
    <div className="flex h-80 w-full items-start justify-center">
      <NavigationMenu aria-label="Store">
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Product</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid w-[min(34rem,calc(100vw-4rem))] gap-1 sm:grid-cols-2">
                {productLinks.map(({ title, body, icon: Icon }) => (
                  <li key={title}>
                    <NavigationMenuLink href={`#${title.toLowerCase()}`}>
                      <span className="flex items-center gap-2 text-label">
                        <Icon />
                        {title}
                      </span>
                      <span className="text-caption text-muted-foreground">{body}</span>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Developers</NavigationMenuTrigger>
            <NavigationMenuContent>
              <div className="grid w-[min(26rem,calc(100vw-4rem))] gap-1 sm:grid-cols-[10rem_1fr]">
                <NavigationMenuLink href="#quickstart" className="justify-end bg-ink p-4 text-ink-foreground hover:bg-ink/90 hover:text-ink-foreground">
                  <Rocket strokeWidth={1.75} className="mb-auto size-5 text-ink-foreground" />
                  <span className="text-overline text-ink-foreground/70">Start here</span>
                  <span className="font-display text-heading-4">Ship an agent in ten minutes</span>
                </NavigationMenuLink>
                <ul className="grid gap-1">
                  {(
                    [
                      ["API reference", "REST and streaming endpoints", Braces],
                      ["SDKs", "TypeScript, Python, Go", Package],
                      ["Changelog", "v2.14 · 3 days ago", History],
                    ] as const
                  ).map(([t, d, Icon]) => (
                    <li key={t}>
                      <NavigationMenuLink href={`#${t}`}>
                        <span className="flex items-center gap-2 text-label">
                          <Icon strokeWidth={1.75} aria-hidden />
                          {t}
                        </span>
                        <span className="text-caption text-muted-foreground">{d}</span>
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </div>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#customers" className={navigationMenuTriggerStyle()}>
              Customers
            </NavigationMenuLink>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#pricing" active className={navigationMenuTriggerStyle()}>
              Pricing
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  );
}

/* -------------------------------------------------------------- command -- */

function PaletteItems({ onRun }: { onRun: (label: string) => void }) {
  return (
    <>
      <CommandEmpty>No commands match. Try “run” or “settings”.</CommandEmpty>
      <CommandGroup heading="Suggested">
        <CommandItem onSelect={() => onRun("New chat")}>
          <ChatGlyph />
          New chat
          <CommandShortcut>⌘N</CommandShortcut>
        </CommandItem>
        <CommandItem onSelect={() => onRun("Review 2 approvals")} keywords={["approve", "pending"]}>
          <HandGlyph />
          Review 2 pending approvals
          <Badge variant="moment" className="ml-auto">
            2
          </Badge>
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Agents">
        <CommandItem onSelect={() => onRun("Start Support triage")}>
          <AgentGlyph />
          Start “Support triage”
        </CommandItem>
        <CommandItem onSelect={() => onRun("Start Release notes")}>
          <AgentGlyph />
          Start “Release notes”
        </CommandItem>
        <CommandItem disabled>
          <AgentGlyph />
          Start “Invoice reconciler” (paused)
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Settings">
        <CommandItem onSelect={() => onRun("Usage and budget")} keywords={["billing", "cost"]}>
          <CoinGlyph />
          Usage and budget
        </CommandItem>
        <CommandItem onSelect={() => onRun("API keys")}>
          <KeyGlyph />
          API keys
          <CommandShortcut>⌘⇧K</CommandShortcut>
        </CommandItem>
        <CommandItem onSelect={() => onRun("Preferences")}>
          <GearGlyph />
          Preferences
          <CommandShortcut>⌘,</CommandShortcut>
        </CommandItem>
      </CommandGroup>
    </>
  );
}

export function CommandDemo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const run = (label: string) => {
    setOpen(false);
    toast(label);
  };
  return (
    <div className="grid w-full max-w-md gap-4">
      <Command className="rounded-2xl border border-border" label="Commands">
        <CommandInput placeholder="Search commands, agents, settings…" />
        <CommandList className="max-h-64">
          <PaletteItems onRun={(l) => toast(l)} />
        </CommandList>
      </Command>
      <Button variant="outline" onClick={() => setOpen(true)} className="justify-between text-muted-foreground">
        <span className="flex items-center gap-2">
          <SearchGlyph /> Open the palette
        </span>
        <KbdGroup>
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Command palette">
        <CommandInput placeholder="Type a command or search…" />
        <CommandList>
          <PaletteItems onRun={run} />
        </CommandList>
      </CommandDialog>
    </div>
  );
}

/* ----------------------------------------------------------- breadcrumb -- */

export function BreadcrumbDemo() {
  return (
    <div className="grid gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#acme">
              <House strokeWidth={1.75} aria-hidden />
              Acme
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <DropdownMenu>
              <DropdownMenuTrigger className="rounded-xs hover:text-foreground focus-ring">
                <BreadcrumbEllipsis label="Show 2 more levels" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem>Support automation</DropdownMenuItem>
                <DropdownMenuItem>Agents</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="#agent">
              <AgentGlyph />
              Support triage
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>
              Run <span className="font-mono text-code">#1042</span>
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <Breadcrumb aria-label="Store breadcrumb">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#shop">Shop</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <Slash strokeWidth={1.75} />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbLink href="#audio">Audio</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <Slash strokeWidth={1.75} />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>Studio monitor headphones</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
}

/* ----------------------------------------------------------- pagination -- */

const TOTAL_RUNS = 1284;
const PER_PAGE = 20;

export function PaginationDemo() {
  const total = Math.ceil(TOTAL_RUNS / PER_PAGE);
  const [page, setPage] = useState(3);
  const range = getPaginationRange(page, total);
  const go = (p: number) => (e: MouseEvent) => {
    e.preventDefault();
    setPage(Math.min(Math.max(p, 1), total));
  };
  const from = (page - 1) * PER_PAGE + 1;
  const to = Math.min(page * PER_PAGE, TOTAL_RUNS);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <p className="text-center text-caption text-muted-foreground tabular-nums">
        Runs {from.toLocaleString("en")}–{to.toLocaleString("en")} of {TOTAL_RUNS.toLocaleString("en")}
      </p>
      <Pagination aria-label="Run history pages">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href={`?page=${page - 1}`} onClick={go(page - 1)} aria-disabled={page === 1 || undefined} />
          </PaginationItem>
          {range.map((p) =>
            typeof p === "number" ? (
              <PaginationItem key={p}>
                <PaginationLink href={`?page=${p}`} isActive={p === page} onClick={go(p)}>
                  {p}
                </PaginationLink>
              </PaginationItem>
            ) : (
              <PaginationItem key={p}>
                <PaginationEllipsis />
              </PaginationItem>
            ),
          )}
          <PaginationItem>
            <PaginationNext href={`?page=${page + 1}`} onClick={go(page + 1)} aria-disabled={page === total || undefined} />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

/* -------------------------------------------------------------- sidebar -- */

const workspaces = ["Acme", "Acme Labs", "Personal"];

export function SidebarDemo() {
  const [active, setActive] = useState("Runs");
  const [workspace, setWorkspace] = useState(workspaces[0]!);
  const nav = (label: string) => ({
    isActive: active === label,
    onClick: () => setActive(label),
  });
  return (
    <SidebarProvider className="h-[34rem] min-h-0 w-full overflow-hidden rounded-2xl border border-border text-left">
      <Sidebar collapsible="icon" className="h-full" aria-label="App">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton size="lg" tooltip={workspace}>
                    <span className="grid size-8 shrink-0 place-content-center rounded-lg bg-foreground font-display text-label text-background" aria-hidden="true">
                      {workspace.slice(0, 1)}
                    </span>
                    <span className="grid min-w-0 flex-1 leading-tight">
                      <span className="truncate text-label">{workspace}</span>
                      <span className="truncate text-caption text-muted-foreground">Team · 14 seats</span>
                    </span>
                    <UpDownGlyph className="ml-auto text-muted-foreground" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
                  {workspaces.map((w) => (
                    <DropdownMenuItem key={w} onSelect={() => setWorkspace(w)}>
                      {w}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <PlusGlyph /> New workspace
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarInput placeholder="Search…" aria-label="Search the workspace" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Chat" {...nav("Chat")}>
                    <ChatGlyph />
                    <span>Chat</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Runs" {...nav("Runs")}>
                    <RunsGlyph />
                    <span>Runs</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>128</SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Approvals · 2 waiting" {...nav("Approvals")}>
                    <HandGlyph />
                    <span>Approvals</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge tone="moment" aria-label="2 waiting for you">
                    2
                  </SidebarMenuBadge>
                </SidebarMenuItem>
                <Collapsible asChild defaultOpen className="group/collapsible">
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton tooltip="Agents">
                        <AgentGlyph />
                        <span>Agents</span>
                        <ChevronGlyph className="ml-auto transition-[rotate] motion-release group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {["Support triage", "Release notes", "Invoice reconciler"].map((a) => (
                          <SidebarMenuSubItem key={a}>
                            <SidebarMenuSubButton
                              href={`#${a}`}
                              isActive={active === a}
                              onClick={(e) => {
                                e.preventDefault();
                                setActive(a);
                              }}
                            >
                              <span>{a}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
                <SidebarMenuItem>
                  <SidebarMenuButton tooltip="Knowledge" {...nav("Knowledge")}>
                    <BookGlyph />
                    <span>Knowledge</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Projects</SidebarGroupLabel>
            <SidebarGroupAction title="New project">
              <PlusGlyph />
              <span className="sr-only">New project</span>
            </SidebarGroupAction>
            <SidebarGroupContent>
              <SidebarMenu>
                {["Checkout revamp", "Q1 board report"].map((p) => (
                  <SidebarMenuItem key={p}>
                    <SidebarMenuButton tooltip={p} {...nav(p)}>
                      <FolderGlyph />
                      <span>{p}</span>
                    </SidebarMenuButton>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <SidebarMenuAction showOnHover>
                          <DotsGlyph />
                          <span className="sr-only">More for {p}</span>
                        </SidebarMenuAction>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent side="right" align="start">
                        <DropdownMenuItem>
                          <Pencil strokeWidth={1.75} /> Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Share2 strokeWidth={1.75} /> Share
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive">
                          <Archive strokeWidth={1.75} /> Archive
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Settings" {...nav("Settings")}>
                <GearGlyph />
                <span>Settings</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" tooltip="Lena Weiss">
                <span className="grid size-8 shrink-0 place-content-center rounded-full bg-secondary text-caption font-semibold text-secondary-foreground" aria-hidden="true">
                  LW
                </span>
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-label">Lena Weiss</span>
                  <span className="truncate text-caption text-muted-foreground tabular-nums">€18.40 of €25 today</span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset as="div">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
          <SidebarTrigger />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="#ws">{workspace}</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{active}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <span className="ml-auto hidden items-center gap-1 text-caption text-muted-foreground sm:flex">
            Toggle <KbdGroup><Kbd>⌘</Kbd><Kbd>B</Kbd></KbdGroup>
          </span>
        </header>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2 overflow-auto p-4">
          {[
            ["Support triage", "Labelled 34 tickets", "2 min ago", "success"],
            ["Release notes", "Waiting for you: publish to the blog?", "6 min ago", "moment"],
            ["Invoice reconciler", "Matched 212 of 214 invoices", "1 h ago", "success"],
            ["Support triage", "Zendesk returned 429; retried twice", "3 h ago", "warning"],
          ].map(([agent, summary, when, tone], i) => (
            <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-label">{agent}</p>
                <p className="truncate text-caption text-muted-foreground">{summary}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {tone === "moment" ? <Badge variant="moment">Needs you</Badge> : null}
                {tone === "warning" ? <Badge variant="warning">Retried</Badge> : null}
                <span className="text-caption whitespace-nowrap text-muted-foreground tabular-nums">{when}</span>
              </div>
            </div>
          ))}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

/* --------------------------------------------------------------- toggle -- */

const logLines = [
  { t: "00:00.4", text: "search_docs(query: \"refund window annual\")", tokens: 812, reasoning: "Policy lives in the billing handbook." },
  { t: "00:01.9", text: "read_file(billing/refunds.md)", tokens: 2310, reasoning: "Section 3 covers annual plans; a 30-day window applies." },
  { t: "00:03.2", text: "draft_reply(ticket: #48213)", tokens: 640, reasoning: "Offer a prorated refund; cite section 3." },
];

export function ToggleDemo() {
  const [wrap, setWrap] = useState(true);
  const [reasoning, setReasoning] = useState(false);
  const [tokens, setTokens] = useState(true);
  return (
    <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-1 border-b border-border p-1.5">
        <Toggle size="sm" pressed={wrap} onPressedChange={setWrap} aria-label="Wrap lines">
          <WrapGlyph />
        </Toggle>
        <Toggle size="sm" pressed={reasoning} onPressedChange={setReasoning}>
          <BrainGlyph /> Reasoning
        </Toggle>
        <Toggle size="sm" pressed={tokens} onPressedChange={setTokens}>
          <CoinGlyph /> Tokens
        </Toggle>
        <span className="ms-auto pe-2 font-mono text-caption text-muted-foreground">run #1042</span>
      </div>
      <ol className="grid gap-2 p-3 font-mono text-code">
        {logLines.map((l) => (
          <li key={l.t} className="grid gap-0.5">
            <div className="flex gap-3">
              <span className="shrink-0 text-muted-foreground">{l.t}</span>
              <span className={wrap ? "break-all" : "truncate"}>{l.text}</span>
              {tokens ? <span className="ml-auto shrink-0 text-muted-foreground tabular-nums">{l.tokens.toLocaleString("en")} tok</span> : null}
            </div>
            {reasoning ? <p className="animate-fade-in pl-[4.5rem] font-sans text-caption text-muted-foreground">{l.reasoning}</p> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/* --------------------------------------------------------- toggle-group -- */

type RunStatus = "running" | "waiting" | "failed" | "done";
const runs: { name: string; status: RunStatus; when: string }[] = [
  { name: "Support triage", status: "running", when: "00:42" },
  { name: "Release notes", status: "waiting", when: "06:10" },
  { name: "Invoice reconciler", status: "done", when: "1 h" },
  { name: "Churn digest", status: "failed", when: "3 h" },
  { name: "Lead enrichment", status: "running", when: "02:05" },
];
const statusLabel: Record<RunStatus, string> = { running: "Running", waiting: "Waiting", failed: "Failed", done: "Done" };

export function ToggleGroupDemo() {
  const [view, setView] = useState("list");
  const [filters, setFilters] = useState<string[]>(["running", "waiting"]);
  const visible = runs.filter((r) => filters.length === 0 || filters.includes(r.status));
  return (
    <div className="grid w-full min-w-0 max-w-lg gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup type="single" value={view} onValueChange={(v) => v && setView(v)} aria-label="View" size="sm">
          <ToggleGroupItem value="list" aria-label="List">
            <ListGlyph />
          </ToggleGroupItem>
          <ToggleGroupItem value="board" aria-label="Board">
            <BoardGlyph />
          </ToggleGroupItem>
          <ToggleGroupItem value="timeline" aria-label="Timeline">
            <TimelineGlyph />
          </ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup type="multiple" variant="outline" size="sm" attached={false} value={filters} onValueChange={setFilters} aria-label="Filter by status" className="max-w-full flex-wrap">
          <ToggleGroupItem value="running">
            <LoaderCircle strokeWidth={1.75} aria-hidden /> Running
          </ToggleGroupItem>
          <ToggleGroupItem value="waiting">
            <HandGlyph /> Waiting
          </ToggleGroupItem>
          <ToggleGroupItem value="failed">
            <CircleX strokeWidth={1.75} aria-hidden /> Failed
          </ToggleGroupItem>
          <ToggleGroupItem value="done">
            <CircleCheck strokeWidth={1.75} aria-hidden /> Done
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <ul className={view === "board" ? "grid grid-cols-2 gap-2" : "grid gap-1.5"} aria-live="polite">
        {visible.map((r) => (
          <li key={r.name} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5 text-body-sm">
            <span className="truncate">{r.name}</span>
            <span className="flex shrink-0 items-center gap-2">
              {r.status === "waiting" ? <Badge variant="moment">{statusLabel[r.status]}</Badge> : null}
              {r.status === "failed" ? <Badge variant="danger">{statusLabel[r.status]}</Badge> : null}
              {r.status === "running" || r.status === "done" ? <Badge variant="neutral">{statusLabel[r.status]}</Badge> : null}
              {view !== "board" ? <span className="font-mono text-caption text-muted-foreground">{r.when}</span> : null}
            </span>
          </li>
        ))}
        {visible.length === 0 ? <li className="text-body-sm text-muted-foreground">No runs match these filters.</li> : null}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------- stepper -- */

const onboarding = [
  { title: "Connect data", body: "Pick the sources your assistant can read.", detail: "Google Drive and Zendesk connected · 4,812 documents indexed" },
  { title: "Choose a model", body: "Balance quality, speed and cost.", detail: "kairos-1 for answers, kairos-1-mini for routing" },
  { title: "Set guardrails", body: "Decide what needs a human.", detail: "Replies to customers and refunds over €500 ask first" },
  { title: "Invite team", body: "Who approves and who watches.", detail: "3 approvers, 11 viewers" },
];

export function StepperDemo() {
  const [step, setStep] = useState(2);
  const [deploy, setDeploy] = useState(3);
  const done = step > onboarding.length;
  return (
    <div className="grid w-full max-w-2xl gap-10">
      <div className="grid gap-6">
        <Stepper value={step} onValueChange={setStep} aria-label="Workspace setup">
          {onboarding.map((s, i) => (
            <StepperItem key={s.title} step={i + 1} disabled={i + 1 > step}>
              <StepperTrigger>
                <StepperIndicator />
                <StepperText className="hidden sm:grid">
                  <StepperTitle>{s.title}</StepperTitle>
                  <StepperDescription>{s.body}</StepperDescription>
                </StepperText>
              </StepperTrigger>
              <StepperSeparator />
            </StepperItem>
          ))}
        </Stepper>
        <div className="grid gap-3 rounded-2xl border border-border bg-card p-5" aria-live="polite">
          {done ? (
            <p className="font-display text-heading-4">Your workspace is ready.</p>
          ) : (
            <>
              <p className="text-overline text-muted-foreground">
                Step {step} of {onboarding.length}
              </p>
              <p className="font-display text-heading-4">{onboarding[step - 1]!.title}</p>
              <p className="text-body-sm text-muted-foreground">{onboarding[step - 1]!.detail}</p>
            </>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))}>
              Back
            </Button>
            {done ? (
              <Button size="sm" variant="outline" onClick={() => setStep(1)}>
                Start over
              </Button>
            ) : (
              <Button size="sm" onClick={() => setStep((s) => s + 1)}>
                {step === onboarding.length ? "Finish setup" : "Continue"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Stepper value={deploy} orientation="vertical" aria-label="Deployment" className="max-w-sm">
        <StepperItem step={1}>
          <StepperTrigger>
            <StepperIndicator icon={<Hammer strokeWidth={1.75} />} />
            <StepperText>
              <StepperTitle>Build</StepperTitle>
              <StepperDescription>1 m 12 s</StepperDescription>
            </StepperText>
          </StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={2}>
          <StepperTrigger>
            <StepperIndicator icon={<FlaskConical strokeWidth={1.75} />} />
            <StepperText>
              <StepperTitle>Run evals</StepperTitle>
              <StepperDescription>238 of 240 passed</StepperDescription>
            </StepperText>
          </StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={3} status={deploy === 3 ? "error" : undefined}>
          <StepperTrigger>
            <StepperIndicator />
            <StepperText>
              <StepperTitle>Review regressions</StepperTitle>
              <StepperDescription>2 cases got worse</StepperDescription>
            </StepperText>
          </StepperTrigger>
          <StepperSeparator />
          <StepperContent forceMount={deploy === 3} className="grid gap-2">
            {deploy === 3 ? (
              <>
                <p className="text-muted-foreground">“Refund over €500” now replies without asking. Accept, or block the deploy?</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setDeploy(4)}>
                    Accept and continue
                  </Button>
                  <Button size="sm" variant="ghost">
                    Open cases
                  </Button>
                </div>
              </>
            ) : null}
          </StepperContent>
        </StepperItem>
        <StepperItem step={4}>
          <StepperTrigger>
            <StepperIndicator icon={<Rocket strokeWidth={1.75} />} />
            <StepperText>
              <StepperTitle>Deploy to production</StepperTitle>
              <StepperDescription>{deploy >= 4 ? "Rolling out to 10%" : "Waiting"}</StepperDescription>
            </StepperText>
          </StepperTrigger>
        </StepperItem>
      </Stepper>
    </div>
  );
}

/* ------------------------------------------------------------ tree-view -- */

const folderIcon = (open: boolean) => (open ? <FolderOpenGlyph /> : <FolderGlyph />);

export function TreeViewDemo() {
  const [selected, setSelected] = useState("src/agents/triage.ts");
  const crumbs = useMemo(() => selected.split("/"), [selected]);
  return (
    <div className="grid w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-[15rem_1fr]">
      <div className="border-b border-border p-2 sm:border-r sm:border-b-0">
        <p className="px-2 pt-1 pb-2 font-mono text-caption text-muted-foreground">agent-workspace</p>
        <TreeView
          aria-label="Files the agent changed"
          defaultExpanded={["src", "src/agents"]}
          selected={selected}
          onSelectedChange={setSelected}
        >
          <TreeItem value="src" label="src" icon={folderIcon}>
            <TreeItem value="src/agents" label="agents" icon={folderIcon}>
              <TreeItem value="src/agents/triage.ts" label="triage.ts" icon={<FileGlyph />} trailing="M" />
              <TreeItem value="src/agents/refunds.ts" label="refunds.ts" icon={<FileGlyph />} trailing="A" />
              <TreeItem value="src/agents/index.ts" label="index.ts" icon={<FileGlyph />} />
            </TreeItem>
            <TreeItem value="src/tools" label="tools" icon={folderIcon}>
              <TreeItem value="src/tools/zendesk.ts" label="zendesk.ts" icon={<FileGlyph />} trailing="M" />
              <TreeItem value="src/tools/search.ts" label="search.ts" icon={<FileGlyph />} />
            </TreeItem>
            <TreeItem value="src/prompts" label="prompts" icon={folderIcon}>
              <TreeItem value="src/prompts/system.md" label="system.md" icon={<FileGlyph />} trailing="M" />
            </TreeItem>
          </TreeItem>
          <TreeItem value="evals" label="evals" icon={folderIcon}>
            <TreeItem value="evals/refunds.jsonl" label="refunds.jsonl" icon={<FileGlyph />} trailing="240" />
          </TreeItem>
          <TreeItem value="package.json" label="package.json" icon={<FileGlyph />} />
          <TreeItem value="README.md" label="README.md" icon={<FileGlyph />} />
        </TreeView>
      </div>
      <div className="grid content-start gap-2 p-4">
        <p className="font-mono text-caption text-muted-foreground">
          {crumbs.map((c, i) => (
            <span key={i}>
              {i > 0 ? <span className="text-muted-foreground/60"> / </span> : null}
              <span className={i === crumbs.length - 1 ? "text-foreground" : undefined}>{c}</span>
            </span>
          ))}
        </p>
        <p className="text-body-sm text-muted-foreground">
          Arrow keys move, Right and Left open and close folders, typing a letter jumps to a file.
        </p>
      </div>
    </div>
  );
}

/** slug → demo for the overlays-nav area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  accordion: { Demo: AccordionDemo },
  collapsible: { Demo: CollapsibleDemo },
  "alert-dialog": { Demo: AlertDialogDemo },
  sheet: { Demo: SheetDemo },
  "hover-card": { Demo: HoverCardDemo },
  "context-menu": { Demo: ContextMenuDemo },
  menubar: { Demo: MenubarDemo },
  "navigation-menu": { Demo: NavigationMenuDemo },
  command: { Demo: CommandDemo },
  breadcrumb: { Demo: BreadcrumbDemo },
  pagination: { Demo: PaginationDemo },
  sidebar: { Demo: SidebarDemo },
  toggle: { Demo: ToggleDemo },
  "toggle-group": { Demo: ToggleGroupDemo },
  stepper: { Demo: StepperDemo },
  "tree-view": { Demo: TreeViewDemo },
};
