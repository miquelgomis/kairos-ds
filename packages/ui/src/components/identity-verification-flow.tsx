"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { CameraIcon, CircleCheckIcon, ClockIcon, IdCardIcon, OctagonAlertIcon, UploadIcon, UserIcon } from "../lib/icons.tsx";
import { Alert, AlertDescription } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Field, FieldLabel } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";

export type IdDocumentType = "passport" | "id-card" | "driving-licence" | "residence-permit";

const noopSubscribe = () => () => {};

const documentInfo: Record<IdDocumentType, { sides: 1 | 2; aspect: number }> = {
  passport: { sides: 1, aspect: 125 / 88 },
  "id-card": { sides: 2, aspect: 85.6 / 54 },
  "driving-licence": { sides: 2, aspect: 85.6 / 54 },
  "residence-permit": { sides: 2, aspect: 85.6 / 54 },
};

export interface DocumentCaptureLabels {
  /** Alt text of the taken photo. */
  captured: (label: string) => string;
  /** Name of the live camera. */
  preview: (label: string) => string;
  /** Announced after a photo; `warnings` come from checkImage. */
  photoAdded: (warnings: readonly string[]) => string;
  cameraUnavailable: string;
  /** After the warnings. */
  retakeOrContinue: string;
  cameraDenied: (canUpload: boolean) => string;
  retake: string;
  cancel: string;
  capture: string;
  takePhoto: string;
  uploadFile: string;
  /** Default tips; the tips prop wins. */
  cardTips: readonly string[];
  faceTips: readonly string[];
}

export const defaultDocumentCaptureLabels: DocumentCaptureLabels = {
  captured: (label) => `${label}, captured`,
  preview: (label) => `Camera preview: ${label}`,
  photoAdded: (warnings) => (warnings.length ? `Photo added. ${warnings.join(". ")}.` : "Photo added."),
  cameraUnavailable: "Camera not available. Upload a photo instead.",
  retakeOrContinue: "You can retake it or continue.",
  cameraDenied: (canUpload) => `We couldn't open the camera. Allow camera access in your browser settings${canUpload ? ", or upload a photo" : ""}.`,
  retake: "Retake",
  cancel: "Cancel",
  capture: "Capture",
  takePhoto: "Take a photo",
  uploadFile: "Upload a file",
  cardTips: ["All four corners inside the frame", "No glare or shadows on the text", "Sharp enough to read"],
  faceTips: ["Face the camera in good light", "Take off sunglasses and hats", "Keep a neutral expression"],
};

export interface CapturedImage {
  blob: Blob;
  /** Object URL for previews. Revoked when replaced or unmounted. */
  url: string;
}

export interface DocumentCaptureProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** "Front of your ID card". */
  label: string;
  /** Width / height of the framing guide. */
  aspect?: number;
  /** "card": a rectangle guide; "face": an oval for selfies. */
  shape?: "card" | "face";
  value?: CapturedImage | null;
  onChange?: (image: CapturedImage | null) => void;
  /** Quality checks (blur, glare) from your provider. Return warnings to show; the person can still continue. */
  checkImage?: (blob: Blob) => Promise<readonly string[] | void> | readonly string[] | void;
  /** Tips under the frame. */
  tips?: readonly string[];
  /** Offer file upload. Default true for cards, false for selfies. */
  allowUpload?: boolean;
  /** Every string, for translation. Defaults in defaultDocumentCaptureLabels. */
  labels?: Partial<DocumentCaptureLabels>;
}

/**
 * Take a photo with the camera (getUserMedia) or upload one, inside a
 * framing guide, with tips and optional quality warnings.
 */
