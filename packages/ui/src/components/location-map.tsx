"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ExternalLinkIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { SchematicMap, boundsAround, type LatLng, type MapAdapter, type MapMarker } from "./map-price-pins.tsx";

export interface NearbyPlace {
  id: string;
  label: React.ReactNode;
  /** "6 min walk", "1.2 km". */
  distance?: React.ReactNode;
  /** Any icon element. */
  icon?: React.ReactNode;
}

export interface MapLink {
  label: React.ReactNode;
  href: string;
}

export interface LocationMapProps extends Omit<React.ComponentProps<"div">, "title"> {
  position: LatLng;
  /** Hide the exact spot: a shaded circle instead of a pin. Default false. */
  approximate?: boolean;
  /** Radius of the approximate circle. Default 400 m. */
  radiusMeters?: number;
  /** "Sóller, Balearic Islands, Spain". */
  title?: React.ReactNode;
  /** A sentence about the area, or when the exact address unlocks. */
  description?: React.ReactNode;
  nearby?: readonly NearbyPlace[];
  /** "Open in Google Maps", "Open in Apple Maps". */
  links?: readonly MapLink[];
  /** Pin glyph. Default a small house. */
  pin?: React.ReactNode;
  /** The map engine. Default SchematicMap. */
  adapter?: MapAdapter;
  /** Width over height of the map. Default 16/9. */
  ratio?: number;
  /** Allow pan and zoom. Default true. */
  interactive?: boolean;
  labels?: { map?: string; nearby?: string; approximate?: string };
}

const House = () => (
  <svg viewBox="0 0 16 16" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-5">
    <path d="M2.5 7.5L8 3l5.5 4.5M4 6.5v6.5h8V6.5M6.5 13V9.5h3V13" />
  </svg>
);

/**
 * Where a place is: a map with a pin, or a shaded circle when the exact
 * spot stays private until booking, plus nearby places and "Open in maps"
 * links. Uses the same adapter contract as MapPricePins.
 */
export function LocationMap({
  position,
  approximate = false,
  radiusMeters: radiusProp = 400,
  title,
  description,
  nearby,
  links,
  pin,
  adapter: Adapter = SchematicMap,
  ratio = 16 / 9,
  interactive = true,
  labels: labelsProp,
  className,
  ...props
}: LocationMapProps) {
  const labels = { map: "Map of the location", nearby: "Nearby", approximate: "Exact location shared after booking", ...labelsProp };
  // A position that isn't a real coordinate (NaN, Infinity) has nowhere to draw: no map rather than a blank one of NaN shapes.
  const located = Number.isFinite(position?.lat) && Number.isFinite(position?.lng);
  const radiusMeters = Number.isFinite(radiusProp) && radiusProp > 0 ? radiusProp : 400;
  const circle = approximate ? { center: position, radiusMeters } : undefined;
  const bounds = React.useMemo(() => boundsAround([position], 0.2, { center: position, radiusMeters: radiusMeters * 3 }), [position, radiusMeters]);
  const markers: MapMarker[] = approximate
    ? []
    : [
        {
          id: "place",
          position,
          element: (
            <span data-slot="location-map-pin" className="mb-1 grid size-11 place-content-center rounded-full border-[3px] border-card bg-foreground text-background shadow-md [&_svg]:size-5 [&_[data-icon]]:size-5">
              {pin ?? <House />}
            </span>
          ),
        },
      ];
  return (
    <div data-slot="location-map" data-approximate={approximate || undefined} className={cn("@container flex flex-col gap-4", className)} {...props}>
      {located ? (
        <div className="relative w-full" style={{ aspectRatio: String(ratio) }}>
          <Adapter label={labels.map} markers={markers} circle={circle} bounds={bounds} interactive={interactive} className="absolute inset-0" />
        </div>
      ) : null}
      {title || description || approximate ? (
        <div className="flex flex-col gap-1">
          {title ? <p className="text-label">{title}</p> : null}
          {description ? <p className="max-w-[65ch] text-body-sm text-pretty text-muted-foreground">{description}</p> : null}
          {approximate && !description ? <p className="text-body-sm text-muted-foreground">{labels.approximate}</p> : null}
        </div>
      ) : null}
      {nearby?.length ? (
        <div className="flex flex-col gap-2">
          <p className="text-caption font-semibold text-muted-foreground">{labels.nearby}</p>
          <ul className="grid gap-x-6 gap-y-2 @lg:grid-cols-2">
            {nearby.map((n) => (
              <li key={n.id} className="flex items-center gap-3 text-body-sm">
                {n.icon ? (
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-content-center rounded-full bg-raised [&_svg]:size-4 [&_[data-icon]]:size-4">
                    {n.icon}
                  </span>
                ) : null}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span>{n.label}</span>
                  {n.distance ? <span className="text-caption text-muted-foreground tabular-nums">{n.distance}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {links?.length ? (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {links.map((l, i) => {
            // javascript:, data: and other unsafe schemes from data never become a link: the label stays as text.
            // Map-app schemes (geo:, maps:) carry no script, so they stay links.
            const href = /^\s*(geo|maps):/i.test(l.href ?? "") ? l.href.trim() : sanitizeUrl(l.href);
            return href ? (
              <a key={i} href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xs text-body-sm font-semibold underline decoration-primary decoration-2 underline-offset-4 focus-ring">
                {l.label}
                <ExternalLinkIcon className="size-3.5" />
              </a>
            ) : (
              <span key={i} data-slot="location-map-link-text" className="text-body-sm text-muted-foreground">
                {l.label}
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
