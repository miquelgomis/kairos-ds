"use client";

import {
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Calendar,
  Combobox,
  CurrencyInput,
  DateField,
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  dateRangePresets,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadList,
  Form,
  FormActions,
  FormErrorSummary,
  FormSection,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  Kbd,
  LocaleProvider,
  MonthPicker,
  NumberField,
  NumberFormat,
  PasswordInput,
  PercentInput,
  PriceRange,
  RangeSlider,
  REGEXP_ONLY_DIGITS,
  Rating,
  RelativeTime,
  SearchInput,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  TagInput,
  TimeField,
  TimePicker,
  TimeRangePicker,
  UnitInput,
  WeekPicker,
  YearPicker,
  formatCurrency,
  formatDate,
  formatList,
  formatNumber,
  formatTime,
  useLocale,
  type ComboboxOption,
  type DateRange,
  type FileUploadStatus,
  type MonthValue,
  type TimeValue,
  type WeekValue,
} from "@kairos-ds/ui";
import { ChevronDownIcon, CopyIcon } from "@kairos-ds/ui/lib/icons";
import {
  Archive, Brain, CalendarCheck, CalendarClock, CalendarDays, CalendarRange, Check, ChevronLeft, ChevronRight, Cloud, FilePen, FileSpreadsheet, FileText, FlaskConical, Globe,
  GitPullRequest, Hand, History, KeyRound, ListTodo, MessageSquare, Phone, Play, Server, SkipForward, SquareTerminal, Tag, UserPlus, Webhook, Zap,
} from "lucide-react";

/** Demo icons come from lucide-react; Kairos icon hosts size any svg (or a [data-icon] element). */
const lucide = { strokeWidth: 1.75, "aria-hidden": true } as const;
const fileIcon = (name: string) => (name.endsWith(".csv") ? <FileSpreadsheet {...lucide} /> : <FileText {...lucide} />);
import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";

const DAY = 86_400_000;
const today = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

function SliderDemo() {
  const [budget, setBudget] = useState([40]);
  const [hours, setHours] = useState([9, 18]);
  const { locale } = useLocale();
  const money = (n: number) => formatCurrency(n, "USD", locale, { maximumFractionDigits: 0 });
  return (
    <div className="grid w-full max-w-md gap-12">
      <Field>
        <FieldLabel>Daily budget</FieldLabel>
        <Slider value={budget} onValueChange={setBudget} max={100} step={5} ticks={5} tickLabels={25} formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />
        <FieldDescription>
          Runs pause at {money(budget[0] ?? 0)}. Yesterday the agent spent {money(31)}.
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Working hours</FieldLabel>
        <Slider
          value={hours}
          onValueChange={setHours}
          min={0}
          max={24}
          step={1}
          minStepsBetweenThumbs={1}
          ticks={1}
          tickLabels={6}
          thumbLabels={["start", "end"]}
          formatValue={(h) => `${String(h).padStart(2, "0")}:00`}
        />
        <FieldDescription>The agent only opens pull requests inside this window.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Context window</FieldLabel>
        <Slider defaultValue={[128_000]} min={1_000} max={1_000_000} scale="log" ticks={1} tickLabels={[1_000, 10_000, 100_000, 1_000_000]} formatOptions={{ notation: "compact" }} />
        <FieldDescription>Log scale: 1K to 1M tokens, each decade the same width.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Spend alerts</FieldLabel>
        <Slider defaultValue={[50, 80, 100]} max={120} step={5} minStepsBetweenThumbs={1} ticks={10} tickLabels={50} thumbLabels={["notify", "warn", "stop"]} formatValue={(v) => formatNumber(v / 100, locale, { style: "percent" })} />
        <FieldDescription>Three handles: notify, warn, stop runs (percent of budget).</FieldDescription>
      </Field>
      <div className="flex h-40 items-stretch gap-8">
        <Slider orientation="vertical" defaultValue={[70]} ticks={25} aria-label="Output volume" />
        <Slider orientation="vertical" defaultValue={[20, 60]} ticks={25} aria-label="Band" />
      </div>
    </div>
  );
}

function InputOTPDemo() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "wrong" | "ok">("idle");
  return (
    <Field invalid={state === "wrong"} className="w-fit">
      <FieldLabel>Pairing code</FieldLabel>
      <InputOTP
        maxLength={6}
        pattern={REGEXP_ONLY_DIGITS}
        value={code}
        onChange={(v) => {
          setCode(v);
          setState("idle");
        }}
        onComplete={(v: string) => {
          setState("checking");
          setTimeout(() => setState(v === "482913" ? "ok" : "wrong"), 700);
        }}
      >
        <InputOTPGroup>
          <InputOTPSlot index={0} />
          <InputOTPSlot index={1} />
          <InputOTPSlot index={2} />
        </InputOTPGroup>
        <InputOTPSeparator />
        <InputOTPGroup>
          <InputOTPSlot index={3} />
          <InputOTPSlot index={4} />
          <InputOTPSlot index={5} />
        </InputOTPGroup>
      </InputOTP>
      <FieldDescription>
        {state === "checking" ? "Checking…" : state === "ok" ? "CLI paired. You can close this tab." : "Shown in your terminal after kairos login. Try 482913."}
      </FieldDescription>
      <FieldError>That code does not match. Codes expire after 10 minutes.</FieldError>
    </Field>
  );
}

