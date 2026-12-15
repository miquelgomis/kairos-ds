import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { ReorderItem, ReorderItemContent, ReorderItemMoveButtons, ReorderItemTitle, ReorderList } from "../src/dnd.ts";
import { axeViolations } from "./axe.ts";

function announced() {
  return document.querySelector("[data-kairos-announcer]")?.textContent ?? "";
}

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 80));
  });
}

function Steps({ onReorder }: { onReorder?: (ids: string[], phase: string) => void }) {
  const [items, setItems] = React.useState(["read", "plan", "write", "test"]);
  const names: Record<string, string> = { read: "Read the auth module", plan: "Plan the migration", write: "Write the migration", test: "Run the tests" };
  return (
    <ReorderList
      aria-label="Plan"
      numbered
      items={items}
      onReorder={(next, detail) => {
        setItems(next);
        onReorder?.(next, detail.phase);
      }}
    >
      {items.map((id) => (
        <ReorderItem key={id} id={id} label={names[id]}>
          <ReorderItemContent><ReorderItemTitle>{names[id]}</ReorderItemTitle></ReorderItemContent>
          <ReorderItemMoveButtons />
        </ReorderItem>
      ))}
    </ReorderList>
  );
}

const order = () => screen.getAllByRole("listitem").map((li) => li.textContent?.replace(/^\d+/, ""));

describe("Sortable lists", () => {
  it("reorders with the keyboard: lift, move, drop", async () => {
    const onReorder = vi.fn();
    render(<Steps onReorder={onReorder} />);
    const handle = screen.getByRole("button", { name: "Reorder Plan the migration" });
    handle.focus();
    await userEvent.keyboard(" ");
    expect(handle).toHaveAttribute("aria-pressed", "true");
    await flush();
    expect(announced()).toMatch(/Picked up Plan the migration, position 2 of 4/);
    await userEvent.keyboard("{ArrowDown}");
    await flush();
    expect(announced()).toBe("Plan the migration, position 3 of 4.");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Reorder Plan the migration" }));
    await userEvent.keyboard(" ");
    await flush();
    expect(announced()).toBe("Plan the migration dropped at position 3 of 4.");
    expect(onReorder).toHaveBeenLastCalledWith(["read", "write", "plan", "test"], "drop");
  });

  it("restores the order on Escape", async () => {
    const onReorder = vi.fn();
    render(<Steps onReorder={onReorder} />);
    screen.getByRole("button", { name: "Reorder Read the auth module" }).focus();
    await userEvent.keyboard(" {ArrowDown}{ArrowDown}");
    expect(onReorder).toHaveBeenLastCalledWith(["plan", "write", "read", "test"], "move");
    await userEvent.keyboard("{Escape}");
    expect(onReorder).toHaveBeenLastCalledWith(["read", "plan", "write", "test"], "cancel");
    await flush();
    expect(announced()).toMatch(/back at position 1 of 4/);
  });

  it("moves with buttons and is axe-clean", async () => {
    const { container } = render(<Steps />);
    await userEvent.click(screen.getByRole("button", { name: "Move Run the tests up" }));
    expect(screen.getAllByRole("listitem")[2]).toHaveTextContent("Run the tests");
    expect(await axeViolations(container)).toEqual([]);
  });
});

// ── Cross-list moves ──

import { Dropzone, FileInput, FileList, FileListItem, checkFiles, getFileCategory } from "../src/areas/dnd-files.ts";
import { Field, FieldError, FieldLabel } from "../src/index.ts";
import { ImageUpload, Kanban, KanbanCardTitle, SortableTree, TransferList, type ImageUploadItem, type KanbanColumnData, type SortableTreeNode } from "../src/dnd.ts";

