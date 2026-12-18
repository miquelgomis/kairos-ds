"use client";

import {
  HoneypotField,
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Kbd,
  KbdGroup,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  toast,
} from "@kairos-ds/ui";
import { ChevronDown, FileDiff, Link2, RotateCw, Rocket, ScrollText, Search, Sparkles, Trash2, X } from "lucide-react";
import { useState } from "react";

export function ButtonDemo() {
  const [pending, setPending] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        pending={pending}
        onClick={() => {
          setPending(true);
          setTimeout(() => setPending(false), 1600);
        }}
      >
        {pending ? "Deploying…" : "Deploy"}
      </Button>
      <Button variant="secondary">Preview</Button>
      <Button variant="outline" endIcon={<ChevronDown />}>Compare</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="destructive">Delete run</Button>
      <Button variant="link">View logs</Button>
      <Button variant="outline" startIcon={<Rocket />}>Ship</Button>
      <Button size="icon" variant="ghost" aria-label="Close">
        <X />
      </Button>
      <div className="flex basis-full flex-wrap items-center gap-3 border-t border-border pt-4">
        <span className="w-full text-caption text-muted-foreground">Sizes: sm, md (default), lg, and the square icon sizes</span>
        <Button size="sm" variant="outline">Small</Button>
        <Button variant="outline">Medium</Button>
        <Button size="lg" variant="outline">Large</Button>
        <Button size="icon-sm" variant="outline" aria-label="Ship, small"><Rocket /></Button>
        <Button size="icon" variant="outline" aria-label="Ship"><Rocket /></Button>
        <Button size="icon-lg" variant="outline" aria-label="Ship, large"><Rocket /></Button>
      </div>
    </div>
  );
}

export function BadgeDemo() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge>Draft</Badge>
      <Badge variant="outline">v0.1</Badge>
      <Badge variant="ai" startIcon={<Sparkles />}>Generated</Badge>
      <Badge variant="success">Passing</Badge>
      <Badge variant="warning">Flaky</Badge>
      <Badge variant="danger">Failing</Badge>
      <Badge variant="moment">Needs you</Badge>
    </div>
  );
}

export function CardDemo() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h3>Refactor auth</h3>
        </CardTitle>
        <CardDescription>Run 42 · 3 files changed</CardDescription>
        <CardAction>
          <Badge variant="success">Passing</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="text-body-sm text-muted-foreground">
        Moved session handling into one helper and removed two unused exports.
      </CardContent>
      <CardFooter>
        <Button size="sm" variant="outline">Open diff</Button>
      </CardFooter>
    </Card>
  );
}

export function FieldDemo() {
  const [value, setValue] = useState("kairos");
  const invalid = value.length > 0 && !/^[\w.-]+\/[\w.-]+$/.test(value);
  return (
    <Field invalid={invalid} className="w-full max-w-sm">
      <FieldLabel>Repository</FieldLabel>
      <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="owner/name" />
      <FieldDescription>The agent gets read access only.</FieldDescription>
      <FieldError>Use the owner/name format, e.g. miquelgomis/kairos-ds.</FieldError>
    </Field>
  );
}

export function HoneypotFieldDemo() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <form
      className="relative grid w-full max-w-sm gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const bot = String(new FormData(e.currentTarget).get("website") ?? "");
        setSent(bot ? "Looks like a bot: answered as if sent." : "Sent. The trap stayed empty.");
      }}
    >
      <HoneypotField />
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input type="email" name="email" placeholder="you@example.com" />
      </Field>
      <Button type="submit">Send me a link</Button>
      {sent ? <p className="text-body-sm text-muted-foreground" role="status">{sent}</p> : null}
    </form>
  );
}

export function InputDemo() {
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Input type="url" placeholder="https://" aria-label="URL" />
      <Input type="search" placeholder="Search runs" aria-label="Search runs" startIcon={<Search />} />
      <Input disabled placeholder="Disabled" aria-label="Disabled example" />
    </div>
  );
}

export function TextareaDemo() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>What should change?</FieldLabel>
      <Textarea placeholder="It grows as you write." />
    </Field>
  );
}

export function KbdDemo() {
  return (
    <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
      Search with
      <KbdGroup>
        <Kbd aria-label="Command">⌘</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
      or <Kbd>/</Kbd>
    </p>
  );
}

export function SeparatorDemo() {
  return (
    <div className="w-full max-w-sm text-body-sm">
      <p>Run 42</p>
      <Separator className="my-3" />
      <div className="flex h-5 items-center gap-3 text-muted-foreground">
        <span>3 files</span>
        <Separator orientation="vertical" />
        <span>38 s</span>
        <Separator orientation="vertical" />
        <span>passing</span>
      </div>
    </div>
  );
}

