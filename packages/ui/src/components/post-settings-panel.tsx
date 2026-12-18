"use client";

import * as React from "react";
import {
  FileText,
  Image as ImageIcon,
  Link2,
  Search,
  Tags,
  UserRound,
} from "lucide-react";
import { cn } from "../lib/cn.ts";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./accordion.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import {
  CoverImagePicker,
  type CoverImagePickerLabels,
  type CoverImageValue,
} from "./cover-image-picker.tsx";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { SeoPreview, type SeoPreviewLabels } from "./seo-preview.tsx";
import { Switch } from "./switch.tsx";
import {
  TaxonomyPicker,
  type TaxonomyPickerLabels,
  type TaxonomyTerm,
} from "./taxonomy-picker.tsx";
import { Textarea } from "./textarea.tsx";
import { WordCount } from "./word-count.tsx";
import { slugify } from "./publish-panel.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export interface PostSettings {
  slug: string;
  excerpt: string;
  tags: string[];
  categories: string[];
  cover: CoverImageValue | null;
  /** Author ids, in byline order. */
  authors: string[];
  featured: boolean;
  metaTitle: string;
  metaDescription: string;
  /** Point search engines at the original when the post first ran elsewhere. */
  canonicalUrl: string;
}

export const emptyPostSettings: PostSettings = {
  slug: "",
  excerpt: "",
  tags: [],
  categories: [],
  cover: null,
  authors: [],
  featured: false,
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
};

export interface PostAuthor {
  id: string;
  name: string;
  avatar?: string;
  /** "Editor", "Staff writer". */
  role?: string;
}

export type PostSettingsSection =
  | "general"
  | "cover"
  | "taxonomy"
  | "authors"
  | "seo"
  | "advanced";

export interface PostSettingsPanelLabels {
  /** Section headings. */
  sections: Record<PostSettingsSection, string>;
  address: string;
  addressPlaceholder: string;
  excerpt: string;
  excerptPlaceholder: string;
  featured: string;
  featuredDescription: string;
  tags: string;
  tagsHint: string;
  categories: string;
  authors: string;
  authorsHint: string;
  metaTitle: string;
  metaTitlePlaceholder: string;
  metaDescription: string;
  metaDescriptionPlaceholder: string;
  canonicalUrl: string;
  canonicalPlaceholder: string;
  canonicalDescription: string;
  canonicalInvalid: string;
  /** Strings of the parts inside, passed on as their labels. */
  cover?: Partial<CoverImagePickerLabels>;
  tagPicker?: Partial<TaxonomyPickerLabels>;
  categoryPicker?: Partial<TaxonomyPickerLabels>;
  seo?: Partial<SeoPreviewLabels>;
}

export const defaultPostSettingsPanelLabels: PostSettingsPanelLabels = {
  sections: {
    general: "Post",
    cover: "Cover image",
    taxonomy: "Tags and categories",
    authors: "Authors",
    seo: "Search and social",
    advanced: "Advanced",
  },
  address: "Address",
  addressPlaceholder: "post-address",
  excerpt: "Excerpt",
  excerptPlaceholder: "One or two sentences for post lists and emails",
  featured: "Featured",
  featuredDescription: "Pinned to the top of the home page.",
  tags: "Tags",
  tagsHint: "The first tag is the primary one: it sets the post’s section.",
  categories: "Categories",
  authors: "Authors",
  authorsHint: "Bylines follow the order you pick them in.",
  metaTitle: "Meta title",
  metaTitlePlaceholder: "Same as the post title",
  metaDescription: "Meta description",
  metaDescriptionPlaceholder: "Same as the excerpt",
  canonicalUrl: "Canonical URL",
  canonicalPlaceholder: "https://original-site.com/post",
  canonicalDescription: "Only when this post first ran somewhere else.",
  canonicalInvalid: "Enter a full address starting with https://",
};

export interface PostSettingsPanelProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: PostSettings;
  defaultValue?: Partial<PostSettings>;
  onValueChange?: (value: PostSettings) => void;
  /** The post title: suggests the slug and fills the search preview. */
  postTitle?: string;
  /** "https://paper.blog/". */
  siteUrl: string;
  siteName?: string;
  tagTerms?: readonly TaxonomyTerm[];
  categoryTerms?: readonly TaxonomyTerm[];
  onCreateTag?: (label: string) => TaxonomyTerm | Promise<TaxonomyTerm>;
  onCreateCategory?: (label: string) => TaxonomyTerm | Promise<TaxonomyTerm>;
  authors?: readonly PostAuthor[];
  onCoverUpload?: React.ComponentProps<typeof CoverImagePicker>["onUpload"];
  onCoverBrowse?: () => void;
  /** Sections and their order. Default all. */
  sections?: readonly PostSettingsSection[];
  /** Sections open at first. Default general, cover and taxonomy. */
  defaultOpen?: readonly PostSettingsSection[];
  /** Every string, for translation, with the inner parts' labels nested. Defaults in defaultPostSettingsPanelLabels. */
  labels?: Partial<PostSettingsPanelLabels>;
}

