"use client";

import * as React from "react";
import type { ComponentType } from "react";
import {
  BookOpen,
  FileText,
  Hash,
  History,
  Megaphone,
  PanelRight,
  Send,
  Settings2,
  Sparkles,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  CoverImagePicker,
  OgPreview,
  Popover,
  PopoverContent,
  PopoverTrigger,
  PostSettingsPanel,
  PostStatusBadge,
  PublishPanel,
  RevisionHistory,
  SaveStatus,
  SegmentedControl,
  SegmentedControlItem,
  SeoPreview,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Switch,
  TaxonomyPicker,
  WordCount,
  type CoverImageValue,
  type PostSettings,
  type Revision,
  type SaveStatusValue,
  type TaxonomyTerm,
} from "@kairos-ds/ui";
import {
  CommentComposerLite,
  EditorBubbleMenu,
  EditorImageBlock,
  EditorOutline,
  EditorRoot,
  EditorSurface,
  EditorToolbar,
  EmbedBlock,
  LinkEditor,
  MentionPicker,
  RichTextEditor,
  SlashCommandMenu,
  defaultEditorFeatures,
  defaultSlashCommandItems,
  editorJsonToText,
  useRichTextEditor,
  type ImageBlockAttrs,
  type MentionItem,
  type MentionSource,
  type SlashCommandItem,
} from "@kairos-ds/ui/editor";
import {
  MarkdownEditor,
} from "@kairos-ds/ui/code";
import { demoVideo, ogSample, photo } from "./media";

/* ------------------------------------------------------------------------------------------------
 * Shared demo data
 * ----------------------------------------------------------------------------------------------*/

const people: MentionItem[] = [
  { id: "ana", label: "Ana López", description: "Editor" },
  { id: "ben", label: "Ben Okafor", description: "Staff writer" },
  { id: "chen", label: "Chen Wei", description: "Photo desk" },
  { id: "dara", label: "Dara Novak", description: "Legal" },
];
const pages: MentionItem[] = [
  {
    id: "pricing",
    label: "Pricing",
    description: "/pricing",
    icon: <FileText />,
  },
  {
    id: "changelog",
    label: "Changelog",
    description: "/changelog",
    icon: <BookOpen />,
  },
  {
    id: "style",
    label: "Style guide",
    description: "/docs/style",
    icon: <Hash />,
  },
];
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const mentions: MentionSource[] = [
  {
    char: "@",
    label: "People",
    items: async (q) => (
      await wait(250),
      people.filter((p) => p.label.toLowerCase().includes(q.toLowerCase()))
    ),
  },
  {
    char: "#",
    label: "Pages",
    kind: "page",
    items: (q) =>
      pages.filter((p) => p.label.toLowerCase().includes(q.toLowerCase())),
  },
];

/** Pretends to upload: reports progress for a second, then returns a local demo image. */
async function fakeUpload(
  file: File,
  { onProgress }: { onProgress: (f: number) => void }
) {
  for (let i = 1; i <= 10; i++) {
    await wait(110);
    onProgress(i / 10);
  }
  return photo(file.name || "upload", 1600, 900);
}

const tagTerms: TaxonomyTerm[] = [
  { id: "engineering", label: "Engineering", count: 42 },
  { id: "design", label: "Design", count: 18 },
  { id: "release-notes", label: "Release notes", count: 31 },
  { id: "guides", label: "Guides", count: 12 },
  { id: "billing", label: "Billing", parentId: "guides", count: 4 },
  { id: "teams", label: "Teams", parentId: "guides", count: 3 },
];

const sampleHtml = `<h2>Why the build got slow</h2><p>Our CI time doubled in a year. Most of it was <strong>cache misses</strong> on dependencies we rarely change, and a test runner that started a browser per file.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Pin the lockfile hash in the cache key</p></li><li data-type="taskItem" data-checked="false"><p>Share one browser across test files</p></li></ul><blockquote><p>The fastest build step is the one you skip.</p></blockquote><pre><code class="language-bash">pnpm turbo run build --cache-dir=.turbo</code></pre>`;

/* ------------------------------------------------------------------------------------------------
 * Component demos
 * ----------------------------------------------------------------------------------------------*/

function RichTextEditorDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-8">
      <div className="grid gap-3">
        <RichTextEditor
          label="Post body"
          placeholder="Start with the story"
          defaultValue={sampleHtml}
          mentions={mentions}
          onImageUpload={fakeUpload}
          characterLimit={5000}
          maxHeight="26rem"
        />
        <p className="text-caption text-muted-foreground">
          Type <kbd className="font-mono">/</kbd> for blocks,{" "}
          <kbd className="font-mono">@</kbd> to mention, select text for the
          bubble menu, paste Markdown or an image.
        </p>
      </div>
      <MarkdownValueDemo />
    </div>
  );
}

function MarkdownValueDemo() {
  const [md, setMd] = React.useState(
    "## Fixed\n\n- Export to **CSV** works again\n- [ ] Check the Safari build"
  );
  return (
    <div className="grid w-full max-w-3xl gap-3 md:grid-cols-2">
      <RichTextEditor
        label="Release note"
        format="markdown"
        value={md}
        onValueChange={(v) => setMd(String(v))}
        features={{ table: false, image: false, embed: false }}
        minHeight="8rem"
      />
      <pre className="overflow-auto rounded-xl bg-ink p-4 font-mono text-code text-ink-foreground">
        {md}
      </pre>
    </div>
  );
}

function EditorToolbarDemo() {
  const editor = useRichTextEditor({
    label: "Notes",
    defaultValue: "<p>Select a word and press a button.</p>",
  });
  const [status] = React.useState<SaveStatusValue>("saved");
  return (
    <div className="w-full max-w-3xl rounded-lg border border-input bg-card">
      <EditorRoot editor={editor}>
        <EditorToolbar
          className="border-b border-border p-1.5"
          groups={[
            {
              id: "marks",
              label: "Text style",
              items: ["bold", "italic", "underline", "code"],
            },
            { id: "link", label: "Link", items: ["link"] },
            {
              id: "lists",
              label: "Lists",
              items: ["bulletList", "orderedList", "taskList"],
            },
            {
              id: "custom",
              label: "Assist",
              items: [
                {
                  id: "callout",
                  label: "Callout",
                  icon: <Megaphone aria-hidden strokeWidth={1.75} />,
                  shortcut: ["Mod", "Shift", "L"],
                  isActive: (e) => e.isActive("blockquote"),
                  run: (e) => e.chain().focus().toggleWrap("blockquote").run(),
                },
              ],
            },
            { id: "history", label: "History", items: ["undo", "redo"] },
          ]}
          end={
            <SaveStatus
              status={status}
              savedAt={Date.now() - 90_000}
              className="max-sm:hidden"
            />
          }
        />
        <div className="min-h-32 px-4 py-3">
          <EditorSurface />
        </div>
      </EditorRoot>
    </div>
  );
}

function EditorBubbleMenuDemo() {
  return (
    <div className="w-full max-w-2xl">
      <RichTextEditor
        label="Draft"
        toolbar={false}
        variant="outline"
        defaultValue="<p>Select any words in this paragraph. The bubble menu appears above them with marks, a link button and Turn into. Press Alt+F10 to reach it from the keyboard.</p><table><tbody><tr><th><p>Plan</p></th><th><p>Price</p></th></tr><tr><td><p>Starter</p></td><td><p>€9</p></td></tr></tbody></table>"
        minHeight="10rem"
      />
    </div>
  );
}

function SlashCommandMenuDemo() {
  const all = defaultSlashCommandItems(defaultEditorFeatures);
  const custom: SlashCommandItem = {
    id: "ai",
    label: "Draft with AI",
    description: "Write a first pass from notes",
    group: "Assist",
    icon: <Sparkles />,
    run: () => {},
  };
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const items = [...all, custom].filter((i) =>
    i.label.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <div className="grid w-full max-w-3xl gap-6 md:grid-cols-2">
      <div className="grid content-start gap-2">
        <label className="text-label" htmlFor="slash-q">
          Filter (what follows “/”)
        </label>
        <input
          id="slash-q"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          className="h-9 rounded-lg border border-input bg-card px-3 text-body-sm focus-ring"
          placeholder="head"
        />
        <p className="text-caption text-muted-foreground">
          In an editor, type / on an empty line. Below, the live editor.
        </p>
        <RichTextEditor
          label="Try the slash menu"
          toolbar={false}
          placeholder="Type / here"
          minHeight="7rem"
          slashCommands={[...all, custom]}
        />
      </div>
      <SlashCommandMenu
        items={items}
        query={query}
        activeIndex={active}
        onActiveIndexChange={setActive}
        onSelect={() => {}}
        className="w-full"
      />
    </div>
  );
}

