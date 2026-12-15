"use client";

import {
  Badge,
  Button,
  Countdown,
  CsvImport,
  CurrencyInput,
  Field,
  FieldError,
  FieldLabel,
  Form,
  FormActions,
  FormErrorSummary,
  Input,
  Leaderboard,
  RelativeTime,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperText,
  StepperTitle,
  StepperTrigger,
  Timeline,
  TimelineActor,
  TimelineContent,
  TimelineDescription,
  TimelineGroup,
  TimelineItem,
  TimelineMarker,
  TimelineObject,
  TimelineShowMore,
  TimelineTime,
  TimelineTitle,
  foldByType,
  groupByDay,
  isFoldedRun,
  type CsvImportField,
  type FormErrorSummaryItem,
  type LeaderboardEntry,
} from "@kairos-ds/ui";
import {
  RepeaterField,
  readRepeaterRows,
} from "@kairos-ds/ui/dnd";
import { Heart, MessageSquare, Package, PackagePlus, Star, UserPlus, Users } from "lucide-react";
import { useMemo, useState, type ComponentType, type FormEvent } from "react";
import { photo } from "./media";

/* Repeater field --------------------------------------------------------------------------------- */

type LineItem = { description: string; quantity: string; price: number | null };
type Invitee = { email: string; role: string };

function RepeaterFieldDemo() {
  const [posted, setPosted] = useState<string | null>(null);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // new FormData fires "formdata": blank rows are dropped and the rest renumbered.
    const data = new FormData(event.currentTarget);
    setPosted(JSON.stringify({ items: readRepeaterRows(data, "items"), invites: readRepeaterRows(data, "invites") }, null, 2));
  };
  return (
    <Form onSubmit={onSubmit} className="w-full max-w-2xl gap-8">
      <RepeaterField<LineItem>
        name="items"
        legend="Line items"
        description="Rows left blank are not sent."
        layout="inline"
        min={1}
        max={8}
        defaultValue={[
          { description: "Oak dining chair", quantity: "4", price: 129 },
          { description: "Assembly service", quantity: "1", price: 45 },
          { description: "", quantity: "", price: null },
        ]}
        createRow={() => ({ description: "", quantity: "", price: null })}
        itemLabel={(row, i) => row.description || `Line ${i + 1}`}
        addLabel="Add line"
        addIcon={<PackagePlus strokeWidth={1.75} />}
        renderRow={({ row, name, fieldId }) => (
          <>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor={fieldId("description")} className="sr-only">Description</FieldLabel>
              <Input id={fieldId("description")} name={name("description")} defaultValue={row.description} placeholder="Description" />
            </Field>
            <Field>
              <FieldLabel htmlFor={fieldId("quantity")} className="sr-only">Quantity</FieldLabel>
              <Input id={fieldId("quantity")} name={name("quantity")} defaultValue={row.quantity} inputMode="numeric" placeholder="Qty" />
            </Field>
            <Field>
              <FieldLabel htmlFor={fieldId("price")} className="sr-only">Unit price</FieldLabel>
              <CurrencyInput id={fieldId("price")} name={name("price")} defaultValue={row.price} currency="EUR" placeholder="0.00" />
            </Field>
          </>
        )}
      />
      <RepeaterField<Invitee>
        name="invites"
        legend="Invite your team"
        max={5}
        defaultValue={[{ email: "jordan@northwind.example", role: "editor" }]}
        createRow={() => ({ email: "", role: "viewer" })}
        itemLabel={(_, i) => `Person ${i + 1}`}
        addLabel="Add person"
        addIcon={<UserPlus strokeWidth={1.75} />}
        isRowEmpty={(values) => !String(values.email?.[0] ?? "").trim()}
        renderRow={({ row, name, fieldId }) => (
          <>
            <Field>
              <FieldLabel htmlFor={fieldId("email")}>Email</FieldLabel>
              <Input id={fieldId("email")} name={name("email")} type="email" defaultValue={row.email} placeholder="name@company.com" />
            </Field>
            <Field>
              <FieldLabel htmlFor={fieldId("role")}>Role</FieldLabel>
              <Select name={name("role")} defaultValue={row.role}>
                <SelectTrigger id={fieldId("role")} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </>
        )}
      />
      <FormActions>
        <Button type="submit">Save draft</Button>
      </FormActions>
      {posted && (
        <pre className="max-h-64 overflow-auto rounded-xl bg-ink p-4 font-mono text-code text-ink-foreground" aria-label="Posted data">
          {posted}
        </pre>
      )}
    </Form>
  );
}

