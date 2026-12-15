"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";

export interface AddressFormat {
  name: string;
  /** "ZIP code", "Postcode", "Postal code"… */
  postalLabel: string;
  /** Example shown as the description: "e.g. 28013". */
  postalExample?: string;
  /** Regex for the postal code (HTML pattern syntax). */
  postalPattern?: string;
  /** "State", "Province", "County"… null when the country has none on its addresses. */
  regionLabel: string | null;
  /** When given, the region is a select with these options. */
  regions?: readonly { code: string; name: string }[];
  /** Postal code before city on the same row (most of continental Europe). */
  postalFirst?: boolean;
  /** Region is optional (GB counties). */
  regionOptional?: boolean;
}

const US_STATES = "AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming";
const CA_PROVINCES = "AB Alberta|BC British Columbia|MB Manitoba|NB New Brunswick|NL Newfoundland and Labrador|NS Nova Scotia|NT Northwest Territories|NU Nunavut|ON Ontario|PE Prince Edward Island|QC Quebec|SK Saskatchewan|YT Yukon";
const AU_STATES = "ACT Australian Capital Territory|NSW New South Wales|NT Northern Territory|QLD Queensland|SA South Australia|TAS Tasmania|VIC Victoria|WA Western Australia";

const parse = (list: string) =>
  list.split("|").map((entry) => {
    const i = entry.indexOf(" ");
    return { code: entry.slice(0, i), name: entry.slice(i + 1) };
  });

/** Labels, order and validation per country. Extend or replace it through the `formats` prop. */
export const addressFormats: Record<string, AddressFormat> = {
  US: { name: "United States", postalLabel: "ZIP code", postalExample: "94107", postalPattern: "\\d{5}(-\\d{4})?", regionLabel: "State", regions: parse(US_STATES) },
  CA: { name: "Canada", postalLabel: "Postal code", postalExample: "K1A 0B1", postalPattern: "[A-Za-z]\\d[A-Za-z] ?\\d[A-Za-z]\\d", regionLabel: "Province", regions: parse(CA_PROVINCES) },
  GB: { name: "United Kingdom", postalLabel: "Postcode", postalExample: "SW1A 1AA", regionLabel: "County", regionOptional: true },
  ES: { name: "Spain", postalLabel: "Postal code", postalExample: "28013", postalPattern: "\\d{5}", regionLabel: "Province", postalFirst: true },
  FR: { name: "France", postalLabel: "Postal code", postalExample: "75001", postalPattern: "\\d{5}", regionLabel: null, postalFirst: true },
  DE: { name: "Germany", postalLabel: "Postcode", postalExample: "10115", postalPattern: "\\d{5}", regionLabel: null, postalFirst: true },
  IT: { name: "Italy", postalLabel: "CAP", postalExample: "00184", postalPattern: "\\d{5}", regionLabel: "Province", postalFirst: true },
  NL: { name: "Netherlands", postalLabel: "Postcode", postalExample: "1012 AB", postalPattern: "\\d{4} ?[A-Za-z]{2}", regionLabel: null, postalFirst: true },
  JP: { name: "Japan", postalLabel: "Postal code", postalExample: "100-0001", postalPattern: "\\d{3}-?\\d{4}", regionLabel: "Prefecture", postalFirst: true },
  AU: { name: "Australia", postalLabel: "Postcode", postalExample: "2000", postalPattern: "\\d{4}", regionLabel: "State or territory", regions: parse(AU_STATES) },
};

export type AddressField = "name" | "company" | "line1" | "line2" | "city" | "region" | "postalCode" | "country" | "phone";
export type AddressValue = Partial<Record<AddressField, string>>;

export interface AddressFormProps extends Omit<React.ComponentProps<"fieldset">, "onChange" | "defaultValue"> {
  /** Visible legend: "Shipping address". */
  legend?: React.ReactNode;
  /** Autocomplete section, so browsers fill the right address. Default "shipping". */
  section?: "shipping" | "billing";
  /** Prefix for input names: "shipping" → "shipping.line1". */
  namePrefix?: string;
  value?: AddressValue;
  defaultValue?: AddressValue;
  onValueChange?: (value: AddressValue) => void;
  /** Messages per field. A field with a message is marked invalid. */
  errors?: Partial<Record<AddressField, string>>;
  /** Countries offered, as codes of `formats`. Default: every format. */
  countries?: readonly string[];
  /** Override or extend the country formats. */
  formats?: Record<string, AddressFormat>;
  /** Fields to leave out. Default none. Phone and company are optional fields. */
  hide?: readonly ("company" | "line2" | "phone")[];
  /**
   * Every string, for translation: field labels, hints, placeholders. Country
   * names, postal and region labels come from `formats`. Defaults in defaultAddressFormLabels.
   */
  labels?: Partial<AddressFormLabels>;
}

export interface AddressFormLabels {
  /** The legend prop wins. */
  legend: string;
  optional: string;
  country: string;
  fullName: string;
  company: string;
  address: string;
  addressPlaceholder: string;
  line2: string;
  city: string;
  /** City label for Japanese addresses. */
  cityJapan: string;
  /** `region` is the format's region label ("State"). */
  selectRegion: (region: string) => string;
  postalExample: (example: string) => string;
  phone: string;
  phoneHint: string;
}