function MentionPickerDemo() {
  const [active, setActive] = React.useState(0);
  return (
    <div className="grid w-full max-w-3xl gap-6 items-start md:grid-cols-2">
      <RichTextEditor
        label="Comment with mentions"
        toolbar={false}
        placeholder="Type @ or #"
        minHeight="7rem"
        mentions={mentions}
        defaultValue='<p>Thanks <span data-type="mention" data-id="ana" data-label="Ana López" data-mention-suggestion-char="@">@Ana López</span>, see </p>'
      />
      <div className="grid content-start gap-3">
        <MentionPicker
          className="max-w-full"
          label="People"
          items={people}
          activeIndex={active}
          onActiveIndexChange={setActive}
          onSelect={() => {}}
        />
        <MentionPicker
          className="max-w-full"
          label="Pages"
          kind="page"
          items={pages.slice(0, 2)}
          onSelect={() => {}}
        />
      </div>
    </div>
  );
}

function LinkEditorDemo() {
  const [link, setLink] = React.useState({
    url: "https://kairos.miquelgomis.es/docs",
    text: "Kairos docs",
    newTab: true,
  });
  const [version, setVersion] = React.useState(0);
  return (
    <div className="grid w-full max-w-md gap-4">
      <p className="text-body">
        Read the{" "}
        <a
          href={link.url}
          className="underline decoration-primary decoration-2 underline-offset-4"
        >
          {link.text || "link"}
        </a>
        .
      </p>
      <div className="rounded-2xl border border-border bg-popover p-4 shadow-sm">
        <LinkEditor
          key={version}
          defaultValue={link}
          searchLinks={(q) =>
            pages
              .filter((p) => p.label.toLowerCase().includes(q.toLowerCase()))
              .map((p) => ({
                title: p.label,
                url: p.description!,
                icon: p.icon,
              }))
          }
          onSubmit={(v) => setLink({ ...v, text: v.text || v.url })}
          onRemove={() => setLink((l) => ({ ...l, url: "#", text: l.text }))}
          onCancel={() => setVersion((n) => n + 1)}
        />
      </div>
    </div>
  );
}

function EditorImageBlockDemo() {
  const [attrs, setAttrs] = React.useState<ImageBlockAttrs>({
    // A raster file: EditorImageBlock passes src through sanitizeImageSrc, which takes data: URLs of raster images only.
    src: demoVideo.poster,
    alt: "",
    caption: "Morning light over the harbour",
    size: "medium",
    align: "center",
    decorative: false,
  });
  return (
    <div className="grid w-full max-w-2xl gap-8">
      <EditorImageBlock
        attrs={attrs}
        onChange={(p) => setAttrs((a) => ({ ...a, ...p }))}
        onRemove={() => setAttrs((a) => ({ ...a, src: null }))}
      />
      <EditorImageBlock
        attrs={{ ...attrs, alt: "A boat", caption: "", size: "large" }}
        previewSrc={photo("upload", 1200, 500)}
        progress={0.62}
      />
      <EditorImageBlock
        attrs={{
          src: null,
          alt: "",
          caption: "",
          size: "large",
          align: "center",
          decorative: false,
        }}
        onPickFile={() => {}}
        onChange={() => {}}
      />
    </div>
  );
}

function EmbedBlockDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-8">
      <EmbedBlock
        url="https://www.youtube.com/watch?v=jNQXAC9IVRw"
        metadata={{
          title: "Me at the zoo",
          thumbnail: photo("zoo", 1280, 720),
        }}
      />
      <EmbedBlock
        url="https://paper.blog/2026/build-time"
        metadata={{
          title: "How we cut our build time in half",
          description: "Three changes to caching and one to the test runner.",
          siteName: "Paper",
          thumbnail: photo("build", 600, 400),
        }}
      />
      <EmbedBlock url={null} editable onUrlChange={() => {}} />
    </div>
  );
}

