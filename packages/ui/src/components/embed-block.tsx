"use client";

import * as React from "react";
import {
  Node as TiptapNode,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  mergeAttributes,
  type ReactNodeViewProps,
} from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Clapperboard, ExternalLink, Globe, Play, Trash2 } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { sanitizeUrl } from "../lib/url.ts";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Input } from "./input.tsx";
import { getEditorLabels } from "./rich-text-editor.tsx";

export type EmbedProvider = "youtube" | "vimeo" | "x" | "link";

export interface ParsedEmbed {
  provider: EmbedProvider;
  /** Provider name for people: "YouTube". */
  providerName: string;
  /** The URL loaded in the iframe, privacy-enhanced where the provider offers it. */
  embedUrl?: string;
  /** Width over height of the frame; undefined for posts that size themselves. */
  aspectRatio?: number;
  host: string;
}

/** A YouTube start time: "90", "90s", "1m30s" or "1h2m3s", in seconds; 0 when it can't be read. */
function startSeconds(value: string): number {
  if (/^\d+$/.test(value)) return Number(value);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i.exec(value);
  if (!m || !(m[1] || m[2] || m[3])) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

/** Recognises YouTube, Vimeo and X links; everything else is a "link" for a bookmark card. */
export function parseEmbedUrl(input: string): ParsedEmbed {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return { provider: "link", providerName: "Link", host: "" };
  }
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  if (
    host === "youtu.be" ||
    host === "youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    const id =
      host === "youtu.be"
        ? url.pathname.slice(1).split("/")[0]
        : url.searchParams.get("v") ??
          /^\/(?:embed|shorts|live)\/([\w-]{6,})/.exec(url.pathname)?.[1];
    if (id && /^[\w-]{6,}$/.test(id)) {
      const start = url.searchParams.get("t") ?? url.searchParams.get("start");
      const seconds = start ? startSeconds(start) : 0;
      return {
        provider: "youtube",
        providerName: "YouTube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}${
          seconds ? `?start=${seconds}` : ""
        }`,
        aspectRatio: url.pathname.startsWith("/shorts") ? 9 / 16 : 16 / 9,
        host,
      };
    }
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = /\/(?:video\/)?(\d{5,})/.exec(url.pathname)?.[1];
    if (id)
      return {
        provider: "vimeo",
        providerName: "Vimeo",
        embedUrl: `https://player.vimeo.com/video/${id}?dnt=1`,
        aspectRatio: 16 / 9,
        host,
      };
  }
  if (
    host === "x.com" ||
    host === "twitter.com" ||
    host === "mobile.twitter.com"
  ) {
    const id = /\/status(?:es)?\/(\d+)/.exec(url.pathname)?.[1];
    if (id)
      return {
        provider: "x",
        providerName: "X",
        embedUrl: `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true`,
        host,
      };
  }
  return { provider: "link", providerName: host || "Link", host };
}

export interface EmbedMetadata {
  title?: string;
  description?: string;
  /** Preview image URL. */
  thumbnail?: string;
  siteName?: string;
  /** Icon of the site. */
  favicon?: string;
  /** An iframe URL from the provider's oEmbed response (only the src is ever used, never raw HTML). */
  embedUrl?: string;
  aspectRatio?: number;
}

/** Resolve a URL's oEmbed or Open Graph data on your server; Kairos never fetches third parties itself. */
export type EmbedResolver = (
  url: string,
  options: { signal: AbortSignal }
) => Promise<EmbedMetadata | null>;

/** Origins (https://player.vimeo.com) the visitor chose to always load. Keyed by the frame's real origin, never a declared name. */
const consented = new Set<string>();

const noopSubscribe = () => () => {};
const pageOrigin = () => window.location.origin;
const noOrigin = () => null;

/**
 * The frame URL an oEmbed / Open Graph resolver may hand over: absolute
 * https only. It runs with scripts and same-origin rights, so a frame on the
 * page's own origin could reach into the page: refused too.
 */
function trustedEmbedUrl(url: string | undefined, origin: string | null): string | undefined {
  if (!url || origin === null) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.origin === origin) return undefined;
    return parsed.href;
  } catch {
    return undefined;
  }
}

/** An embed is always a web page: absolute http(s) only, cleaned like any other link. Anything else (javascript:, data:) is no URL at all. */
function embedLinkUrl(url: string | null | undefined): string | null {
  const safe = sanitizeUrl(url);
  return safe && /^https?:\/\//i.test(safe) ? safe : null;
}

const originOf = (url: string | undefined) => {
  try {
    return url ? new URL(url).origin : "";
  } catch {
    return "";
  }
};

export type EmbedMediaKind = "post" | "video";

