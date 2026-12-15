import * as React from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Field, FieldDescription, FieldError, FieldLabel } from "../src/components/field.tsx";
import { Input } from "../src/components/input.tsx";
import { Textarea } from "../src/components/textarea.tsx";
import { DateRangePicker } from "../src/components/date-range-picker.tsx";
import { TimeRangePicker } from "../src/components/time-range-picker.tsx";
import { SearchAutocomplete } from "../src/components/search-autocomplete.tsx";
import { Kanban, KanbanCardTitle } from "../src/components/kanban.tsx";
import { SortableHandle, SortableItem, SortableList } from "../src/components/sortable.tsx";
import { SortableTree } from "../src/components/sortable-tree.tsx";
import { Approval, ApprovalTitle } from "../src/components/approval.tsx";
import {
  RichTextEditor,
  getEditorLabels,
  localizeSlashItems,
  resolveFeatures,
  resolveRichTextEditorLabels,
  type Editor,
} from "../src/components/rich-text-editor.tsx";
import { defaultSlashCommandItems } from "../src/components/slash-command-menu.tsx";

/** Every id an aria-labelledby, aria-describedby or label[for] in `html` points at, and those missing from it. */
export function idrefs(html: string) {
  const doc = new DOMParser().parseFromString(`<!doctype html><body>${html}</body>`, "text/html");
  const ids = new Set([...doc.querySelectorAll("[id]")].map((el) => el.id));
  const refs: string[] = [];
  for (const el of doc.querySelectorAll("[aria-labelledby], [aria-describedby], label[for]")) {
    for (const attr of ["aria-labelledby", "aria-describedby", "for"]) {
      const value = el.getAttribute(attr);
      if (value) refs.push(...value.split(/\s+/).filter(Boolean));
    }
  }
  return { refs, missing: refs.filter((id) => !ids.has(id)), doc };
}

/** Server-renders `ui`, then hydrates it and returns what React reported. */
export async function hydrate(ui: React.ReactElement) {
  const html = renderToString(ui);
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  const errors: string[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  });
  let root: Root | undefined;
  await act(async () => {
    root = hydrateRoot(container, ui, { onRecoverableError: (error) => errors.push(String(error)) });
  });
  spy.mockRestore();
  cleanups.push(() => {
    act(() => root?.unmount());
    container.remove();
  });
  return { html, container, errors };
}

const cleanups: (() => void)[] = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
});

function Form({ invalid = false, error = "Use letters only." }: { invalid?: boolean; error?: string | null }) {
  return (
    <Field invalid={invalid}>
      <FieldLabel>Name</FieldLabel>
      <Input />
      <div>
        <FieldDescription>As on your passport.</FieldDescription>
      </div>
      <FieldError>{error}</FieldError>
    </Field>
  );
}

