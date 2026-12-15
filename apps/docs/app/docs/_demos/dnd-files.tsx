"use client";

import {
  AvatarUpload,
  Badge,
  Button,
  DragHandle,
  Dropzone,
  Field,
  FieldDescription,
  FieldLabel,
  FileDropOverlay,
  FileInput,
  FileList,
  FileListItem,
  Input,
  type FileListStatus,
} from "@kairos-ds/ui";
import {
  ImageUpload,
  Kanban,
  KanbanCardDescription,
  KanbanCardFooter,
  KanbanCardTitle,
  ReorderItem,
  ReorderItemActions,
  ReorderItemContent,
  ReorderItemDescription,
  ReorderItemMoveButtons,
  ReorderItemTitle,
  ReorderList,
  SortableGrid,
  SortableGridHandle,
  SortableGridItem,
  SortableHandle,
  SortableItem,
  SortableList,
  SortableTree,
  TransferList,
  type ImageUploadItem,
  type KanbanColumnData,
  type SortableTreeNode,
  type TransferItem,
} from "@kairos-ds/ui/dnd";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { CloudUpload, FileText, GripHorizontal, Home, ImagePlus, Paperclip, ShoppingBag, Sparkles } from "lucide-react";
import { photo } from "./media";


// ── Ordering ─────────────────────────────────────────────────────────────

function DragHandleDemo() {
  return (
    <div className="flex items-center gap-4">
      <DragHandle size="sm" label="Reorder small" />
      <DragHandle label="Reorder row" />
      <DragHandle size="lg" label="Reorder card" />
      <DragHandle orientation="horizontal" label="Move column" />
      <DragHandle label="Move card (custom icon)">
        <GripHorizontal strokeWidth={1.75} />
      </DragHandle>
    </div>
  );
}

function SortableDemo() {
  const [tabs, setTabs] = useState(["Overview", "Runs", "Costs", "Settings"]);
  const [saved, setSaved] = useState(tabs);
  return (
    <div className="grid w-full min-w-0 gap-3">
      <div className="-mx-1 overflow-x-auto px-1 py-1">
      <SortableList
        aria-label="Tab order"
        items={tabs}
        strategy="horizontal"
        onReorder={(next, detail) => {
          setTabs(next);
          if (detail.phase === "drop" || detail.phase === "cancel") setSaved(next);
        }}
        className="gap-2"
      >
        {tabs.map((tab) => (
          <SortableItem key={tab} id={tab} label={tab} className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-border bg-card ps-1 pe-4 text-label shadow-xs">
            <SortableHandle size="sm" orientation="horizontal" />
            {tab}
          </SortableItem>
        ))}
      </SortableList>
      </div>
      <p className="text-caption text-muted-foreground">Saved order: {saved.join(" → ")}</p>
    </div>
  );
}

const planSteps = [
  { id: "read", title: "Read the billing module", detail: "src/billing/*.ts · 14 files" },
  { id: "tests", title: "Run the current test suite", detail: "Baseline before changes" },
  { id: "migrate", title: "Write the invoice migration", detail: "Adds tax_region to invoices" },
  { id: "backfill", title: "Backfill tax regions", detail: "≈ 48,000 rows, batched" },
  { id: "pr", title: "Open a pull request", detail: "Draft, assigned to you" },
];

function SortableListDemo() {
  const [steps, setSteps] = useState(planSteps);
  const changed = steps.some((s, i) => s.id !== planSteps[i]!.id);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-body-sm text-foreground">The agent proposes this plan. Reorder it before it starts.</p>
        {changed && (
          <Button size="sm" variant="ghost" onClick={() => setSteps(planSteps)}>
            Reset
          </Button>
        )}
      </div>
      <ReorderList aria-label="Proposed plan" items={steps} onReorder={setSteps} numbered>
        {steps.map((step) => (
          <ReorderItem key={step.id} id={step.id} label={step.title}>
            <ReorderItemContent>
              <ReorderItemTitle>{step.title}</ReorderItemTitle>
              <ReorderItemDescription>{step.detail}</ReorderItemDescription>
            </ReorderItemContent>
            <ReorderItemActions>
              <ReorderItemMoveButtons />
            </ReorderItemActions>
          </ReorderItem>
        ))}
      </ReorderList>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline">Edit steps</Button>
        <Button size="sm">Run plan</Button>
      </div>
    </div>
  );
}