const sectionIcons: Record<PostSettingsSection, React.ReactNode> = {
  general: <FileText strokeWidth={1.75} />,
  cover: <ImageIcon strokeWidth={1.75} />,
  taxonomy: <Tags strokeWidth={1.75} />,
  authors: <UserRound strokeWidth={1.75} />,
  seo: <Search strokeWidth={1.75} />,
  advanced: <Link2 strokeWidth={1.75} />,
};

// What the message asks for: written out as https://, with a host that has a dot ("https:evil.com" and
// "http://…" are refused, though URL() would accept them).
const isUrl = (v: string) => {
  if (!/^https:\/\/[^\s/?#]+\.[^\s/?#]+/i.test(v.trim())) return false;
  try {
    return new URL(v.trim()).protocol === "https:";
  } catch {
    return false;
  }
};

/**
 * The metadata drawer of a post: address and excerpt, cover with focal
 * point, tags and categories, authors, search and social preview, and the
 * canonical URL. Put it in a Sheet on narrow screens and a sidebar on wide ones.
 */
export function PostSettingsPanel({
  value: valueProp,
  defaultValue,
  onValueChange,
  postTitle = "",
  siteUrl,
  siteName,
  tagTerms = [],
  categoryTerms,
  onCreateTag,
  onCreateCategory,
  authors,
  onCoverUpload,
  onCoverBrowse,
  sections = ["general", "cover", "taxonomy", "authors", "seo", "advanced"],
  defaultOpen = ["general", "cover", "taxonomy"],
  labels: labelsProp,
  className,
  ...props
}: PostSettingsPanelProps) {
  const t = { ...defaultPostSettingsPanelLabels, ...labelsProp };
  const { locale } = useLocale();
  const [internal, setInternal] = React.useState<PostSettings>({
    ...emptyPostSettings,
    ...defaultValue,
  });
  const value = valueProp ?? internal;
  // Two panels on one page must not share label ids.
  const uid = React.useId();
  const set = (patch: Partial<PostSettings>) => {
    const next = { ...value, ...patch };
    // The address shown comes from the title until a slug is typed: the value says the same, so what
    // the app saves is the address people saw (an explicit clear of the field is kept).
    if (!next.slug && !("slug" in patch)) next.slug = slugify(postTitle);
    if (!valueProp) setInternal(next);
    onValueChange?.(next);
  };
  const shown = sections.filter((s) => s !== "authors" || authors?.length);
  const base = siteUrl.replace(/\/?$/, "/");
  const slug = value.slug || slugify(postTitle);
  const canonicalInvalid =
    value.canonicalUrl !== "" && !isUrl(value.canonicalUrl);

  const content: Record<PostSettingsSection, React.ReactNode> = {
    general: (
      <div className="grid gap-4">
        <Field>
          <FieldLabel>{t.address}</FieldLabel>
          <Input
            value={value.slug}
            placeholder={slugify(postTitle) || t.addressPlaceholder}
            spellCheck={false}
            className="font-mono"
            onChange={(event) =>
              set({
                slug: event.target.value.toLowerCase().replace(/\s+/g, "-"),
              })
            }
            onBlur={(event) =>
              event.target.value && set({ slug: slugify(event.target.value) })
            }
          />
          <FieldDescription className="break-all">
            {base.replace(/^https?:\/\//, "")}
            {slug}
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel>{t.excerpt}</FieldLabel>
          <Textarea
            value={value.excerpt}
            rows={3}
            placeholder={t.excerptPlaceholder}
            onChange={(event) => set({ excerpt: event.target.value })}
          />
          <WordCount text={value.excerpt} limit={300} show={["characters"]} />
        </Field>
        <label className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
          <span className="grid gap-0.5">
            <span className="text-label">{t.featured}</span>
            <span className="text-body-sm text-muted-foreground">
              {t.featuredDescription}
            </span>
          </span>
          <Switch
            checked={value.featured}
            onCheckedChange={(featured) => set({ featured })}
            aria-label={t.featured}
          />
        </label>
      </div>
    ),
    cover: (
      <CoverImagePicker
        value={value.cover}
        onValueChange={(cover) => set({ cover })}
        onUpload={onCoverUpload}
        onBrowse={onCoverBrowse}
        cropPreviews={false}
        labels={t.cover}
      />
    ),
    taxonomy: (
      <div className="grid gap-4">
        <div className="grid gap-1.5">
          <span id={`${uid}-tags`} className="text-label">
            {t.tags}
          </span>
          <TaxonomyPicker
            aria-labelledby={`${uid}-tags`}
            terms={tagTerms}
            value={value.tags}
            onValueChange={(tags) => set({ tags })}
            onCreate={onCreateTag}
            kind="tag"
            primary
            labels={t.tagPicker}
          />
          <span className="text-caption text-muted-foreground">
            {t.tagsHint}
          </span>
        </div>
        {categoryTerms ? (
          <div className="grid gap-1.5">
            <span id={`${uid}-categories`} className="text-label">
              {t.categories}
            </span>
            <TaxonomyPicker
              aria-labelledby={`${uid}-categories`}
              terms={categoryTerms}
              value={value.categories}
              onValueChange={(categories) => set({ categories })}
              onCreate={onCreateCategory}
              kind="category"
              kindPlural="categories"
              labels={t.categoryPicker}
            />
          </div>
        ) : null}
      </div>
    ),
    authors: authors?.length ? (
      <div role="group" aria-label={t.authors} className="grid gap-1.5">
        {authors.map((a) => {
          const on = value.authors.includes(a.id);
          const order = value.authors.indexOf(a.id);
          return (
            <label
              key={a.id}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg border border-border p-2.5 transition-colors motion-hover hover:border-foreground/40",
                on && "border-foreground"
              )}
            >
              <input
                type="checkbox"
                className="peer sr-only"
                checked={on}
                onChange={() =>
                  set({
                    authors: on
                      ? value.authors.filter((x) => x !== a.id)
                      : [...value.authors, a.id],
                  })
                }
              />
              <Avatar size="md" aria-hidden="true">
                {a.avatar ? <AvatarImage src={a.avatar} alt="" /> : null}
                <AvatarFallback>{initialsOf(a.name)}</AvatarFallback>
              </Avatar>
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-label">{a.name}</span>
                {a.role ? (
                  <span className="truncate text-caption text-muted-foreground">
                    {a.role}
                  </span>
                ) : null}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-5 place-items-center rounded-full border-[1.5px] border-input text-caption font-semibold tabular-nums peer-focus-visible:outline-2 peer-focus-visible:outline-solid peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                  on && "border-primary bg-primary text-primary-foreground"
                )}
              >
                {on ? formatNumber(order + 1, locale) : ""}
              </span>
            </label>
          );
        })}
        <span className="text-caption text-muted-foreground">
          {t.authorsHint}
        </span>
      </div>
    ) : null,
    seo: (
      <div className="grid gap-4">
        <Field>
          <FieldLabel>{t.metaTitle}</FieldLabel>
          <Input
            value={value.metaTitle}
            placeholder={postTitle || t.metaTitlePlaceholder}
            onChange={(event) => set({ metaTitle: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{t.metaDescription}</FieldLabel>
          <Textarea
            value={value.metaDescription}
            rows={3}
            placeholder={value.excerpt || t.metaDescriptionPlaceholder}
            onChange={(event) => set({ metaDescription: event.target.value })}
          />
        </Field>
        <SeoPreview
          title={value.metaTitle || postTitle}
          description={value.metaDescription || value.excerpt}
          url={`${base}${slug}`}
          siteName={siteName}
          image={value.cover?.src}
          labels={t.seo}
        />
      </div>
    ),
    advanced: (
      <Field invalid={canonicalInvalid}>
        <FieldLabel>{t.canonicalUrl}</FieldLabel>
        <Input
          type="url"
          inputMode="url"
          value={value.canonicalUrl}
          placeholder={t.canonicalPlaceholder}
          spellCheck={false}
          onChange={(event) => set({ canonicalUrl: event.target.value.trim() })}
        />
        <FieldDescription>
          {t.canonicalDescription}
        </FieldDescription>
        <FieldError>{canonicalInvalid ? t.canonicalInvalid : null}</FieldError>
      </Field>
    ),
  };

  return (
    <div
      data-slot="post-settings-panel"
      className={cn("min-w-0", className)}
      {...props}
    >
      <Accordion type="multiple" defaultValue={[...defaultOpen]}>
        {shown.map((s) => (
          <AccordionItem
            key={s}
            value={s}
            data-slot="post-settings-panel-section"
            data-section={s}
          >
            <AccordionTrigger startIcon={sectionIcons[s]}>
              {t.sections[s]}

            </AccordionTrigger>
            <AccordionContent>{content[s]}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