export interface EmbedBlockLabels {
  heading: string;
  invalidLink: string;
  linkField: string;
  linkPlaceholder: string;
  embed: string;
  cancel: string;
  remove: string;
  /** Frame title. */
  frameTitle: (provider: string, title?: string) => string;
  /** The consent placeholder. */
  consent: (provider: string, kind: EmbedMediaKind) => string;
  load: (kind: EmbedMediaKind) => string;
  alwaysLoad: (provider: string) => string;
  loaded: (provider: string) => string;
  loadingPreview: string;
}

export const defaultEmbedBlockLabels: EmbedBlockLabels = {
  heading: "Embed",
  invalidLink: "Paste a full link, like youtube.com/watch?v=…",
  linkField: "Link to embed",
  linkPlaceholder: "Paste a YouTube, Vimeo, X or any link",
  embed: "Embed",
  cancel: "Cancel",
  remove: "Remove embed",
  frameTitle: (provider, title) => (title ? `${provider}: ${title}` : `${provider} embed`),
  consent: (provider, kind) =>
    `This ${kind} is hosted by ${provider}. Loading it shares your visit with ${provider}.`,
  load: (kind) => `Load ${kind}`,
  alwaysLoad: (provider) => `Always load ${provider} here`,
  loaded: (provider) => `${provider} content loaded`,
  loadingPreview: "Loading preview…",
};

export interface EmbedBlockProps
  extends Omit<React.ComponentProps<"figure">, "onChange"> {
  url: string | null;
  onUrlChange?: (url: string) => void;
  onRemove?: () => void;
  /** Metadata from your resolver: bookmark card text, or an iframe URL for other providers. */
  metadata?: EmbedMetadata | null;
  /** Metadata is being fetched. */
  loading?: boolean;
  /** "ask" shows a placeholder until the reader agrees to load the third party; "granted" loads at once. Default "ask". */
  consent?: "ask" | "granted";
  /** The reader agreed; `remember` is true when they ticked "Always load". */
  onConsent?: (provider: string, remember: boolean) => void;
  editable?: boolean;
  selected?: boolean;
  /** Focus the link field when the empty block appears (set by the editor on insert). */
  autoFocusInput?: boolean;
  /** Every string, for translation. Defaults in defaultEmbedBlockLabels. */
  labels?: Partial<EmbedBlockLabels>;
}

/**
 * A YouTube, Vimeo or X post, or any link as a bookmark card, from a URL.
 * Third-party frames wait behind a consent placeholder and run sandboxed
 * with privacy-enhanced URLs.
 */