function CalendarDemo() {
  const [days, setDays] = useState<Date[] | undefined>(() => [addDays(today(), 2), addDays(today(), 9)]);
  return (
    <div className="grid gap-2">
      <Calendar
        mode="multiple"
        selected={days}
        onSelect={setDays}
        disabled={[{ before: today() }, { dayOfWeek: [0, 6] }]}
        // on the narrowest phones the cells shrink a little so the month fits the page
        className="rounded-lg border border-border [--cell-size:min(--spacing(9),calc((100vw-7.5rem)/7))]"
        footer={days?.length ? `${days.length} report ${days.length === 1 ? "run" : "runs"} scheduled` : "No runs scheduled"}
      />
      <p className="text-caption text-muted-foreground">Weekdays only. Past days are disabled.</p>
    </div>
  );
}

const modelOptions: ComboboxOption[] = [
  { value: "atlas-large", label: "Atlas Large", description: "1M context · $3 / M in", group: "Hosted", icon: <Cloud {...lucide} /> },
  { value: "atlas-mini", label: "Atlas Mini", description: "256k context · $0.25 / M in", group: "Hosted", icon: <Zap {...lucide} /> },
  { value: "orbit-reasoner", label: "Orbit Reasoner", description: "200k context · thinks first", group: "Hosted", keywords: ["reasoning"], icon: <Brain {...lucide} /> },
  { value: "llama-70b", label: "Llama 70B", description: "Your GPU cluster", group: "Self-hosted", keywords: ["ollama", "local"], icon: <Server {...lucide} /> },
  { value: "qwen-32b", label: "Qwen 32B", description: "Your GPU cluster", group: "Self-hosted", keywords: ["local"], icon: <Server {...lucide} /> },
  { value: "legacy-1", label: "Legacy 1", description: "Retired on 1 March", group: "Hosted", disabled: true, icon: <Archive {...lucide} /> },
];

const tools: ComboboxOption[] = [
  { value: "read", label: "Read files", icon: <FileText {...lucide} /> },
  { value: "write", label: "Edit files", icon: <FilePen {...lucide} /> },
  { value: "shell", label: "Run shell", description: "Asks first", icon: <SquareTerminal {...lucide} /> },
  { value: "web", label: "Web search", icon: <Globe {...lucide} /> },
  { value: "github", label: "GitHub", keywords: ["pull request", "issues"], icon: <GitPullRequest {...lucide} /> },
  { value: "slack", label: "Slack", keywords: ["message"], icon: <MessageSquare {...lucide} /> },
  { value: "linear", label: "Linear", keywords: ["tickets"], icon: <ListTodo {...lucide} /> },
];

const countries: ComboboxOption[] = [
  "Argentina", "Australia", "Brazil", "Canada", "Denmark", "France", "Germany", "India", "Italy", "Japan",
  "Mexico", "Netherlands", "Norway", "Portugal", "Spain", "Sweden", "Switzerland", "United Kingdom", "United States",
].map((c) => ({ value: c.toLowerCase().replace(/\s+/g, "-"), label: c }));

function ComboboxDemo() {
  const [model, setModel] = useState<string | null>("atlas-mini");
  const [enabled, setEnabled] = useState(["read", "write", "github"]);
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Field>
        <FieldLabel>Model</FieldLabel>
        <Combobox options={modelOptions} value={model} onValueChange={setModel} placeholder="Choose a model" searchPlaceholder="Search models" />
      </Field>
      <Field>
        <FieldLabel>Billing country</FieldLabel>
        <Combobox options={countries} placeholder="Select a country" searchPlaceholder="Search countries" />
        <FieldDescription>A searchable select: same trigger as Select, with a search field.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Tools the agent can use</FieldLabel>
        <Combobox multiple options={tools} value={enabled} onValueChange={setEnabled} placeholder="Add tools" searchPlaceholder="Search tools" maxSelected={5} />
        <FieldDescription>{enabled.length} of 5. Backspace removes the last one.</FieldDescription>
      </Field>
    </div>
  );
}

const dialCodes = [
  { value: "+1", label: "US +1" },
  { value: "+44", label: "UK +44" },
  { value: "+34", label: "ES +34" },
  { value: "+49", label: "DE +49" },
];