/* Leaderboard ------------------------------------------------------------------------------------ */

const sellers: Record<"week" | "month", LeaderboardEntry[]> = {
  week: [
    { id: "s1", name: "Lena Ortiz", subtitle: "Valencia store", avatar: photo("lena", 80, 80), score: 182, previousRank: 2 },
    { id: "s2", name: "Sam Okafor", subtitle: "Online", avatar: photo("sam", 80, 80), score: 176, previousRank: 1 },
    { id: "s3", name: "Mei Tan", subtitle: "Lisbon store", score: 176, previousRank: 5 },
    { id: "s4", name: "Ravi Iyer", subtitle: "Marketplace", score: 151, previousRank: null },
    { id: "s5", name: "Noor Haddad", subtitle: "Online", avatar: photo("noor", 80, 80), score: 140, previousRank: 4 },
    { id: "s6", name: "Jonas Berg", subtitle: "Oslo store", score: 122, previousRank: 6 },
    { id: "s48", name: "Alex Moreno", subtitle: "Bilbao store", score: 41, previousRank: 53 },
    ...Array.from({ length: 40 }, (_, i) => ({ id: `f${i}`, name: `Seller ${i + 7}`, score: 120 - i * 2, previousRank: i + 8 })),
  ],
  month: [
    { id: "s2", name: "Sam Okafor", subtitle: "Online", avatar: photo("sam", 80, 80), score: 702, previousRank: 1 },
    { id: "s1", name: "Lena Ortiz", subtitle: "Valencia store", avatar: photo("lena", 80, 80), score: 655, previousRank: 3 },
    { id: "s5", name: "Noor Haddad", subtitle: "Online", avatar: photo("noor", 80, 80), score: 610, previousRank: 2 },
    { id: "s48", name: "Alex Moreno", subtitle: "Bilbao store", score: 590, previousRank: 9 },
    { id: "s3", name: "Mei Tan", subtitle: "Lisbon store", score: 512, previousRank: 4 },
  ],
};

function LeaderboardDemo() {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [end] = useState(() => Date.now() + 2 * 86_400_000 + 4 * 3_600_000 + 13 * 60_000);
  return (
    <Leaderboard
      className="w-full max-w-xl"
      title="Top sellers"
      scoreLabel="orders"
      currentId="s48"
      limit={6}
      entries={sellers[period]}
      period={
        <SegmentedControl value={period} onValueChange={(v) => setPeriod(v as "week" | "month")} aria-label="Period" size="sm">
          <SegmentedControlItem value="week">This week</SegmentedControlItem>
          <SegmentedControlItem value="month">This month</SegmentedControlItem>
        </SegmentedControl>
      }
      countdown={
        <span className="inline-flex items-center gap-1.5">
          Ends in <Countdown variant="inline" precision="minute" to={end} label="Week ends in" />
        </span>
      }
    />
  );
}

function LeaderboardStatesDemo() {
  return (
    <div className="grid w-full max-w-xl gap-4">
      <Leaderboard title="Most helpful members" scoreLabel="answers" entries={[]} empty="Nobody has answered this week yet. The first accepted answer takes the top spot." />
      <Leaderboard title="Fastest deliveries" entries={[]} loading />
    </div>
  );
}

function LeaderboardWithStatesDemo() {
  return (
    <div className="grid w-full justify-items-center gap-10">
      <LeaderboardDemo />
      <LeaderboardStatesDemo />
    </div>
  );
}

