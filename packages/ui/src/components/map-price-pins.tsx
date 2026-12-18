"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatCurrency } from "../lib/format.ts";
import { MinusIcon, PlusIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";

/* -------------------------------------------------------------------------------------------------
 * Provider-agnostic map contract
 * -----------------------------------------------------------------------------------------------*/

export interface LatLng {
  lat: number;
  lng: number;
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface MapMarker {
  id: string;
  position: LatLng;
  /** A DOM element to place at the position (a price pin, a house). The adapter anchors it by its bottom centre. */
  element: React.ReactNode;
  zIndex?: number;
}

export interface MapCircle {
  center: LatLng;
  radiusMeters: number;
}

/**
 * What every map adapter receives. Write one per engine: MapLibre GL
 * (`new maplibregl.Marker({ element })` + a React portal per marker),
 * Google Maps (`AdvancedMarkerElement` with `content`), Leaflet
 * (`L.marker` + `divIcon`). Kairos ships `SchematicMap`, a dependency-free
 * stand-in for demos, tests and offline previews.
 */
export interface MapAdapterProps {
  markers: readonly MapMarker[];
  /** Fit the view to these bounds whenever they change. */
  bounds?: MapBounds;
  /** A shaded radius: approximate locations. */
  circle?: MapCircle;
  /** Called after the person pans or zooms, with the visible area. */
  onBoundsChange?: (bounds: MapBounds) => void;
  /** Accessible name of the map region. */
  label: string;
  /** Overlays above the map: toggles, cards. Positioned by you. */
  children?: React.ReactNode;
  className?: string;
  /** Allow panning and zooming. Default true. */
  interactive?: boolean;
}

export type MapAdapter = React.ComponentType<MapAdapterProps>;

/** Bounds around points (and a circle), padded so pins never sit on the edge. */
export function boundsAround(points: readonly LatLng[], pad = 0.2, circle?: MapCircle): MapBounds {
  const all = [...points];
  if (circle) {
    const dLat = circle.radiusMeters / 111_320;
    const dLng = dLat / Math.cos((circle.center.lat * Math.PI) / 180);
    all.push({ lat: circle.center.lat + dLat, lng: circle.center.lng + dLng }, { lat: circle.center.lat - dLat, lng: circle.center.lng - dLng });
  }
  if (!all.length) return { north: 1, south: -1, east: 1, west: -1 };
  let north = -90, south = 90, east = -180, west = 180;
  for (const p of all) {
    north = Math.max(north, p.lat);
    south = Math.min(south, p.lat);
    east = Math.max(east, p.lng);
    west = Math.min(west, p.lng);
  }
  const latPad = Math.max((north - south) * pad, 0.002);
  const lngPad = Math.max((east - west) * pad, 0.002);
  return { north: north + latPad, south: south - latPad, east: east + lngPad, west: west - lngPad };
}

/* -------------------------------------------------------------------------------------------------
 * SchematicMap: no tiles, no network, no dependency
 * -----------------------------------------------------------------------------------------------*/

function seeded(seed: number) {
  let s = Math.floor(Math.abs(seed * 1e6)) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export interface SchematicMapLabels {
  zoomIn: string;
  zoomOut: string;
  roledescription: string;
  keyboardHint: string;
}

/**
 * A drawn city plan (streets, a river, a park) in theme colours, with
 * markers placed by latitude and longitude. Drag or use the arrow keys to
 * pan, + and − to zoom. A stand-in for a real map engine in demos and
 * tests; swap it for a MapLibre or Google Maps adapter in production.
 */
export function SchematicMap({
  markers,
  bounds: boundsProp,
  circle,
  onBoundsChange,
  label,
  children,
  className,
  interactive = true,
  labels: labelsProp,
}: MapAdapterProps & { labels?: Partial<SchematicMapLabels> }) {
  const labels = { zoomIn: "Zoom in", zoomOut: "Zoom out", roledescription: "map", keyboardHint: "Arrow keys pan, plus and minus zoom.", ...labelsProp };
  const fitBounds = () => boundsProp ?? boundsAround(markers.map((m) => m.position), 0.2, circle);
  // Refit only when the requested bounds change, not when markers move; the view follows a refit.
  const baseKey = [boundsProp?.north, boundsProp?.south, boundsProp?.east, boundsProp?.west, markers.length === 0, circle?.center.lat].join("|");
  const [fitted, setFitted] = React.useState(() => ({ key: baseKey, bounds: fitBounds() }));
  const [view, setView] = React.useState(fitted.bounds);
  if (fitted.key !== baseKey) {
    const bounds = fitBounds();
    setFitted({ key: baseKey, bounds });
    setView(bounds);
  }
  const base = fitted.bounds;
  const surface = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ x: number; y: number; view: MapBounds } | null>(null);
  const hintId = React.useId();

  const commit = (next: MapBounds) => {
    setView(next);
    onBoundsChange?.(next);
  };
  const zoom = (factor: number) => {
    const cLat = (view.north + view.south) / 2;
    const cLng = (view.east + view.west) / 2;
    const hLat = ((view.north - view.south) / 2) * factor;
    const hLng = ((view.east - view.west) / 2) * factor;
    commit({ north: cLat + hLat, south: cLat - hLat, east: cLng + hLng, west: cLng - hLng });
  };
  const pan = (dx: number, dy: number, from: MapBounds = view) => {
    const lng = (from.east - from.west) * dx;
    const lat = (from.north - from.south) * dy;
    return { north: from.north + lat, south: from.south + lat, east: from.east - lng, west: from.west - lng };
  };

  const x = (lng: number) => ((lng - view.west) / (view.east - view.west)) * 100;
  const y = (lat: number) => ((view.north - lat) / (view.north - view.south)) * 100;

  // Decor in world coordinates around the first view, so it moves with pans and zooms.
  const decor = React.useMemo(() => {
    const r = seeded(base.north + base.east);
    const cLat = (base.north + base.south) / 2;
    const cLng = (base.east + base.west) / 2;
    const sLat = (base.north - base.south) / 7;
    const sLng = (base.east - base.west) / 9;
    const streets: { a: LatLng; b: LatLng; major: boolean }[] = [];
    for (let i = -14; i <= 14; i++) {
      const tilt = (r() - 0.5) * sLng * 0.6;
      const lng = cLng + i * sLng + (r() - 0.5) * sLng * 0.3;
      streets.push({ a: { lat: cLat + sLat * 20, lng: lng - tilt }, b: { lat: cLat - sLat * 20, lng: lng + tilt }, major: i % 4 === 0 });
      const tiltL = (r() - 0.5) * sLat * 0.6;
      const lat = cLat + i * sLat + (r() - 0.5) * sLat * 0.3;
      streets.push({ a: { lat: lat - tiltL, lng: cLng - sLng * 20 }, b: { lat: lat + tiltL, lng: cLng + sLng * 20 }, major: i % 3 === 0 });
    }
    const river: LatLng[] = [];
    const phase = r() * 6;
    for (let t = -20; t <= 20; t += 0.5) river.push({ lat: cLat - sLat * 2.2 + Math.sin(t / 2.2 + phase) * sLat * 1.2, lng: cLng + t * sLng });
    const park = { lat: cLat + sLat * (1 + r() * 1.5), lng: cLng - sLng * (2 + r() * 2), h: sLat * 1.6, w: sLng * 2.2 };
    return { streets, river, park };
  }, [base]);

  const circleShape = circle
    ? (() => {
        const dLat = circle.radiusMeters / 111_320;
        const dLng = dLat / Math.cos((circle.center.lat * Math.PI) / 180);
        return { cx: x(circle.center.lng), cy: y(circle.center.lat), rx: x(circle.center.lng + dLng) - x(circle.center.lng), ry: y(circle.center.lat - dLat) - y(circle.center.lat) };
      })()
    : null;

  return (
    <div
      data-slot="schematic-map"
      className={cn("relative isolate overflow-hidden rounded-2xl border border-border bg-raised select-none", className)}
    >
      <div
        ref={surface}
        role="region"
        aria-roledescription={labels.roledescription}
        aria-label={label}
        aria-describedby={interactive ? hintId : undefined}
        tabIndex={interactive ? 0 : undefined}
        className={cn("absolute inset-0 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring", interactive && "cursor-grab touch-none active:cursor-grabbing")}
        onPointerDown={(e) => {
          if (!interactive || (e.target as HTMLElement).closest("button,a,input")) return;
          drag.current = { x: e.clientX, y: e.clientY, view };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          const el = surface.current;
          if (!d || !el) return;
          setView(pan((e.clientX - d.x) / el.clientWidth, (e.clientY - d.y) / el.clientHeight, d.view));
        }}
        onPointerUp={() => {
          if (!drag.current) return;
          drag.current = null;
          onBoundsChange?.(view);
        }}
        onKeyDown={(e) => {
          if (!interactive || e.target !== e.currentTarget) return;
          const step = 0.15;
          const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
          if (moves[e.key]) {
            e.preventDefault();
            commit(pan(moves[e.key]![0], moves[e.key]![1]));
          } else if (e.key === "+" || e.key === "=") {
            e.preventDefault();
            zoom(1 / 1.5);
          } else if (e.key === "-") {
            e.preventDefault();
            zoom(1.5);
          }
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <rect
            x={x(decor.park.lng)}
            y={y(decor.park.lat)}
            width={x(decor.park.lng + decor.park.w) - x(decor.park.lng)}
            height={y(decor.park.lat - decor.park.h) - y(decor.park.lat)}
            rx={1}
            className="fill-success/15"
          />
          <polyline
            points={decor.river.map((p) => `${x(p.lng)},${y(p.lat)}`).join(" ")}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth={14}
            strokeLinecap="round"
            className="stroke-info/20"
          />
          {decor.streets.map((s, i) => (
            <line
              key={i}
              x1={x(s.a.lng)}
              y1={y(s.a.lat)}
              x2={x(s.b.lng)}
              y2={y(s.b.lat)}
              vectorEffect="non-scaling-stroke"
              strokeWidth={s.major ? 5 : 2}
              className="stroke-card"
            />
          ))}
          {circleShape ? (
            <ellipse
              cx={circleShape.cx}
              cy={circleShape.cy}
              rx={Math.abs(circleShape.rx)}
              ry={Math.abs(circleShape.ry)}
              vectorEffect="non-scaling-stroke"
              strokeWidth={2}
              className="fill-foreground/10 stroke-foreground/40"
            />
          ) : null}
        </svg>
        {interactive ? (
          <span id={hintId} className="sr-only">
            {labels.keyboardHint}
          </span>
        ) : null}
        {markers.map((m) => {
          const left = x(m.position.lng);
          const top = y(m.position.lat);
          if (left < -5 || left > 105 || top < -5 || top > 105) return null;
          return (
            <div
              key={m.id}
              data-slot="map-marker"
              className="absolute -translate-x-1/2 -translate-y-full"
              style={{ left: `${left}%`, top: `${top}%`, zIndex: m.zIndex ?? 1 }}
            >
              {m.element}
            </div>
          );
        })}
      </div>
      {interactive ? (
        <div className="absolute end-3 top-3 z-10 flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <button type="button" aria-label={labels.zoomIn} onClick={() => zoom(1 / 1.5)} className="grid size-9 place-content-center transition-colors motion-hover hover:bg-accent focus-ring focus-visible:-outline-offset-2">
            <PlusIcon className="size-4" />
          </button>
          <span aria-hidden="true" className="h-px bg-border" />
          <button type="button" aria-label={labels.zoomOut} onClick={() => zoom(1.5)} className="grid size-9 place-content-center transition-colors motion-hover hover:bg-accent focus-ring focus-visible:-outline-offset-2">
            <MinusIcon className="size-4" />
          </button>
        </div>
      ) : null}
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * MapPricePins
 * -----------------------------------------------------------------------------------------------*/

export interface MapPriceItem {
  id: string;
  position: LatLng;
  price: number;
  /** Names the pin for screen readers: "Casa Azul, €120". */
  name: string;
  favourite?: boolean;
  /** Already opened in this session: quieter. */
  visited?: boolean;
}

export interface MapPricePinsLabels {
  map: string;
  searchAsMove: string;
  cluster: (n: number) => string;
  favourite: string;
}

export const defaultMapPricePinsLabels: MapPricePinsLabels = {
  map: "Map of results",
  searchAsMove: "Search as I move the map",
  cluster: (n) => `${n} places. Zoom in`,
  favourite: "saved",
};

export interface MapPricePinsProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  items: readonly MapPriceItem[];
  currency?: string;
  /** The pin whose card is open. */
  selectedId?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** Hover sync with the result list: the pin of the hovered card lifts. */
  activeId?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** The card shown over the map for the selected pin. */
  renderCard?: (item: MapPriceItem) => React.ReactNode;
  /** Group pins that would overlap. Default true. */
  cluster?: boolean;
  /** Show the "Search as I move the map" toggle. */
  searchAsMove?: boolean;
  onSearchAsMoveChange?: (on: boolean) => void;
  /** The visible area after a pan or zoom: refetch results when searchAsMove is on. */
  onBoundsChange?: (bounds: MapBounds) => void;
  /** The map engine. Default SchematicMap. */
  adapter?: MapAdapter;
  /** Icon in favourited pins. Default a small heart. */
  favouriteIcon?: React.ReactNode;
  labels?: Partial<MapPricePinsLabels>;
  locale?: string;
}

const Heart = () => (
  <svg viewBox="0 0 16 16" width={12} height={12} aria-hidden="true" className="size-3 fill-current">
    <path d="M8 13.5S2 10 2 6a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.5z" />
  </svg>
);

/**
 * Results on a map as price pills: selected, hovered from the list, visited
 * and saved states, clusters that zoom in, a card for the selected place and
 * "Search as I move the map". The map engine plugs in through `adapter`.
 */
export function MapPricePins({
  items,
  currency: currencyProp,
  selectedId,
  onSelectedChange,
  activeId,
  onActiveChange,
  renderCard,
  cluster = true,
  searchAsMove,
  onSearchAsMoveChange,
  onBoundsChange,
  adapter: Adapter = SchematicMap,
  favouriteIcon,
  labels: labelsProp,
  locale,
  className,
  ...props
}: MapPricePinsProps) {
  const labels = { ...defaultMapPricePinsLabels, ...labelsProp };
  const ctx = useLocale(locale);
  const currency = currencyProp ?? ctx.currency;
  const money = (n: number) => formatCurrency(n, currency, ctx.locale, { maximumFractionDigits: 0, minimumFractionDigits: 0 });
  const initial = React.useMemo(() => boundsAround(items.map((i) => i.position)), [items]);
  const [fit, setFit] = React.useState<MapBounds>(initial);
  const [view, setView] = React.useState<MapBounds>(initial);
  // New items refit the map.
  const [fittedTo, setFittedTo] = React.useState(initial);
  if (fittedTo !== initial) {
    setFittedTo(initial);
    setFit(initial);
    setView(initial);
  }

  // Grid clustering in the current view: pins closer than ~1/8 of the width merge.
  const groups = React.useMemo(() => {
    if (!cluster) return items.map((i) => [i]);
    const cellLng = (view.east - view.west) / 8;
    const cellLat = (view.north - view.south) / 10;
    const cells = new Map<string, MapPriceItem[]>();
    for (const it of items) {
      const key = `${Math.floor(it.position.lng / cellLng)}:${Math.floor(it.position.lat / cellLat)}`;
      cells.set(key, [...(cells.get(key) ?? []), it]);
    }
    return [...cells.values()].flatMap((g) => (g.some((i) => i.id === selectedId) ? g.map((i) => [i]) : [g]));
  }, [items, view, cluster, selectedId]);

  const markers: MapMarker[] = groups.map((g) => {
    if (g.length > 1) {
      const center = { lat: g.reduce((s, i) => s + i.position.lat, 0) / g.length, lng: g.reduce((s, i) => s + i.position.lng, 0) / g.length };
      return {
        id: `cluster-${g.map((i) => i.id).join("-")}`,
        position: center,
        zIndex: 2,
        element: (
          <button
            type="button"
            data-slot="map-price-cluster"
            aria-label={labels.cluster(g.length)}
            onClick={() => {
              const b = boundsAround(g.map((i) => i.position), 0.35);
              setFit(b);
              setView(b);
            }}
            className="pressable focus-ring mb-1 grid size-10 place-content-center rounded-full border-2 border-card bg-foreground text-label text-background shadow-sm tabular-nums"
          >
            {g.length}
          </button>
        ),
      };
    }
    const it = g[0]!;
    // A price that isn't a finite number is no price: the pin shows "—" and its name says none, never "$NaN".
    const price = Number.isFinite(it.price) ? money(it.price) : null;
    const selected = it.id === selectedId;
    const active = it.id === activeId;
    return {
      id: it.id,
      position: it.position,
      zIndex: selected ? 5 : active ? 4 : 3,
      element: (
        <button
          type="button"
          data-slot="map-price-pin"
          data-state={selected ? "selected" : active ? "active" : it.visited ? "visited" : "idle"}
          data-favourite={it.favourite || undefined}
          aria-pressed={selected}
          aria-label={`${it.name}${price ? `, ${price}` : ""}${it.favourite ? `, ${labels.favourite}` : ""}`}
          onClick={() => onSelectedChange?.(selected ? null : it.id)}
          onPointerEnter={() => onActiveChange?.(it.id)}
          onPointerLeave={() => onActiveChange?.(null)}
          onFocus={() => onActiveChange?.(it.id)}
          onBlur={() => onActiveChange?.(null)}
          className={cn(
            "pressable focus-ring relative mb-1.5 inline-flex h-7 items-center gap-1 rounded-full border border-border bg-card px-2.5 text-caption font-bold whitespace-nowrap text-foreground shadow-sm tabular-nums",
            "transition-[background-color,color,scale,box-shadow] motion-hover hover:scale-110 hover:shadow-md",
            // The tail: a small notch under the pill points at the place.
            "after:absolute after:start-1/2 after:top-full after:-ms-1 after:size-2 after:-translate-y-1 after:rotate-45 after:border-e after:border-b after:border-inherit after:bg-inherit",
            it.visited && "bg-raised text-muted-foreground",
            active && "scale-110 border-foreground bg-foreground text-background shadow-md",
            selected && "scale-110 border-highlight bg-highlight text-highlight-foreground shadow-md",
          )}
        >
          {it.favourite ? (favouriteIcon ?? <Heart />) : null}
          {price ?? "—"}
        </button>
      ),
    };
  });

  const selectedItem = items.find((i) => i.id === selectedId);
  return (
    <div data-slot="map-price-pins" className={cn("relative", className)} {...props}>
      <Adapter
        label={labels.map}
        markers={markers}
        bounds={fit}
        onBoundsChange={(b) => {
          setView(b);
          onBoundsChange?.(b);
        }}
        className="size-full"
      >
        {onSearchAsMoveChange ? (
          <label className="absolute start-1/2 top-3 z-10 flex h-9 -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-body-sm font-semibold whitespace-nowrap shadow-sm rtl:translate-x-1/2 has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
            <input type="checkbox" checked={!!searchAsMove} onChange={(e) => onSearchAsMoveChange(e.target.checked)} className="size-4 accent-primary" />
            {labels.searchAsMove}
          </label>
        ) : null}
        {selectedItem && renderCard ? (
          <div data-slot="map-price-card" className="absolute inset-x-3 bottom-3 z-10 mx-auto max-w-sm animate-snap-in">
            {renderCard(selectedItem)}
          </div>
        ) : null}
      </Adapter>
    </div>
  );
}

export interface MapListToggleProps extends React.ComponentProps<"button"> {
  /** What the button switches to. */
  showing: "list" | "map";
  icon?: React.ReactNode;
  labels?: { showMap?: string; showList?: string };
}

/** The floating "Show map" / "Show list" pill for phones. */
export function MapListToggle({ showing, icon, labels, className, ...props }: MapListToggleProps) {
  const l = { showMap: "Show map", showList: "Show list", ...labels };
  return (
    <button
      type="button"
      data-slot="map-list-toggle"
      data-showing={showing}
      className={cn(
        "pressable focus-ring inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-label text-ink-foreground shadow-md",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    >
      {showing === "list" ? l.showMap : l.showList}
      {icon}
    </button>
  );
}