function SortableGridDemo() {
  const [tiles, setTiles] = useState(
    ["desk", "lamp", "chair", "shelf", "rug", "vase"].map((seed) => ({ id: seed, alt: `${seed[0]!.toUpperCase()}${seed.slice(1)} in the showroom` })),
  );
  return (
    <SortableGrid aria-label="Lookbook" items={tiles} onReorder={setTiles} minItemWidth="7rem" className="w-full max-w-xl">
      {tiles.map((tile, i) => (
        <SortableGridItem key={tile.id} id={tile.id} label={tile.alt} ratio={4 / 5}>
          <SortableGridHandle label={`Reorder ${tile.alt}, position ${i + 1}`}>
            <img src={photo(tile.id, 400, 500)} alt="" className="pointer-events-none size-full object-cover" />
          </SortableGridHandle>
        </SortableGridItem>
      ))}
    </SortableGrid>
  );
}

type Ticket = { id: string; title: string; customer: string; priority: "low" | "normal" | "urgent"; age: string };

const ticketBoard: KanbanColumnData<Ticket>[] = [
  {
    id: "new",
    title: "New",
    items: [
      { id: "T-1042", title: "Refund not received after 10 days", customer: "Lena Ortiz", priority: "urgent", age: "2h" },
      { id: "T-1043", title: "Can't change billing email", customer: "Kofi Mensah", priority: "normal", age: "3h" },
      { id: "T-1046", title: "Export to CSV drops accents", customer: "Aiko Sato", priority: "low", age: "5h" },
    ],
  },
  {
    id: "progress",
    title: "In progress",
    limit: 3,
    items: [
      { id: "T-1038", title: "Login loop on Safari 18", customer: "Marta Ruiz", priority: "urgent", age: "1d" },
      { id: "T-1040", title: "Invoice shows the wrong VAT", customer: "Jonas Berg", priority: "normal", age: "1d" },
    ],
  },
  { id: "waiting", title: "Waiting on customer", items: [{ id: "T-1031", title: "Duplicate charge on May 3", customer: "Priya Nair", priority: "normal", age: "2d" }] },
  { id: "resolved", title: "Resolved", items: [] },
];

function KanbanDemo() {
  const [columns, setColumns] = useState(ticketBoard);
  const [next, setNext] = useState(1047);
  return (
    <Kanban
      aria-label="Support tickets"
      columns={columns}
      onChange={setColumns}
      className="w-full"
      onAddCard={(columnId) => {
        const id = `T-${next}`;
        setNext((n) => n + 1);
        setColumns((cols) =>
          cols.map((c) => (c.id === columnId ? { ...c, items: [...c.items, { id, title: "New ticket", customer: "Unassigned", priority: "normal", age: "now" }] } : c)),
        );
      }}
      emptyText="Nothing resolved yet. Drop a ticket here when it is done."
      renderCard={(t) => (
        <>
          <KanbanCardTitle>{t.title}</KanbanCardTitle>
          <KanbanCardDescription>{t.customer}</KanbanCardDescription>
          <KanbanCardFooter>
            <span className="font-mono text-code">{t.id}</span>
            <span>· {t.age}</span>
            {t.priority === "urgent" && <Badge variant="danger">Urgent</Badge>}
          </KanbanCardFooter>
        </>
      )}
    />
  );
}

const exportColumns: TransferItem[] = [
  { id: "name", label: "Name" },
  { id: "email", label: "Email" },
  { id: "plan", label: "Plan", description: "Free, Pro or Team" },
  { id: "mrr", label: "Monthly revenue" },
  { id: "seats", label: "Seats" },
  { id: "country", label: "Country" },
  { id: "created", label: "Signed up" },
  { id: "last", label: "Last active" },
  { id: "ssn", label: "Tax ID", description: "Restricted", disabled: true },
];

function TransferListDemo() {
  const [source, setSource] = useState(exportColumns.slice(2));
  const [target, setTarget] = useState(exportColumns.slice(0, 2));
  return (
    <TransferList
      className="w-full max-w-3xl"
      source={source}
      target={target}
      onChange={(s, t) => {
        setSource(s);
        setTarget(t);
      }}
      sourceTitle="Available columns"
      targetTitle="In the export"
    />
  );
}

const siteMenu: SortableTreeNode[] = [
  { id: "home", label: "Home" },
  {
    id: "shop",
    label: "Shop",
    children: [
      { id: "new", label: "New arrivals" },
      { id: "kitchen", label: "Kitchen", children: [{ id: "mugs", label: "Mugs" }, { id: "knives", label: "Knives" }] },
      { id: "sale", label: "Sale" },
    ],
  },
  { id: "journal", label: "Journal" },
  { id: "about", label: "About", children: [{ id: "stores", label: "Stores" }, { id: "contact", label: "Contact" }] },
];