function SaveStatusDemo() {
  const [status, setStatus] = React.useState<SaveStatusValue>("saved");
  const [savedAt, setSavedAt] = React.useState(() => Date.now() - 120_000);
  const all: SaveStatusValue[] = [
    "saved",
    "saving",
    "unsaved",
    "offline",
    "error",
    "conflict",
  ];
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-2">
        {all.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === status ? "secondary" : "ghost"}
            aria-pressed={s === status}
            onClick={() => setStatus(s)}
          >
            {s}
          </Button>
        ))}
      </div>
      <SaveStatus
        status={status}
        savedAt={savedAt}
        onRetry={() => {
          setStatus("saving");
          setTimeout(() => {
            setSavedAt(Date.now());
            setStatus("saved");
          }, 900);
        }}
        onResolve={() => setStatus("saved")}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        {all.map((s) => (
          <SaveStatus
            key={s}
            status={s}
            savedAt={Date.now() - 300_000}
            onRetry={() => {}}
            onResolve={() => {}}
            announceChanges={false}
          />
        ))}
      </div>
    </div>
  );
}

function WordCountDemo() {
  const [text, setText] = React.useState(
    "A meta description that says what the page is about, in one or two sentences."
  );
  return (
    <div className="grid w-full max-w-xl gap-6">
      <label className="grid gap-1.5">
        <span className="text-label">Meta description</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          className="rounded-lg border border-input bg-card px-3 py-2 text-body-sm focus-ring"
        />
        <WordCount text={text} limit={160} />
      </label>
      <WordCount variant="detailed" text={"word ".repeat(1240)} />
      <WordCount
        text="東京は日本の首都です。人口は約1400万人です。"
        locale="ja"
      />
    </div>
  );
}

function PostStatusBadgeDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <PostStatusBadge status="draft" />
      <PostStatusBadge
        status="scheduled"
        date={new Date(Date.now() + 3 * 864e5)}
      />
      <PostStatusBadge
        status="published"
        date={new Date(Date.now() - 2 * 864e5)}
        visibility="members"
      />
      <PostStatusBadge status="published" visibility="paid" />
      <PostStatusBadge status="archived" />
      <PostStatusBadge status="draft" label="Idea" icon={<Sparkles />} />
    </div>
  );
}

function TaxonomyPickerDemo() {
  const [tags, setTags] = React.useState(["engineering", "release-notes"]);
  const [cats, setCats] = React.useState<string[]>(["billing"]);
  return (
    <div className="grid w-full max-w-xl gap-6">
      <div className="grid gap-1.5">
        <span id="demo-tags" className="text-label">
          Tags
        </span>
        <TaxonomyPicker
          aria-labelledby="demo-tags"
          terms={tagTerms.filter((t) => !t.parentId)}
          value={tags}
          onValueChange={setTags}
          onCreate={(label) => ({
            id: label.toLowerCase().replace(/\s+/g, "-"),
            label,
          })}
          primary
        />
      </div>
      <div className="grid gap-1.5">
        <span id="demo-cats" className="text-label">
          Categories
        </span>
        <TaxonomyPicker
          aria-labelledby="demo-cats"
          terms={tagTerms.filter((t) => t.id === "guides" || t.parentId)}
          value={cats}
          onValueChange={setCats}
          kind="category"
          kindPlural="categories"
          max={3}
        />
      </div>
    </div>
  );
}

function CoverImagePickerDemo() {
  const [cover, setCover] = React.useState<CoverImageValue | null>({
    src: photo("cover-harbour", 1600, 900),
    alt: "Boats in the harbour at dawn",
    focalX: 0.35,
    focalY: 0.45,
    credit: "Photo: Chen Wei",
  });
  return (
    <div className="grid w-full max-w-2xl gap-8">
      <CoverImagePicker
        value={cover}
        onValueChange={setCover}
        onUpload={fakeUpload}
        onBrowse={() =>
          setCover({
            src: photo(`lib-${Date.now()}`, 1600, 900),
            alt: "",
            focalX: 0.5,
            focalY: 0.5,
          })
        }
      />
    </div>
  );
}

