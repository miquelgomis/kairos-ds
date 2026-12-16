"use client";

import {
  Button,
  CopyButton,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SegmentedControl,
  SegmentedControlItem,
  Switch,
} from "@kairos-ds/ui";
import { SlidersHorizontal } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { CodeBlock } from "../_components/preview";
import { playgrounds, type Control, type ManifestProps, type Value } from "./registry";

/** Radix Select has no empty value: this stands for "leave the prop out". */
const UNSET = "__default";
/** The query parameter that opens the playground; the others are props that differ from their defaults. */
const OPEN_PARAM = "playground";
/** The stage background: the checkerboard (default), or the page surface in light or dark. */
const BG_PARAM = "bg";
type Background = "grid" | "light" | "dark";
const readBackground = (raw: string | null): Background => (raw === "light" || raw === "dark" ? raw : "grid");

const plainName = /^[a-zA-Z][a-zA-Z0-9]*$/;

/**
 * The controls a component gets, read from its manifest: variants become selects (true/false variants a switch),
 * boolean props switches, string and number props fields, string-literal unions selects. ReactNode props get a
 * switch when the registry gives a sample. Names like `value / defaultValue` or `CardMedia.ratio` are skipped:
 * they describe several props or a part, not one prop of the root.
 */
export function controlsFor(slug: string, manifest: ManifestProps): Control[] {
  const entry = playgrounds[slug];
  if (!entry) return [];
  const skip = new Set(entry.skip ?? []);
  const taken = new Set((entry.extra ?? []).map((c) => c.name));
  const out: Control[] = [];
  const add = (c: Control) => {
    if (skip.has(c.name) || taken.has(c.name)) return;
    taken.add(c.name);
    const override = entry.override?.[c.name];
    out.push({ ...c, ...override, printDefault: override?.default !== undefined });
  };
  for (const v of manifest.variants ?? []) {
    if (!plainName.test(v.name)) continue;
    if (v.values.length === 2 && v.values.includes("true") && v.values.includes("false")) {
      add({ name: v.name, kind: "boolean", default: v.default === "true", description: v.description });
    } else {
      add({ name: v.name, kind: "select", options: v.values, default: v.default && v.values.includes(v.default) ? v.default : "", description: v.description });
    }
  }
  for (const p of manifest.props ?? []) {
    if (!plainName.test(p.name)) continue;
    const literals = p.type.split("|").map((t) => t.trim());
    if (p.type === "boolean") add({ name: p.name, kind: "boolean", default: p.default === "true", description: p.description });
    else if (entry.nodes?.[p.name] !== undefined) add({ name: p.name, kind: "node", default: false, description: p.description });
    else if (p.type === "string") add({ name: p.name, kind: "text", default: unquote(p.default), description: p.description });
    else if (p.type === "number") add({ name: p.name, kind: "number", default: Number.isFinite(Number(p.default)) ? String(Number(p.default)) : "", description: p.description });
    else if (literals.length > 1 && literals.every((t) => /^"[^"]*"$/.test(t))) {
      const options = literals.map(unquote);
      add({ name: p.name, kind: "select", options, default: options.includes(unquote(p.default)) ? unquote(p.default) : "", description: p.description });
    }
  }
  return [...(entry.extra ?? []).map((c) => ({ ...c, printDefault: true })), ...out];
}

function unquote(s: string | undefined): string {
  return s && /^"[^"]*"$/.test(s) ? s.slice(1, -1) : "";
}

type Values = Record<string, Value>;

const defaults = (controls: Control[]): Values => Object.fromEntries(controls.map((c) => [c.name, c.default]));

/** Values from a query string: booleans as 1/0, everything else as text. Unknown names and bad options are ignored. */
function fromQuery(controls: Control[], query: URLSearchParams): Values {
  const values = defaults(controls);
  for (const c of controls) {
    const raw = query.get(c.name);
    if (raw === null) continue;
    if (c.kind === "boolean" || c.kind === "node") values[c.name] = raw === "1" || raw === "true";
    else if (c.kind === "select") values[c.name] = c.options?.includes(raw) ? raw : c.default;
    else values[c.name] = raw;
  }
  return values;
}

