/**
 * CallHuman integration helpers: types, the result mapper, confidential
 * [[…]] handling, phone formatting and composer validation. Pure functions
 * with no React and no "use client", so they run on the server, in route
 * handlers, webhooks and tests. HumanCall and HumanCallComposer re-export
 * everything here, so importing from either component keeps working.
 */

/* ------------------------------------------------------------------ */
/* Types                                                                */
/* ------------------------------------------------------------------ */

/**
 * Where a phone call stands. The six values match CallHuman's call statuses,
 * and they fit any provider that phones a person and waits for an answer.
 */
export type HumanCallStatus = "queued" | "in_progress" | "answered" | "not_answered" | "failed" | "canceled";

/** How the person answered: a phone key or their own words. */
export type HumanCallAnswerMethod = "keypad" | "voice";

/**
 * One choice read to the person. The first option of a menu is key 1, the
 * second key 2, up to 9. An option with `options` opens a submenu (one level).
 */
export interface HumanCallOption {
  /** Returned when this option is chosen. Options that open a submenu have none. */
  id?: string;
  /** What is offered, e.g. "Approve". */
  label: string;
  /** Read back to the person after they choose it. May contain [[confidential]] values. */
  reply?: string;
  /** A submenu, read instead of ending the call. Key 0 goes back. */
  options?: readonly HumanCallOption[];
}

/** The data a HumanCall shows. `fromCallHuman()` returns exactly this. */
export interface HumanCallData {
  status: HumanCallStatus;
  /** "question" offers options; "notification" reads a one-way message and ends at "Delivered". */
  variant?: "question" | "notification";
  /** Provider call id, e.g. "call_x9f2k". */
  callId?: string;
  /** Phone number in E.164, e.g. "+34600111412". Shown masked. */
  to?: string;
  /** Who is being called, e.g. "Marta Ruiz". */
  recipientName?: string;
  /** Country name shown next to the number. Inferred from the calling code when omitted. */
  country?: string;
  /** What is read aloud. [[…]] segments are spoken but shown as a hidden value. */
  message?: string;
  options?: readonly HumanCallOption[];
  /** The id of the chosen option, or null when nothing was chosen. */
  optionId?: string | null;
  optionLabel?: string | null;
  answerMethod?: HumanCallAnswerMethod | null;
  /** What the person said, when they answered by voice. */
  transcript?: string | null;
  /** The attempt in progress or last made, starting at 1. */
  attempt?: number;
  /** Attempts in total: retries + 1. */
  maxAttempts?: number;
  /** When the next attempt is placed. Shows a countdown. */
  nextRetryAt?: Date | number;
  /** While in progress: still ringing, or connected. Unknown shows "Calling…". */
  phase?: "ringing" | "connected";
  /** When the current attempt started ringing. Drives the ringing timer. */
  startedAt?: Date | number;
  /** When the person picked up. Drives the on-call clock. */
  connectedAt?: Date | number;
  /** Why a failed call failed, e.g. "invalid number". */
  error?: string;
}

/* ---------- CallHuman, the reference integration ---------- */

/** A CallHuman call status (identical to HumanCallStatus). */
export type CallHumanStatus = HumanCallStatus;

/** An option in a CallHuman request body. */
export interface CallHumanOption {
  id?: string;
  label: string;
  reply?: string;
  options?: CallHumanOption[];
}

/**
 * A CallHuman call result: what `GET /v1/calls/{id}`, the webhook and the
 * MCP tools `call_human` / `get_call` return.
 */
export interface CallHumanCall {
  id: string;
  status: CallHumanStatus;
  option_id: string | null;
  option_label: string | null;
  answer_method: "keypad" | "voice" | null;
  answer_transcript: string | null;
  metadata?: Record<string, unknown>;
  /** Only in MCP tool results: false when the tool stopped waiting before the call ended. */
  finished?: boolean;
}

/** The body of CallHuman's `POST /v1/calls`. HumanCallComposer produces it. */
export interface CallHumanCallRequest {
  to: string;
  message: string;
  options?: CallHumanOption[];
  answer_mode?: "keypad" | "keypad_voice" | "voice";
  language?: string;
  retries?: number;
  retry_delay_seconds?: number;
  metadata?: Record<string, unknown>;
  webhook_url?: string;
}

