import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "QrCode",
  slug: "qr-code",
  kind: "core",
  group: "Media",
  summary: "A scannable QR code drawn as crisp SVG by a built-in encoder (byte mode, UTF-8, versions 1–40, error correction L/M/Q/H), dark on a light tile in both themes, with the value as a text fallback.",
  use: ["\"Open on your phone\" links", "2FA setup (otpauth URLs)", "Tickets, menus, payment links"],
  avoid: ["Data a person must type: show it as text too (the caption does)"],
  parts: [
    { name: "QrCode", slot: "qr-code", description: "A <figure>; data-version and data-ecc, or data-fallback when the value is too long to encode." },
    { name: "tile", slot: "qr-code-tile", description: "The light tile (light theme subtree)." },
    { name: "logo", slot: "qr-code-logo", description: "Optional centre logo." },
    { name: "caption", slot: "qr-code-caption", description: "The value and extra content." },
  ],
  variants: [
    { name: "ecc", values: ["L", "M", "Q", "H"], default: "M", description: "Recovery 7, 15, 25, 30%: the minimum. When a higher level fits in the same version it is used for free (data-ecc shows it). A logo forces H." },
  ],
  props: [
    { name: "value", type: "string", description: "Text or URL to encode." },
    { name: "size", type: "number", default: "176", description: "px." },
    { name: "margin", type: "number", default: "4", description: "Quiet zone in modules." },
    { name: "label", type: "string", default: "\"QR code for {value}\"", description: "Accessible name." },
    { name: "showValue", type: "boolean", default: "true for values up to 64 chars", description: "Text fallback under the code." },
    { name: "logo", type: "ReactNode", description: "Centre logo." },
    { name: "caption", type: "ReactNode", description: "Extra content (download buttons)." },
    { name: "encodeQr / qrPath / qrToSvgString", type: "function", description: "The encoder, for downloads or canvas." },
    { name: "labels", type: "Partial<QrCodeLabels>", description: "Strings, for translation: name(value). label still wins. Defaults in defaultQrCodeLabels." },
  ],
  states: ["data-version", "data-ecc", "data-fallback: the value is too long for any QR version at this error correction, so no code is drawn and the value is shown as text"],
  tokens: ["background", "foreground", "border", "muted-foreground"],
  motion: [],
  accessibility: {
    role: "img",
    keyboard: [],
    notes: ["The svg is role=img with a name; the value is also printed as text for people who cannot scan.", "A value too long for a QR code (about 2,300 bytes at M) never throws: only the text fallback renders.", "Always dark on light: scanners read inverted codes poorly, so the tile is a light-theme subtree in dark mode.", "A negative or non-numeric margin falls back to the standard 4-module quiet zone, and a size that is not a positive number to 176."],
  },
  registryDependencies: [],
  dependencies: [],
  example: "<QrCode value=\"https://kairos.miquelgomis.es\" />",
});