/** The page URL for these values: `?playground` plus every prop that differs from its default. */
function toQuery(controls: Control[], values: Values, background: Background): string {
  const query = new URLSearchParams();
  if (background !== "grid") query.set(BG_PARAM, background);
  for (const c of controls) {
    const v = values[c.name];
    if (v === undefined || v === c.default) continue;
    query.set(c.name, typeof v === "boolean" ? (v ? "1" : "0") : v);
  }
  const rest = query.toString();
  return rest ? `${OPEN_PARAM}&${rest}` : OPEN_PARAM;
}

function writeUrl(query: string | null) {
  const url = new URL(window.location.href);
  url.search = query ?? "";
  window.history.replaceState(window.history.state, "", url);
}

/** What the props on the stage are, from the values: unset selects, empty fields and switched-off samples are left out. */
function propsFor(slug: string, controls: Control[], values: Values): Record<string, unknown> {
  const entry = playgrounds[slug];
  const props: Record<string, unknown> = {};
  for (const c of controls) {
    const v = values[c.name];
    if (c.kind === "node") props[c.name] = v ? entry?.nodes?.[c.name] : undefined;
    else if (c.kind === "number") props[c.name] = v === "" || !Number.isFinite(Number(v)) ? undefined : Number(v);
    else if ((c.kind === "select" || c.kind === "text") && v === "" && c.name !== "children") props[c.name] = undefined;
    else props[c.name] = v;
  }
  return props;
}

/** JSX for what is on the stage: only the props that differ from their defaults. */
function codeFor(slug: string, name: string, controls: Control[], values: Values): string {
  const entry = playgrounds[slug];
  const attrs: string[] = [];
  for (const c of controls) {
    const v = values[c.name];
    if (c.name === "children" || v === "") continue;
    // At its default a prop is left out, unless the default is the playground's own sample value.
    if (v === c.default && !(c.printDefault && c.kind !== "node" && (c.kind !== "boolean" || v === true))) continue;
    if (c.kind === "boolean") attrs.push(v ? c.name : `${c.name}={false}`);
    else if (c.kind === "node") attrs.push(`${c.name}={${entry?.nodeCode?.[c.name] ?? "<Icon />"}}`);
    else if (c.kind === "number") attrs.push(`${c.name}={${String(v)}}`);
    else attrs.push(`${c.name}=${JSON.stringify(v)}`);
  }
  if (entry?.code) return entry.code(attrs.join(" "), values);
  const open = [name, ...attrs].join(" ");
  const children = values.children;
  return typeof children === "string" && children ? `<${open}>${children}</${name}>` : `<${open} />`;
}

function ControlRow({ control, value, onChange }: { control: Control; value: Value; onChange: (v: Value) => void }) {
  const id = useId();
  const hint = control.description ? <p className="text-caption text-muted-foreground">{control.description}</p> : null;
  const label = (
    <Label htmlFor={id} className="font-mono text-body-sm">
      {control.name}
    </Label>
  );
  if (control.kind === "boolean" || control.kind === "node") {
    return (
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-3">
          {label}
          <Switch id={id} checked={value === true} onCheckedChange={(on) => onChange(on)} />
        </div>
        {hint}
      </div>
    );
  }
  if (control.kind === "select") {
    return (
      <div className="grid gap-1.5">
        {label}
        <Select value={value === "" ? UNSET : String(value)} onValueChange={(v) => onChange(v === UNSET ? "" : v)}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {control.default === "" ? <SelectItem value={UNSET}>(default)</SelectItem> : null}
            {control.options?.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hint}
      </div>
    );
  }
  return (
    <div className="grid gap-1.5">
      {label}
      <Input
        id={id}
        type={control.kind === "number" ? "number" : "text"}
        inputMode={control.kind === "number" ? "decimal" : undefined}
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint}
    </div>
  );
}

function BackgroundPicker({ value, onChange, className }: { value: Background; onChange: (v: Background) => void; className?: string }) {
  return (
    <SegmentedControl size="sm" aria-label="Background" value={value} onValueChange={(v) => onChange(readBackground(v))} className={className}>
      <SegmentedControlItem value="grid">Transparent</SegmentedControlItem>
      <SegmentedControlItem value="light">Light</SegmentedControlItem>
      <SegmentedControlItem value="dark">Dark</SegmentedControlItem>
    </SegmentedControl>
  );
}