function InputGroupDemo() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid w-full max-w-md gap-6">
      <Field>
        <FieldLabel>Webhook URL</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <Webhook {...lucide} />
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput placeholder="hooks.example.com/agent" />
          <InputGroupAddon align="inline-end">
            <InputGroupButton variant="outline">Send test</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </Field>
      <Field>
        <FieldLabel>API key</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <KeyRound {...lucide} />
          </InputGroupAddon>
          <InputGroupInput readOnly value="kai_live_7Hq2…f91c" className="font-mono" />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={copied ? "Copied" : "Copy API key"}
              onClick={() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check {...lucide} /> : <CopyIcon />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </Field>
      <Field>
        <FieldLabel>Escalation phone</FieldLabel>
        <InputGroup>
          <InputGroupAddon className="ps-1">
            <Select defaultValue="+1">
              <SelectTrigger aria-label="Country code" className="h-7 w-auto gap-1 rounded-full border-0 bg-transparent px-2.5 text-label shadow-none hover:bg-accent">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dialCodes.map((d) => (
                  <SelectItem key={d.value} value={d.value}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </InputGroupAddon>
          <InputGroupInput type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(555) 014-2290" />
          <InputGroupAddon align="inline-end">
            <Phone {...lucide} />
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription>Called when a run needs approval outside working hours.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Request timeout (ms)</FieldLabel>
        <InputGroup>
          <InputGroupInput type="number" inputMode="numeric" defaultValue={30000} className="font-mono tabular-nums" />
          <InputGroupAddon align="inline-end">
            <InputGroupText>ms</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Field>
      <Field>
        <FieldLabel>System prompt</FieldLabel>
        <InputGroup>
          <InputGroupTextarea defaultValue="You review pull requests. Be specific; cite lines." />
          <InputGroupAddon align="block-end" className="justify-between">
            <InputGroupText>48 tokens</InputGroupText>
            <span className="flex items-center gap-1 text-caption">
              <Kbd>⌘</Kbd>
              <Kbd>↵</Kbd>
              <span className="ms-1">to save</span>
            </span>
          </InputGroupAddon>
        </InputGroup>
      </Field>
    </div>
  );
}

function ButtonGroupDemo() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <ButtonGroup aria-label="Run agent">
        <Button>
          <Play {...lucide} /> Run agent
        </Button>
        <ButtonGroupSeparator />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" aria-label="More run options">
              <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>
              <FlaskConical {...lucide} /> Run with dry-run
            </DropdownMenuItem>
            <DropdownMenuItem>
              <CalendarClock {...lucide} /> Run on a schedule…
            </DropdownMenuItem>
            <DropdownMenuItem>
              <SkipForward {...lucide} /> Run from step 3
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
      <ButtonGroup aria-label="Review navigation">
        <Button variant="outline" size="sm" aria-label="Previous">
          <ChevronLeft {...lucide} />
        </Button>
        <ButtonGroupText className="h-8 tabular-nums">3 / 12</ButtonGroupText>
        <Button variant="outline" size="sm" aria-label="Next">
          <ChevronRight {...lucide} />
        </Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Invite" className="max-w-full">
        <Input aria-label="Email" placeholder="teammate@company.com" className="w-56 min-w-0" />
        <Button variant="outline">
          <UserPlus {...lucide} /> Invite
        </Button>
      </ButtonGroup>
    </div>
  );
}

function NumberFieldDemo() {
  const [cap, setCap] = useState<number | null>(250);
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field invalid={cap === null}>
        <FieldLabel>Monthly spend cap</FieldLabel>
        <NumberField
          value={cap}
          onValueChange={setCap}
          min={0}
          max={10_000}
          step={10}
          formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
        />
        <FieldDescription>Arrow keys move by $10, Shift or Page keys by $100.</FieldDescription>
        <FieldError>Set a cap. Use $0 to block paid runs.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Price per seat (EUR)</FieldLabel>
        <NumberField defaultValue={24.9} min={0} step={0.1} locale="de-DE" formatOptions={{ style: "currency", currency: "EUR" }} />
      </Field>
      <Field>
        <FieldLabel>Max retries</FieldLabel>
        <NumberField defaultValue={3} min={0} max={10} size="sm" />
      </Field>
      <Field>
        <FieldLabel>Sampling temperature</FieldLabel>
        <NumberField defaultValue={0.7} min={0} max={2} step={0.1} stepper={false} />
      </Field>
      <Field>
        <FieldLabel>Escalate when confidence is below</FieldLabel>
        <NumberField defaultValue={0.6} min={0} max={1} step={0.05} formatOptions={{ style: "percent" }} />
      </Field>
    </div>
  );
}

interface Upload {
  id: number;
  name: string;
  size: number;
  loaded: number;
  status: FileUploadStatus;
  startedAt?: number;
  endedAt?: number;
  error?: string;
}

let nextId = 1;

