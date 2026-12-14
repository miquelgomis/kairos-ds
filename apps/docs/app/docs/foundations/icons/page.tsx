import type { Metadata } from "next";
import { metadataFor } from "../../../../lib/seo";
import { Preview } from "../../_components/preview";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";
import { BadgesGallery, ButtonsGallery, InputsGallery, MenuSelectGallery, SizesGallery, SourcesRow, TabsGallery } from "./icon-gallery";

export const metadata: Metadata = metadataFor("/docs/foundations/icons");

const sourcesCode = `import { Heart } from "lucide-react";
import { BellIcon } from "@heroicons/react/24/outline";
import { Star } from "@phosphor-icons/react";
import { Icon } from "@kairos-ds/ui";

<Icon as={Heart} />                                   // a component
<Icon as={BellIcon} />                                // heroicons
<Icon as={<Star weight="fill" />} />                   // an element
<Icon name="home" font="material-symbols-rounded" />  // an icon font
<Icon src="/brand/pinepay.svg" label="PinePay" />     // an image`;

const buttonsCode = `<Button startIcon={<Heart />}>Save</Button>
<Button variant="outline" startIcon={<BellIcon />}>Notify me</Button>
<Button variant="outline" startIcon={<Icon name="local_shipping" font="material-symbols-rounded" />}>Ship</Button>
<Button variant="outline" startIcon={<Icon src="/brand/pinepay.svg" />}>Pay with PinePay</Button>

// Icon-only: the button needs a name. Kairos warns in development when it has none.
<Button size="icon" variant="ghost" aria-label="Settings">
  <Icon name="settings" font="material-symbols-rounded" />
</Button>`;

const tabsCode = `<TabsTrigger value="inbox" startIcon={<Inbox />} endIcon={<Badge>12</Badge>}>Inbox</TabsTrigger>
<TabsTrigger value="drafts" startIcon={<Icon name="draft" font="material-symbols-rounded" />}>Drafts</TabsTrigger>
<TabsTrigger value="settings" aria-label="Settings"><Settings /></TabsTrigger>`;

const badgesCode = `<Badge startIcon={<Heart />}>Favourite</Badge>
<Badge variant="success" startIcon={<Icon name="check_circle" font="material-symbols-rounded" />}>Paid</Badge>
<Badge variant="outline" startIcon={<Icon src="/brand/pinepay.svg" />}>PinePay</Badge>`;

const inputsCode = `<Input type="search" aria-label="Search orders" startIcon={<Search />} />
<Input aria-label="Tracking number" startIcon={<Icon name="local_shipping" font="material-symbols-rounded" />} endIcon={<BellIcon />} />`;

const menuCode = `<DropdownMenuItem startIcon={<Heart />}>Add to favourites</DropdownMenuItem>
<DropdownMenuItem startIcon={<Icon name="share" font="material-symbols-rounded" />}>Share</DropdownMenuItem>
<DropdownMenuItem variant="destructive" startIcon={<Trash2 />}>Delete order</DropdownMenuItem>

<SelectItem value="card" startIcon={<Icon name="credit_card" font="material-symbols-rounded" />}>Card</SelectItem>
<SelectItem value="transfer" startIcon={<BellIcon />} endIcon="1–2 days">Bank transfer</SelectItem>`;

const hostCode = `import { iconHost } from "@kairos-ds/ui";

// Your own component that holds icons: any svg or [data-icon] child without a size-* class gets 16px.
<nav className={cn("flex items-center gap-2", iconHost)}>…</nav>`;

const sizesCode = `<Icon as={Heart} size="lg" />          // 20px
<Icon as={Heart} size={18} />          // px
<Icon as={Star} size="em" />           // follows the text
<Heart className="size-6" />           // your own size-* class always wins`;