export function EmbedBlock({
  url: urlProp,
  onUrlChange,
  onRemove,
  metadata,
  loading = false,
  consent = "ask",
  onConsent,
  editable = false,
  selected = false,
  autoFocusInput = false,
  labels: labelsProp,
  className,
  ...props
}: EmbedBlockProps) {
  const t = { ...defaultEmbedBlockLabels, ...labelsProp };
  const url = embedLinkUrl(urlProp);
  const [draft, setDraft] = React.useState("");
  const [draftError, setDraftError] = React.useState<string | null>(null);
  const [remember, setRemember] = React.useState(false);
  const parsed = url ? parseEmbedUrl(url) : null;
  // Known on the client only: a resolver's frame waits for it (it is behind consent anyway).
  const origin = React.useSyncExternalStore(noopSubscribe, pageOrigin, noOrigin);
  const embedUrl = parsed?.embedUrl ?? trustedEmbedUrl(metadata?.embedUrl, origin);
  const consentKey = originOf(embedUrl);
  const providerName =
    parsed?.provider === "link"
      ? metadata?.siteName ?? parsed.providerName
      : parsed?.providerName ?? "";
  // Consent is given to one embed, not to the block: a new url (another video, another provider)
  // asks again unless its origin was remembered or consent is granted from outside.
  const [loadedFor, setLoadedFor] = React.useState<string | null>(null);
  const loaded =
    consent === "granted" ||
    (!!consentKey && consented.has(consentKey)) ||
    (embedUrl != null && loadedFor === embedUrl);
  const setLoaded = (value: boolean) => setLoadedFor(value ? embedUrl ?? null : null);
  // Granting consent from outside loads this embed, and it stays loaded if the prop goes back.
  if (consent === "granted" && embedUrl != null && loadedFor !== embedUrl) setLoadedFor(embedUrl);
  const ratio = parsed?.aspectRatio ?? metadata?.aspectRatio;

  if (!url || !parsed) {
    return (
      <figure
        data-slot="embed-block"
        data-state="empty"
        contentEditable={false}
        className={cn(
          "not-prose grid gap-3 rounded-2xl border-2 border-dashed border-border p-5",
          selected && "border-ring",
          className
        )}
        {...props}
      >
        <div className="flex items-center gap-2 text-label">
          <Clapperboard
            aria-hidden
            strokeWidth={1.75}
            className="size-4 text-muted-foreground"
          />
          {t.heading}
        </div>
        {editable ? (
          <form
            className="grid gap-2 sm:flex"
            onSubmit={(event) => {
              event.preventDefault();
              try {
                // Only web addresses: "httpx://…" or "ftp://…" is an error, not a silent reset to empty.
                const typed = draft.trim();
                const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(typed);
                if (hasScheme && !/^https?:\/\//i.test(typed)) throw new Error("scheme");
                const u = new URL(hasScheme ? typed : `https://${typed}`);
                if (!u.hostname.includes(".")) throw new Error("host");
                onUrlChange?.(u.toString());
              } catch {
                setDraftError(t.invalidLink);
              }
            }}
          >
            <Input
              aria-label={t.linkField}
              aria-invalid={draftError ? true : undefined}
              placeholder={t.linkPlaceholder}
              value={draft}
              autoFocus={autoFocusInput}
              onChange={(event) => {
                setDraft(event.target.value);
                setDraftError(null);
              }}
            />
            <div className="flex gap-2">
              <Button type="submit" size="md" variant="secondary">
                {t.embed}
              </Button>
              {onRemove ? (
                <Button type="button" variant="ghost" onClick={onRemove}>
                  {t.cancel}
                </Button>
              ) : null}
            </div>
          </form>
        ) : null}
        {draftError ? (
          <p className="text-body-sm text-destructive">{draftError}</p>
        ) : null}
      </figure>
    );
  }

  const removeButton =
    editable && onRemove ? (
      <button
        type="button"
        aria-label={t.remove}
        contentEditable={false}
        className="absolute top-2 right-2 z-10 grid size-8 place-items-center rounded-full border border-border bg-card text-muted-foreground opacity-0 shadow-sm pressable focus-ring group-hover/embed:opacity-100 focus-visible:opacity-100 hover:text-destructive [&_svg]:size-4"
        onClick={onRemove}
      >
        <Trash2 aria-hidden strokeWidth={1.75} />
      </button>
    ) : null;

  if (embedUrl) {
    return (
      <figure
        data-slot="embed-block"
        data-provider={parsed.provider}
        data-state={loaded ? "loaded" : "consent"}
        className={cn(
          "not-prose group/embed relative grid gap-2",
          selected && "rounded-2xl outline-2 outline-offset-4 outline-ring",
          className
        )}
        {...props}
      >
        {removeButton}
        <div
          className={cn(
            "relative w-full overflow-hidden rounded-2xl border border-border bg-ink text-ink-foreground",
            parsed.provider === "x" && "mx-auto max-w-[34rem]"
          )}
          style={
            ratio
              ? {
                  aspectRatio: String(ratio),
                  maxHeight: ratio < 1 ? "36rem" : undefined,
                }
              : { height: loaded ? "36rem" : "16rem" }
          }
        >
          {loaded ? (
            <iframe
              src={embedUrl}
              title={t.frameTitle(providerName, metadata?.title || undefined)}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="absolute inset-0 size-full border-0"
            />
          ) : (
            <div
              data-slot="embed-block-consent"
              contentEditable={false}
              className="absolute inset-0 grid place-content-center gap-3 p-5 text-center"
            >
              {metadata?.thumbnail ? (
                <img
                  src={metadata.thumbnail}
                  alt=""
                  className="absolute inset-0 size-full object-cover opacity-30"
                />
              ) : null}
              <div className="relative grid justify-items-center gap-3">
                <p className="max-w-[40ch] text-body-sm text-pretty">
                  {t.consent(providerName, parsed.provider === "x" ? "post" : "video")}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setLoaded(true);
                    if (remember && consentKey) consented.add(consentKey);
                    onConsent?.(providerName, remember);
                    announce(t.loaded(providerName));
                  }}
                >
                  <Play aria-hidden strokeWidth={1.75} />
                  {t.load(parsed.provider === "x" ? "post" : "video")}
                </Button>
                <label className="flex items-center gap-2 text-caption">
                  <Checkbox
                    checked={remember}
                    onCheckedChange={(v) => setRemember(v === true)}
                    className="border-ink-foreground/60"
                  />
                  {t.alwaysLoad(providerName)}
                </label>
              </div>
            </div>
          )}
        </div>
        <figcaption className="flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate underline decoration-rule underline-offset-2 hover:text-foreground focus-ring rounded-xs"
          >
            {metadata?.title ?? url}
          </a>
          <ExternalLink
            aria-hidden
            strokeWidth={1.75}
            className="size-3 shrink-0"
          />
        </figcaption>
      </figure>
    );
  }

  return (
    <figure
      data-slot="embed-block"
      data-provider="link"
      data-state={loading ? "loading" : "bookmark"}
      className={cn("not-prose group/embed relative", className)}
      {...props}
    >
      {removeButton}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-busy={loading || undefined}
        className={cn(
          "flex min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground focus-ring",
          "transition-[translate,box-shadow] motion-hover hover:-translate-y-0.5 hover:shadow-md",
          selected && "outline-2 outline-offset-2 outline-ring"
        )}
      >
        <span className="grid min-w-0 flex-1 content-center gap-1 p-4">
          <span className="line-clamp-2 font-semibold text-pretty">
            {loading ? t.loadingPreview : metadata?.title ?? url}
          </span>
          {metadata?.description ? (
            <span className="line-clamp-2 text-body-sm text-muted-foreground">
              {metadata.description}
            </span>
          ) : null}
          <span className="mt-1 flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground">
            {metadata?.favicon ? (
              <img
                src={metadata.favicon}
                alt=""
                className="size-4 rounded-xs"
              />
            ) : (
              <Globe
                aria-hidden
                strokeWidth={1.75}
                className="size-3.5 shrink-0"
              />
            )}
            <span className="truncate">
              {metadata?.siteName ?? parsed.host}
            </span>
          </span>
        </span>
        {metadata?.thumbnail ? (
          <img
            src={metadata.thumbnail}
            alt=""
            className="hidden w-40 shrink-0 object-cover sm:block"
          />
        ) : null}
      </a>
    </figure>
  );
}