type Ticket = { id: string; title: string };
function Board({ onChange }: { onChange: (cols: KanbanColumnData<Ticket>[]) => void }) {
  const [cols, setCols] = React.useState<KanbanColumnData<Ticket>[]>([
    { id: "new", title: "New", items: [{ id: "t1", title: "Refund not received" }, { id: "t2", title: "Login loop" }] },
    { id: "doing", title: "In progress", limit: 1, items: [{ id: "t3", title: "Invoice address" }] },
    { id: "done", title: "Resolved", items: [] },
  ]);
  return (
    <Kanban
      aria-label="Tickets"
      columns={cols}
      onChange={(next) => {
        setCols(next);
        onChange(next);
      }}
      onAddCard={() => {}}
      renderCard={(t) => <KanbanCardTitle>{t.title}</KanbanCardTitle>}
    />
  );
}

describe("Kanban", () => {
  it("moves a card to another column with the keyboard and warns past the limit", async () => {
    const onChange = vi.fn();
    const { container } = render(<Board onChange={onChange} />);
    expect(screen.getByText("No cards")).toBeInTheDocument();
    screen.getByRole("button", { name: "Move Refund not received" }).focus();
    await userEvent.keyboard(" {ArrowRight}");
    await flush();
    expect(announced()).toMatch(/moved to In progress, position 1 of 2\. In progress is over its limit: 2 of 1/);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Move Refund not received" }));
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard(" ");
    const cols = onChange.mock.lastCall![0] as KanbanColumnData<Ticket>[];
    expect(cols[0]!.items.map((i) => i.id)).toEqual(["t2"]);
    expect(cols[1]!.items.map((i) => i.id)).toEqual(["t1", "t3"]);
    const doing = screen.getByRole("region", { name: "Tickets" }).querySelectorAll("[data-slot=kanban-column-count]")[1]!;
    expect(doing).toHaveAttribute("data-over-limit");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("cancels a move with Escape and reorders columns", async () => {
    const onChange = vi.fn();
    render(<Board onChange={onChange} />);
    screen.getByRole("button", { name: "Move Login loop" }).focus();
    await userEvent.keyboard(" {ArrowRight}{ArrowRight}{Escape}");
    expect(onChange).not.toHaveBeenCalled();
    expect(within(screen.getAllByRole("region")[0]!).getAllByRole("heading").map((h) => h.textContent)).toEqual(["New", "In progress", "Resolved"]);
    screen.getByRole("button", { name: "Move column Resolved" }).focus();
    await userEvent.keyboard(" {Home} ");
    expect((onChange.mock.lastCall![0] as KanbanColumnData<Ticket>[]).map((c) => c.id)).toEqual(["done", "new", "doing"]);
  });
});

describe("TransferList", () => {
  function Picker() {
    const all = ["Name", "Email", "Plan", "Created"].map((label) => ({ id: label.toLowerCase(), label }));
    const [source, setSource] = React.useState(all);
    const [target, setTarget] = React.useState<typeof all>([]);
    return <TransferList source={source} target={target} onChange={(s, t) => (setSource(s), setTarget(t))} sourceTitle="Columns" targetTitle="Export" />;
  }

  it("selects, moves with Enter and the buttons, and searches", async () => {
    const { container } = render(<Picker />);
    const [sourceList, targetList] = screen.getAllByRole("listbox");
    const email = within(sourceList!).getByRole("option", { name: "Email" });
    await userEvent.click(email);
    expect(email).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("button", { name: "Move 1 selected to Export" }));
    expect(within(targetList!).getByRole("option", { name: "Email" })).toBeInTheDocument();
    await flush();
    expect(announced()).toMatch(/Email moved to Export/);
    within(sourceList!).getByRole("option", { name: "Name" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(within(targetList!).getAllByRole("option").map((o) => o.textContent)).toEqual(["Email", "Name"]);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search Columns" }), "pla");
    expect(within(sourceList!).getAllByRole("option").map((o) => o.textContent)).toEqual(["Plan"]);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("SortableTree", () => {
  const menu: SortableTreeNode[] = [
    { id: "home", label: "Home" },
    { id: "products", label: "Products", children: [{ id: "pricing", label: "Pricing" }] },
    { id: "blog", label: "Blog" },
  ];
  it("nests and un-nests with Right and Left", async () => {
    const onChange = vi.fn();
    const { container } = render(<SortableTree aria-label="Menu" items={menu} onChange={onChange} />);
    screen.getByRole("button", { name: "Move Blog" }).focus();
    await userEvent.keyboard(" {ArrowRight}");
    await flush();
    expect(announced()).toBe("Blog, under Products, level 2, position 2 of 2.");
    await userEvent.keyboard(" ");
    const next = onChange.mock.lastCall![0] as SortableTreeNode[];
    expect(next.map((n) => n.id)).toEqual(["home", "products"]);
    expect(next[1]!.children!.map((n) => n.id)).toEqual(["pricing", "blog"]);
    expect(onChange.mock.lastCall![1]).toMatchObject({ id: "blog", parentId: "products", depth: 1 });
    expect(await axeViolations(container)).toEqual([]);
  });

  it("steps out after the parent's last child when siblings follow", async () => {
    const onChange = vi.fn();
    const tree: SortableTreeNode[] = [{ id: "docs", label: "Docs", children: [{ id: "a", label: "Install" }, { id: "b", label: "Usage" }] }];
    render(<SortableTree items={tree} onChange={onChange} />);
    screen.getByRole("button", { name: "Move Install" }).focus();
    await userEvent.keyboard(" {ArrowLeft} ");
    const next = onChange.mock.lastCall![0] as SortableTreeNode[];
    expect(next.map((n) => n.id)).toEqual(["docs", "a"]);
    expect(next[0]!.children!.map((n) => n.id)).toEqual(["b"]);
  });
});

// ── Files ──

const file = (name: string, type: string, size = 1000) => new File([new Uint8Array(size)], name, { type });

function dataTransfer(files: File[]) {
  return {
    files,
    types: ["Files"],
    items: files.map((f) => ({ kind: "file", type: f.type, getAsFile: () => f })),
    dropEffect: "none",
  };
}

describe("Dropzone", () => {
  it("shows which dragged files will be refused, then lists names and reasons after the drop", async () => {
    const accepted = vi.fn();
    const rejected = vi.fn();
    const { container } = render(
      <Dropzone accept=".pdf,image/*" maxSize={5000} maxFiles={1} onFilesAccepted={accepted} onFilesRejected={rejected} />,
    );
    const zone = container.querySelector("[data-slot=dropzone]")!;
    const files = [file("brief.pdf", "application/pdf"), file("clip.mp4", "video/mp4"), file("huge.png", "image/png", 9000), file("c.png", "image/png")];
    const { fireEvent } = await import("@testing-library/react");
    fireEvent.dragEnter(zone, { dataTransfer: dataTransfer(files) });
    expect(zone).toHaveAttribute("data-state", "partial");
    const preview = container.querySelector("[data-slot=dropzone-preview]")!;
    expect(preview).toHaveTextContent("MP4 video· not PDF and images");
    expect(preview).toHaveTextContent("over the 1-file limit");
    fireEvent.drop(zone, { dataTransfer: dataTransfer(files) });
    await flush();
    expect(accepted).toHaveBeenCalledWith([files[0]]);
    const reasons = (rejected.mock.lastCall![0] as { reason: string; file: File }[]).map((r) => `${r.file.name}:${r.reason}`);
    expect(reasons).toEqual(["clip.mp4:type", "huge.png:size", "c.png:count"]);
    expect(screen.getByText(/huge\.png is 9 kB\. The limit is 5 kB\./)).toBeInTheDocument();
    expect(announced()).toMatch(/1 file dropped\. 3 not added/);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("takes pasted files", async () => {
    const accepted = vi.fn();
    render(<Dropzone accept="image/*" onFilesAccepted={accepted} />);
    const area = screen.getByRole("button", { name: /Drop files here or browse/ });
    const { fireEvent } = await import("@testing-library/react");
    const shot = file("screenshot.png", "image/png");
    fireEvent.paste(area, { clipboardData: { files: [shot] } });
    expect(accepted).toHaveBeenCalledWith([shot]);
    await flush();
    expect(announced()).toBe("1 file pasted.");
  });

  it("checks files with readable reasons", () => {
    const { accepted, rejected } = checkFiles([file("a.csv", "text/csv"), file("empty.csv", "text/csv", 0)], { accept: ".csv" });
    expect(accepted).toHaveLength(1);
    expect(rejected[0]!.message).toBe("empty.csv is empty.");
  });
});

describe("Invalid and required file pickers", () => {
  // Their controls are buttons, which take neither aria-invalid nor aria-required: the states are spoken in the description.
  it("Dropzone speaks invalid through its description", () => {
    const { container } = render(<Dropzone aria-invalid />);
    const area = container.querySelector<HTMLElement>("[data-slot=dropzone-area]")!;
    expect(area).not.toHaveAttribute("aria-invalid");
    expect(area).toHaveAttribute("data-invalid");
    expect(area).toHaveAccessibleDescription(/Invalid\./);
  });

  it("FileInput speaks required, invalid and the Field's error", () => {
    render(
      <Field invalid>
        <FieldLabel>Contract</FieldLabel>
        <FileInput required />
        <FieldError>Attach the signed contract.</FieldError>
      </Field>,
    );
    const button = screen.getByRole("button", { name: /Contract/ });
    expect(button).not.toHaveAttribute("aria-invalid");
    expect(button).not.toHaveAttribute("aria-required");
    expect(button).toHaveAccessibleDescription(/Required\. Invalid\..*Attach the signed contract\.|Attach the signed contract\..*Required\. Invalid\./);
  });
});

describe("FileInput and FileList", () => {
  it("chooses, drops and clears files", async () => {
    const onFiles = vi.fn();
    const { container } = render(
      <label>
        Invoice
        <FileInput accept=".pdf" onFilesChange={onFiles} />
      </label>,
    );
    const { fireEvent } = await import("@testing-library/react");
    const root = container.querySelector("[data-slot=file-input]")!;
    const pdf = file("invoice-0042.pdf", "application/pdf");
    fireEvent.drop(root, { dataTransfer: dataTransfer([pdf]) });
    await flush();
    expect(onFiles).toHaveBeenCalledWith([pdf]);
    expect(screen.getByText("invoice-0042.pdf")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove invoice-0042.pdf" }));
    expect(onFiles).toHaveBeenLastCalledWith([]);
    expect(screen.getByText("No file chosen")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("names the category and keeps the extension", async () => {
    expect(getFileCategory({ name: "deck.KEY" })).toBe("doc");
    expect(getFileCategory({ name: "x", type: "application/zip" })).toBe("archive");
    expect(getFileCategory({ name: "budget.xlsx" })).toBe("sheet");
    const { container } = render(
      <FileList>
        <FileListItem name="quarterly-report.pdf" size={4_800_000} status="uploading" loaded={1_200_000} onRemove={() => {}} />
        <FileListItem name="main.tsx" size={2_000} status="error" error="Too large for the preview" onRetry={() => {}} />
      </FileList>,
    );
    expect(container.querySelector("[data-category=pdf]")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Uploading quarterly-report.pdf" })).toHaveAttribute("aria-valuenow", "25");
    expect(screen.getByRole("button", { name: "Retry main.tsx" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ImageUpload", () => {
  it("previews with object URLs, revokes them on remove and unmount, and moves the cover", async () => {
    const create = vi.fn((f: Blob) => `blob:${(f as File).name}`);
    const revoke = vi.fn();
    const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
    URL.createObjectURL = create;
    URL.revokeObjectURL = revoke;
    try {
      function Photos() {
        const [items, setItems] = React.useState<ImageUploadItem[]>([
          { id: "a", file: file("front.jpg", "image/jpeg"), alt: "Front of the mug" },
          { id: "b", file: file("side.jpg", "image/jpeg"), alt: "" },
        ]);
        return <ImageUpload value={items} onChange={setItems} />;
      }
      const { container, unmount } = render(<Photos />);
      expect(create).toHaveBeenCalledTimes(2);
      expect(container.querySelector("img")).toHaveAttribute("src", "blob:front.jpg");
      expect(screen.getByText("1 without alt text")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Make side.jpg the cover" }));
      expect(container.querySelector("[data-cover] img")).toHaveAttribute("src", "blob:side.jpg");
      await userEvent.click(screen.getByRole("button", { name: "Remove Front of the mug" }));
      expect(revoke).toHaveBeenCalledWith("blob:front.jpg");
      expect(await axeViolations(container)).toEqual([]);
      unmount();
      await flush();
      expect(revoke).toHaveBeenCalledWith("blob:side.jpg");
    } finally {
      URL.createObjectURL = original.create;
      URL.revokeObjectURL = original.revoke;
    }
  });
});

import { AvatarUpload, FileDropOverlay } from "../src/areas/dnd-files.ts";

describe("AvatarUpload and FileDropOverlay", () => {
  it("opens the framing editor for a picked image and cancels back", async () => {
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => "blob:me");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const onChange = vi.fn();
    const { container } = render(<AvatarUpload fallback="MG" onChange={onChange} />);
    expect(screen.getByRole("img", { name: "Profile picture: none" })).toBeInTheDocument();
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
    await userEvent.upload(input, file("me.png", "image/png"));
    const crop = screen.getByRole("group", { name: "Picture framing" });
    await flush();
    expect(document.activeElement).toBe(crop);
    expect(screen.getByRole("slider", { name: "Zoom" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Picture framing" })).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("refuses a file of the wrong type with the reason", async () => {
    const { container } = render(<AvatarUpload onChange={() => {}} accept="image/png" />);
    const { fireEvent } = await import("@testing-library/react");
    fireEvent.drop(container.firstElementChild!, { dataTransfer: dataTransfer([file("cv.pdf", "application/pdf")]) });
    await flush();
    expect(container.querySelector("[data-slot=avatar-upload-error]")).toHaveTextContent("cv.pdf is not a type this accepts. Use PNG.");
  });

  it("appears while files are dragged over the window and attaches the drop", async () => {
    const attach = vi.fn();
    render(<FileDropOverlay accept="image/*,.pdf" onFilesAccepted={attach} />);
    const { fireEvent } = await import("@testing-library/react");
    expect(document.querySelector("[data-slot=file-drop-overlay]")).toBeNull();
    fireEvent.dragEnter(window, { dataTransfer: dataTransfer([file("a.png", "image/png")]) });
    expect(await screen.findByText("Drop to attach")).toBeInTheDocument();
    fireEvent.drop(window, { dataTransfer: dataTransfer([file("a.png", "image/png")]) });
    await flush();
    expect(attach).toHaveBeenCalledTimes(1);
    expect(document.querySelector("[data-slot=file-drop-overlay]")).toBeNull();
    expect(announced()).toBe("1 file attached.");
  });
});

describe("Sortable hydration", () => {
  it("gives dnd-kit a React useId, so aria-describedby matches between server and client", async () => {
    const { renderToString } = await import("react-dom/server");
    const html = renderToString(<Steps />);
    const ids = [...html.matchAll(/aria-roledescription="sortable"[^>]*aria-describedby="([^"]+)"|aria-describedby="([^"]+)"[^>]*aria-roledescription="sortable"/g)].map((m) => m[1] ?? m[2]);
    expect(ids.length).toBeGreaterThan(0);
    // A bare counter ("DndDescribedBy-0") differs between server and client renders; a useId does not.
    for (const id of ids) expect(id).not.toMatch(/^DndDescribedBy-\d+$/);
  });
});