export const defaultAddressFormLabels: AddressFormLabels = {
  legend: "Shipping address",
  optional: "(optional)",
  country: "Country or region",
  fullName: "Full name",
  company: "Company",
  address: "Address",
  addressPlaceholder: "Street and number",
  line2: "Apartment, suite, floor",
  city: "City",
  cityJapan: "City, ward or town",
  selectRegion: (region) => `Select ${region.toLowerCase()}`,
  postalExample: (example) => `e.g. ${example}`,
  phone: "Phone",
  phoneHint: "Only for delivery questions.",
};

/**
 * A shipping or billing address that follows the country: the labels change
 * (State, Province, Postcode, CAP), so does the order of postal code and
 * city, and every input carries the autocomplete token browsers and password
 * managers fill from. Built from Field, Input and Select.
 */
export function AddressForm({
  legend: legendProp,
  section = "shipping",
  namePrefix,
  value: valueProp,
  defaultValue = { country: "US" },
  onValueChange,
  errors = {},
  countries,
  formats: formatsProp,
  hide = [],
  labels,
  className,
  ...props
}: AddressFormProps) {
  const t: AddressFormLabels = { ...defaultAddressFormLabels, ...labels };
  const legend = legendProp === undefined ? t.legend : legendProp;
  const formats = { ...addressFormats, ...formatsProp };
  const [internal, setInternal] = React.useState<AddressValue>(defaultValue);
  const value = valueProp ?? internal;
  const country = value.country && formats[value.country] ? value.country : "US";
  const format = formats[country]!;
  const codes = countries ?? Object.keys(formats);

  const set = (field: AddressField, next: string) => {
    const updated = { ...value, [field]: next };
    if (field === "country") updated.region = "";
    if (valueProp === undefined) setInternal(updated);
    onValueChange?.(updated);
  };

  const ac = (token: string) => `section-${section} ${section} ${token}`;
  const nameOf = (field: string) => (namePrefix ? `${namePrefix}.${field}` : field);
  const text = (field: AddressField, label: React.ReactNode, token: string, extra?: React.ComponentProps<typeof Input>, description?: React.ReactNode) => (
    <Field invalid={Boolean(errors[field])} data-field={field}>
      <FieldLabel>{label}</FieldLabel>
      <Input
        name={nameOf(field)}
        autoComplete={ac(token)}
        value={value[field] ?? ""}
        onChange={(event) => set(field, event.target.value)}
        {...extra}
      />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldError>{errors[field]}</FieldError>
    </Field>
  );
  const optional = <span className="font-normal text-muted-foreground">{t.optional}</span>;

  const postal = text("postalCode", format.postalLabel, "postal-code", {
    required: true,
    pattern: format.postalPattern,
    autoCapitalize: "characters",
    inputMode: format.postalExample && /^[\d-]+$/.test(format.postalExample) ? "numeric" : undefined,
  }, format.postalExample ? t.postalExample(format.postalExample) : undefined);
  const city = text("city", country === "JP" ? t.cityJapan : t.city, "address-level2", { required: true });

  let region: React.ReactNode = null;
  if (format.regionLabel) {
    region = format.regions ? (
      <Field invalid={Boolean(errors.region)} data-field="region">
        <FieldLabel>{format.regionLabel}</FieldLabel>
        <Select name={nameOf("region")} autoComplete={ac("address-level1")} required value={value.region || undefined} onValueChange={(v) => set("region", v)}>
          <SelectTrigger>
            <SelectValue placeholder={t.selectRegion(format.regionLabel)} />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {format.regions.map((r) => (
              <SelectItem key={r.code} value={r.code}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError>{errors.region}</FieldError>
      </Field>
    ) : (
      text("region", <>{format.regionLabel} {format.regionOptional ? optional : null}</>, "address-level1", { required: !format.regionOptional })
    );
  }

  return (
    <fieldset data-slot="address-form" data-country={country} className={cn("grid min-w-0 gap-4", className)} {...props}>
      {legend ? <legend className="mb-1 font-display text-heading-4">{legend}</legend> : null}
      <Field invalid={Boolean(errors.country)} data-field="country">
        <FieldLabel>{t.country}</FieldLabel>
        <Select name={nameOf("country")} autoComplete={ac("country")} value={country} onValueChange={(v) => set("country", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {codes.map((code) => (
              <SelectItem key={code} value={code}>
                {formats[code]?.name ?? code}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError>{errors.country}</FieldError>
      </Field>
      {text("name", t.fullName, "name", { required: true, autoCapitalize: "words" })}
      {hide.includes("company") ? null : text("company", <>{t.company} {optional}</>, "organization")}
      {text("line1", t.address, "address-line1", { required: true, placeholder: t.addressPlaceholder })}
      {hide.includes("line2") ? null : text("line2", <>{t.line2} {optional}</>, "address-line2")}
      <div className="grid gap-4 sm:grid-cols-2">
        {format.postalFirst ? (
          <>
            {postal}
            {city}
          </>
        ) : (
          <>
            {city}
            {postal}
          </>
        )}
      </div>
      {region}
      {hide.includes("phone")
        ? null
        : text("phone", <>{t.phone} {optional}</>, "tel", { type: "tel", inputMode: "tel" }, t.phoneHint)}
    </fieldset>
  );
}