export function DocumentCapture({
  label,
  aspect = 85.6 / 54,
  shape = "card",
  value,
  onChange,
  checkImage,
  tips: tipsProp,
  allowUpload = shape === "card",
  labels: labelsProp,
  className,
  ...props
}: DocumentCaptureProps) {
  const l = { ...defaultDocumentCaptureLabels, ...labelsProp };
  const tips = tipsProp ?? (shape === "card" ? l.cardTips : l.faceTips);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [camera, setCamera] = React.useState<"off" | "starting" | "on" | "denied">("off");
  const [warnings, setWarnings] = React.useState<readonly string[]>([]);
  // Feature-detected after hydration, so server and client agree.
  const canUseCamera = React.useSyncExternalStore(noopSubscribe, () => !!navigator.mediaDevices?.getUserMedia, () => false);

  const stop = React.useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamera((c) => (c === "denied" ? c : "off"));
  }, []);
  React.useEffect(() => stop, [stop]);

  const accept = async (blob: Blob) => {
    const image = { blob, url: URL.createObjectURL(blob) };
    if (value?.url) URL.revokeObjectURL(value.url);
    onChange?.(image);
    const found = (await checkImage?.(blob)) ?? [];
    setWarnings(found);
    announce(l.photoAdded(found));
  };

  const start = async () => {
    setCamera("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: shape === "face" ? "user" : "environment", width: { ideal: 1920 } }, audio: false });
      streamRef.current = stream;
      setCamera("on");
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCamera("denied");
      announce(l.cameraUnavailable, "assertive");
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) void accept(blob);
      stop();
    }, "image/jpeg", 0.92);
  };

  return (
    <div data-slot="document-capture" data-state={value ? "captured" : camera} className={cn("grid gap-4", className)} {...props}>
      <div
        className="relative mx-auto w-full max-w-md overflow-hidden rounded-2xl bg-ink text-ink-foreground"
        style={{ aspectRatio: shape === "face" ? "3 / 4" : `${aspect}` }}
      >
        {value ? (
          <img src={value.url} alt={l.captured(label)} className={cn("size-full object-cover", shape === "face" && "-scale-x-100")} />
        ) : camera === "on" || camera === "starting" ? (
          <video ref={videoRef} playsInline muted aria-label={l.preview(label)} className={cn("size-full object-cover", shape === "face" && "-scale-x-100")} />
        ) : (
          <div className="grid size-full place-items-center p-6 text-center">
            <span className="grid justify-items-center gap-2">
              {shape === "face" ? <UserIcon className="size-8 opacity-70" /> : <IdCardIcon className="size-8 opacity-70" />}
              <span className="text-body-sm opacity-80">{label}</span>
            </span>
          </div>
        )}
        {!value ? (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute border-2 border-dashed border-ink-foreground/70",
              shape === "face" ? "inset-x-[18%] inset-y-[12%] rounded-[50%]" : "inset-[7%] rounded-xl",
            )}
          />
        ) : null}
      </div>
      {warnings.length ? (
        <Alert variant="warning">
          <AlertDescription>{warnings.join(" ")} {l.retakeOrContinue}</AlertDescription>
        </Alert>
      ) : null}
      {camera === "denied" ? (
        <p role="alert" className="text-center text-body-sm text-muted-foreground">
          {l.cameraDenied(allowUpload)}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-center gap-2">
        {value ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              URL.revokeObjectURL(value.url);
              onChange?.(null);
              setWarnings([]);
            }}
          >
            {l.retake}
          </Button>
        ) : camera === "on" ? (
          <>
            <Button type="button" variant="ghost" onClick={stop}>{l.cancel}</Button>
            <Button type="button" onClick={capture}>
              <CameraIcon />
              {l.capture}
            </Button>
          </>
        ) : (
          <>
            {canUseCamera ? (
              <Button type="button" variant="secondary" pending={camera === "starting"} onClick={() => void start()}>
                <CameraIcon />
                {l.takePhoto}
              </Button>
            ) : null}
            {allowUpload || !canUseCamera || camera === "denied" ? (
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                <UploadIcon />
                {l.uploadFile}
              </Button>
            ) : null}
          </>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/heic,image/webp"
          hidden
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void accept(file);
            e.target.value = "";
          }}
        />
      </div>
      {!value && tips.length ? (
        <ul className="grid gap-1 text-body-sm text-muted-foreground sm:justify-center">
          {tips.map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-foreground/40" />
              {t}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export interface IdentitySubmission {
  country: string;
  documentType: IdDocumentType;
  front: Blob;
  back?: Blob;
  selfie?: Blob;
}

export type IdentityStatus = "pending" | "verified" | "rejected";

export interface IdentityVerificationFlowProps extends Omit<React.ComponentProps<"div">, "onSubmit"> {
  /** ISO 3166 region codes that issue accepted documents, named in the person's language. */
  countries?: readonly string[];
  defaultCountry?: string;
  documentTypes?: readonly IdDocumentType[];
  /** Ask for a selfie. Default true. */
  selfie?: boolean;
  /** Replace the selfie step with your provider's liveness widget (Onfido, Veriff, Stripe Identity). */
  selfieSlot?: React.ReactNode;
  checkImage?: DocumentCaptureProps["checkImage"];
  /** Send everything. Return a string to show an error. */
  onSubmit?: (data: IdentitySubmission) => void | string | Promise<void | string>;
  /** After submission, the review result from your provider. */
  status?: IdentityStatus | null;
  /** Why it was rejected: "The photo of the back was blurry". */
  rejectionReason?: string;
  onRetry?: () => void;
  /** Who checks the documents, shown on the first step. */
  provider?: string;
  /** Every string, for translation; capture goes to each photo step. Defaults in defaultIdentityVerificationFlowLabels. */
  labels?: IdentityVerificationFlowLabelsInput;
}

type FlowStep = "document" | "front" | "back" | "selfie" | "review";

export interface IdentityVerificationFlowLabels {
  documents: Record<IdDocumentType, { label: string; hint: string }>;
  /** Result views after sending. The rejected body is used when there is no rejectionReason. */
  status: Record<IdentityStatus, { title: string; body: string }>;
  tryAgain: string;
  /** Numbers arrive formatted in the locale. */
  step: (current: string, total: string) => string;
  chooseDocument: string;
  /** `document` is the document's label; `sides` 1 for a passport photo page. */
  frontTitle: (document: string, sides: 1 | 2) => string;
  backTitle: (document: string) => string;
  selfieTitle: string;
  reviewTitle: string;
  issuingCountry: string;
  chooseCountry: string;
  document: string;
  provider: (name: string) => string;
  yourFace: string;
  country: string;
  photoPage: string;
  front: string;
  backSide: string;
  selfie: string;
  change: string;
  /** Name of a change button; `item` is photoPage, front, backSide or selfie. */
  changeItem: (item: string) => string;
  back: string;
  continue: string;
  send: string;
  sent: string;
  /** Passed to each photo step. */
  capture?: Partial<DocumentCaptureLabels>;
}

export type IdentityVerificationFlowLabelsInput = Partial<Omit<IdentityVerificationFlowLabels, "documents" | "status">> & {
  documents?: Partial<Record<IdDocumentType, Partial<IdentityVerificationFlowLabels["documents"][IdDocumentType]>>>;
  status?: Partial<Record<IdentityStatus, Partial<IdentityVerificationFlowLabels["status"][IdentityStatus]>>>;
};

export const defaultIdentityVerificationFlowLabels: IdentityVerificationFlowLabels = {
  documents: {
    passport: { label: "Passport", hint: "The photo page" },
    "id-card": { label: "National ID card", hint: "Front and back" },
    "driving-licence": { label: "Driving licence", hint: "Front and back" },
    "residence-permit": { label: "Residence permit", hint: "Front and back" },
  },
  status: {
    pending: { title: "We're checking your documents", body: "This usually takes a few minutes, sometimes up to a day. We'll email you when it's done." },
    verified: { title: "You're verified", body: "Your identity is confirmed. The badge now shows on your profile." },
    rejected: { title: "We couldn't verify you", body: "Something in the photos didn't match. Try again with clear, well-lit photos." },
  },
  tryAgain: "Try again",
  step: (current, total) => `Step ${current} of ${total}`,
  chooseDocument: "Choose your document",
  frontTitle: (document, sides) => (sides === 1 ? `Photo of your ${document.toLowerCase()}` : `Front of your ${document.toLowerCase()}`),
  backTitle: (document) => `Back of your ${document.toLowerCase()}`,
  selfieTitle: "Take a selfie",
  reviewTitle: "Check and send",
  issuingCountry: "Issuing country",
  chooseCountry: "Choose a country",
  document: "Document",
  provider: (name) => `Your photos go to ${name}, who checks them for us. We keep the result, not the images.`,
  yourFace: "Your face",
  country: "Country",
  photoPage: "Photo page",
  front: "Front",
  backSide: "Back",
  selfie: "Selfie",
  change: "Change",
  changeItem: (item) => `Change ${item.toLowerCase()}`,
  back: "Back",
  continue: "Continue",
  send: "Send for review",
  sent: "Documents sent. We're checking them.",
};

const defaultCountries = ["ES", "PT", "FR", "DE", "IT", "NL", "BE", "IE", "GB", "US", "CA", "MX", "AR", "BR"] as const;

/**
 * Identity verification (KYC) as one guided flow: country and document,
 * front and back, a selfie, review, then pending, verified or rejected with
 * the reason. Camera via getUserMedia; liveness and OCR stay with your
 * provider.
 */
export function IdentityVerificationFlow({
  countries = defaultCountries,
  defaultCountry,
  documentTypes = ["passport", "id-card", "driving-licence", "residence-permit"],
  selfie = true,
  selfieSlot,
  checkImage,
  onSubmit,
  status,
  rejectionReason,
  onRetry,
  provider,
  labels: labelsProp,
  className,
  ...props
}: IdentityVerificationFlowProps) {
  const { locale } = useLocale();
  const dl = defaultIdentityVerificationFlowLabels;
  const l: IdentityVerificationFlowLabels = {
    ...dl,
    ...labelsProp,
    documents: Object.fromEntries(
      (Object.keys(dl.documents) as IdDocumentType[]).map((k) => [k, { ...dl.documents[k], ...labelsProp?.documents?.[k] }]),
    ) as IdentityVerificationFlowLabels["documents"],
    status: Object.fromEntries(
      (Object.keys(dl.status) as IdentityStatus[]).map((k) => [k, { ...dl.status[k], ...labelsProp?.status?.[k] }]),
    ) as IdentityVerificationFlowLabels["status"],
  };
  const regionNames = React.useMemo(() => {
    try {
      return new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      return null;
    }
  }, [locale]);
  const sortedCountries = React.useMemo(
    () => [...countries].map((code) => ({ code, name: regionNames?.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, locale)),
    [countries, regionNames, locale],
  );
  const [country, setCountry] = React.useState(defaultCountry ?? countries[0] ?? "");
  const [docType, setDocType] = React.useState<IdDocumentType>(documentTypes[0] ?? "passport");
  const [front, setFront] = React.useState<CapturedImage | null>(null);
  const [back, setBack] = React.useState<CapturedImage | null>(null);
  const [face, setFace] = React.useState<CapturedImage | null>(null);
  const [step, setStep] = React.useState<FlowStep>("document");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const info = { ...documentInfo[docType], ...l.documents[docType] };

  const steps: FlowStep[] = ["document", "front", ...(info.sides === 2 ? (["back"] as const) : []), ...(selfie ? (["selfie"] as const) : []), "review"];
  const index = steps.indexOf(step);
  const go = (next: FlowStep) => {
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  const next = () => go(steps[index + 1] ?? "review");
  const back_ = () => go(steps[index - 1] ?? "document");

  const shownStatus: IdentityStatus | null = status ?? (submitted ? "pending" : null);

  if (shownStatus) {
    const views = {
      pending: { icon: <ClockIcon />, tone: "bg-foreground/10", ...l.status.pending },
      verified: { icon: <CircleCheckIcon />, tone: "bg-success text-success-foreground", ...l.status.verified },
      rejected: { icon: <OctagonAlertIcon />, tone: "bg-destructive text-destructive-foreground", title: l.status.rejected.title, body: rejectionReason ?? l.status.rejected.body },
    } as const;
    const v = views[shownStatus];
    return (
      <div data-slot="identity-verification-flow" data-status={shownStatus} role="status" className={cn("grid justify-items-center gap-4 py-4 text-center", className)} {...props}>
        <span aria-hidden="true" className={cn("grid size-14 animate-snap-in place-items-center rounded-2xl [&_svg]:size-6", v.tone)}>{v.icon}</span>
        <div className="grid max-w-md gap-1.5">
          <h3 className="font-display text-heading-3 text-balance">{v.title}</h3>
          <p className="text-body text-pretty text-muted-foreground">{v.body}</p>
        </div>
        {shownStatus === "rejected" && onRetry ? (
          <Button
            type="button"
            onClick={() => {
              setFront(null);
              setBack(null);
              setFace(null);
              setSubmitted(false);
              setStep("document");
              onRetry();
            }}
          >
            {l.tryAgain}
          </Button>
        ) : null}
      </div>
    );
  }

  const titles: Record<FlowStep, string> = {
    document: l.chooseDocument,
    front: l.frontTitle(info.label, info.sides),
    back: l.backTitle(info.label),
    selfie: l.selfieTitle,
    review: l.reviewTitle,
  };

  return (
    <div data-slot="identity-verification-flow" data-step={step} className={cn("grid gap-5", className)} {...props}>
      <div className="grid gap-2">
        <p className="text-caption text-muted-foreground">
          {l.step(formatNumber(index + 1, locale), formatNumber(steps.length, locale))}
        </p>
        <div aria-hidden="true" className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((s, i) => (
            <span key={s} className={cn("h-1 rounded-full transition-colors motion-layout", i <= index ? "bg-foreground" : "bg-foreground/15")} />
          ))}
        </div>
      </div>
      <h3 ref={headingRef} tabIndex={-1} className="font-display text-heading-3 outline-none">{titles[step]}</h3>

      {step === "document" ? (
        <div className="grid gap-4">
          <Field>
            <FieldLabel>{l.issuingCountry}</FieldLabel>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder={l.chooseCountry} />
              </SelectTrigger>
              <SelectContent>
                {sortedCountries.map((c) => (
                  <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-label">{l.document}</legend>
            {documentTypes.map((t) => {
              const d = l.documents[t];
              const checked = docType === t;
              return (
                <label
                  key={t}
                  data-state={checked ? "checked" : "unchecked"}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-card p-4",
                    "transition-[border-color] motion-hover hover:border-foreground has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                    checked && "border-2 border-foreground p-[calc(1rem-1px)]",
                  )}
                >
                  <input type="radio" name="identity-document" value={t} checked={checked} onChange={() => setDocType(t)} className="sr-only" />
                  <IdCardIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                  <span className="grid min-w-0 flex-1">
                    <span className="text-label">{d.label}</span>
                    <span className="text-body-sm text-muted-foreground">{d.hint}</span>
                  </span>
                  <span aria-hidden="true" className={cn("grid size-4 shrink-0 place-items-center rounded-full border-[1.5px] border-input", checked && "border-primary bg-primary")}>
                    {checked ? <span className="size-1.5 rounded-full bg-primary-foreground" /> : null}
                  </span>
                </label>
              );
            })}
          </fieldset>
          {provider ? <p className="text-caption text-pretty text-muted-foreground">{l.provider(provider)}</p> : null}
        </div>
      ) : null}

      {step === "front" ? (
        <DocumentCapture label={titles.front} aspect={info.aspect} value={front} onChange={setFront} checkImage={checkImage} labels={l.capture} />
      ) : null}
      {step === "back" ? <DocumentCapture label={titles.back} aspect={info.aspect} value={back} onChange={setBack} checkImage={checkImage} labels={l.capture} /> : null}
      {step === "selfie" ? (
        selfieSlot ?? <DocumentCapture label={l.yourFace} shape="face" value={face} onChange={setFace} checkImage={checkImage} labels={l.capture} />
      ) : null}

      {step === "review" ? (
        <div className="grid gap-4">
          <dl className="grid gap-1 text-body-sm">
            <div className="flex gap-2"><dt className="text-muted-foreground">{l.country}</dt><dd>{regionNames?.of(country) ?? country}</dd></div>
            <div className="flex gap-2"><dt className="text-muted-foreground">{l.document}</dt><dd>{info.label}</dd></div>
          </dl>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { key: "front", label: info.sides === 1 ? l.photoPage : l.front, img: front, step: "front" as const },
              ...(info.sides === 2 ? [{ key: "back", label: l.backSide, img: back, step: "back" as const }] : []),
              ...(selfie && !selfieSlot ? [{ key: "selfie", label: l.selfie, img: face, step: "selfie" as const }] : []),
            ].map((item) => (
              <li key={item.key} className="grid gap-1.5">
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-foreground/10">
                  {item.img ? <img src={item.img.url} alt={item.label} className={cn("size-full object-cover", item.key === "selfie" && "-scale-x-100")} /> : null}
                </div>
                <div className="flex items-center justify-between gap-2 text-body-sm">
                  <span>{item.label}</span>
                  <Button type="button" variant="link" className="text-body-sm" onClick={() => go(item.step)} aria-label={l.changeItem(item.label)}>{l.change}</Button>
                </div>
              </li>
            ))}
          </ul>
          {error ? (
            <Alert variant="danger">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap justify-between gap-2">
        {index > 0 ? <Button type="button" variant="ghost" onClick={back_}>{l.back}</Button> : <span />}
        {step === "review" ? (
          <Button
            type="button"
            pending={pending}
            onClick={async () => {
              if (!front) return;
              setPending(true);
              setError(null);
              try {
                const result = await onSubmit?.({ country, documentType: docType, front: front.blob, back: back?.blob, selfie: face?.blob });
                if (typeof result === "string" && result) {
                  setError(result);
                  announce(result, "assertive");
                } else {
                  setSubmitted(true);
                  announce(l.sent);
                }
              } finally {
                setPending(false);
              }
            }}
          >
            {l.send}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={next}
            disabled={(step === "front" && !front) || (step === "back" && !back) || (step === "selfie" && !selfieSlot && !face) || (step === "document" && !country)}
          >
            {l.continue}
          </Button>
        )}
      </div>
    </div>
  );
}