/* -------------------------------------------------------------------------------------------------
 * The node
 * -----------------------------------------------------------------------------------------------*/

function EmbedView({
  node,
  updateAttributes,
  deleteNode,
  selected,
  editor,
  extension,
}: ReactNodeViewProps) {
  const url = embedLinkUrl(node.attrs.url as string | null);
  const { resolve, labels: own } = extension.options as EmbedOptions;
  const labels = { ...getEditorLabels(editor).embedBlock, ...own };
  const [meta, setMeta] = React.useState<EmbedMetadata | null>(null);
  // Loading until the lookup for this url settles.
  const [settledUrl, setSettledUrl] = React.useState<string | null>(null);
  const loading = Boolean(url && resolve) && settledUrl !== url;
  React.useEffect(() => {
    if (!url || !resolve) return;
    const controller = new AbortController();
    resolve(url, { signal: controller.signal })
      .then((m) => !controller.signal.aborted && setMeta(m))
      .catch(() => !controller.signal.aborted && setMeta(null))
      .finally(() => !controller.signal.aborted && setSettledUrl(url));
    return () => controller.abort();
  }, [url, resolve]);
  return (
    <NodeViewWrapper data-drag-handle="" className="my-[1.5em]">
      <EmbedBlock
        url={url}
        metadata={meta}
        loading={loading}
        editable={editor.isEditable}
        selected={selected}
        autoFocusInput={!url}
        onUrlChange={(next) => updateAttributes({ url: next })}
        onRemove={deleteNode}
        labels={labels}
      />
    </NodeViewWrapper>
  );
}

export interface EmbedOptions {
  /** Fetch titles and previews for plain links (and iframe URLs for other oEmbed providers). */
  resolve: EmbedResolver | null;
  /** Turn a pasted YouTube, Vimeo or X link on an empty line into an embed. Default true. */
  pasteToEmbed: boolean;
  /** Strings of the block, for translation. Defaults in defaultEmbedBlockLabels. */
  labels?: Partial<EmbedBlockLabels>;
}

/** Tiptap node `embed`. Serialises to `<div data-type="embed" data-url>` with a plain link inside for readers without JS. */
export const EmbedExtension = TiptapNode.create<EmbedOptions>({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addOptions() {
    return { resolve: null, pasteToEmbed: true, labels: undefined };

  },

  addAttributes() {
    return {
      url: { default: null, parseHTML: (el) => embedLinkUrl(el.getAttribute("data-url")) },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-type=embed]" }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const url = embedLinkUrl(node.attrs.url as string | null);
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "embed",
        "data-url": url,
      }),
      ["a", { href: url ?? "#" }, url ?? ""],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(EmbedView);
  },

  addProseMirrorPlugins() {
    const editor = this.editor;
    const options = this.options;
    return [
      new Plugin({
        key: new PluginKey("embedPaste"),
        props: {
          handlePaste: (view, event) => {
            if (!options.pasteToEmbed) return false;
            const text =
              event.clipboardData?.getData("text/plain")?.trim() ?? "";
            if (
              !/^https?:\/\/\S+$/.test(text) ||
              parseEmbedUrl(text).provider === "link"
            )
              return false;
            const { $from } = view.state.selection;
            if (
              $from.parent.type.name !== "paragraph" ||
              $from.parent.content.size > 0
            )
              return false;
            editor
              .chain()
              .focus()
              .insertContent({ type: "embed", attrs: { url: text } })
              .run();
            return true;
          },
        },
      }),
    ];
  },
});