/* CSV import ------------------------------------------------------------------------------------- */

const productFields: CsvImportField[] = [
  { id: "sku", label: "SKU", required: true, unique: true, example: "CH-OAK-01", aliases: ["reference", "ref", "code"] },
  { id: "name", label: "Product name", required: true, example: "Oak dining chair", aliases: ["title", "product"] },
  { id: "price", label: "Price", type: "number", required: true, example: "129.00" },
  { id: "stock", label: "Stock", type: "integer", example: "24", aliases: ["quantity", "qty", "inventory"] },
  { id: "status", label: "Status", type: "enum", options: ["Active", "Draft", "Archived"], example: "Active" },
  { id: "url", label: "Image URL", type: "url", example: "https://cdn.example.com/chair.jpg", aliases: ["image"] },
];

const sampleCsv = [
  "Reference;Title;Price;Qty;Status;Image;Internal notes",
  "CH-OAK-01;Oak dining chair;129.00;24;Active;https://cdn.example.com/chair.jpg;",
  "TB-WAL-02;Walnut side table;189.50;8;Active;https://cdn.example.com/table.jpg;",
  'LP-BRS-03;"Brass lamp, small";64;12;Draft;;"Shade ships ""separately"""',
  "RG-WOL-04;Wool rug 160×230;;3;Active;https://cdn.example.com/rug.jpg;",
  "CH-OAK-01;Oak dining chair (dup);129;5;Active;;",
  "SF-LIN-06;Linen sofa;1299;two;Sold out;cdn/sofa.jpg;",
  "SH-PIN-07;Pine shelf;79.90;40;Archived;https://cdn.example.com/shelf.jpg;",
  "CU-VEL-08;Velvet cushion;24.5;120;Active;https://cdn.example.com/cushion.jpg;",
].join("\n");

function CsvImportDemo() {
  const [run, setRun] = useState(0);
  const [sample, setSample] = useState(false);
  return (
    <div className="grid w-full max-w-3xl gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          startIcon={<Package strokeWidth={1.75} />}
          onClick={() => {
            setSample(true);
            setRun((n) => n + 1);
          }}
        >
          Try a sample file
        </Button>
        <span className="text-caption text-muted-foreground">8 products, 3 with problems, semicolon-separated.</span>
      </div>
      <CsvImport
        key={run}
        title="Import products"
        noun={["product", "products"]}
        fields={productFields}
        defaultCsv={sample ? sampleCsv : undefined}
        defaultFileName="catalogue-december.csv"
        templateFilename="products-template.csv"
        onImport={async (rows, { signal, onProgress }) => {
          for (let done = 0; done < rows.length; ) {
            await new Promise((r) => setTimeout(r, 450));
            if (signal.aborted) return;
            done = Math.min(rows.length, done + 2);
            onProgress(done);
          }
          return { message: <a className="underline underline-offset-4 decoration-primary decoration-2" href="#products">View the catalogue</a> };
        }}
      />
    </div>
  );
}

/* Blocks ----------------------------------------------------------------------------------------- */

type FeedEvent = {
  id: number;
  type: "order" | "comment" | "review" | "member" | "like";
  actor: string;
  avatar?: string;
  verb: string;
  object: string;
  href: string;
  detail?: string;
  at: number;
};

const feedIcons: Record<FeedEvent["type"], ComponentType<{ strokeWidth?: number }>> = {
  order: Package,
  comment: MessageSquare,
  review: Star,
  member: Users,
  like: Heart,
};