function SeoPreviewDemo() {
  const [title, setTitle] = React.useState("How we cut our build time in half");
  const [description, setDescription] = React.useState(
    "Three changes to caching and one to our test runner took CI from 14 to 6 minutes. Here is what we changed and what we would do again."
  );
  return (
    <div className="grid w-full max-w-2xl gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-label">Meta title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-9 rounded-lg border border-input bg-card px-3 text-body-sm focus-ring"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-label">Meta description</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-9 rounded-lg border border-input bg-card px-3 text-body-sm focus-ring"
          />
        </label>
      </div>
      <SeoPreview
        title={title}
        description={description}
        url="https://paper.blog/2026/build-time"
        siteName="Paper"
        image={photo("seo-card", 1200, 630)}
        date={new Date(2026, 11, 2)}
      />
    </div>
  );
}

function OgPreviewDemo() {
  const [title, setTitle] = React.useState("How we cut our build time in half");
  const [description, setDescription] = React.useState(
    "Three changes to caching and one to our test runner took CI from 14 to 6 minutes. Here is what we changed."
  );
  const [safeArea, setSafeArea] = React.useState(true);
  return (
    <div className="grid w-full max-w-4xl gap-10">
      <div className="grid gap-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-label">og:title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9 rounded-lg border border-input bg-card px-3 text-body-sm focus-ring"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-label">og:description</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-9 rounded-lg border border-input bg-card px-3 text-body-sm focus-ring"
            />
          </label>
        </div>
        <label className="flex items-center gap-2.5 text-label">
          <Switch checked={safeArea} onCheckedChange={setSafeArea} />
          Show the safe area
        </label>
        <OgPreview
          title={title}
          description={description}
          url="https://paper.blog/2026/build-time"
          siteName="Paper"
          image={{ src: ogSample("card"), width: 1200, height: 630 }}
          imageAlt="Bar chart of CI minutes falling from 14 to 6, next to the headline Build time, halved."
          safeArea={safeArea}
        />
      </div>
      <div className="grid gap-4">
        <div className="grid gap-1">
          <h3 className="font-display text-heading-4">A square logo as og:image</h3>
          <p className="text-body-sm text-muted-foreground">
            No width or height given: the size is read from the image when it loads, then checked.
          </p>
        </div>
        <OgPreview
          title="Paper"
          description=""
          url="https://paper.blog"
          image={ogSample("logo")}
          twitterCard="summary"
          defaultView="large"
        />
      </div>
    </div>
  );
}

function PublishPanelDemo() {
  const [published, setPublished] = React.useState(0);
  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5">
      <PublishPanel
        key={published}
        siteUrl="https://paper.blog"
        postTitle="How we cut our build time in half"
        previewUrl="#preview"
        defaultValue={{ slug: "build-time" }}
        segments={[
          { value: "all", label: "All subscribers", count: 12480 },
          { value: "paid", label: "Paid subscribers", count: 1904 },
          { value: "free", label: "Free subscribers", count: 10576 },
        ]}
        onPublish={() => wait(1200)}
        onCancel={() => setPublished((n) => n + 1)}
      />
    </div>
  );
}

function PostSettingsPanelDemo() {
  const [settings, setSettings] = React.useState<Partial<PostSettings>>({
    tags: ["engineering"],
    excerpt: "Three changes to caching and one to our test runner.",
  });
  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card px-5 py-2">
      <PostSettingsPanel
        defaultValue={settings}
        onValueChange={setSettings}
        postTitle="How we cut our build time in half"
        siteUrl="https://paper.blog"
        siteName="Paper"
        tagTerms={tagTerms.filter((t) => !t.parentId)}
        categoryTerms={tagTerms.filter((t) => t.id === "guides" || t.parentId)}
        onCreateTag={(label) => ({ id: label.toLowerCase(), label })}
        onCoverUpload={fakeUpload}
        authors={[
          { id: "ana", name: "Ana López", role: "Editor" },
          { id: "ben", name: "Ben Okafor", role: "Staff writer" },
        ]}
      />
    </div>
  );
}