function FileUploadDemo() {
  const [files, setFiles] = useState<Upload[]>(() => [
    { id: nextId++, name: "pricing-2026.pdf", size: 2_400_000, loaded: 2_400_000, status: "done", startedAt: Date.now() - 9000, endedAt: Date.now() - 6400 },
    { id: nextId++, name: "support-tickets.csv", size: 18_200_000, loaded: 6_100_000, status: "error", error: "Connection dropped at 6.1 MB. Retry resumes from there." },
  ]);
  const [rejected, setRejected] = useState<string>();
  const timers = useRef(new Map<number, ReturnType<typeof setInterval>>());

  const start = (id: number) => {
    setFiles((list) => list.map((f) => (f.id === id ? { ...f, status: "uploading", startedAt: Date.now(), endedAt: undefined, error: undefined } : f)));
    const rate = 900_000 + Math.random() * 1_400_000;
    const timer = setInterval(() => {
      setFiles((list) =>
        list.map((f) => {
          if (f.id !== id || f.status !== "uploading") return f;
          const loaded = Math.min(f.size, f.loaded + rate / 5);
          return loaded >= f.size ? { ...f, loaded, status: "done", endedAt: Date.now() } : { ...f, loaded };
        }),
      );
    }, 200);
    timers.current.set(id, timer);
  };

  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearInterval);
  }, []);
  useEffect(() => {
    for (const f of files) {
      if (f.status !== "uploading" && timers.current.has(f.id)) {
        clearInterval(timers.current.get(f.id));
        timers.current.delete(f.id);
      }
    }
  }, [files]);

  return (
    <div className="w-full max-w-md">
      <FileUpload
        accept=".pdf,.md,.csv,.txt"
        maxSize={50_000_000}
        maxFiles={5}
        onFilesAdded={(added) => {
          setRejected(undefined);
          const fresh = added.map((file) => ({ id: nextId++, name: file.name, size: Math.max(file.size, 600_000), loaded: 0, status: "queued" as const }));
          setFiles((list) => [...list, ...fresh]);
          fresh.forEach((f) => setTimeout(() => start(f.id), 300));
        }}
        onFilesRejected={(r) => setRejected(r[0]?.message)}
      >
        <FileUploadDropzone hint="PDF, Markdown, CSV · up to 50 MB · the agent reads them as context" />
        {rejected && <p className="text-body-sm text-destructive">{rejected}</p>}
        <FileUploadList>
          {files.map((f) => (
            <FileUploadItem
              key={f.id}
              name={f.name}
              size={f.size}
              loaded={f.loaded}
              status={f.status}
              startedAt={f.startedAt}
              endedAt={f.endedAt}
              error={f.error}
              icon={fileIcon(f.name)}
              onRetry={() => start(f.id)}
              onRemove={() => setFiles((list) => list.filter((x) => x.id !== f.id))}
            />
          ))}
        </FileUploadList>
      </FileUpload>
    </div>
  );
}

function TagInputDemo() {
  const [domains, setDomains] = useState(["docs.kairos.dev", "api.github.com"]);
  return (
    <div className="grid w-full max-w-md gap-6">
      <Field>
        <FieldLabel>Domains the agent may browse</FieldLabel>
        <TagInput
          value={domains}
          onValueChange={setDomains}
          placeholder="Add a domain"
          tagIcon={<Globe {...lucide} />}
          transform={(t) => t.toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")}
          validate={(t) => (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(t) ? null : `${t} is not a domain. Use a host like docs.example.com.`)}
        />
        <FieldDescription>Enter or comma to add. Paste a list. Backspace twice to remove.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Stop sequences</FieldLabel>
        <TagInput defaultValue={["</answer>", "\\n\\nHuman:"]} maxTags={4} placeholder="Add a sequence" size="sm" />
      </Field>
      <Field>
        <FieldLabel>Labels</FieldLabel>
        <TagInput variant="sans" defaultValue={["Onboarding", "Billing"]} placeholder="Add a label" tagIcon={<Tag {...lucide} />} />
      </Field>
    </div>
  );
}

function FormDemo() {
  const [name, setName] = useState("");
  const [cap, setCap] = useState<number | null>(null);
  const [errors, setErrors] = useState<{ name?: string; cap?: string }>({});
  const [saved, setSaved] = useState(false);
  const summary = [
    errors.name && { target: "agent-name", message: errors.name },
    errors.cap && { target: "agent-cap", message: errors.cap },
  ].filter((e): e is { target: string; message: string } => !!e);

  return (
    <Form
      aria-label="New agent"
      className="w-full max-w-md"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaved(false);
        const next = {
          name: name.trim() ? undefined : "Name the agent so you can find it in the run log.",
          cap: cap === null ? "Set a spend cap. Use $0 to block paid runs." : undefined,
        };
        setErrors(next);
        if (next.name || next.cap) return;
        await new Promise((r) => setTimeout(r, 800));
        setSaved(true);
      }}
    >
      <FormErrorSummary errors={summary} />
      <FormSection legend="New agent" description="Nothing runs until you start it.">
        <Field invalid={!!errors.name}>
          <FieldLabel>Name</FieldLabel>
          <Input name="agent-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Release notes writer" />
          <FieldError>{errors.name}</FieldError>
        </Field>
        <Field invalid={!!errors.cap}>
          <FieldLabel>Monthly spend cap</FieldLabel>
          <NumberField name="agent-cap" value={cap} onValueChange={setCap} min={0} step={10} formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />
          <FieldError>{errors.cap}</FieldError>
        </Field>
      </FormSection>
      <FormActions>
        {saved && (
          <span role="status" className="flex items-center gap-1.5 text-label text-foreground sm:me-auto">
            <span aria-hidden className="grid size-5 place-content-center rounded-full bg-success text-success-foreground animate-snap-in">
              <Check {...lucide} className="size-3" />
            </span>
            Agent created
          </span>
        )}
        <Button type="button" variant="ghost" onClick={() => { setErrors({}); setName(""); setCap(null); setSaved(false); }}>
          Reset
        </Button>
        <Button type="submit">Create agent</Button>
      </FormActions>
    </Form>
  );
}