/**
 * Maps a CallHuman result to HumanCall props. Pass the request you sent as the
 * second argument to show the recipient, the message and the menu as well:
 * the result itself carries only the outcome.
 *
 * `<HumanCall {...fromCallHuman(result, request)} recipientName="Marta" />`
 */
export function fromCallHuman(call: CallHumanCall, request?: Partial<CallHumanCallRequest>): HumanCallData {
  const data: HumanCallData = {
    status: call.status,
    callId: call.id,
    optionId: call.option_id,
    optionLabel: call.option_label,
    answerMethod: call.answer_method,
    transcript: call.answer_transcript,
  };
  if (request) {
    const oneWay = !request.options || request.options.length === 0;
    data.variant = oneWay ? "notification" : "question";
    if (request.to) data.to = request.to;
    if (request.message) data.message = request.message;
    if (!oneWay) data.options = request.options;
    // CallHuman retries 2 times by default with options, 0 without.
    data.maxAttempts = (request.retries ?? (oneWay ? 0 : 2)) + 1;
  }
  if (call.status === "failed") data.error = "invalid number or technical error";
  return data;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

export type ConfidentialSegment = { type: "text"; value: string } | { type: "confidential"; value: string };

/**
 * Splits text on [[…]] markers. Confidential values are spoken on the call and
 * never stored, so the UI must never print them.
 */
export function splitConfidential(text: string): ConfidentialSegment[] {
  const segments: ConfidentialSegment[] = [];
  const pattern = /\[\[([\s\S]*?)\]\]/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ type: "text", value: text.slice(last, index) });
    segments.push({ type: "confidential", value: match[1] ?? "" });
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ type: "text", value: text.slice(last) });
  return segments;
}

/**
 * True when a [[ has no ]] after it, or a ]] has no [[ before it. Such a value
 * would be sent unmarked, so it would be stored and shown: refuse it.
 */
export function hasUnbalancedConfidential(text: string): boolean {
  const rest = text.replace(/\[\[[\s\S]*?\]\]/g, "");
  return rest.includes("[[") || rest.includes("]]");
}

/** The text with every [[…]] value replaced, for logs and previews. */
export function redactConfidential(text: string, placeholder = "[[REDACTED]]"): string {
  return text.replace(/\[\[[\s\S]*?\]\]/g, placeholder);
}

/** Calling code → ISO region, for the countries a call is most often placed to. +1 is ambiguous, so it has none. */
const callingCodes: Record<string, string | undefined> = {
  "1": undefined, "7": undefined, "20": "EG", "27": "ZA", "30": "GR", "31": "NL", "32": "BE", "33": "FR", "34": "ES", "36": "HU", "39": "IT",
  "40": "RO", "41": "CH", "43": "AT", "44": "GB", "45": "DK", "46": "SE", "47": "NO", "48": "PL", "49": "DE",
  "51": "PE", "52": "MX", "54": "AR", "55": "BR", "56": "CL", "57": "CO", "61": "AU", "64": "NZ", "65": "SG", "81": "JP", "90": "TR", "91": "IN",
  "351": "PT", "352": "LU", "353": "IE", "354": "IS", "356": "MT", "357": "CY", "358": "FI", "359": "BG",
  "370": "LT", "371": "LV", "372": "EE", "376": "AD", "385": "HR", "386": "SI", "420": "CZ", "421": "SK", "971": "AE", "972": "IL",
};

function splitCallingCode(phone: string): { code?: string; digits: string } {
  const digits = phone.replace(/[^\d]/g, "");
  if (!phone.trim().startsWith("+")) return { digits };
  for (const length of [3, 2, 1]) {
    const code = digits.slice(0, length);
    if (code in callingCodes) return { code, digits: digits.slice(length) };
  }
  return { code: digits.slice(0, 2), digits: digits.slice(2) };
}

/** "+34600111412" → "+34 ••• ••• 412". Only the calling code and the last three digits stay. */
export function maskPhone(phone: string): string {
  const { code, digits } = splitCallingCode(phone);
  const tail = digits.slice(-3);
  return code ? `+${code} ••• ••• ${tail}` : `••• ••• ${tail}`;
}

/** The country of an E.164 number, in the given locale (English by default), when its calling code tells it. */
export function phoneCountry(phone: string, locale = "en"): string | undefined {
  const { code } = splitCallingCode(phone);
  const region = code ? callingCodes[code] : undefined;
  if (!region) return undefined;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(region);
  } catch {
    return region;
  }
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * One sentence for where the call stands, without live numbers. Used for the
 * announcement on every status change; handy for logs and notifications too.
 */
