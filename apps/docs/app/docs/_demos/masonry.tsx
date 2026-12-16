"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Badge,
  Blockquote,
  Card,
  CardContent,
  CardDescription,
  CardEyebrow,
  CardFooter,
  CardHeader,
  CardMedia,
  CardTitle,
  Checkbox,
  Heading,
  Masonry,
  MasonryImage,
  MasonryItem,
  Progress,
  Rating,
  Stat,
  StatDelta,
  StatLabel,
  StatSparkline,
  StatValue,
  Text,
} from "@kairos-ds/ui";
import { photo } from "./media";

/** A week of photos at mixed ratios; two are featured, Google Photos-style. */
const shots = [
  { seed: "harbour-dawn", w: 1200, h: 1500, alt: "Fishing boats against the harbour wall at dawn", featured: true },
  { seed: "tiles-blue", w: 1200, h: 1200, alt: "Blue and white azulejo tiles on a stairwell" },
  { seed: "market-oranges", w: 1200, h: 800, alt: "Crates of oranges at the morning market" },
  { seed: "tram-28", w: 1000, h: 1500, alt: "A yellow tram climbing a narrow street" },
  { seed: "bridge-iron", w: 1600, h: 900, alt: "The iron bridge from the river bank" },
  { seed: "laundry-line", w: 1200, h: 1500, alt: "Laundry drying between two balconies" },
  { seed: "cafe-table", w: 1200, h: 1200, alt: "Two espressos and a pastel de nata on a marble table" },
  { seed: "rooftops-dusk", w: 1600, h: 1000, alt: "Terracotta rooftops at dusk from the viewpoint", featured: true },
  { seed: "door-green", w: 1000, h: 1500, alt: "A green wooden door with a brass knocker" },
  { seed: "gulls-pier", w: 1200, h: 900, alt: "Gulls on the pier railing" },
  { seed: "bookshop-stairs", w: 1200, h: 1600, alt: "The red staircase of an old bookshop" },
  { seed: "sardines-grill", w: 1200, h: 1000, alt: "Sardines on a street grill" },
];

function PhotoWall() {
  return (
    <Masonry aria-label="Porto, spring week: 12 photos" minColumnWidth={{ base: "9rem", md: "10rem" }} gap={{ base: 2, md: 3 }}>
      {shots.map((s) => (
        <MasonryItem key={s.seed} featured={s.featured}>
          <MasonryImage
            src={photo(s.seed, s.w / 2, s.h / 2)}
            width={s.w}
            height={s.h}
            alt={s.alt}
            loading="lazy"
            decoding="async"
          />
        </MasonryItem>
      ))}
    </Masonry>
  );
}

const shotList = [
  { label: "Boats at first light", done: true },
  { label: "Market, wide and details", done: true },
  { label: "Tram on Rua da Bica", done: false },
  { label: "Rooftops from the miradouro", done: false },
];