function SegmentedControlDemo() {
  const [mode, setMode] = useState("ask");
  const copy: Record<string, string> = {
    ask: "The agent asks before every edit and command.",
    edits: "Edits apply on their own; commands still ask.",
    full: "Nothing asks. Use in a sandbox only.",
  };
  return (
    <div className="grid w-full max-w-md gap-6">
      <Field>
        <FieldLabel>Autonomy</FieldLabel>
        <SegmentedControl value={mode} onValueChange={setMode}>
          <SegmentedControlItem value="ask">
            <Hand {...lucide} /> Ask first
          </SegmentedControlItem>
          <SegmentedControlItem value="edits">
            <FilePen {...lucide} /> Auto-edit
          </SegmentedControlItem>
          <SegmentedControlItem value="full">
            <Zap {...lucide} /> Full auto
          </SegmentedControlItem>
        </SegmentedControl>
        <FieldDescription>{copy[mode]}</FieldDescription>
      </Field>
      <SegmentedControl defaultValue="7d" size="sm" aria-label="Time window" fullWidth>
        <SegmentedControlItem value="24h">24h</SegmentedControlItem>
        <SegmentedControlItem value="7d">7d</SegmentedControlItem>
        <SegmentedControlItem value="30d">30d</SegmentedControlItem>
        <SegmentedControlItem value="90d">90d</SegmentedControlItem>
      </SegmentedControl>
    </div>
  );
}

function RatingDemo() {
  const [score, setScore] = useState(0);
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <p id="rate-answer" className="text-label">How useful was this answer?</p>
        <Rating aria-labelledby="rate-answer" tone="accent" value={score} onValueChange={setScore} size="lg" />
        <p className="text-caption text-muted-foreground">
          {score ? `${score} / 5 · thanks, this tunes the next run` : "Not rated"}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-body-sm">Release notes agent</span>
        <Rating value={4.5} step={0.5} readOnly size="sm" showValue count={1284} />
      </div>
    </div>
  );
}

function SearchInputDemo() {
  const runs = ["deploy-docs", "nightly-evals", "refactor-auth", "triage-issues", "weekly-digest", "deploy-api"];
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [shown, setShown] = useState(runs);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      setShown(runs.filter((r) => r.includes(query.toLowerCase())));
      setLoading(false);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  return (
    <div className="grid w-full max-w-sm gap-3">
      <SearchInput aria-label="Search runs" placeholder="Search runs" shortcut="k" value={query} onValueChange={setQuery} loading={loading} />
      <ul className="grid gap-1 text-body-sm">
        {shown.map((r) => (
          <li key={r} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-foreground">
            <History {...lucide} className="size-4 text-muted-foreground" />
            <span className="font-mono text-code">{r}</span>
          </li>
        ))}
        {shown.length === 0 && <li className="text-muted-foreground">No runs match “{query}”.</li>}
      </ul>
    </div>
  );
}

function PasswordInputDemo() {
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Field>
        <FieldLabel>Current password</FieldLabel>
        <PasswordInput />
      </Field>
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput strength />
        <FieldDescription>Long beats clever: four random words work well.</FieldDescription>
      </Field>
    </div>
  );
}

/* ── Locale switcher ─────────────────────────────────────────────── */

const LOCALES = ["en-US", "es-ES", "de-DE", "ja-JP", "ar-EG"] as const;

function LocaleFrame({ children }: { children: ReactNode }) {
  const { locale, dir } = useLocale();
  return (
    <div lang={locale} dir={dir} className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center">
      {children}
    </div>
  );
}