function SortableTreeDemo() {
  const [menu, setMenu] = useState(siteMenu);
  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-2">
      <SortableTree
        aria-label="Main navigation"
        items={menu}
        onChange={setMenu}
        maxDepth={2}
        defaultCollapsed={["about"]}
        renderItem={(node, { depth }) => (
          <>
            {node.id === "home" ? <Home strokeWidth={1.75} aria-hidden="true" className="text-muted-foreground" /> : node.id === "shop" ? <ShoppingBag strokeWidth={1.75} aria-hidden="true" className="text-muted-foreground" /> : depth === 0 ? <FileText strokeWidth={1.75} aria-hidden="true" className="text-muted-foreground" /> : null}
            <span className="truncate">{node.label}</span>
          </>
        )}
      />
    </div>
  );
}

// ── Files ────────────────────────────────────────────────────────────────

type Upload = { id: string; file: File; status: FileListStatus; loaded: number };

/** Fakes an upload at a steady rate, so the list shows real bytes moving. */
function useFakeUploads() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  useEffect(() => {
    if (!uploads.some((u) => u.status === "uploading")) return;
    const t = setInterval(() => {
      setUploads((all) =>
        all.map((u) => {
          if (u.status !== "uploading") return u;
          const loaded = Math.min(u.file.size, u.loaded + Math.max(40_000, u.file.size / 12));
          return { ...u, loaded, status: loaded >= u.file.size ? "done" : "uploading" };
        }),
      );
    }, 250);
    return () => clearInterval(t);
  }, [uploads]);
  const add = (files: File[]) =>
    setUploads((all) => [...all, ...files.map((file) => ({ id: `${file.name}-${file.size}-${Math.random()}`, file, status: "uploading" as const, loaded: 0 }))]);
  const remove = (id: string) => setUploads((all) => all.filter((u) => u.id !== id));
  return { uploads, add, remove };
}

function DropzoneDemo() {
  const { uploads, add, remove } = useFakeUploads();
  return (
    <div className="grid w-full max-w-xl gap-3">
      <Field>
        <FieldLabel>Supporting documents</FieldLabel>
        <FieldDescription>Contracts and statements for the audit. Drop a whole folder if you have one.</FieldDescription>
        <Dropzone accept=".pdf,.docx,.xlsx,.csv,image/*" maxSize={25_000_000} maxFiles={10} count={uploads.length} onFilesAccepted={add} icon={<CloudUpload strokeWidth={1.75} />} />
      </Field>
      {uploads.length > 0 && (
        <FileList aria-label="Uploads">
          {uploads.map((u) => (
            <FileListItem key={u.id} name={u.file.name} type={u.file.type} size={u.file.size} loaded={u.loaded} status={u.status} onRemove={() => remove(u.id)} />
          ))}
        </FileList>
      )}
    </div>
  );
}

function FileInputDemo() {
  return (
    <form className="grid w-full max-w-md gap-4" onSubmit={(e) => e.preventDefault()}>
      <Field>
        <FieldLabel>Résumé</FieldLabel>
        <FileInput accept=".pdf,.docx" maxSize={5_000_000} name="resume" buttonIcon={<Paperclip strokeWidth={1.75} />} />
        <FieldDescription>PDF or Word, up to 5 MB. You can also drag the file onto the field.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Portfolio samples</FieldLabel>
        <FileInput multiple maxFiles={3} accept="image/*,.pdf" name="samples" buttonIcon={<ImagePlus strokeWidth={1.75} />} />
      </Field>
    </form>
  );
}

function FileListDemo() {
  return (
    <FileList aria-label="Attachments" className="w-full max-w-md">
      <FileListItem name="q3-board-report-final.pdf" size={4_812_000} status="done" href="#" meta="12 pages" onRemove={() => {}} />
      <FileListItem name="pricing-model.xlsx" size={940_000} status="uploading" loaded={610_000} onRemove={() => {}} />
      <FileListItem name="launch-teaser.mp4" size={88_400_000} status="processing" meta="Transcoding" />
      <FileListItem name="brand-assets.zip" size={212_000_000} status="error" error="Over the 100 MB limit" onRetry={() => {}} onRemove={() => {}} />
      <FileListItem name="checkout.tsx" size={18_200} status="done" icon={<Sparkles strokeWidth={1.75} />} meta="Custom icon" />
      <FileListItem name="interview-03.m4a" size={23_100_000} status="queued" onRemove={() => {}} />
    </FileList>
  );
}

