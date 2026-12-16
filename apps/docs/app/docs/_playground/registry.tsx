"use client";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  Avatar,
  AvatarFallback,
  Badge,
  Banner,
  BannerAction,
  BannerDescription,
  BannerTitle,
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateTitle,
  Input,
  Label,
  NumberField,
  PasswordInput,
  Progress,
  Rating,
  SearchInput,
  SegmentedControl,
  SegmentedControlItem,
  Slider,
  Spinner,
  Switch,
  Tag,
  ThemeToggle,
  Toggle,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@kairos-ds/ui";
import { ArrowRight, AtSign, Rocket, Sparkles, WrapText } from "lucide-react";
import type { ReactNode } from "react";

/** What the playground reads from the manifest for one component. */
export interface ManifestProps {
  variants?: ReadonlyArray<{ name: string; values: readonly string[]; default?: string; description?: string }>;
  props?: ReadonlyArray<{ name: string; type: string; default?: string; description?: string }>;
}

export type Value = string | boolean;

export interface Control {
  name: string;
  kind: "boolean" | "select" | "text" | "number" | "node";
  options?: readonly string[];
  /** "" for a select or field means the prop is left out. */
  default: Value;
  description?: string;
}

type Props = Record<string, unknown>;

export interface PlaygroundEntry {
  /** Draws the component from the panel's props. */
  render: (props: Props) => ReactNode;
  /** Controls the manifest doesn't list (children, disabled, sample content), shown first. */
  extra?: Control[];
  /** A sample for each ReactNode prop: a switch shows or hides it. */
  nodes?: Record<string, ReactNode>;
  /** How each sample reads in the code panel. Default `<Icon />`. */
  nodeCode?: Record<string, string>;
  /** Props that make no sense on a stage (asChild, callbacks, storage keys). */
  skip?: string[];
  /** Changes to a generated control, such as a better default. */
  override?: Record<string, Partial<Control>>;
  /** The code panel, when the component is more than one element. Gets the root's attributes. */
  code?: (attrs: string, values: Record<string, Value>) => string;
  /** Classes of the box the component sits in. Default `min-w-0`; fields and wide components set a width. */
  stageClassName?: string;
}

const text = (v: unknown) => (typeof v === "string" ? v : "");
const pick = (p: Props, ...names: string[]) => {
  const rest = { ...p };
  for (const n of names) delete rest[n];
  return rest;
};
const join = (name: string, attrs: string) => (attrs ? `${name} ${attrs}` : name);
const field = "w-[min(22rem,calc(100vw-6rem))]";

/**
 * Components with a playground. Controls come from the manifest (see controlsFor); this adds what a stage needs:
 * how to draw it, sample content, and the props to leave out.
 */
