/**
 * File type rules shared by Dropzone, FileUpload, ImageUpload, AvatarUpload
 * and PromptInput. A browser takes a file's type from its extension, so these
 * checks are for the person choosing files, not a security boundary: check
 * type (by content) and size again on the server.
 */

export const EXT_MIME: Record<string, string> = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
  avif: "image/avif", svg: "image/svg+xml", heic: "image/heic", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
  mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", csv: "text/csv", txt: "text/plain", md: "text/markdown",
  json: "application/json", zip: "application/zip", doc: "application/msword", xls: "application/vnd.ms-excel",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/**
 * Raster images, the default of every image picker. SVG is left out: it can
 * carry script, which runs if the app later serves the file inline from its
 * own origin. Add "image/svg+xml" to accept only when the server sanitises it.
 */
export const RASTER_IMAGE_TYPES = "image/png,image/jpeg,image/webp,image/gif,image/avif";

/** Default size limit of the image pickers: 20 MB. */
export const DEFAULT_IMAGE_MAX_SIZE = 20 * 1024 * 1024;

/** The accept string as a list of lower-case rules. */
export function acceptRules(accept: string | undefined): string[] {
  return (accept ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Does a file (or a dragged item, which only has a MIME type) match the
 * accept string? `null` means it cannot be told yet: an extension rule
 * and a dragged item of unknown type. Drop decides. "*" and "*\/*" accept
 * anything.
 */
export function matchesAccept(file: { name?: string; type: string }, accept: string | undefined): boolean | null {
  const list = acceptRules(accept);
  if (list.length === 0 || list.includes("*") || list.includes("*/*")) return true;
  const type = file.type.toLowerCase();
  const name = file.name?.toLowerCase();
  let unknown = false;
  for (const rule of list) {
    if (rule.startsWith(".")) {
      if (name !== undefined) {
        if (name.endsWith(rule)) return true;
      } else if (type) {
        if (EXT_MIME[rule.slice(1)] === type) return true;
      } else unknown = true;
    } else if (rule.endsWith("/*")) {
      if (type.startsWith(rule.slice(0, -1))) return true;
    } else if (type === rule) return true;
  }
  return unknown || (name === undefined && !type) ? null : false;
}

/** Put files on a native file input, so a plain form post carries them. False where the engine can't assign files. */
export function setInputFiles(input: HTMLInputElement | null, files: readonly File[]): boolean {
  if (!input || typeof DataTransfer === "undefined") return false;
  try {
    const dt = new DataTransfer();
    for (const file of files) dt.items.add(file);
    input.files = dt.files;
    return true;
  } catch {
    return false;
  }
}
