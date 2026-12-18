"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDate } from "../lib/format.ts";
import { sanitizeUrl } from "../lib/url.ts";
import { CheckIcon, ExternalLinkIcon, MinusIcon, ShieldCheckIcon } from "../lib/icons.tsx";
import { CountryLabel, FlagGroup } from "./country-flag.tsx";
import { DescriptionDetails, DescriptionItem, DescriptionList, DescriptionTerm } from "./description-list.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";

/**
 * A fact's state. true = yes, false = no, null = unknown (nobody has said).
 * Unknown never looks like no: it is a dashed outline with a question mark.
 */
export type FactState = boolean | null;

export interface FactValueProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: FactState;
  /** Text for each state. Defaults "Yes", "No", "Unknown". */
  yes?: React.ReactNode;
  no?: React.ReactNode;
  unknown?: React.ReactNode;
}

/** Yes, no or unknown, each with its own shape and word. */
export function FactValue({ value, yes = "Yes", no = "No", unknown = "Unknown", className, ...props }: FactValueProps) {
  const state = value === true ? "yes" : value === false ? "no" : "unknown";
  return (
    <span
      data-slot="fact-value"
      data-state={state}
      className={cn(
        "inline-flex items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:shrink-0",
        state === "unknown" && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-5 shrink-0 place-content-center rounded-full",
          state === "yes" && "bg-success text-success-foreground",
          state === "no" && "bg-foreground/15 text-foreground",
          state === "unknown" && "border border-dashed border-foreground/40 text-caption font-semibold",
        )}
      >
        {state === "yes" ? <CheckIcon /> : state === "no" ? <MinusIcon /> : "?"}
      </span>
      <span>{state === "yes" ? yes : state === "no" ? no : unknown}</span>
    </span>
  );
}

export type FactSourceKind = "declared" | "verified";

export interface FactSourceProps extends Omit<React.ComponentProps<"span">, "children"> {
  source: FactSourceKind;
  /** When it was verified. */
  verifiedAt?: Date;
  /** Who verified it: "by an accredited auditor". Optional. */
  by?: React.ReactNode;
  /** Words for each source. Default "Verified" and "Declared by vendor". */
  labels?: Partial<Record<FactSourceKind, string>>;
}

/** Who stands behind a claim: the vendor's own declaration, or a check by you or a third party. */
export function FactSource({ source, verifiedAt, by, labels, className, ...props }: FactSourceProps) {
  const { locale } = useLocale();
  const timeZone = useHydrationSafeTimeZone();
  return (
    <span
      data-slot="fact-source"
      data-source={source}
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full border px-2 text-caption font-medium whitespace-nowrap [&_svg]:size-3 [&_svg]:shrink-0",
        source === "verified" ? "border-border bg-card text-foreground [&_svg]:text-success" : "border-dashed border-foreground/30 text-muted-foreground",
        className,
      )}
      {...props}
    >
      {source === "verified" ? <ShieldCheckIcon aria-hidden="true" /> : null}
      {source === "verified" ? (labels?.verified ?? defaultComplianceFactsLabels.verified) : (labels?.declared ?? defaultComplianceFactsLabels.declared)}
      {source === "verified" && by ? <> {by}</> : null}
      {source === "verified" && verifiedAt ? <span className="text-muted-foreground">· {formatDate(verifiedAt, locale, { dateStyle: "medium", timeZone })}</span> : null}
    </span>
  );
}

/** A URL = available; false = none published; null = unknown. */
export type ComplianceDocumentValue = string | false | null;

export interface ComplianceDocument {
  id?: string;
  /** "Privacy policy", "Data processing agreement", "Insurance certificate". */
  label: string;
  value: ComplianceDocumentValue;
}

export interface ComplianceCertification {
  /** "ISO 27001", "Organic certified", "Food hygiene rating 5". */
  name: string;
  source: FactSourceKind;
  href?: string;
  verifiedAt?: Date;
}