describe("Field ids in the server HTML", () => {
  it("references the label, description and shown error from the first render", () => {
    const html = renderToString(<Form invalid />);
    const { doc, missing, refs } = idrefs(html);
    const input = doc.querySelector("input")!;
    const label = doc.querySelector("[data-slot=field-label]")!;
    const description = doc.querySelector("[data-slot=field-description]")!;
    const error = doc.querySelector("[data-slot=field-error]")!;
    expect(input.getAttribute("aria-labelledby")).toBe(label.id);
    expect(input.getAttribute("aria-describedby")).toBe(`${description.id} ${error.id}`);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(label.getAttribute("for")).toBe(input.id);
    expect(refs.length).toBe(4);
    expect(missing).toEqual([]);
  });

  it("never references an error that is not rendered", () => {
    for (const ui of [<Form key="valid" />, <Form key="empty" invalid error={null} />]) {
      const { doc, missing } = idrefs(renderToString(ui));
      expect(doc.querySelector("[data-slot=field-error]")).toBeNull();
      expect(doc.querySelector("input")!.getAttribute("aria-describedby")).toBe(doc.querySelector("[data-slot=field-description]")!.id);
      expect(missing).toEqual([]);
    }
  });

  it("follows custom ids on the label, the description and the error", () => {
    const html = renderToString(
      <Field invalid>
        <FieldLabel id="name-label">Name</FieldLabel>
        <Textarea />
        <FieldDescription id="name-help">Help</FieldDescription>
        <FieldError id="name-error">Wrong</FieldError>
      </Field>,
    );
    const { doc, missing } = idrefs(html);
    const control = doc.querySelector("textarea")!;
    expect(control.getAttribute("aria-labelledby")).toBe("name-label");
    expect(control.getAttribute("aria-describedby")).toBe("name-help name-error");
    expect(missing).toEqual([]);
  });

  it("leaves parts inside other components out of the server HTML, and adds them after mount", () => {
    const Help = ({ children }: { children: React.ReactNode }) => <>{children}</>;
    const ui = (
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input />
        <Help>
          <FieldDescription>Help</FieldDescription>
        </Help>
      </Field>
    );
    const { doc, missing } = idrefs(renderToString(ui));
    expect(doc.querySelector("input")!.hasAttribute("aria-describedby")).toBe(false);
    expect(missing).toEqual([]);
    render(ui);
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Help");
  });

  it("hydrates without a mismatch and keeps the attributes", async () => {
    const { html, container, errors } = await hydrate(<Form invalid />);
    expect(errors).toEqual([]);
    const input = container.querySelector("input")!;
    const server = idrefs(html).doc.querySelector("input")!;
    for (const attr of ["id", "aria-labelledby", "aria-describedby", "aria-invalid"]) {
      expect(input.getAttribute(attr)).toBe(server.getAttribute(attr));
    }
    expect(input).toHaveAccessibleName("Name");
    expect(input).toHaveAccessibleDescription("As on your passport. Use letters only.");
  });

  it("updates the description when the error comes and goes", () => {
    const { rerender } = render(<Form />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAccessibleDescription("As on your passport.");
    rerender(<Form invalid />);
    expect(input).toHaveAccessibleDescription("As on your passport. Use letters only.");
    rerender(<Form />);
    expect(input).toHaveAccessibleDescription("As on your passport.");
  });
});

describe("range pickers in a Field", () => {
  const count = (html: string, id: string) => html.split(`"${id}"`).length - 1;

  it("DateRangePicker references the description once, on its group", async () => {
    const ui = (
      <Field invalid>
        <FieldLabel>Stay</FieldLabel>
        <DateRangePicker locale="en-GB" />
        <FieldDescription>Check-in to check-out.</FieldDescription>
        <FieldError>Pick a range.</FieldError>
      </Field>
    );
    const html = renderToString(ui);
    const { doc, missing } = idrefs(html);
    const group = doc.querySelector("[data-slot=date-range-picker]")!;
    const description = doc.querySelector("[data-slot=field-description]")!;
    const error = doc.querySelector("[data-slot=field-error]")!;
    expect(group.getAttribute("aria-describedby")).toBe(`${description.id} ${error.id}`);
    expect(doc.querySelectorAll(`[aria-describedby~="${description.id}"]`)).toHaveLength(1);
    expect(count(html, description.id)).toBe(1);
    expect(missing).toEqual([]);
    const { errors } = await hydrate(ui);
    expect(errors).toEqual([]);
  });

  it("TimeRangePicker references the description once, and its label targets the start time", () => {
    const html = renderToString(
      <Field>
        <FieldLabel>Opening hours</FieldLabel>
        <TimeRangePicker locale="en-GB" />
        <FieldDescription>Local time.</FieldDescription>
      </Field>,
    );
    const { doc, missing } = idrefs(html);
    const description = doc.querySelector("[data-slot=field-description]")!;
    expect(doc.querySelectorAll(`[aria-describedby~="${description.id}"]`)).toHaveLength(1);
    expect(doc.querySelector("[data-slot=time-range-picker]")!.getAttribute("aria-describedby")).toBe(description.id);
    expect(missing).toEqual([]);
  });
});

describe("SearchAutocomplete in a Field", () => {
  const ui = (
    <Field>
      <FieldLabel>Find a page</FieldLabel>
      <SearchAutocomplete action="/search" getSuggestions={() => []} />
      <FieldDescription>Titles and headings.</FieldDescription>
    </Field>
  );

  it("takes the Field's id, so clicking the label focuses the input", async () => {
    render(ui);
    const input = screen.getByRole("combobox");
    expect(input).toHaveAccessibleName("Find a page");
    expect(input).toHaveAccessibleDescription("Titles and headings.");
    await userEvent.click(screen.getByText("Find a page"));
    expect(document.activeElement).toBe(input);
  });

  it("server HTML: the label targets the input and every idref resolves", () => {
    const { doc, missing } = idrefs(renderToString(ui));
    const input = doc.querySelector("input[type=search]")!;
    expect(doc.querySelector("[data-slot=field-label]")!.getAttribute("for")).toBe(input.id);
    expect(doc.querySelectorAll("label")).toHaveLength(1);
    expect(missing).toEqual([]);
  });

  it("keeps its own visually hidden label outside a Field", () => {
    render(<SearchAutocomplete action="/search" label="Search docs" getSuggestions={() => []} />);
    expect(screen.getByRole("combobox")).toHaveAccessibleName("Search docs");
  });
});

describe("drag and drop instructions in the server HTML", () => {
  const cases: [string, React.ReactElement][] = [
    [
      "SortableList",
      <SortableList key="list" aria-label="Steps" items={["a", "b"]} onReorder={() => {}}>
        <SortableItem id="a" label="Alpha">
          <SortableHandle /> Alpha
        </SortableItem>
        <SortableItem id="b" label="Beta" dragFrom="item">
          Beta
        </SortableItem>
      </SortableList>,
    ],
    [
      "Kanban",
      <Kanban
        key="kanban"
        aria-label="Tickets"
        columns={[
          { id: "new", title: "New", items: [{ id: "t1", title: "Refund" }] },
          { id: "done", title: "Done", items: [] },
        ]}
        onChange={() => {}}
        renderCard={(t: { id: string; title: string }) => <KanbanCardTitle>{t.title}</KanbanCardTitle>}
      />,
    ],
    ["SortableTree", <SortableTree key="tree" aria-label="Menu" items={[{ id: "home", label: "Home", children: [{ id: "about", label: "About" }] }]} onChange={() => {}} />],
  ];

  for (const [name, ui] of cases) {
    it(`${name}: every draggable's aria-describedby resolves, and hydration matches`, async () => {
      const html = renderToString(ui);
      const { doc, missing } = idrefs(html);
      const draggables = [...doc.querySelectorAll("[aria-roledescription]")];
      expect(draggables.length).toBeGreaterThan(0);
      for (const el of draggables) {
        const target = doc.getElementById(el.getAttribute("aria-describedby")!);
        expect(target?.textContent).toMatch(/Space/);
      }
      expect(missing).toEqual([]);
      const { container, errors } = await hydrate(ui);
      expect(errors).toEqual([]);
      const live = container.querySelector("[aria-roledescription]")!;
      expect(live).toHaveAccessibleDescription(/Space/);
    });
  }
});

describe("ApprovalTitle level", () => {
  it("is an h3 by default and takes another level with asChild", () => {
    const { rerender } = render(
      <Approval status="approved" announceRequest={false}>
        <ApprovalTitle>Deploy to production?</ApprovalTitle>
      </Approval>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Deploy to production?" })).toBeTruthy();
    rerender(
      <Approval status="approved" announceRequest={false}>
        <ApprovalTitle asChild>
          <h2>Deploy to production?</h2>
        </ApprovalTitle>
      </Approval>,
    );
    const heading = screen.getByRole("heading", { level: 2, name: "Deploy to production?" });
    expect(heading.getAttribute("data-slot")).toBe("approval-title");
    expect(screen.getByRole("region", { name: "Deploy to production?" })).toBeTruthy();
  });
});

describe("RichTextEditor in a Field", () => {
  const ui = (onReady?: (e: Editor | null) => void) => (
    <Field invalid>
      <FieldLabel>Body</FieldLabel>
      <RichTextEditor onEditorReady={onReady} />
      <FieldDescription>Markdown shortcuts work.</FieldDescription>
      <FieldError>Write something first.</FieldError>
    </Field>
  );

  it("server HTML: the label targets the surface, which carries the Field's name, description and state", () => {
    const { doc, missing } = idrefs(renderToString(ui()));
    const label = doc.querySelector("[data-slot=field-label]")!;
    const surface = doc.querySelector("[role=textbox]")!;
    expect(surface.id).toBe(label.getAttribute("for"));
    expect(surface.getAttribute("aria-labelledby")).toBe(label.id);
    expect(surface.hasAttribute("aria-label")).toBe(false);
    expect(surface.getAttribute("aria-describedby")).toBe(
      `${doc.querySelector("[data-slot=field-description]")!.id} ${doc.querySelector("[data-slot=field-error]")!.id}`,
    );
    expect(surface.getAttribute("aria-invalid")).toBe("true");
    expect(missing).toEqual([]);
  });

  it("the contenteditable surface gets the same attributes once the editor exists", async () => {
    let editor: Editor | null = null;
    render(ui((e) => (editor = e)));
    await waitFor(() => expect(editor).not.toBeNull());
    const surface = document.querySelector<HTMLElement>("[data-slot=rich-text-editor-surface]")!;
    expect(surface.getAttribute("contenteditable")).toBe("true");
    expect(surface.id).toBe(screen.getByText("Body").getAttribute("for"));
    expect(surface).toHaveAccessibleName("Body");
    expect(surface).toHaveAccessibleDescription("Markdown shortcuts work. Write something first.");
    expect(surface.getAttribute("aria-invalid")).toBe("true");
    expect(document.querySelectorAll(`[id="${surface.id}"]`)).toHaveLength(1);
  });

  it("hydrates without a mismatch", async () => {
    const { errors } = await hydrate(ui());
    expect(errors).toEqual([]);
  });

  it("outside a Field: label, aria-describedby and aria-invalid reach the surface; the default name is a label", async () => {
    let editor: Editor | null = null;
    const { rerender } = render(
      <>
        <p id="help">Help</p>
        <RichTextEditor aria-describedby="help" aria-invalid onEditorReady={(e) => (editor = e)} />
      </>,
    );
    await waitFor(() => expect(editor).not.toBeNull());
    const surface = document.querySelector<HTMLElement>("[data-slot=rich-text-editor-surface]")!;
    expect(surface).toHaveAccessibleName("Editor");
    expect(surface).toHaveAccessibleDescription("Help");
    expect(surface.getAttribute("aria-invalid")).toBe("true");
    rerender(
      <>
        <p id="help">Help</p>
        <RichTextEditor labels={{ editor: "Éditeur" }} onEditorReady={(e) => (editor = e)} />
      </>,
    );
    await waitFor(() => expect(surface).toHaveAccessibleName("Éditeur"));
    expect(surface.hasAttribute("aria-describedby")).toBe(false);
    expect(surface.hasAttribute("aria-invalid")).toBe(false);
  });
});

describe("RichTextEditor labels", () => {
  it("names the toolbar, its buttons and groups, and reaches Tiptap code through the editor", async () => {
    let editor: Editor | null = null;
    render(
      <RichTextEditor
        label="Texte"
        labels={{
          toolbar: "Mise en forme",
          toolbarGroups: { marks: "Style du texte" },
          blockType: (current) => `Type de bloc : ${current}`,
          commands: { bold: { label: "Gras" }, paragraph: { label: "Texte" } },
          linkPrompt: "Adresse du lien",
        }}
        onEditorReady={(e) => (editor = e)}
      />,
    );
    await waitFor(() => expect(editor).not.toBeNull());
    expect(screen.getByRole("toolbar", { name: "Mise en forme" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Style du texte" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Gras" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Italic" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Type de bloc : Texte" })).toBeTruthy();
    const labels = getEditorLabels(editor!);
    expect(labels.linkPrompt).toBe("Adresse du lien");
    expect(labels.toolbarGroups.lists).toBe("Lists");
  });

  it("names and groups the slash menu items", () => {
    const labels = resolveRichTextEditorLabels({
      commands: { heading2: { label: "Titre 2", description: "Titre de section" } },
      slashGroups: { media: "Médias" },
    });
    const items = localizeSlashItems(defaultSlashCommandItems(resolveFeatures()), labels);
    const h2 = items.find((i) => i.id === "heading2")!;
    expect(h2.label).toBe("Titre 2");
    expect(h2.description).toBe("Titre de section");
    expect(items.find((i) => i.id === "image")!.group).toBe("Médias");
    expect(items.find((i) => i.id === "paragraph")!.group).toBe("Basic blocks");
  });
});