function ActivityFeedBlock() {
  const [now] = useState(() => Date.now());
  const [showAll, setShowAll] = useState(false);
  const [openFolds, setOpenFolds] = useState<Set<string>>(new Set());
  const events = useMemo<FeedEvent[]>(() => {
    const m = 60_000;
    const h = 60 * m;
    const d = 24 * h;
    return [
      { id: 1, type: "order", actor: "Priya Nair", avatar: photo("priya", 80, 80), verb: "placed", object: "Order #1042", href: "#order-1042", detail: "3 items · €212.40", at: now - 6 * m },
      { id: 2, type: "like", actor: "Tomás Ruiz", verb: "liked", object: "Spring lookbook", href: "#post-88", at: now - 18 * m },
      { id: 3, type: "like", actor: "Ada Chen", verb: "liked", object: "Spring lookbook", href: "#post-88", at: now - 25 * m },
      { id: 4, type: "like", actor: "Kofi Mensah", verb: "liked", object: "Spring lookbook", href: "#post-88", at: now - 31 * m },
      { id: 5, type: "like", actor: "Sara Lind", verb: "liked", object: "Spring lookbook", href: "#post-88", at: now - 40 * m },
      { id: 6, type: "comment", actor: "Jordan Lee", avatar: photo("jordan", 80, 80), verb: "commented on", object: "Ticket #318", href: "#ticket-318", detail: "“Refund sent, closing this one.”", at: now - 2 * h },
      { id: 7, type: "member", actor: "Northwind Ltd", verb: "joined", object: "Business plan", href: "#account-northwind", at: now - d - 3 * h },
      { id: 8, type: "review", actor: "Lena Ortiz", avatar: photo("lena", 80, 80), verb: "reviewed", object: "Linen sofa", href: "#product-sofa", detail: "5 stars · “Even better in person.”", at: now - d - 5 * h },
      { id: 9, type: "order", actor: "Sam Okafor", verb: "placed", object: "Order #1039", href: "#order-1039", detail: "1 item · €64.00", at: now - 3 * d },
      { id: 10, type: "comment", actor: "Mei Tan", verb: "commented on", object: "Release 4.2 notes", href: "#post-91", at: now - 4 * d },
    ];
  }, [now]);
  const visible = showAll ? events : events.slice(0, 8);
  const groups = groupByDay(visible, (e) => e.at, { now });

  const renderEvent = (e: FeedEvent) => {
    const Icon = feedIcons[e.type];
    return (
      <TimelineItem key={e.id} tone={e.type === "order" ? "human" : "event"}>
        <TimelineMarker>{e.avatar ? <img src={e.avatar} alt="" /> : <Icon strokeWidth={2} />}</TimelineMarker>
        <TimelineContent>
          <TimelineTitle>
            <TimelineActor>{e.actor}</TimelineActor> {e.verb} <TimelineObject href={e.href}>{e.object}</TimelineObject>
          </TimelineTitle>
          {e.detail && <TimelineDescription>{e.detail}</TimelineDescription>}
          <TimelineTime asChild>
            <RelativeTime date={e.at} />
          </TimelineTime>
        </TimelineContent>
      </TimelineItem>
    );
  };

  return (
    <section aria-labelledby="feed-title" className="grid w-full max-w-lg gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="feed-title" className="font-display text-heading-4">Activity</h2>
        <Badge variant="outline">{events.length} events</Badge>
      </div>
      <Timeline timePosition="inline" aria-labelledby="feed-title">
        {groups.map((group) => (
          <TimelineGroup key={group.key} label={group.label}>
            {foldByType(group.items, (e) => e.type, { like: 1 }).map((entry) => {
              if (!isFoldedRun(entry)) return renderEvent(entry);
              const key = `${group.key}-${entry.items[0]!.id}`;
              if (openFolds.has(key)) return entry.items.map(renderEvent);
              const first = entry.items[0]!;
              return (
                <TimelineItem key={key}>
                  <TimelineMarker><Heart strokeWidth={2} /></TimelineMarker>
                  <TimelineContent>
                    <TimelineTitle>
                      {entry.items.length} more people liked <TimelineObject href={first.href}>{first.object}</TimelineObject>
                    </TimelineTitle>
                    <TimelineShowMore className="-ms-3 justify-self-start" onClick={() => setOpenFolds((s) => new Set(s).add(key))}>
                      Show who
                    </TimelineShowMore>
                  </TimelineContent>
                </TimelineItem>
              );
            })}
          </TimelineGroup>
        ))}
      </Timeline>
      {!showAll && <TimelineShowMore count={events.length - visible.length} onClick={() => setShowAll(true)} />}
    </section>
  );
}