export function SkeletonDemo() {
  return (
    <div aria-busy="true" aria-label="Loading run" className="flex w-full max-w-sm items-center gap-4">
      <Skeleton className="size-10 rounded-full" />
      <div className="grid flex-1 gap-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}

export function CheckboxDemo() {
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <Checkbox id="c-tests" defaultChecked />
        <Label htmlFor="c-tests">Run tests before merging</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="c-all" checked="indeterminate" />
        <Label htmlFor="c-all">Some files selected</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="c-off" disabled />
        <Label htmlFor="c-off">Push to main (not allowed)</Label>
      </div>
    </div>
  );
}

export function SwitchDemo() {
  return (
    <div className="grid gap-4">
      <Field className="flex items-center gap-3">
        <Switch defaultChecked />
        <FieldLabel>Auto-approve file reads</FieldLabel>
      </Field>
      <Field className="flex items-center gap-3">
        <Switch />
        <FieldLabel>Auto-approve writes</FieldLabel>
      </Field>
    </div>
  );
}

export function RadioGroupDemo() {
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3 text-label">When the agent wants to run a command</legend>
      <RadioGroup defaultValue="ask">
        {[
          ["ask", "Ask every time"],
          ["session", "Allow for this session"],
          ["always", "Always allow"],
        ].map(([value, label]) => (
          <div key={value} className="flex items-center gap-2">
            <RadioGroupItem value={value!} id={`r-${value}`} />
            <Label htmlFor={`r-${value}`}>{label}</Label>
          </div>
        ))}
      </RadioGroup>
    </fieldset>
  );
}

export function SelectDemo() {
  return (
    <Field className="w-full max-w-60">
      <FieldLabel>Model</FieldLabel>
      <Select defaultValue="sonnet">
        <SelectTrigger>
          <SelectValue placeholder="Choose a model" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Fast</SelectLabel>
            <SelectItem value="haiku" startIcon={<Rocket />}>Haiku</SelectItem>
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>Balanced</SelectLabel>
            <SelectItem value="sonnet" startIcon={<Sparkles />}>Sonnet</SelectItem>
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>Deep</SelectLabel>
            <SelectItem value="opus">Opus</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

export function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Rename run</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename run</DialogTitle>
          <DialogDescription>Names are visible to everyone on the project.</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input defaultValue="Refactor auth" />
        </Field>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>Save</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TooltipDemo() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button size="icon" variant="outline" aria-label="Stop the agent">
          <span aria-hidden="true" className="size-2.5 rounded-[2px] bg-current" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        Stop the agent <span className="ml-1 font-mono opacity-60">esc</span>
      </TooltipContent>
    </Tooltip>
  );
}

export function PopoverDemo() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Run details</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Run details" className="grid gap-3">
        <p className="text-label">Run <span className="font-mono">#42</span></p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-body-sm">
          <dt className="text-muted-foreground">Tools</dt>
          <dd>14 calls</dd>
          <dt className="text-muted-foreground">Time</dt>
          <dd>38 s</dd>
          <dt className="text-muted-foreground">Tokens</dt>
          <dd>48k in · 6k out</dd>
        </dl>
      </PopoverContent>
    </Popover>
  );
}

export function DropdownMenuDemo() {
  const [verbose, setVerbose] = useState(true);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">Run actions</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Run 42</DropdownMenuLabel>
        <DropdownMenuItem startIcon={<RotateCw />}>
          Rerun <DropdownMenuShortcut>⌘R</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem startIcon={<Link2 />}>Copy link</DropdownMenuItem>
        <DropdownMenuCheckboxItem checked={verbose} onCheckedChange={setVerbose}>
          Verbose log
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" startIcon={<Trash2 />}>Delete run</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TabsDemo() {
  return (
    <Tabs defaultValue="summary" className="w-full max-w-md">
      <TabsList aria-label="Run views">
        <TabsTrigger value="summary">Summary</TabsTrigger>
        <TabsTrigger value="diff" startIcon={<FileDiff />}>Diff</TabsTrigger>
        <TabsTrigger value="log" startIcon={<ScrollText />}>Log</TabsTrigger>
      </TabsList>
      <TabsContent value="summary" className="text-body-sm text-muted-foreground">
        Moved session handling into one helper.
      </TabsContent>
      <TabsContent value="diff" className="font-mono text-code text-muted-foreground">
        3 files · +42 −17
      </TabsContent>
      <TabsContent value="log" className="font-mono text-code text-muted-foreground">
        14 tool calls in 38 s
      </TabsContent>
    </Tabs>
  );
}

export function ToastDemo() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" onClick={() => toast("Copied", { description: "npx kairos-ds init" })}>
        Copy command
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast("Run finished", {
            description: "3 files changed, tests passing.",
            tone: "success",
            action: { label: "Open", altText: "Open the run from the runs list", onClick: () => {} },
          })
        }
      >
        Finish a run
      </Button>
    </div>
  );
}
