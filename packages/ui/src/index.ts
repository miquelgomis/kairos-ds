// The root entry must never reach an optional peer (recharts, @tiptap/*, shiki,
// react-markdown, remark-gfm, @dnd-kit/*). Components that need one are exported
// from src/charts.ts, src/editor.ts, src/code.ts or src/dnd.ts instead
// (@kairos-ds/ui/charts, /editor, /code, /dnd). test/entries.test.ts checks this.
export { cn } from "./lib/cn.ts";
// Explicit, so it wins over the copy re-exported by the "use client" avatar module: Server Components can call them.
export { initialsOf, monogramOf } from "./lib/initials.ts";
export { Slot, type SlotProps } from "./lib/slot.tsx";
export type { ComponentMeta } from "./lib/meta.ts";

export * from "./components/badge.tsx";
export * from "./components/button.tsx";
export * from "./components/card.tsx";
export * from "./components/field.tsx";
export * from "./components/input.tsx";
export * from "./components/honeypot-field.tsx";
export * from "./components/kbd.tsx";
export * from "./components/separator.tsx";
export * from "./components/skeleton.tsx";
export * from "./components/textarea.tsx";
export * from "./components/checkbox.tsx";
export * from "./components/dialog.tsx";
export * from "./components/dropdown-menu.tsx";
export * from "./components/popover.tsx";
export * from "./components/radio-group.tsx";
export * from "./components/select.tsx";
export * from "./components/switch.tsx";
export * from "./components/tabs.tsx";
export * from "./components/toast.tsx";
export * from "./components/tooltip.tsx";

export { announce } from "./lib/announce.ts";
export { StatusGlyph, statusLabel, type ActivityStatus } from "./lib/status.tsx";
export { formatDuration, formatTimecode, describeDuration } from "./lib/time.ts";
export * from "./components/approval.tsx";
export * from "./components/citation.tsx";
export * from "./components/diff-view.tsx";
// The parser from lib/diff directly, so a Server Component can call it (not through the "use client" module).
export { parseUnifiedDiff, type DiffLine } from "./lib/diff.ts";
export * from "./components/elapsed.tsx";
export * from "./components/message.tsx";
export * from "./components/prompt-input.tsx";
export * from "./components/step-list.tsx";
export * from "./components/streaming-text.tsx";
export * from "./components/thinking.tsx";
export * from "./components/tool-call.tsx";
export * from "./components/usage-meter.tsx";
export * from "./areas/overlays-nav.ts";
export * from "./areas/forms-inputs.ts";
export * from "./areas/data-display.ts";
export * from "./areas/conversation.ts";
export * from "./areas/execution-trust.ts";
export * from "./areas/layout-type.ts";
export * from "./areas/commerce.ts";
export * from "./areas/site-kit.ts";
export * from "./areas/dnd-files.ts";
export * from "./areas/carousels.ts";
export * from "./areas/integrations.ts";
export * from "./areas/charts.ts";
export * from "./areas/reviews.ts";
export * from "./areas/status.ts";
export * from "./areas/primitives.ts";
export * from "./areas/account.ts";
export * from "./areas/booking.ts";
export * from "./areas/editor.ts";
export * from "./areas/celebration.ts";
export * from "./areas/search.ts";
export * from "./areas/email.ts";
export * from "./areas/directory.ts";
export * from "./areas/emoji.ts";
export * from "./areas/geo-trust.ts";
export * from "./areas/forms-admin.ts";
export * from "./areas/easter-egg.ts";
export { useObjectUrl, useObjectUrls } from "./lib/object-url.ts";
export { useMediaPlaylist, clampIndex as clampPlaylistIndex, stepIndex as stepPlaylistIndex, type RepeatMode, type MediaPlaylistItem, type MediaPlaylist, type UseMediaPlaylistOptions } from "./lib/media-playlist.ts";