/** Wraps a demo in a LocaleProvider with a switcher above it. */
function Localized({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<string>("en-US");
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center gap-8">
      <SegmentedControl value={locale} onValueChange={setLocale} size="sm" aria-label="Locale">
        {LOCALES.map((l) => (
          <SegmentedControlItem key={l} value={l} className="font-mono">
            {l}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <LocaleProvider locale={locale}>
        <LocaleFrame>{children}</LocaleFrame>
      </LocaleProvider>
    </div>
  );
}

const localized = (Demo: ComponentType): ComponentType =>
  function LocalizedDemo() {
    return (
      <Localized>
        <Demo />
      </Localized>
    );
  };

const iso = (d: Date | null | undefined) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "—";

function ValueLine({ children }: { children: ReactNode }) {
  return <p className="font-mono text-caption text-muted-foreground tabular-nums" dir="ltr">{children}</p>;
}

/* ── LocaleProvider ──────────────────────────────────────────────── */

function LocaleProviderDemo() {
  const ctx = useLocale();
  const sunday = new Date(2026, 0, 4);
  const firstDay = new Intl.DateTimeFormat(ctx.locale, { weekday: "long" }).format(addDays(sunday, ctx.weekStartsOn));
  const sample = new Date(2026, 2, 10, 21, 30);
  const rows: [string, string][] = [
    ["Week starts on", firstDay],
    ["Week numbering", ctx.firstWeekContainsDate === 4 ? "ISO 8601" : "Week 1 holds 1 January"],
    ["Clock", ctx.hourCycle === "h12" ? "12-hour" : "24-hour"],
    ["Currency", ctx.currency],
    ["Date", formatDate(sample, ctx.locale, "medium")],
    ["Time", formatTime(sample, ctx.locale, { hour: "numeric", minute: "2-digit", hourCycle: ctx.hourCycle })],
    ["Amount", formatCurrency(1234.5, ctx.currency, ctx.locale)],
    ["Number", formatNumber(1234567.891, ctx.locale)],
    ["List", formatList(["Search", "Code", "Browser"], ctx.locale)],
  ];
  return (
    <dl className="grid w-full max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-label">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ── Dates and times ─────────────────────────────────────────────── */

function DateFieldDemo() {
  const [start, setStart] = useState<Date | null>(() => new Date(2026, 2, 1));
  const [at, setAt] = useState<TimeValue | null>({ hour: 9, minute: 30 });
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Contract start</FieldLabel>
        <DateField value={start} onValueChange={setStart} name="start" />
        <FieldDescription>Type it: segments follow the locale's order.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Billing cut-off</FieldLabel>
        <TimeField value={at} onValueChange={setAt} />
      </Field>
      <ValueLine>
        Value · {iso(start)} {at ? `${String(at.hour).padStart(2, "0")}:${String(at.minute).padStart(2, "0")}` : "—"}
      </ValueLine>
    </div>
  );
}

function DatePickerDemo() {
  const [runOn, setRunOn] = useState<Date | null>(() => addDays(today(), 1));
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Next evaluation run</FieldLabel>
        <DatePicker
          value={runOn}
          onValueChange={setRunOn}
          minValue={today()}
          presets={[
            { label: "Tomorrow", value: () => addDays(today(), 1) },
            { label: "In 3 days", value: () => addDays(today(), 3) },
            { label: "Next week", value: () => addDays(today(), 7) },
          ]}
        />
        <FieldDescription>Type the date or pick it. Past days are disabled.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Trial ends</FieldLabel>
        <DatePicker variant="button" defaultValue={addDays(today(), 14)} icon={<CalendarCheck {...lucide} />} />
      </Field>
      <ValueLine>Value · {iso(runOn)}</ValueLine>
    </div>
  );
}

function DateRangePickerDemo() {
  const [period, setPeriod] = useState<DateRange | undefined>(() => ({ from: addDays(today(), -6), to: today() }));
  return (
    <div className="grid w-full max-w-md gap-6">
      <Field>
        <FieldLabel>Usage period</FieldLabel>
        <DateRangePicker
          value={period}
          onValueChange={setPeriod}
          maxValue={today()}
          presets={[dateRangePresets.lastDays(7), dateRangePresets.lastDays(30), dateRangePresets.thisMonth(), dateRangePresets.lastMonth(), dateRangePresets.yearToDate()]}
        />
        <FieldDescription>Token spend and tool calls are summed over this period. Two months on wide screens, one on phones.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Campaign dates</FieldLabel>
        <DateRangePicker variant="button" placeholder="Pick the campaign dates" icon={<CalendarRange {...lucide} />} />
      </Field>
      <ValueLine>
        Value · {iso(period?.from)} → {iso(period?.to)}
      </ValueLine>
    </div>
  );
}

function TimePickerDemo() {
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Daily summary at</FieldLabel>
        <TimePicker defaultValue={{ hour: 9, minute: 0 }} step={15} minTime={{ hour: 6, minute: 0 }} maxTime={{ hour: 22, minute: 0 }} />
        <FieldDescription>12 or 24-hour comes from the locale.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Store closes</FieldLabel>
        <TimePicker defaultValue={{ hour: 20, minute: 30 }} list={false} />
      </Field>
    </div>
  );
}

function TimeRangePickerDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <Field>
        <FieldLabel>Quiet hours</FieldLabel>
        <TimeRangePicker defaultValue={{ start: { hour: 22, minute: 0 }, end: { hour: 7, minute: 0 } }} />
        <FieldDescription>No notifications in this window. It crosses midnight, so it ends the next day.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Support hours</FieldLabel>
        <TimeRangePicker defaultValue={{ start: { hour: 9, minute: 0 }, end: { hour: 17, minute: 30 } }} allowOvernight={false} />
      </Field>
    </div>
  );
}

