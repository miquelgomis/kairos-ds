/**
 * URL safety shared by every Kairos component that renders or follows a URL
 * it did not write itself (markdown, the rich text editor, links, embeds).
 */

/**
 * Allows http(s), mailto, tel, relative and fragment URLs; refuses
 * javascript:, data:, vbscript: and any other scheme. Leading and trailing
 * control characters and spaces, and tabs or line breaks anywhere, are
 * removed first, as a browser's URL parser does: otherwise
 * "\u0001javascript:" would hide its scheme from the check and still run.
 */
export function sanitizeUrl(url: string | null | undefined): string | null {
  if (url == null) return null;
  const value = url.replace(/[\t\n\r]/g, "").replace(/^[\u0000- ]+|[\u0000- ]+$/g, "");
  if (!value) return null;
  // A control character left inside is never part of a link someone meant.
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return null;
  return value;
}

/**
 * Whether a URL may leave the page's origin: any http(s) URL (also
 * "https:host" without slashes, which a page on the other scheme reads as
 * another host), a protocol-relative "//host", or "/\host" and "\\host",
 * which browsers also read as another host.
 */
export function isExternalUrl(href: string | null | undefined): boolean {
  if (!href) return false;
  const value = href.replace(/[\t\n\r]/g, "").trim();
  return /^(https?:|[/\\]{2})/i.test(value);
}

/**
 * A URL safe to put in an image src: http(s), a relative path, blob:, or a
 * data: URL of a raster image. Anything else (javascript:, data:text/html,
 * mailto:) comes back null.
 */
export function sanitizeImageSrc(src: string | null | undefined): string | null {
  if (src == null) return null;
  const value = src.trim();
  if (/^data:image\/(png|jpe?g|gif|webp|avif|bmp);/i.test(value)) return value;
  if (/^blob:/i.test(value)) return value;
  const safe = sanitizeUrl(value);
  return safe && !/^(mailto|tel):/i.test(safe) ? safe : null;
}

/**
 * A URL safe to load in a frame or open in a new tab when nobody vouches for
 * it (a page an agent built or opened): http(s), blob: or a relative path.
 * data:, javascript:, mailto: and every other scheme come back null.
 */
export function sanitizeFrameUrl(url: string | null | undefined): string | null {
  if (url == null) return null;
  const value = url.trim();
  if (/^blob:/i.test(value)) return /[\u0000-\u001f\u007f]/.test(value) ? null : value;
  const safe = sanitizeUrl(value);
  return safe && !/^(mailto|tel):/i.test(safe) ? safe : null;
}

/**
 * For an <img> element only: what sanitizeImageSrc allows, plus SVG data:
 * URLs, since an SVG loaded as an image runs no script. Never use it for a
 * frame, an object or a link.
 */
export function sanitizeImgElementSrc(src: string | null | undefined): string | null {
  if (typeof src !== "string") return null;
  const value = src.trim();
  if (/^data:image\/svg\+xml[;,]/i.test(value)) return value;
  return sanitizeImageSrc(value);
}