const now = Date.now();
const revisions: Revision[] = [
  {
    id: "r4",
    createdAt: now - 4 * 60_000,
    kind: "autosave",
    author: { name: "Ana López" },
    content:
      "Our CI time doubled in a year. Most of it was cache misses on dependencies we rarely change.\n\nThe fastest build step is the one you skip.",
  },
  {
    id: "r3",
    createdAt: now - 52 * 60_000,
    kind: "manual",
    label: "Before legal review",
    author: { name: "Ana López" },
    content:
      "Our CI time doubled in a year. Most of it was cache misses on packages we never change.\n\nThe fastest step is the one you skip.",
  },
  {
    id: "r2",
    createdAt: now - 26 * 3_600_000,
    kind: "published",
    author: { name: "Ben Okafor" },
    content:
      "CI got slow. Most of it was cache misses.\n\nThe fastest step is the one you skip.",
  },
  {
    id: "r1",
    createdAt: now - 3 * 864e5,
    kind: "autosave",
    author: { name: "Ben Okafor" },
    content: "CI got slow.",
  },
];

function RevisionHistoryDemo() {
  return (
    <div className="w-full max-w-4xl">
      <RevisionHistory
        revisions={revisions}
        defaultSelectedId="r3"
        current={revisions[0]!.content}
        onRestore={() => wait(600)}
      />
    </div>
  );
}

function EditorOutlineDemo() {
  const editor = useRichTextEditor({
    label: "Guide",
    defaultValue:
      "<h2>Install</h2><p>Run the installer.</p><h3>On macOS</h3><p>Use Homebrew.</p><h3>On Windows</h3><p>Use winget.</p><h2>Configure</h2><p>Edit the file.</p><h4>Advanced flags</h4><p>Only if you must.</p>",
  });
  return (
    <EditorRoot editor={editor}>
      <div className="grid w-full max-w-3xl gap-5 md:grid-cols-[13rem_minmax(0,1fr)]">
        <EditorOutline className="md:sticky md:top-4 md:self-start" />
        <div className="max-h-80 overflow-y-auto rounded-lg border border-input bg-card px-4 py-3">
          <EditorSurface />
        </div>
      </div>
    </EditorRoot>
  );
}

function MarkdownEditorDemo() {
  return (
    <div className="w-full max-w-4xl">
      <MarkdownEditor
        label="Changelog entry"
        defaultView="split"
        characterLimit={2000}
        defaultValue={
          "## 2.4.0\n\n### Fixed\n\n- Export to **CSV** works again\n- Dates follow your locale\n\n### New\n\n1. Scheduled posts\n2. [Revision history](https://kairos.miquelgomis.es)\n\n- [x] Ship it\n- [ ] Write the email"
        }
        maxHeight="22rem"
      />
    </div>
  );
}