/** Checkerboard behind the component, so the page background never reads as part of it. */
const checker = {
  backgroundColor: "var(--background)",
  backgroundImage:
    "linear-gradient(45deg, var(--muted) 25%, transparent 25%, transparent 75%, var(--muted) 75%), linear-gradient(45deg, var(--muted) 25%, transparent 25%, transparent 75%, var(--muted) 75%)",
  backgroundSize: "20px 20px",
  backgroundPosition: "0 0, 10px 10px",
} as const;

/**
 * "Open playground" and its near-full-screen dialog: the component alone on a checkerboard, its props on the right.
 * The state lives in the URL (`?playground&variant=outline&size=lg`), so a link opens the page with the same setup.
 */
export function PlaygroundButton({ slug, name, manifest }: { slug: string; name: string; manifest: ManifestProps }) {
  const entry = playgrounds[slug];
  // Read once: a page's manifest never changes, and the effects below depend on the same list.
  const [controls] = useState(() => controlsFor(slug, manifest));
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Values>(() => defaults(controls));
  const [background, setBackground] = useState<Background>("grid");

  // A shared link: the page is prerendered closed, so the URL is read once it runs in the browser.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (!query.has(OPEN_PARAM)) return;
    setValues(fromQuery(controls, query));
    setBackground(readBackground(query.get(BG_PARAM)));
    setOpen(true);
  }, [controls]);

  // Keep the URL in step while the dialog is open; closing it takes the playground out of the URL.
  useEffect(() => {
    if (open) writeUrl(toQuery(controls, values, background));
  }, [controls, open, values, background]);

  if (!entry) return null;
  const props = propsFor(slug, controls, values);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) writeUrl(null);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" startIcon={<SlidersHorizontal />}>
          Open playground
        </Button>
      </DialogTrigger>
      <DialogContent className="h-[calc(100dvh-2rem)] max-h-none w-[calc(100%-2rem)] max-w-[110rem] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:p-0">
        <div className="flex items-center gap-2 border-b border-border px-5 py-3 pe-14">
          <DialogTitle className="min-w-0 truncate text-heading-4">{name} playground</DialogTitle>
          <DialogDescription className="sr-only">Change the props in the panel and the component updates. The page address keeps the setup, so you can share it.</DialogDescription>
          <BackgroundPicker value={background} onChange={setBackground} className="ms-auto max-sm:hidden" />
          <Button
            variant="ghost"
            size="sm"
            className="sm:ms-0 ms-auto"
            onClick={() => {
              setValues(defaults(controls));
              setBackground("grid");
            }}
          >
            Reset
          </Button>
          <CopyButton value={() => window.location.href} label="Copy link" copiedLabel="Link copied" showLabel variant="outline" size="sm" />
        </div>
        <div className="grid min-h-0 grid-rows-[minmax(16rem,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-1">
          {/* Light and dark scope the theme to the stage (data-theme), so the component shows in either whatever the page uses. */}
          <div
            data-theme={background === "grid" ? undefined : background}
            className="grid min-h-0 place-items-center overflow-auto bg-background p-8 text-foreground"
            style={background === "grid" ? checker : undefined}
          >
            {/* Remounted on every change, so props read only on mount (defaultValue, defaultChecked) follow the panel too. */}
            <div key={JSON.stringify(values)} className={entry.stageClassName ?? "min-w-0"}>
              {entry.render(props)}
            </div>
          </div>
          <aside aria-label="Props" className="flex min-h-0 flex-col gap-5 overflow-y-auto border-t border-border p-5 lg:border-t-0 lg:border-s">
            {/* Phones have no room in the header: the background picker heads the panel instead. */}
            <div className="grid gap-1.5 sm:hidden">
              <p className="text-label">Background</p>
              <BackgroundPicker value={background} onChange={setBackground} className="w-full" />
            </div>
            {controls.map((c) => (
              <ControlRow key={c.name} control={c} value={values[c.name] ?? c.default} onChange={(v) => setValues((s) => ({ ...s, [c.name]: v }))} />
            ))}
            <div className="mt-auto grid gap-2 pt-2">
              <p className="text-label">Code</p>
              <div className="[&_pre]:pt-14 [&_pre]:pe-5 [&_pre]:whitespace-pre-wrap [&_pre]:[overflow-wrap:anywhere]">
                <CodeBlock code={codeFor(slug, name, controls, values)} label="Copy the code" />
              </div>
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}