function ImageUploadDemo() {
  const [images, setImages] = useState<ImageUploadItem[]>([
    { id: "front", src: photo("mug-front"), alt: "Stoneware mug, front, matte glaze", status: "done" },
    { id: "side", src: photo("mug-side"), alt: "", status: "done" },
    { id: "detail", src: photo("mug-handle"), alt: "Close-up of the handle", status: "done" },
  ]);
  return (
    <div className="grid w-full max-w-2xl gap-4">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="font-display text-heading-4 text-foreground">Photos</p>
          <p className="text-caption text-muted-foreground">Stoneware mug · SKU MUG-014</p>
        </div>
        <Button size="sm" variant="outline">Preview listing</Button>
      </div>
      <ImageUpload value={images} onChange={setImages} maxFiles={8} maxSize={10_000_000} ratio={1} />
    </div>
  );
}

function AvatarUploadDemo() {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-md gap-5 rounded-2xl border border-border bg-card p-5">
      <div>
        <p className="font-display text-heading-4 text-foreground">Profile</p>
        <p className="text-caption text-muted-foreground">How teammates see you in reviews and mentions.</p>
      </div>
      <AvatarUpload fallback={<span className="text-label font-medium">MG</span>} onChange={(blob) => setSaved(blob ? `${Math.round(blob.size / 1000)} kB, ${blob.type}` : "removed")} />
      <Field>
        <FieldLabel>Display name</FieldLabel>
        <Input defaultValue="Miquel G." />
      </Field>
      {saved && <p className="text-caption text-muted-foreground">Last saved picture: {saved}</p>}
    </div>
  );
}

function FileDropOverlayDemo() {
  const region = useRef<HTMLDivElement>(null);
  const [attached, setAttached] = useState<File[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  return (
    <div ref={region} className="relative grid w-full max-w-xl gap-3 rounded-2xl border border-border bg-card p-4">
      <FileDropOverlay target={region} accept="image/*,.pdf,.txt,.csv" maxFiles={4} count={attached.length} onFilesAccepted={(f) => setAttached((a) => [...a, ...f])} icon={<CloudUpload strokeWidth={1.75} />} />
      <div className="grid gap-2 text-body-sm">
        <p className="max-w-[85%] justify-self-start rounded-2xl rounded-bl-md bg-raised px-3.5 py-2">Can you check why the March invoice total doesn't match?</p>
        <p className="max-w-[85%] justify-self-end rounded-2xl rounded-br-md bg-secondary px-3.5 py-2 text-secondary-foreground">Sure. Drop the invoice and your bank statement here and I'll compare them.</p>
      </div>
      {attached.length > 0 && (
        <FileList aria-label="Attached">
          {attached.map((f, i) => (
            <FileListItem key={`${f.name}-${i}`} name={f.name} type={f.type} size={f.size} onRemove={() => setAttached((a) => a.filter((_, j) => j !== i))} />
          ))}
        </FileList>
      )}
      <div className="flex items-center gap-2">
        <input ref={picker} type="file" multiple hidden onChange={(e) => setAttached((a) => [...a, ...Array.from(e.target.files ?? [])])} />
        <Button size="icon" variant="outline" aria-label="Attach files" onClick={() => picker.current?.click()}>
          <Paperclip strokeWidth={1.75} />
        </Button>
        <Input aria-label="Message" placeholder="Message, or drag files anywhere on this panel" />
        <Button size="sm">Send</Button>
      </div>
    </div>
  );
}

/** slug → demo for the dnd-files area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "drag-handle": { Demo: DragHandleDemo },
  sortable: { Demo: SortableDemo },
  "sortable-list": { Demo: SortableListDemo },
  "sortable-grid": { Demo: SortableGridDemo },
  kanban: { Demo: KanbanDemo },
  "transfer-list": { Demo: TransferListDemo },
  "sortable-tree": { Demo: SortableTreeDemo },
  dropzone: { Demo: DropzoneDemo },
  "file-input": { Demo: FileInputDemo },
  "file-list": { Demo: FileListDemo },
  "image-upload": { Demo: ImageUploadDemo },
  "avatar-upload": { Demo: AvatarUploadDemo },
  "file-drop-overlay": { Demo: FileDropOverlayDemo },
};
