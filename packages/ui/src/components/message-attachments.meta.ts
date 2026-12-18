import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "MessageAttachments",
  slug: "message-attachments",
  kind: "agent",
  group: "Conversation",
  summary: "Files inside a sent message, from a person or an agent: an image grid with a lightbox, voice notes, and file cards with open and download.",
  use: [
    "Photos, screenshots and documents a person sent",
    "Reports, images and exports an agent produced",
    "Showing which files are still sending, and which failed with a retry",
  ],
  avoid: ["Files still being composed: PromptInputAttachments shows those", "A standalone photo gallery: use Gallery"],
  parts: [
    { name: "MessageAttachments", slot: "message-attachments", description: "Sorts items by kind and lays them out." },
    { name: "MessageImageGrid", slot: "message-image-grid", description: "Images and videos: data-layout=single|pair|mosaic|square." },
    { name: "MessageImageGrid (tile)", slot: "message-media", description: "One image or video tile; a button that opens the lightbox." },
    { name: "AttachmentLightbox", slot: "attachment-lightbox", description: "Full-size view with previous, next and download." },
    { name: "MessageFile", slot: "message-file", description: "File card: type icon, name, size, open and download." },
    { name: "MessageAudio", slot: "message-audio", description: "Voice note player: play, seek, duration." },
    { name: "(failed)", slot: "message-attachment-failed", description: "\"Not sent\" with Retry." },
    { name: "MessageFile (icon)", slot: "message-file-icon", description: "The file-kind tile of a file card." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<MessageAttachmentsLabels>", description: "Every string of the parts, for translation: tile and grid names, lightbox controls, sending and failed states, open/download names and the audio player (seekValue(time, duration, fmt)). MessageImageGrid, AttachmentLightbox, MessageFile and MessageAudio inherit them and take their own labels too. Defaults in defaultMessageAttachmentsLabels." },
    { name: "items", type: "MessageAttachmentItem[]", description: "{ name, url, type?, size?, alt?, thumbnailUrl?, duration?, status?: sent|sending|failed, progress?, error? }" },
    { name: "onRetry", type: "(item, index) => void", description: "Retry a failed file; shows the control." },
    { name: "fileKind(name, type)", type: "function", description: "image, video, audio, pdf, doc, sheet, slides, code, archive, text or file." },
    { name: "formatClock(seconds)", type: "function", description: "\"0:48\"." },
    { name: "items[].icon", type: "ReactNode", description: "Replaces the file-kind glyph on file cards. Any icon source (SVG, data-icon span, <img>)." },
  ],
  states: ["data-layout", "data-count", "data-kind", "data-status=sent|sending|failed", "data-state=playing|paused (audio)"],
  tokens: ["card", "card-foreground", "popover", "popover-foreground", "border", "muted-foreground", "foreground", "background", "ink", "destructive", "ai", "accent", "accent-foreground", "ring", "font-display", "font-mono", "text-caption", "z-overlay", "z-modal"],
  motion: ["press", "hover", "enter-overlay", "exit-overlay", "scrim-in", "scrim-out", "layout", "loading"],
  accessibility: {
    role: "group",
    keyboard: [
      { keys: "Enter / Space (tile)", action: "Opens the lightbox at that image" },
      { keys: "Arrow Left / Arrow Right (lightbox)", action: "Previous / next image" },
      { keys: "Escape", action: "Closes the lightbox; focus returns to the tile" },
      { keys: "Arrow keys (audio seek)", action: "Scrub the voice note" },
      { keys: "Tab", action: "Reaches open, download and retry on every file" },
    ],
    notes: [
      "Tiles are named by the image's alt text, or its file name, with position (\"2 of 5\"); the \"+N\" tile says how many more.",
      "The lightbox title is the description; download is always offered.",
      "Sending files show a labelled progressbar; failures say why and offer Retry.",
      "The seek slider speaks time in words (\"12 seconds of 48 seconds\").",
      "Open and download only accept http(s), relative and blob: URLs; javascript: or data: URLs get no link. Images go through sanitizeImageSrc.",
    ],
  },
  registryDependencies: ["utils", "icons", "attachment"],
  dependencies: ["lucide-react", "radix-ui"],
  example: `<Message from="user">
  <MessageAttachments
    items={[
      { name: "damaged-box.jpg", type: "image/jpeg", url: photoUrl, alt: "Crushed corner of the parcel" },
      { name: "order-4821.pdf", type: "application/pdf", url: pdfUrl, size: 48_200 },
    ]}
  />
  <MessageContent>It arrived like this.</MessageContent>
</Message>`,
});