function CommentComposerLiteDemo() {
  const [comments, setComments] = React.useState<
    { html: string; at: number }[]
  >([]);
  return (
    <div className="grid w-full max-w-xl gap-4">
      {comments.map((c) => (
        <div
          key={c.at}
          className="rounded-2xl border border-border bg-card p-4 text-body-sm [&_[data-type=mention]]:font-semibold"
          dangerouslySetInnerHTML={{ __html: c.html }}
        />
      ))}
      <CommentComposerLite
        avatar={
          <Avatar>
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
        }
        mentions={mentions.slice(0, 1)}
        characterLimit={1000}
        onSubmit={async (c) => {
          await wait(500);
          setComments((list) => [...list, { html: c.html, at: Date.now() }]);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Full-page block: a Ghost/Substack-style post editor
 * ----------------------------------------------------------------------------------------------*/

export function PostEditorBlock() {
  const [title, setTitle] = React.useState("How we cut our build time in half");
  const [subtitle, setSubtitle] = React.useState(
    "Three changes to caching and one to the test runner."
  );
  const [status, setStatus] = React.useState<SaveStatusValue>("saved");
  const [savedAt, setSavedAt] = React.useState(() => Date.now() - 60_000);
  const [settings, setSettings] = React.useState<Partial<PostSettings>>({
    tags: ["engineering", "release-notes"],
    cover: {
      src: photo("post-cover", 1600, 900),
      alt: "Abstract shapes on pine green",
      focalX: 0.5,
      focalY: 0.4,
    },
  });
  const [published, setPublished] = React.useState<null | Date>(null);
  const [panel, setPanel] = React.useState<"settings" | "history">("settings");
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [publishOpen, setPublishOpen] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const titleRef = React.useRef<HTMLTextAreaElement>(null);

  const touch = React.useCallback(() => {
    setStatus("unsaved");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setStatus("saving");
      timer.current = setTimeout(() => {
        setStatus("saved");
        setSavedAt(Date.now());
      }, 700);
    }, 900);
  }, []);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const editor = useRichTextEditor({
    label: "Post body",
    placeholder: "Tell your story",
    defaultValue: sampleHtml,
    mentions,
    onImageUpload: fakeUpload,
    onValueChange: touch,
  });
  const [text, setText] = React.useState("");
  React.useEffect(() => {
    if (!editor) return;
    const sync = () => setText(editorJsonToText(editor.getJSON()));
    sync();
    editor.on("update", sync);
    return () => void editor.off("update", sync);
  }, [editor]);

  const cover = settings.cover;
  const sidebar = (
    <div className="grid content-start gap-4">
      <SegmentedControl
        aria-label="Side panel"
        value={panel}
        onValueChange={(v) => setPanel(v as "settings" | "history")}
        fullWidth
      >
        <SegmentedControlItem value="settings">
          <Settings2 aria-hidden strokeWidth={1.75} />
          Settings
        </SegmentedControlItem>
        <SegmentedControlItem value="history">
          <History aria-hidden strokeWidth={1.75} />
          History
        </SegmentedControlItem>
      </SegmentedControl>
      {panel === "settings" ? (
        <PostSettingsPanel
          defaultValue={settings}
          onValueChange={(s) => {
            setSettings(s);
            touch();
          }}
          postTitle={title}
          siteUrl="https://paper.blog"
          siteName="Paper"
          tagTerms={tagTerms.filter((t) => !t.parentId)}
          onCreateTag={(label) => ({ id: label.toLowerCase(), label })}
          onCoverUpload={fakeUpload}
          sections={["general", "taxonomy", "seo", "advanced"]}
          defaultOpen={["general", "taxonomy"]}
        />
      ) : (
        <RevisionHistory
          revisions={revisions}
          current={text}
          onRestore={() => wait(500)}
          className="md:grid-cols-1"
        />
      )}
    </div>
  );

  return (
    <div
      data-demo="post-editor"
      className="@container w-full overflow-hidden rounded-2xl border border-border bg-background"
    >
      <EditorRoot editor={editor} onImageUpload={fakeUpload}>
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-2.5 @xl:px-6">
          <span className="font-display text-heading-4 @max-md:hidden">
            Paper
          </span>
          <PostStatusBadge
            status={published ? "published" : "draft"}
            date={published}
            className="@max-xl:hidden"
          />
          <div className="min-w-0 flex-1 overflow-hidden">
            <SaveStatus status={status} savedAt={savedAt} onRetry={touch} />
          </div>
          <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="@4xl:hidden"
                aria-label="Post settings"
              >
                <PanelRight aria-hidden strokeWidth={1.75} />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[min(30rem,calc(100%-1.5rem))]"
            >
              <SheetHeader>
                <SheetTitle>Post settings</SheetTitle>
              </SheetHeader>
              <SheetBody>{sidebar}</SheetBody>
            </SheetContent>
          </Sheet>
          <Popover open={publishOpen} onOpenChange={setPublishOpen}>
            <PopoverTrigger asChild>
              <Button size="sm">
                <Send aria-hidden strokeWidth={1.75} />
                {published ? "Update" : "Publish"}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-[min(26rem,calc(100vw-1rem))] p-5"
            >
              <PublishPanel
                siteUrl="https://paper.blog"
                postTitle={title}
                status={published ? "published" : "draft"}
                previewUrl="#preview"
                defaultValue={{
                  slug: (settings.slug as string) || "build-time",
                }}
                segments={[
                  { value: "all", label: "All subscribers", count: 12480 },
                  { value: "paid", label: "Paid subscribers", count: 1904 },
                ]}
                onPublish={async () => {
                  await wait(1000);
                  setPublished(new Date());
                }}
                onCancel={() => setPublishOpen(false)}
              />
            </PopoverContent>
          </Popover>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] @4xl:grid-cols-[minmax(0,1fr)_22rem]">
          <main className="min-w-0 px-4 py-8 @xl:px-10">
            <div className="mx-auto grid max-w-[44rem] grid-cols-[minmax(0,1fr)] gap-5">
              {cover ? (
                <img
                  src={cover.src}
                  alt={cover.alt}
                  className="aspect-[2/1] w-full rounded-2xl object-cover"
                  style={{
                    objectPosition: `${cover.focalX * 100}% ${
                      cover.focalY * 100
                    }%`,
                  }}
                />
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="justify-self-start"
                  onClick={() => setSettingsOpen(true)}
                >
                  Add a cover image
                </Button>
              )}
              <textarea
                ref={titleRef}
                aria-label="Post title"
                value={title}
                rows={1}
                placeholder="Post title"
                onChange={(e) => {
                  setTitle(e.target.value);
                  touch();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    editor?.commands.focus("start");
                  }
                }}
                className="field-sizing-content w-full min-w-0 resize-none bg-transparent font-display text-heading-1 text-balance outline-none placeholder:text-muted-foreground"
              />
              <textarea
                aria-label="Subtitle"
                value={subtitle}
                rows={1}
                placeholder="Add a subtitle"
                onChange={(e) => {
                  setSubtitle(e.target.value);
                  touch();
                }}
                className="field-sizing-content w-full min-w-0 resize-none bg-transparent text-body-lg text-muted-foreground outline-none placeholder:text-muted-foreground"
              />
              <div className="sticky top-[3.25rem] z-10 -mx-2 rounded-xl border border-border bg-background/95 px-1.5 py-1">
                <EditorToolbar />
              </div>
              <div className="min-h-[24rem]">
                <EditorSurface />
              </div>
              <EditorBubbleMenu />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <WordCount text={text} />
                <Badge variant="outline">Markdown shortcuts on</Badge>
              </div>
            </div>
          </main>
          <aside
            aria-label="Post settings"
            className="hidden min-w-0 border-s border-border px-5 py-6 @4xl:block"
          >
            {sidebar}
          </aside>
        </div>
      </EditorRoot>
    </div>
  );
}