const steps = ["Company", "Billing", "Confirm"] as const;

function MultiStepErrorsBlock() {
  const [step, setStep] = useState(3);
  const [values, setValues] = useState({ company: "", vat: "ES-B1234", email: "billing@", country: "es" });
  const [errors, setErrors] = useState<FormErrorSummaryItem[]>([]);
  const errorFor = (target: string) => errors.find((e) => e.target === target)?.message;
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: event.target.value }));

  const validate = (): FormErrorSummaryItem[] => {
    const list: FormErrorSummaryItem[] = [];
    if (!values.company.trim()) list.push({ target: "company", message: "Enter the company name.", step: 1 });
    if (!/^[A-Z]{2}-?[A-Z0-9]{8,12}$/.test(values.vat)) list.push({ target: "vat", message: "Enter the VAT number with its country code, like ES-B12345678.", step: 1 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) list.push({ target: "email", message: "Enter a billing email like name@company.com.", step: 2 });
    return list;
  };

  return (
    <Form
      className="w-full max-w-lg rounded-2xl border border-border bg-card p-4 sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (step < 3) return setStep(step + 1);
        setErrors(validate());
      }}
    >
      <Stepper value={step} onValueChange={setStep} aria-label="Sign-up steps" className="max-sm:[&_[data-slot=stepper-text]]:sr-only">
        {steps.map((title, i) => (
          <StepperItem key={title} step={i + 1} status={errors.some((e) => e.step === i + 1) ? "error" : undefined}>
            <StepperTrigger>
              <StepperIndicator />
              <StepperText>
                <StepperTitle>{title}</StepperTitle>
              </StepperText>
            </StepperTrigger>
            <StepperSeparator />
          </StepperItem>
        ))}
      </Stepper>
      <FormErrorSummary autoFocus errors={errors} onNavigate={(e) => setStep(Number(e.step))} />
      {step === 1 && (
        <>
          <Field invalid={!!errorFor("company")}>
            <FieldLabel>Company name</FieldLabel>
            <Input name="company" value={values.company} onChange={set("company")} autoComplete="organization" />
            <FieldError>{errorFor("company")}</FieldError>
          </Field>
          <Field invalid={!!errorFor("vat")}>
            <FieldLabel>VAT number</FieldLabel>
            <Input name="vat" value={values.vat} onChange={set("vat")} />
            <FieldError>{errorFor("vat")}</FieldError>
          </Field>
        </>
      )}
      {step === 2 && (
        <Field invalid={!!errorFor("email")}>
          <FieldLabel>Billing email</FieldLabel>
          <Input name="email" type="email" value={values.email} onChange={set("email")} autoComplete="email" />
          <FieldError>{errorFor("email")}</FieldError>
        </Field>
      )}
      {step === 3 && (
        <p className="text-body-sm text-pretty text-muted-foreground">
          Check the details and create the account. Problems in earlier steps are listed above, each a link to its field.
        </p>
      )}
      <FormActions>
        {step > 1 && (
          <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
        <Button type="submit">{step < 3 ? "Continue" : "Create account"}</Button>
      </FormActions>
    </Form>
  );
}

export const blocks: Record<string, { Demo: ComponentType; title: string }> = {
  "block-activity-feed": { Demo: ActivityFeedBlock, title: "Activity feed" },
  "block-multi-step-errors": { Demo: MultiStepErrorsBlock, title: "Multi-step form with an error summary" },
};

/** slug → demo for the forms-admin area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "repeater-field": { Demo: RepeaterFieldDemo },
  leaderboard: { Demo: LeaderboardWithStatesDemo },
  "csv-import": { Demo: CsvImportDemo },
  ...Object.fromEntries(Object.entries(blocks).map(([k, v]) => [k, { Demo: v.Demo }])),
};