function DateTimePickerDemo() {
  const [at, setAt] = useState<Date | null>(() => {
    // 10:00 UTC two days from now: setHours would give a different instant on the server and in the browser.
    const d = addDays(today(), 2);
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 10));
  });
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Field>
        <FieldLabel>Publish release notes at</FieldLabel>
        <DateTimePicker value={at} onValueChange={setAt} minValue={today()} />
        <FieldDescription>{at ? <>Goes out <RelativeTime date={at} />.</> : "Pick a moment."}</FieldDescription>
      </Field>
      <ValueLine>Value · {at ? at.toISOString() : "—"}</ValueLine>
    </div>
  );
}

function MonthPickerDemo() {
  const now = today();
  const [month, setMonth] = useState<MonthValue | null>({ year: now.getFullYear(), month: now.getMonth() + 1 });
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Invoice month</FieldLabel>
        <MonthPicker value={month} onValueChange={setMonth} maxValue={{ year: now.getFullYear(), month: now.getMonth() + 1 }} name="month" />
      </Field>
      <div>
        <MonthPicker variant="inline" aria-label="Card expiry" defaultValue={{ year: now.getFullYear() + 2, month: 8 }} minValue={{ year: now.getFullYear(), month: now.getMonth() + 1 }} />
      </div>
    </div>
  );
}

function YearPickerDemo() {
  const year = today().getFullYear();
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Fiscal year</FieldLabel>
        <YearPicker defaultValue={year} minValue={2015} maxValue={year + 1} />
        <FieldDescription>Reports close on the last day of the fiscal year.</FieldDescription>
      </Field>
    </div>
  );
}

function WeekPickerDemo() {
  const [week, setWeek] = useState<WeekValue | null>(null);
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Sprint week</FieldLabel>
        <WeekPicker value={week} onValueChange={setWeek} name="week" icon={<CalendarDays {...lucide} />} />
        <FieldDescription>Monday-first ISO weeks in Europe; Sunday-first US weeks in en-US.</FieldDescription>
      </Field>
      <ValueLine>Value · {week ? `${week.year}-W${String(week.week).padStart(2, "0")}` : "—"}</ValueLine>
    </div>
  );
}

/* ── Numbers and money ───────────────────────────────────────────── */

function CurrencyInputDemo() {
  const [budget, setBudget] = useState<number | null>(500);
  const [currency, setCurrency] = useState("USD");
  const { locale } = useLocale();
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Monthly agent budget</FieldLabel>
        <CurrencyInput value={budget} onValueChange={setBudget} currency={currency} currencies={["USD", "EUR", "GBP", "JPY"]} onCurrencyChange={setCurrency} min={0} max={100_000} name="budget" />
        <FieldDescription>Type freely: separators appear as you go. JPY has no cents.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Unit price</FieldLabel>
        <CurrencyInput defaultValue={19.99} min={0} />
        <FieldDescription>Currency and symbol position from the locale.</FieldDescription>
      </Field>
      <ValueLine>
        Value · {budget ?? "—"} {currency} · {budget === null ? "" : formatCurrency(budget, currency, locale, { compact: true })}
      </ValueLine>
    </div>
  );
}

function PercentInputDemo() {
  const [split, setSplit] = useState<number | null>(0.1);
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Traffic to the new model</FieldLabel>
        <PercentInput value={split} onValueChange={setSplit} step={0.05} />
        <FieldDescription>Stored as a ratio: {split ?? "—"}.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>VAT rate</FieldLabel>
        <PercentInput valueMode="percent" defaultValue={21} fractionDigits={1} step={0.5} max={30} />
      </Field>
    </div>
  );
}

function UnitInputDemo() {
  return (
    <div className="grid w-full max-w-xs gap-6">
      <Field>
        <FieldLabel>Storage per workspace</FieldLabel>
        <UnitInput units={["megabyte", "gigabyte", "terabyte"]} defaultValue={{ amount: 50, unit: "gigabyte" }} min={0} />
      </Field>
      <Field>
        <FieldLabel>Tool timeout</FieldLabel>
        <UnitInput units={["second", "minute"]} unitDisplay="long" defaultValue={{ amount: 30, unit: "second" }} min={1} maximumFractionDigits={0} />
      </Field>
      <Field>
        <FieldLabel>Parcel weight</FieldLabel>
        <UnitInput units={["kilogram"]} defaultValue={{ amount: 2.4, unit: "kilogram" }} min={0} step={0.1} />
      </Field>
    </div>
  );
}