function Board() {
  return (
    <Masonry aria-label="Spring shoot board" minColumnWidth="15rem" gap={4}>
      <MasonryItem featured>
        <Card className="h-full">
          <CardMedia ratio={16 / 9} scrim={false}>
            <img src={photo("board-cover", 1280, 720)} alt="" />
          </CardMedia>
          <CardHeader>
            <CardEyebrow>Moodboard</CardEyebrow>
            <CardTitle>
              <h4>Spring shoot, Porto</h4>
            </CardTitle>
            <CardDescription>Warm light, river blues and terracotta. Three days, two locations, one small crew.</CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-wrap items-center gap-3">
            <AvatarGroup label="Crew" max={4}>
              <Avatar>
                <AvatarFallback aria-label="Marta Ruiz">MR</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback aria-label="Jonas Weber">JW</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback aria-label="Aiko Tanaka">AT</AvatarFallback>
              </Avatar>
            </AvatarGroup>
            <Text size="sm" tone="muted">
              3 people · 14–16 May
            </Text>
          </CardFooter>
        </Card>
      </MasonryItem>

      <MasonryItem>
        <Card>
          <CardContent>
            <Stat>
              <StatLabel>Saves this week</StatLabel>
              <StatValue>1,284</StatValue>
              <StatDelta value={0.21} period="vs last week" />
              <StatSparkline data={[140, 162, 171, 190, 184, 201, 236]} />
            </Stat>
          </CardContent>
        </Card>
      </MasonryItem>

      <MasonryItem>
        <div className="rounded-2xl bg-sun p-5 text-sun-foreground">
          <Blockquote attribution={<cite className="text-sun-foreground!">Aiko, art direction</cite>} className="**:border-sun-foreground **:text-sun-foreground">
            Shoot the river at golden hour and let the shadows go long. Nothing staged.
          </Blockquote>
        </div>
      </MasonryItem>

      <MasonryItem>
        <Card>
          <CardHeader>
            <CardTitle>
              <h4>Shot list</h4>
            </CardTitle>
            <CardDescription>2 of 4 done</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2.5">
              {shotList.map((s) => (
                <li key={s.label}>
                  <label className="flex items-center gap-2.5 text-body-sm">
                    <Checkbox defaultChecked={s.done} />
                    {s.label}
                  </label>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </MasonryItem>

      <MasonryItem>
        <Card>
          <CardMedia ratio={4 / 5} scrim={false}>
            <img src={photo("board-door", 640, 800)} alt="A green wooden door with a brass knocker" />
          </CardMedia>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>
                <h4>Cover pick</h4>
              </CardTitle>
              <Badge variant="success">Approved</Badge>
            </div>
            <CardDescription>Rua das Flores, 08:12</CardDescription>
          </CardHeader>
        </Card>
      </MasonryItem>

      <MasonryItem>
        <div className="grid gap-2 rounded-2xl border border-border bg-ink p-5 text-ink-foreground">
          <Text size="overline" className="text-ink-foreground/70">
            Call sheet
          </Text>
          <Text className="font-display text-heading-3 text-ink-foreground">Saturday, 06:30</Text>
          <Text size="sm" className="text-ink-foreground/80">
            Meet at Cais da Ribeira. Bring the 35 mm and the reflector; the tide is low until 09:00.
          </Text>
        </div>
      </MasonryItem>

      <MasonryItem>
        <Card>
          <CardHeader>
            <CardTitle>
              <h4>Retouching</h4>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress label="Photos retouched" value={18} max={24} valueText="18 of 24" />
          </CardContent>
        </Card>
      </MasonryItem>

      <MasonryItem>
        <Card>
          <CardHeader>
            <CardTitle>
              <h4>Client feedback</h4>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            <Rating value={4.5} step={0.5} readOnly showValue aria-label="Client rating" />
            <Text size="sm" tone="muted">
              “The market series is exactly the mood we wanted. More of the tram, please.”
            </Text>
          </CardContent>
        </Card>
      </MasonryItem>

      <MasonryItem>
        <Card>
          <CardHeader>
            <CardTitle>
              <h4>Palette</h4>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul aria-label="Shoot palette" className="grid grid-cols-4 gap-2">
              {[
                ["River", "#1F4A3A"],
                ["Tile", "#E6F0E9"],
                ["Roof", "#FF7AB8"],
                ["Sun", "#FFD45C"],
              ].map(([name, hex]) => (
                <li key={name} className="grid gap-1 text-center">
                  <span aria-hidden="true" className="aspect-square rounded-lg border border-border" style={{ backgroundColor: hex }} />
                  <Text size="xs" tone="muted">
                    {name}
                  </Text>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </MasonryItem>
    </Masonry>
  );
}

export function MasonryDemo() {
  return (
    <div className="grid w-full gap-10">
      <section className="grid gap-3">
        <Heading level={3} size="h4">
          Photos
        </Heading>
        <PhotoWall />
      </section>
      <section className="grid gap-3">
        <Heading level={3} size="h4">
          Cards and components
        </Heading>
        <Board />
      </section>
    </div>
  );
}
