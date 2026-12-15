"use client";

import {
  Approval, ApprovalActions, ApprovalApprove, ApprovalDescription, ApprovalHeader, ApprovalReject, ApprovalTitle,
  Badge, Button, Card, CardContent, CardDescription, CardEyebrow, CardFooter, CardHeader, CardMedia, CardTitle,
  Field, FieldLabel, Input, Switch, cn,
} from "@kairos-ds/ui";
import { createThemeOverrides, themePresets, type ThemePresetName } from "@kairos-ds/tokens";
import { useId, useMemo, useState } from "react";
import { CodeBlock } from "../../_components/preview";

const densities = ["compact", "comfortable", "spacious"] as const;
const intensities = ["calm", "subtle", "expressive"] as const;

/** Turn the four dials and watch real components follow. The CSS below is what you paste. */
export function ThemeLab() {
  const [preset, setPreset] = useState<ThemePresetName>("kairos");
  const [radius, setRadius] = useState<number>(0.75);
  const [density, setDensity] = useState<(typeof densities)[number]>("comfortable");
  const [intensity, setIntensity] = useState<(typeof intensities)[number]>("subtle");
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const id = useId();

  const css = useMemo(
    () => createThemeOverrides({ seed: themePresets[preset].seed, radius, selector: ".kairos-theme-lab" }),
    [preset, radius],
  );
  const pasteable = useMemo(() => createThemeOverrides({ seed: themePresets[preset].seed, radius }), [preset, radius]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl bg-muted p-5 sm:grid-cols-2">
        <fieldset className="grid gap-2 sm:col-span-2">
          <legend className="mb-2 text-caption font-semibold text-muted-foreground">Preset</legend>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(themePresets) as ThemePresetName[]).map((name) => (
              <label
                key={name}
                className="cursor-pointer rounded-full border border-border px-3 py-1 text-caption font-semibold text-muted-foreground pressable hover:text-foreground has-checked:border-highlight has-checked:bg-highlight has-checked:text-highlight-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={`${id}-preset`}
                  checked={preset === name}
                  onChange={() => {
                    setPreset(name);
                    setRadius(("radius" in themePresets[name] ? (themePresets[name] as { radius: number }).radius : undefined) ?? 0.75);
                  }}
                />
                {name}
              </label>
            ))}
          </div>
          <p className="text-body-sm text-muted-foreground">{themePresets[preset].description}</p>
        </fieldset>
        <label className="grid gap-2">
          <span className="flex justify-between text-caption font-semibold text-muted-foreground">
            Radius <span className="tabular-nums text-foreground normal-case">{radius.toFixed(3)} rem</span>
          </span>
          <input type="range" min={0} max={1} step={0.125} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="accent-(--primary)" />
        </label>
        <Segmented label="Density" options={densities} value={density} onChange={setDensity} />
        <Segmented label="Intensity" options={intensities} value={intensity} onChange={setIntensity} />
      </div>

      <style>{css}</style>
      <div
        className="kairos-theme-lab grid grid-cols-[minmax(0,1fr)] gap-6 rounded-3xl border border-border bg-card p-5 text-foreground sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
        data-density={density}
        data-intensity={intensity}
      >
        <Card variant="elevated" size="sm">
          <CardMedia ratio={16 / 10}>
            <div aria-hidden="true" className="grid size-full place-items-center bg-muted font-display text-display font-bold text-foreground">Aa</div>
          </CardMedia>
          <CardHeader>
            <CardEyebrow>Stationery · in stock</CardEyebrow>
            <CardTitle>Field notebook</CardTitle>
            <CardDescription>Dot grid, 96 pages, lay-flat binding.</CardDescription>
          </CardHeader>
          <CardFooter className="justify-between">
            <span className="font-mono text-code tabular-nums">€18.00</span>
            <Button size="sm">Add to cart</Button>
          </CardFooter>
        </Card>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-5">
          <Field>
            <FieldLabel>Work email</FieldLabel>
            <Input placeholder="you@company.com" />
          </Field>
          <label className="flex items-center justify-between gap-4 text-body-sm">
            Weekly summary
            <Switch defaultChecked />
          </label>
          <div className="flex flex-wrap gap-2">
            <Badge>Draft</Badge>
            <Badge variant="success">Paid</Badge>
            <Badge variant="moment">Needs you</Badge>
          </div>
          <Approval status={status} onDecision={(d) => setStatus(d)} decidedBy="you" decidedAt={status === "pending" ? undefined : Date.now()} announceRequest={false}>
            <ApprovalHeader />
            <ApprovalTitle>Publish the spring collection?</ApprovalTitle>
            <ApprovalDescription>12 products go live on the storefront.</ApprovalDescription>
            <ApprovalActions>
              <ApprovalApprove size="sm">Publish</ApprovalApprove>
              <ApprovalReject size="sm" />
            </ApprovalActions>
          </Approval>
          {status !== "pending" ? (
            <Button variant="outline" size="sm" className="w-fit" onClick={() => setStatus("pending")}>
              Ask again
            </Button>
          ) : null}
        </div>
      </div>

      <div>
        <p className="mb-2 text-caption font-semibold text-muted-foreground">Paste after the Kairos import</p>
        <CodeBlock code={pasteable || "/* The default theme: nothing to override. */"} label="Copy theme CSS" />
      </div>
    </div>
  );
}

function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-caption font-semibold text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-1">
        {options.map((o) => (
          <label
            key={o}
            className={cn(
              "cursor-pointer rounded-full border border-transparent px-2.5 py-1 text-caption font-semibold text-muted-foreground transition-colors motion-hover hover:text-foreground",
              "has-checked:bg-highlight has-checked:text-highlight-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
            )}
          >
            <input type="radio" className="sr-only" name={id} checked={value === o} onChange={() => onChange(o)} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