export const playgrounds: Record<string, PlaygroundEntry> = {
  button: {
    render: (p) => <Button {...pick(p, "children")}>{p.children as ReactNode}</Button>,
    extra: [
      { name: "children", kind: "text", default: "Deploy", description: "The label." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { startIcon: <Rocket />, endIcon: <ArrowRight /> },
    skip: ["asChild"],
  },
  badge: {
    render: (p) => <Badge {...pick(p, "children")}>{p.children as ReactNode}</Badge>,
    extra: [{ name: "children", kind: "text", default: "Generated", description: "The label." }],
    nodes: { startIcon: <Sparkles />, endIcon: <ArrowRight /> },
    skip: ["asChild"],
  },
  alert: {
    render: (p) => (
      <Alert {...pick(p, "title", "description", "action")}>
        <AlertTitle>{text(p.title)}</AlertTitle>
        {p.description ? <AlertDescription>{text(p.description)}</AlertDescription> : null}
        {p.action ? (
          <AlertAction>
            <Button size="sm" variant="outline">
              Slow down
            </Button>
          </AlertAction>
        ) : null}
      </Alert>
    ),
    extra: [
      { name: "title", kind: "text", default: "Rate limit close", description: "AlertTitle." },
      { name: "description", kind: "text", default: "The provider allows 12 more requests this minute.", description: "AlertDescription. Empty leaves it out." },
      { name: "action", kind: "boolean", default: true, description: "An AlertAction with a button." },
    ],
    skip: ["icon", "role"],
    stageClassName: "w-[min(36rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("Alert", attrs.replace(/ ?(title|description)="[^"]*"| ?action(={false})?/g, ""))}>\n  <AlertTitle>${text(v.title)}</AlertTitle>${v.description ? `\n  <AlertDescription>${text(v.description)}</AlertDescription>` : ""}${v.action ? `\n  <AlertAction><Button size="sm" variant="outline">Slow down</Button></AlertAction>` : ""}\n</Alert>`,
  },
  banner: {
    render: (p) => (
      <Banner {...pick(p, "title", "description")}>
        <BannerTitle>{text(p.title)}</BannerTitle>
        <BannerDescription>{text(p.description)}</BannerDescription>
        <BannerAction>
          <a href="#status">Status page</a>
        </BannerAction>
      </Banner>
    ),
    extra: [
      { name: "title", kind: "text", default: "Provider degraded", description: "BannerTitle." },
      { name: "description", kind: "text", default: "Responses may be slower until 15:00 UTC.", description: "BannerDescription." },
    ],
    skip: ["icon", "labels"],
    stageClassName: "w-[min(48rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("Banner", attrs.replace(/ ?(title|description)="[^"]*"/g, ""))}>\n  <BannerTitle>${text(v.title)}</BannerTitle>\n  <BannerDescription>${text(v.description)}</BannerDescription>\n  <BannerAction><a href="/status">Status page</a></BannerAction>\n</Banner>`,
  },
  spinner: { render: (p) => <Spinner {...p} /> },
  progress: {
    render: (p) => <Progress {...pick(p, "labelText", "value")} value={typeof p.value === "number" ? p.value : null} label={text(p.labelText) || undefined} />,
    extra: [
      { name: "labelText", kind: "text", default: "Indexing repository", description: "label: what is in progress." },
      { name: "value", kind: "number", default: "32", description: "Empty is indeterminate (null)." },
    ],
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("Progress", attrs.replace(/ ?labelText="[^"]*"| ?value=\{[^}]*\}/g, ""))} value={${text(v.value) || "null"}}${v.labelText ? ` label=${JSON.stringify(v.labelText)}` : ""} />`,
  },
  toggle: {
    render: (p) => (
      <Toggle {...pick(p, "children", "icon")}>
        {p.icon ? <WrapText /> : null}
        {p.children as ReactNode}
      </Toggle>
    ),
    extra: [
      { name: "children", kind: "text", default: "Wrap lines", description: "The label." },
      { name: "defaultPressed", kind: "boolean", default: false },
      { name: "icon", kind: "boolean", default: false, description: "An icon before the label." },
    ],
    code: (attrs, v) => `<${join("Toggle", attrs.replace(/ ?icon/, ""))}>${v.icon ? "<WrapText />" : ""}${text(v.children)}</Toggle>`,
  },
  avatar: {
    render: (p) => (
      <Avatar {...pick(p, "initials", "muted")}>
        <AvatarFallback seed="ana" muted={p.muted === true}>
          {text(p.initials)}
        </AvatarFallback>
      </Avatar>
    ),
    extra: [
      { name: "initials", kind: "text", default: "AR", description: "AvatarFallback text." },
      { name: "muted", kind: "boolean", default: false, description: "AvatarFallback muted." },
    ],
    skip: ["max", "label", "labels"],
    code: (attrs, v) => `<${join("Avatar", attrs.replace(/ ?initials="[^"]*"| ?muted/g, ""))}>\n  <AvatarFallback seed="ana"${v.muted ? " muted" : ""}>${text(v.initials)}</AvatarFallback>\n</Avatar>`,
  },
  rating: {
    render: (p) => <Rating aria-label="Rate your stay" {...p} />,
    extra: [{ name: "defaultValue", kind: "number", default: "4" }],
    skip: ["name", "required", "min"],
  },
  tag: {
    render: (p) => (
      <Tag {...pick(p, "children", "removable", "selectable")} selected={p.selectable === true ? true : undefined} onRemove={p.removable ? () => {} : undefined}>
        {p.children as ReactNode}
      </Tag>
    ),
    extra: [
      { name: "children", kind: "text", default: "In stock", description: "The label." },
      { name: "selectable", kind: "boolean", default: false, description: "Pass selected: the tag becomes a toggle button." },
      { name: "removable", kind: "boolean", default: false, description: "Pass onRemove: shows the remove button." },
    ],
    nodes: { startIcon: <AtSign /> },
    skip: ["removeLabel"],
  },
  "segmented-control": {
    render: (p) => (
      <SegmentedControl defaultValue="ask" aria-label="Autonomy" {...p}>
        <SegmentedControlItem value="ask">Ask first</SegmentedControlItem>
        <SegmentedControlItem value="edits">Auto-edit</SegmentedControlItem>
        <SegmentedControlItem value="full">Full auto</SegmentedControlItem>
      </SegmentedControl>
    ),
    stageClassName: "w-[min(32rem,calc(100vw-6rem))] [&>*]:mx-auto",
    code: (attrs) =>
      `<${join("SegmentedControl", `defaultValue="ask" aria-label="Autonomy"${attrs ? ` ${attrs}` : ""}`)}>\n  <SegmentedControlItem value="ask">Ask first</SegmentedControlItem>\n  <SegmentedControlItem value="edits">Auto-edit</SegmentedControlItem>\n  <SegmentedControlItem value="full">Full auto</SegmentedControlItem>\n</SegmentedControl>`,
  },
  "theme-toggle": {
    render: (p) => <ThemeToggle storageKey={null} {...p} />,
    skip: ["value", "storageField"],
  },
  slider: {
    render: (p) => <Slider aria-label="Daily budget" {...pick(p, "defaultValue")} defaultValue={[typeof p.defaultValue === "number" ? p.defaultValue : 40]} />,
    extra: [{ name: "defaultValue", kind: "number", default: "40", description: "One thumb at this value." }],
    skip: ["locale"],
    stageClassName: "grid h-64 w-[min(28rem,calc(100vw-6rem))] place-items-center [&>*]:w-full",
    code: (attrs) => `<Slider aria-label="Daily budget" ${attrs.replace(/defaultValue=\{(\d+)\}/, "defaultValue={[$1]}") || "defaultValue={[40]}"} />`,
  },
  input: {
    render: (p) => <Input aria-label="Search" {...p} />,
    extra: [
      { name: "placeholder", kind: "text", default: "Orders, customers…" },
      { name: "disabled", kind: "boolean", default: false },
      { name: "aria-invalid", kind: "boolean", default: false, description: "Error state." },
    ],
    nodes: { startIcon: <AtSign />, endIcon: <Sparkles /> },
    stageClassName: field,
  },
  switch: {
    render: (p) => (
      <div className="flex items-center gap-3">
        <Switch id="pg-switch" {...pick(p, "label")} />
        <Label htmlFor="pg-switch">{text(p.label)}</Label>
      </div>
    ),
    extra: [
      { name: "label", kind: "text", default: "Auto-approve file reads", description: "The Label next to it." },
      { name: "defaultChecked", kind: "boolean", default: false },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["checked"],
    code: (attrs, v) => `<Field className="flex items-center gap-3">\n  <${join("Switch", attrs.replace(/ ?label="[^"]*"/, ""))} />\n  <FieldLabel>${text(v.label)}</FieldLabel>\n</Field>`,
  },
  checkbox: {
    render: (p) => (
      <div className="flex items-center gap-2">
        <Checkbox id="pg-checkbox" {...pick(p, "label", "indeterminate")} defaultChecked={p.indeterminate ? "indeterminate" : (p.defaultChecked as boolean)} />
        <Label htmlFor="pg-checkbox">{text(p.label)}</Label>
      </div>
    ),
    extra: [
      { name: "label", kind: "text", default: "Run tests before merging", description: "The Label next to it." },
      { name: "defaultChecked", kind: "boolean", default: true },
      { name: "indeterminate", kind: "boolean", default: false, description: 'defaultChecked="indeterminate".' },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["checked"],
    code: (attrs, v) =>
      `<div className="flex items-center gap-2">\n  <${join("Checkbox", `id="tests" ${attrs.replace(/ ?label="[^"]*"| ?indeterminate|defaultChecked(={false})?/g, "").trim()} ${v.indeterminate ? 'defaultChecked="indeterminate"' : v.defaultChecked ? "defaultChecked" : ""}`.trim())} />\n  <Label htmlFor="tests">${text(v.label)}</Label>\n</div>`,
  },
  "number-field": {
    render: (p) => <NumberField aria-label="Monthly spend cap" {...p} />,
    extra: [{ name: "defaultValue", kind: "number", default: "250" }],
    skip: ["locale", "name", "largeStep"],
    override: { step: { default: "10" } },
    stageClassName: field,
  },
  "password-input": {
    render: (p) => <PasswordInput aria-label="New password" {...p} />,
    extra: [
      { name: "strength", kind: "boolean", default: false, description: "Show the strength meter." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["autoComplete"],
    stageClassName: field,
  },
  "search-input": {
    render: (p) => <SearchInput aria-label="Search runs" {...p} />,
    extra: [{ name: "placeholder", kind: "text", default: "Search runs" }],
    skip: ["groupClassName", "value"],
    override: { shortcut: { default: "k" } },
    stageClassName: field,
  },
  "empty-state": {
    render: (p) => (
      <EmptyState {...pick(p, "title", "description", "action")}>
        <EmptyStateHeader>
          <EmptyStateTitle>{text(p.title)}</EmptyStateTitle>
          <EmptyStateDescription>{text(p.description)}</EmptyStateDescription>
        </EmptyStateHeader>
        {p.action ? (
          <EmptyStateActions>
            <Button>Start a run</Button>
          </EmptyStateActions>
        ) : null}
      </EmptyState>
    ),
    extra: [
      { name: "title", kind: "text", default: "No runs yet." },
      { name: "description", kind: "text", default: "Runs appear here once an agent starts working on this repository." },
      { name: "action", kind: "boolean", default: true, description: "EmptyStateActions with a button." },
    ],
    skip: ["asChild"],
    stageClassName: "w-[min(36rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("EmptyState", attrs.replace(/ ?(title|description)="[^"]*"| ?action(={false})?/g, ""))}>\n  <EmptyStateHeader>\n    <EmptyStateTitle>${text(v.title)}</EmptyStateTitle>\n    <EmptyStateDescription>${text(v.description)}</EmptyStateDescription>\n  </EmptyStateHeader>${v.action ? "\n  <EmptyStateActions><Button>Start a run</Button></EmptyStateActions>" : ""}\n</EmptyState>`,
  },
  card: {
    render: (p) => (
      <Card {...p}>
        <CardHeader>
          <CardEyebrow>Stationery</CardEyebrow>
          <CardTitle>
            <h3>Field notebook</h3>
          </CardTitle>
          <CardDescription>Dot grid, 96 pages</CardDescription>
        </CardHeader>
        <CardFooter className="font-mono">$18</CardFooter>
      </Card>
    ),
    skip: ["asChild"],
    stageClassName: "w-[min(22rem,calc(100vw-6rem))]",
    code: (attrs) =>
      `<${join("Card", attrs)}>\n  <CardHeader>\n    <CardEyebrow>Stationery</CardEyebrow>\n    <CardTitle><h3>Field notebook</h3></CardTitle>\n    <CardDescription>Dot grid, 96 pages</CardDescription>\n  </CardHeader>\n  <CardFooter className="font-mono">$18</CardFooter>\n</Card>`,
  },
  tooltip: {
    // Kept open, so the side shows without hovering.
    render: (p) => (
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger asChild>
            <Button size="icon" variant="outline" aria-label="Stop">
              ■
            </Button>
          </TooltipTrigger>
          <TooltipContent side={p.side as "top" | "right" | "bottom" | "left" | undefined}>{text(p.children)}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    ),
    extra: [{ name: "children", kind: "text", default: "Stop the agent", description: "TooltipContent text." }],
    skip: ["delayDuration"],
    code: (attrs, v) =>
      `<Tooltip>\n  <TooltipTrigger asChild><Button size="icon" variant="outline" aria-label="Stop">■</Button></TooltipTrigger>\n  <${join("TooltipContent", attrs)}>${text(v.children)}</TooltipContent>\n</Tooltip>`,
  },
};