export default function IconsPage() {
  return (
    <article>
      {/* The Material Symbols font, for the examples on this page only. In your app, load the font you use. */}
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300..500,0..1,0&display=block"
      />
      <PageHeader
        overline="Foundations"
        title="Icons: bring your own"
        lead="Kairos ships no icon set. Every button, tab, badge, input, menu and select takes the icons you already use: lucide, heroicons, phosphor, tabler, an icon font, an inline SVG or an image."
      />

      <Section id="sources" title="Any source">
        <p>
          Pass an icon as a React node. Plain SVGs (lucide, heroicons, phosphor, tabler, your own) work as they are. Anything
          that is not an <Code>&lt;svg&gt;</Code>, such as a Material Symbols glyph or an <Code>&lt;img&gt;</Code>, goes through{" "}
          <Code>&lt;Icon&gt;</Code>, which marks it with <Code>data-icon</Code> so components size it like an SVG.
        </p>
        <Preview label="Five icon sources" code={sourcesCode}>
          <SourcesRow />
        </Preview>
      </Section>

      <Section id="components" title="In components">
        <p>
          Where position matters, components have explicit slots: <Code>startIcon</Code> and <Code>endIcon</Code> on Button,
          Badge, Input, TabsTrigger, SelectItem and every DropdownMenu item. Icons placed as children keep working too.
        </p>
        <Preview label="Buttons" code={buttonsCode}>
          <ButtonsGallery />
        </Preview>
        <Preview label="Tabs" code={tabsCode}>
          <TabsGallery />
        </Preview>
        <Preview label="Badges" code={badgesCode}>
          <BadgesGallery />
        </Preview>
        <Preview label="Input adornments" code={inputsCode}>
          <InputsGallery />
        </Preview>
        <Preview label="Menus and selects" code={menuCode}>
          <MenuSelectGallery />
        </Preview>
      </Section>

      <Section id="sizing" title="Sizing">
        <p>
          The host decides the size, so an icon matches the text it sits next to. You never size icons inside Kairos
          components unless you want to break the rule on purpose, and then a <Code>size-*</Code> class wins.
        </p>
        <DataTable
          caption="Icon sizes by host"
          widths={["14rem", "6rem", "auto"]}
          head={["Host", "Size", "Why"]}
          rows={[
            ["Badge, Tag sm, Kbd, tooltips", "12px", "Caption text."],
            ["Button sm, Tag md, small toolbars", "14px", "Body-sm and label text."],
            ["Button md, tabs, inputs, menu rows, select items", "16px", "The default: body text."],
            ["Button lg, FAB, result marks, choice-card tiles", "20px", "44px controls and display text."],
          ]}
        />
        <Preview label="Icon sizes" code={sizesCode}>
          <SizesGallery />
        </Preview>
        <p>
          Building your own component? Put <Code>iconHost</Code> (or <Code>iconHostXs</Code>, <Code>iconHostSm</Code>,{" "}
          <Code>iconHostLg</Code>) on the element that holds icons and it follows the same rule.
        </p>
        <Preview label="Your own icon host" code={hostCode}>
          <p className="text-body-sm text-muted-foreground">The recipe is a class string; nothing renders here.</p>
        </Preview>
      </Section>

      <Section id="accessibility" title="Accessibility">
        <ul className="grid list-disc gap-2 ps-5">
          <li>
            <strong>Decorative by default.</strong> Icons next to text are hidden from screen readers: the text says it.{" "}
            <Code>startIcon</Code> and <Code>endIcon</Code> are wrapped in <Code>aria-hidden</Code>, and <Code>&lt;Icon&gt;</Code>{" "}
            sets it for you (images get <Code>alt=""</Code>).
          </li>
          <li>
            <strong>Icon-only controls need a name.</strong> Give them <Code>aria-label</Code> (or visually hidden text).
            Button sizes <Code>icon-sm</Code>, <Code>icon</Code> and <Code>icon-lg</Code>, and Fab, warn in the console during
            development when the name is missing.
          </li>
          <li>
            <strong>Meaningful icons get a label.</strong> A status shown only as an icon is{" "}
            <Code>&lt;Icon as={"{CircleAlert}"} label="Failed" /&gt;</Code>, which becomes <Code>role="img"</Code> with that name.
          </li>
          <li>
            <strong>Icon fonts read their ligature.</strong> A bare <Code>&lt;span&gt;home&lt;/span&gt;</Code> is spoken as
            “home” and translated by the browser. <Code>&lt;Icon name font&gt;</Code> hides it and sets <Code>translate="no"</Code>.
          </li>
          <li>
            <strong>Colour comes from the text.</strong> Icons use <Code>currentColor</Code>; use <Code>tone</Code> on{" "}
            <Code>&lt;Icon&gt;</Code> for status colours, never pink for decoration.
          </li>
        </ul>
      </Section>

      <Section id="kairos-glyphs" title="Kairos's own glyphs">
        <p>
          A few components need a mark of their own (a chevron, a check, a close cross). Those live in{" "}
          <Code>lib/icons.tsx</Code>: drawn on a 16px grid with a 1.5 stroke, round caps and joins, <Code>currentColor</Code>,{" "}
          <Code>aria-hidden</Code>, and 16px width and height attributes so they never collapse even outside a host. They are
          inline, so the package has no icon dependency. Wherever a component shows one of them as content (not as its
          own chrome), it also accepts yours.
        </p>
      </Section>

      <Pager href="/docs/foundations/icons" />
    </article>
  );
}
