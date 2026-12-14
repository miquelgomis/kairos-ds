"use client";

import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Icon,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@kairos-ds/ui";
import { Heart, Inbox, Search, Settings, Trash2 } from "lucide-react";
import type { ComponentProps } from "react";

/* Five sources, one contract. None of these is special-cased by Kairos. */

/** Heroicons-style: copied inline SVG, 24px grid, 1.5 stroke. */
export function HeroBell(props: ComponentProps<"svg">) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
    </svg>
  );
}

/** Phosphor-style: a filled glyph on a 256 grid. */
export function PhStar(props: ComponentProps<"svg">) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M234.5 114.38l-45.1 39.36 13.51 58.6a16 16 0 0 1-23.84 17.34l-51.11-31-51 31a16 16 0 0 1-23.84-17.34l13.49-58.54-45.11-39.42a16 16 0 0 1 9.11-28.06l59.46-5.15 23.21-55.36a15.95 15.95 0 0 1 29.44 0L166 81.17l59.44 5.15a16 16 0 0 1 9.11 28.06Z" />
    </svg>
  );
}

/** An image icon: a made-up payment brand mark as a data URI (it could be any URL). */
export const brandMark = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#1d6b4f"/><path d="M11 24V8h6.5a5 5 0 0 1 0 10H11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
)}`;

/** Material Symbols: a ligature in an icon font, wrapped by <Icon name font>. */
export function Material({ name, label }: { name: string; label?: string }) {
  return <Icon name={name} font="material-symbols-rounded" label={label} />;
}

export function SourcesRow() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-body">
      <span className="flex items-center gap-2"><Icon as={Heart} /> lucide</span>
      <span className="flex items-center gap-2"><Icon as={HeroBell} /> heroicons</span>
      <span className="flex items-center gap-2"><Icon as={PhStar} /> phosphor</span>
      <span className="flex items-center gap-2"><Material name="home" /> Material Symbols</span>
      <span className="flex items-center gap-2"><Icon src={brandMark} /> an image</span>
    </div>
  );
}

export function ButtonsGallery() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button startIcon={<Heart />}>Save</Button>
      <Button variant="outline" startIcon={<HeroBell />}>Notify me</Button>
      <Button variant="secondary" startIcon={<PhStar />}>Star</Button>
      <Button variant="outline" startIcon={<Material name="local_shipping" />}>Ship</Button>
      <Button variant="outline" startIcon={<Icon src={brandMark} />}>Pay with PinePay</Button>
      <Button size="icon" variant="ghost" aria-label="Settings">
        <Material name="settings" />
      </Button>
      <Button size="icon-sm" variant="outline" aria-label="Delete">
        <Trash2 />
      </Button>
      <Button size="lg" startIcon={<Heart />}>Large, 20px icon</Button>
    </div>
  );
}

export function TabsGallery() {
  return (
    <Tabs defaultValue="inbox" className="w-full max-w-lg">
      <TabsList aria-label="Mail">
        <TabsTrigger value="inbox" startIcon={<Inbox />} endIcon={<Badge className="h-5 px-1.5">12</Badge>}>
          Inbox
        </TabsTrigger>
        <TabsTrigger value="starred" startIcon={<PhStar />}>Starred</TabsTrigger>
        <TabsTrigger value="drafts" startIcon={<Material name="draft" />}>Drafts</TabsTrigger>
        <TabsTrigger value="settings" aria-label="Settings">
          <Settings />
        </TabsTrigger>
      </TabsList>
      <TabsContent value="inbox" className="text-body-sm text-muted-foreground">Twelve unread.</TabsContent>
      <TabsContent value="starred" className="text-body-sm text-muted-foreground">Nothing starred yet.</TabsContent>
      <TabsContent value="drafts" className="text-body-sm text-muted-foreground">Two drafts.</TabsContent>
      <TabsContent value="settings" className="text-body-sm text-muted-foreground">Mail settings.</TabsContent>
    </Tabs>
  );
}

export function BadgesGallery() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge startIcon={<Heart />}>Favourite</Badge>
      <Badge variant="success" startIcon={<Material name="check_circle" />}>Paid</Badge>
      <Badge variant="outline" startIcon={<Icon src={brandMark} />}>PinePay</Badge>
      <Badge variant="ai" startIcon={<PhStar />}>Generated</Badge>
    </div>
  );
}

export function InputsGallery() {
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Input type="search" aria-label="Search orders" placeholder="Search orders" startIcon={<Search />} />
      <Input aria-label="Tracking number" placeholder="Tracking number" startIcon={<Material name="local_shipping" />} endIcon={<HeroBell />} />
    </div>
  );
}

export function MenuSelectGallery() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Actions</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuItem startIcon={<Heart />}>Add to favourites</DropdownMenuItem>
          <DropdownMenuItem startIcon={<HeroBell />}>Turn on alerts</DropdownMenuItem>
          <DropdownMenuItem startIcon={<Material name="share" />}>Share</DropdownMenuItem>
          <DropdownMenuItem startIcon={<Icon src={brandMark} />}>Open in PinePay</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" startIcon={<Trash2 />}>Delete order</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Select defaultValue="card">
        <SelectTrigger aria-label="Payment method" className="w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="card" startIcon={<Material name="credit_card" />}>Card</SelectItem>
          <SelectItem value="stripe" startIcon={<Icon src={brandMark} />}>PinePay</SelectItem>
          <SelectItem value="transfer" startIcon={<HeroBell />} endIcon="1–2 days">Bank transfer</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

export function SizesGallery() {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-5">
        {(["xs", "sm", "md", "lg", "xl", "2xl"] as const).map((s) => (
          <span key={s} className="grid justify-items-center gap-1 text-caption text-muted-foreground">
            <Icon as={Heart} size={s} className="text-foreground" />
            {s}
          </span>
        ))}
      </div>
      <p className="font-display text-heading-3">
        Inline <Icon as={PhStar} size="em" /> follows the text, <Material name="bolt" /> fonts too.
      </p>
    </div>
  );
}