export interface ComplianceFact {
  id?: string;
  label: React.ReactNode;
  /** true / false / null render as Yes / No / Unknown; anything else renders as is. */
  value: FactState | React.ReactNode;
  /** Who stands behind it. */
  source?: FactSourceKind;
  /** A short note under the value. */
  hint?: React.ReactNode;
}

export interface ComplianceFactsLabels {
  headquarters: string;
  dataLocation: string;
  provider: string;
  documents: string;
  certifications: string;
  none: string;
  noneDeclared: string;
  yes: string;
  no: string;
  unknown: string;
  verified: string;
  declared: string;
  /** Accessible name of the list; the `label` prop wins. */
  list: string;
}

export const defaultComplianceFactsLabels: ComplianceFactsLabels = {
  headquarters: "Headquarters",
  dataLocation: "Data location",
  provider: "Hosting provider",
  documents: "Documents",
  certifications: "Certifications",
  none: "None published",
  noneDeclared: "None declared",
  yes: "Yes",
  no: "No",
  unknown: "Unknown",
  verified: "Verified",
  declared: "Declared by vendor",
  list: "Compliance facts",
};

export interface ComplianceFactsProps extends React.ComponentProps<"div"> {
  /** Country code of the registered office or headquarters. null = unknown. */
  headquarters?: string | null;
  /** City or legal entity after the country. */
  headquartersDetail?: React.ReactNode;
  /** Where data or goods are stored or processed. countries null = unknown. */
  dataLocation?: { countries?: readonly string[] | null; provider?: React.ReactNode | null };
  /** Published documents, in display order. */
  documents?: readonly ComplianceDocument[];
  /** Certifications, licences or memberships. null = unknown, [] = none declared. */
  certifications?: readonly ComplianceCertification[] | null;
  /** Any other facts, in display order: "Self-hostable", "Accepts returns", "Insured". */
  facts?: readonly ComplianceFact[];
  /** Rename or translate the built-in row labels. */
  labels?: Partial<ComplianceFactsLabels>;
  /** Accessible name of the list. Default "Compliance facts". */
  label?: string;
  /** Extra rows, as DescriptionItem elements. */
  children?: React.ReactNode;
}


/**
 * Trust and compliance facts of any business (a vendor, seller, host or
 * supplier) in one canonical place: headquarters, where data or goods are
 * kept, published documents, certifications and any other facts you pass.
 * A fact left out is not shown; a fact passed as null shows "Unknown",
 * never a dash that could also mean "no".
 */