function NumberFormatDemo() {
  const rows: [string, ReactNode][] = [
    ["Spend this month", <NumberFormat key="a" value={1834.5} format="currency" />],
    ["Change vs last month", <NumberFormat key="b" value={0.124} format="percent" signDisplay="exceptZero" tone="sign" options={{ maximumFractionDigits: 1 }} />],
    ["Refunds", <NumberFormat key="c" value={-240} format="currency" accounting tone="sign" />],
    ["Tokens", <NumberFormat key="d" value={48_200_000} format="compact" />],
    ["p95 latency", <NumberFormat key="e" value={842} format="unit" unit="millisecond" />],
    ["Index size", <NumberFormat key="f" value={3.7} format="unit" unit="gigabyte" />],
  ];
  return (
    <dl className="grid w-full max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-label">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-end">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function RelativeTimeDemo() {
  const [now] = useState(() => Date.now());
  const runs: [string, number][] = [
    ["Nightly eval finished", now - 20_000],
    ["Docs indexed", now - 7 * 60_000],
    ["Deploy preview built", now - 3 * 3_600_000],
    ["Backfill completed", now - 26 * 3_600_000],
    ["Quarterly report due", now + 4 * 86_400_000],
  ];
  return (
    <ul className="grid w-full max-w-sm gap-2 text-label">
      {runs.map(([label, at]) => (
        <li key={label} className="flex items-baseline justify-between gap-6">
          <span>{label}</span>
          <RelativeTime date={at} className="font-mono text-muted-foreground tabular-nums" />
        </li>
      ))}
    </ul>
  );
}

/* ── Ranges ──────────────────────────────────────────────────────── */

const latencyHistogram = [2, 6, 14, 22, 31, 28, 19, 13, 9, 6, 4, 3, 2, 2, 1, 1];

function RangeSliderDemo() {
  const [range, setRange] = useState<[number, number]>([200, 900]);
  return (
    <div className="grid w-full max-w-md gap-10">
      <Field>
        <FieldLabel>Latency</FieldLabel>
        <RangeSlider
          value={range}
          onValueChange={setRange}
          min={0}
          max={1600}
          step={10}
          minDistance={50}
          distribution={latencyHistogram}
          formatOptions={{ style: "unit", unit: "millisecond", unitDisplay: "short" }}
        />
        <FieldDescription>Shows traces between the two bounds. The bars are traces per 100 ms.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Eval score</FieldLabel>
        <RangeSlider defaultValue={[0.6, 0.95]} min={0} max={1} step={0.01} minDistance={0.05} ticks={0.1} tickLabels={0.5} inputs={false} formatOptions={{ style: "percent" }} />
      </Field>
    </div>
  );
}

const products = Array.from({ length: 1284 }, (_, i) => Math.round(8 + ((i * 7919) % 1000) ** 1.5 / 33));
const priceMax = 1000;
const priceBuckets = Array.from({ length: 20 }, (_, b) => products.filter((p) => p >= (b * priceMax) / 20 && p < ((b + 1) * priceMax) / 20).length);

function PriceRangeDemo() {
  const [range, setRange] = useState<[number, number]>([40, 400]);
  const count = products.filter((p) => p >= range[0] && p <= range[1]).length;
  return (
    <div className="grid w-full max-w-md gap-4">
      <Field>
        <FieldLabel>Price</FieldLabel>
        <PriceRange value={range} onValueChange={setRange} min={0} max={priceMax} step={5} distribution={priceBuckets} resultCount={count} />
      </Field>
    </div>
  );
}

/** slug → demo for the forms-inputs area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  slider: { Demo: localized(SliderDemo) },
  "input-otp": { Demo: InputOTPDemo },
  calendar: { Demo: localized(CalendarDemo) },
  "date-picker": { Demo: localized(DatePickerDemo) },
  combobox: { Demo: ComboboxDemo },
  "input-group": { Demo: InputGroupDemo },
  "button-group": { Demo: ButtonGroupDemo },
  "number-field": { Demo: localized(NumberFieldDemo) },
  "file-upload": { Demo: localized(FileUploadDemo) },
  "tag-input": { Demo: TagInputDemo },
  form: { Demo: FormDemo },
  "segmented-control": { Demo: SegmentedControlDemo },
  rating: { Demo: localized(RatingDemo) },
  "search-input": { Demo: SearchInputDemo },
  "password-input": { Demo: PasswordInputDemo },
  "locale-provider": { Demo: localized(LocaleProviderDemo) },
  "date-field": { Demo: localized(DateFieldDemo) },
  "date-range-picker": { Demo: localized(DateRangePickerDemo) },
  "date-time-picker": { Demo: localized(DateTimePickerDemo) },
  "time-picker": { Demo: localized(TimePickerDemo) },
  "time-range-picker": { Demo: localized(TimeRangePickerDemo) },
  "month-picker": { Demo: localized(MonthPickerDemo) },
  "year-picker": { Demo: localized(YearPickerDemo) },
  "week-picker": { Demo: localized(WeekPickerDemo) },
  "range-slider": { Demo: localized(RangeSliderDemo) },
  "price-range": { Demo: localized(PriceRangeDemo) },
  "number-format": { Demo: localized(NumberFormatDemo) },
  "relative-time": { Demo: localized(RelativeTimeDemo) },
  "currency-input": { Demo: localized(CurrencyInputDemo) },
  "percent-input": { Demo: localized(PercentInputDemo) },
  "unit-input": { Demo: localized(UnitInputDemo) },
};