/** Full-page blocks, for the integrator to place on a blocks page. */
export const blocks: Record<string, { Demo: ComponentType; title: string }> = {
  "post-editor": { Demo: PostEditorBlock, title: "Post editor" },
};

/** slug → demo for the editor area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "rich-text-editor": { Demo: RichTextEditorDemo },
  "editor-toolbar": { Demo: EditorToolbarDemo },
  "editor-bubble-menu": { Demo: EditorBubbleMenuDemo },
  "slash-command-menu": { Demo: SlashCommandMenuDemo },
  "mention-picker": { Demo: MentionPickerDemo },
  "link-editor": { Demo: LinkEditorDemo },
  "editor-image-block": { Demo: EditorImageBlockDemo },
  "embed-block": { Demo: EmbedBlockDemo },
  "save-status": { Demo: SaveStatusDemo },
  "word-count": { Demo: WordCountDemo },
  "post-status-badge": { Demo: PostStatusBadgeDemo },
  "taxonomy-picker": { Demo: TaxonomyPickerDemo },
  "cover-image-picker": { Demo: CoverImagePickerDemo },
  "seo-preview": { Demo: SeoPreviewDemo },
  "og-preview": { Demo: OgPreviewDemo },
  "publish-panel": { Demo: PublishPanelDemo },
  "post-settings-panel": { Demo: PostSettingsPanelDemo },
  "revision-history": { Demo: RevisionHistoryDemo },
  "editor-outline": { Demo: EditorOutlineDemo },
  "markdown-editor": { Demo: MarkdownEditorDemo },
  "comment-composer-lite": { Demo: CommentComposerLiteDemo },
};