export function describeHumanCall(call: HumanCallData): string {
  const notification = call.variant === "notification";
  switch (call.status) {
    case "queued":
      if (call.nextRetryAt !== undefined) return "No answer yet. Another try is scheduled";
      if (call.attempt && call.maxAttempts && call.attempt > 1) return `Queued for attempt ${call.attempt} of ${call.maxAttempts}`;
      return "Queued";
    case "in_progress":
      if (call.phase === "connected" || (call.phase === undefined && call.connectedAt !== undefined)) return "On the call";
      if (call.phase === "ringing" || call.startedAt !== undefined) return "Ringing";
      return "Calling";
    case "answered":
      if (notification) return "Delivered";
      if (call.optionLabel) return `Answered${call.answerMethod ? ` by ${call.answerMethod}` : ""}: ${call.optionLabel}`;
      return "Picked up without choosing an option";
    case "not_answered": {
      const tries = call.maxAttempts ?? call.attempt;
      return tries ? `No answer after ${plural(tries, "attempt")}` : "No answer";
    }
    case "failed":
      return call.error ? `Failed: ${call.error}` : "Failed";
    case "canceled":
      return "Canceled";
  }
}

/* ------------------------------------------------------------------ */
/* Composer helpers                                                     */
/* ------------------------------------------------------------------ */

/** Drops spaces, dashes, dots and brackets: "+34 600 11 14 12" → "+34600111412". */
export function normalizePhone(value: string): string {
  return value.trim().replace(/[\s\-.()]/g, "");
}

/** True for an E.164 number: "+", a country code that does not start with 0, up to 15 digits in all. */
export function isE164(value: string): boolean {
  return /^\+[1-9]\d{6,14}$/.test(normalizePhone(value));
}

/**
 * Wraps the selected range in [[…]] so the value is spoken but never stored.
 * With nothing selected it inserts an empty marker and puts the caret inside.
 */
export function wrapConfidential(text: string, start: number, end: number): { text: string; start: number; end: number } {
  const from = Math.max(0, Math.min(start, end));
  const to = Math.min(text.length, Math.max(start, end));
  const selected = text.slice(from, to);
  // Keep surrounding spaces outside the marker: "code is [[4829]] ", not "[[ 4829 ]]".
  const lead = selected.length - selected.trimStart().length;
  const trail = selected.length - selected.trimEnd().length;
  const core = selected.trim();
  const a = from + (core ? lead : 0);
  const b = to - (core ? trail : 0);
  const next = `${text.slice(0, a)}[[${text.slice(a, b)}]]${text.slice(b)}`;
  return { text: next, start: a + 2, end: b + 2 };
}

/** Characters CallHuman counts: the text without the [[ and ]] markers. */
export function spokenLength(...parts: (string | undefined)[]): number {
  return parts.reduce((sum, part) => sum + (part ? part.replace(/\[\[|\]\]/g, "").length : 0), 0);
}

function slugify(label: string) {
  return label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

/** Stable, unique option ids from labels: "Approve" → "approve", a second "Approve" → "approve_2". */
export function optionIds(labels: readonly string[]): string[] {
  const used = new Set<string>();
  return labels.map((label, i) => {
    const base = slugify(label) || `option_${i + 1}`;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}_${n}`;
    used.add(id);
    return id;
  });
}

/** The 19 spoken languages CallHuman supports. Pass your own list for another provider. */
export const callHumanLanguages: readonly { value: string; label: string }[] = [
  { value: "en", label: "English" },
  { value: "en-gb", label: "English (UK)" },
  { value: "es", label: "Spanish" },
  { value: "es-mx", label: "Spanish (Mexico)" },
  { value: "fr", label: "French" },
  { value: "fr-ca", label: "French (Canada)" },
  { value: "pt", label: "Portuguese" },
  { value: "pt-br", label: "Portuguese (Brazil)" },
  { value: "de", label: "German" },
  { value: "it", label: "Italian" },
  { value: "nl", label: "Dutch" },
  { value: "pl", label: "Polish" },
  { value: "sv", label: "Swedish" },
  { value: "da", label: "Danish" },
  { value: "nb", label: "Norwegian" },
  { value: "fi", label: "Finnish" },
  { value: "ca", label: "Catalan" },
  { value: "cs", label: "Czech" },
  { value: "tr", label: "Turkish" },
];