export function ComplianceFacts({
  headquarters,
  headquartersDetail,
  dataLocation,
  documents,
  certifications,
  facts,
  labels: labelsProp,
  label,
  className,
  children,
  ...props
}: ComplianceFactsProps) {
  const labels = { ...defaultComplianceFactsLabels, ...labelsProp };
  const unknownValue = <FactValue value={null} unknown={labels.unknown} />;
  const isState = (v: unknown): v is FactState => v === true || v === false || v === null;

  return (
    <div data-slot="compliance-facts" className={cn("min-w-0", className)} {...props}>
      <DescriptionList aria-label={label ?? labels.list}>
        {headquarters !== undefined ? (
          <DescriptionItem data-slot="compliance-facts-row" data-fact="headquarters">
            <DescriptionTerm>{labels.headquarters}</DescriptionTerm>
            <DescriptionDetails>
              {headquarters === null ? unknownValue : (
                <span className="inline-flex flex-wrap items-center gap-x-1.5">
                  <CountryLabel code={headquarters} />
                  {headquartersDetail ? <span className="text-muted-foreground">{headquartersDetail}</span> : null}
                </span>
              )}
            </DescriptionDetails>
          </DescriptionItem>
        ) : null}
        {dataLocation && dataLocation.countries !== undefined ? (
          <DescriptionItem data-slot="compliance-facts-row" data-fact="data-location">
            <DescriptionTerm>{labels.dataLocation}</DescriptionTerm>
            <DescriptionDetails>
              {dataLocation.countries === null || dataLocation.countries.length === 0 ? (
                unknownValue
              ) : dataLocation.countries.length === 1 ? (
                <CountryLabel code={dataLocation.countries[0]!} />
              ) : (
                <FlagGroup codes={dataLocation.countries} display="name" max={3} />
              )}
            </DescriptionDetails>
          </DescriptionItem>
        ) : null}
        {dataLocation && dataLocation.provider !== undefined ? (
          <DescriptionItem data-slot="compliance-facts-row" data-fact="provider">
            <DescriptionTerm>{labels.provider}</DescriptionTerm>
            <DescriptionDetails>{dataLocation.provider === null ? unknownValue : dataLocation.provider}</DescriptionDetails>
          </DescriptionItem>
        ) : null}
        {documents && documents.length > 0 ? (
          <DescriptionItem data-slot="compliance-facts-row" data-fact="documents">
            <DescriptionTerm>{labels.documents}</DescriptionTerm>
            <DescriptionDetails>
              <ul className="grid gap-1.5">
                {documents.map((doc) => {
                  // A URL with an unsafe scheme (javascript:, data:) is not a published document: shown as unknown.
                  const href = typeof doc.value === "string" ? sanitizeUrl(doc.value) : null;
                  return (
                  <li key={doc.id ?? doc.label} data-slot="compliance-facts-document" data-state={href ? "available" : doc.value === false ? "none" : "unknown"}>
                    {href ? (
                      <a
                        href={href}
                        className="inline-flex items-center gap-1.5 rounded-xs underline decoration-primary decoration-2 underline-offset-4 focus-ring hover:decoration-[3px] [&_svg]:size-3.5 [&_svg]:shrink-0"
                      >
                        {doc.label}
                        <ExternalLinkIcon aria-hidden="true" className="text-muted-foreground" />
                      </a>
                    ) : (
                      <span className="inline-flex flex-wrap items-center gap-x-2">
                        <span className="text-muted-foreground">{doc.label}</span>
                        <FactValue value={doc.value === false ? false : null} no={labels.none} unknown={labels.unknown} className="text-caption" />
                      </span>
                    )}
                  </li>
                  );
                })}
              </ul>
            </DescriptionDetails>
          </DescriptionItem>
        ) : null}
        {certifications !== undefined ? (
          <DescriptionItem data-slot="compliance-facts-row" data-fact="certifications">
            <DescriptionTerm>{labels.certifications}</DescriptionTerm>
            <DescriptionDetails>
              {certifications === null ? (
                unknownValue
              ) : certifications.length === 0 ? (
                <FactValue value={false} no={labels.noneDeclared} />
              ) : (
                <ul className="grid gap-1.5">
                  {certifications.map((c) => {
                    const href = sanitizeUrl(c.href);
                    return (
                    <li key={c.name} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {href ? (
                        <a href={href} className="rounded-xs font-medium underline decoration-primary decoration-2 underline-offset-4 focus-ring hover:decoration-[3px]">{c.name}</a>
                      ) : (
                        <span className="font-medium">{c.name}</span>
                      )}
                      <FactSource source={c.source} verifiedAt={c.verifiedAt} labels={labels} />
                    </li>
                    );
                  })}
                </ul>
              )}
            </DescriptionDetails>
          </DescriptionItem>
        ) : null}
        {facts?.map((fact, i) => (
          <DescriptionItem key={fact.id ?? i} data-slot="compliance-facts-row" data-fact={fact.id ?? "custom"}>
            <DescriptionTerm>{fact.label}</DescriptionTerm>
            <DescriptionDetails>
              <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                {isState(fact.value) ? <FactValue value={fact.value} yes={labels.yes} no={labels.no} unknown={labels.unknown} /> : fact.value}
                {fact.source ? <FactSource source={fact.source} labels={labels} /> : null}
              </span>
              {fact.hint ? <span className="block text-caption text-muted-foreground">{fact.hint}</span> : null}
            </DescriptionDetails>
          </DescriptionItem>
        ))}
        {children}
      </DescriptionList>
    </div>
  );
}
