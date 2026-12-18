import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  CardCarousel,
  CardCarouselContent,
  CardCarouselItem,
  CardCarouselNav,
  CarouselAutoplay,
  CarouselDots,
  CarouselThumbnail,
  CarouselThumbnails,
  CompareSlider,
  CompareSliderLabel,
  CompareSliderLayer,
  CoverflowCarousel,
  CoverflowCarouselContent,
  CoverflowCarouselItem,
  HeroCarousel,
  HeroCarouselContent,
  HeroCarouselControls,
  HeroCarouselSlide,
  HeroCarouselViewport,
  LightboxCarousel,
  LightboxCarouselTrigger,
  LogoMarquee,
  LogoMarqueeLogo,
  ProductCarousel,
  ProductCarouselItem,
  StoryViewer,
  StoryViewerContent,
  StoryViewerItem,
  StoryViewerPlayPause,
  StoryViewerProgress,
  VerticalCarousel,
  VerticalCarouselContent,
  VerticalCarouselItem,
  VerticalCarouselNav,
} from "../src/areas/carousels.ts";
import { Carousel, CarouselContent, CarouselCounter, CarouselItem } from "../src/components/carousel.tsx";
import { axeViolations } from "./axe.ts";

/* -------------------------------------------------------------------------- */
/* jsdom has no layout. Embla measures offsets, so give slides a size.          */
/* -------------------------------------------------------------------------- */

const SIZE = 300;
const originals = new Map<string, PropertyDescriptor | undefined>();

function slideIndex(el: HTMLElement) {
  return el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
}
function isTrack(el: HTMLElement) {
  return el.parentElement?.getAttribute("data-slot") === "carousel-viewport" || el.getAttribute("role") === "toolbar";
}
function isSlide(el: HTMLElement) {
  return el.parentElement ? isTrack(el.parentElement) : false;
}

beforeAll(() => {
  class IntersectionObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver ??= IntersectionObserverStub;

  const define = (prop: string, get: (el: HTMLElement) => number) => {
    originals.set(prop, Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop));
    Object.defineProperty(HTMLElement.prototype, prop, {
      configurable: true,
      get(this: HTMLElement) {
        return get(this);
      },
    });
  };
  define("offsetWidth", () => SIZE);
  define("offsetHeight", () => SIZE);
  define("offsetLeft", (el) => (isSlide(el) ? slideIndex(el) * SIZE : 0));
  define("offsetTop", (el) => (isSlide(el) && el.closest("[data-orientation=vertical]") ? slideIndex(el) * SIZE : 0));
});

afterAll(() => {
  for (const [prop, descriptor] of originals) {
    if (descriptor) Object.defineProperty(HTMLElement.prototype, prop, descriptor);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop];
  }
});

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.removeAttribute("data-motion");
});

const flush = () => act(async () => {});

/* -------------------------------------------------------------------------- */

function DotsDemo({ variant }: { variant?: "dots" | "numbers" | "progress" }) {
  return (
    <Carousel label="Plans">
      <CarouselContent>
        {["Basic", "Team", "Scale", "Enterprise"].map((p, i) => (
          <CarouselItem key={p} index={i}>
            {p}
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselDots variant={variant} />
      <CarouselCounter />
    </Carousel>
  );
}

describe("CarouselDots", () => {
  // Audit 09: the marks were tabs with no tab panel; they are now buttons in a toolbar with aria-current.
  it("is a toolbar with one named mark per slide and a roving tab stop", async () => {
    render(<DotsDemo />);
    await flush();
    const toolbar = screen.getByRole("toolbar", { name: "Choose slide" });
    const tabs = within(toolbar).getAllByRole("button");
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAccessibleName("Slide 1 of 4");
    expect(tabs[0]).toHaveAttribute("aria-current", "true");
    expect(tabs[0]).toHaveAttribute("tabindex", "0");
    expect(tabs[1]).toHaveAttribute("tabindex", "-1");
  });

  it("moves selection and focus with the arrow keys, Home and End", async () => {
    const user = userEvent.setup();
    render(<DotsDemo variant="numbers" />);
    await flush();
    const marks = () => within(screen.getByRole("toolbar")).getAllByRole("button");
    marks()[0]!.focus();
    await user.keyboard("{ArrowRight}");
    await flush();
    expect(marks()[1]).toHaveAttribute("aria-current", "true");
    expect(document.activeElement).toBe(marks()[1]);
    await user.keyboard("{End}");
    await flush();
    expect(marks()[3]).toHaveAttribute("aria-current", "true");
    await user.keyboard("{Home}");
    await flush();
    expect(marks()[0]).toHaveAttribute("aria-current", "true");
  });

  it("has no axe violations in each variant", async () => {
    for (const variant of ["dots", "numbers", "progress"] as const) {
      const { container, unmount } = render(<DotsDemo variant={variant} />);
      await flush();
      expect(await axeViolations(container)).toEqual([]);
      unmount();
    }
  });
});

describe("CarouselAutoplay", () => {
  it("has a visible Pause button that silences the counter while rotating", async () => {
    const user = userEvent.setup();
    render(
      <Carousel label="News">
        <CarouselContent>
          {[0, 1, 2].map((i) => (
            <CarouselItem key={i} index={i}>
              Story {i}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselAutoplay delay={3000} />
        <CarouselCounter />
      </Carousel>,
    );
    await flush();
    const button = screen.getByRole("button", { name: "Pause slideshow" });
    expect(document.querySelector("[data-slot=carousel-counter]")).toHaveAttribute("aria-live", "off");
    await user.click(button);
    expect(screen.getByRole("button", { name: "Play slideshow" })).toBeInTheDocument();
    expect(document.querySelector("[data-slot=carousel-counter]")).toHaveAttribute("aria-live", "polite");
  });
});

describe("CarouselThumbnails", () => {
  it("syncs the thumbnails with the main slide", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Carousel label="Product images">
        <CarouselContent>
          {["Front", "Back", "Strap"].map((t, i) => (
            <CarouselItem key={t} index={i}>
              {t}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselThumbnails>
          {["Front", "Back", "Strap"].map((t, i) => (
            <CarouselThumbnail key={t} index={i} alt={t} src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
          ))}
        </CarouselThumbnails>
      </Carousel>,
    );
    await flush();
    // Audit 09: thumbnails are buttons in a toolbar with aria-current, not tabs without panels.
    expect(screen.getByRole("toolbar", { name: "Choose image" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Strap" }));
    await flush();
    expect(screen.getByRole("button", { name: "Strap" })).toHaveAttribute("aria-current", "true");
    screen.getByRole("button", { name: "Strap" }).focus();
    await user.keyboard("{ArrowLeft}");
    await flush();
    expect(screen.getByRole("button", { name: "Back" })).toHaveAttribute("aria-current", "true");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Back" }));
    expect(await axeViolations(container)).toEqual([]);
  });
});

/* -------------------------------------------------------------------------- */

function Hero(props: Partial<React.ComponentProps<typeof HeroCarousel>>) {
  return (
    <HeroCarousel label="Featured" delay={4000} {...props}>
      <HeroCarouselViewport>
        {["Winter edit", "Field notes", "Repairs"].map((t) => (
          <HeroCarouselSlide key={t}>
            <HeroCarouselContent>
              <h2>{t}</h2>
              <a href={`#${t}`}>Shop {t}</a>
            </HeroCarouselContent>
          </HeroCarouselSlide>
        ))}
      </HeroCarouselViewport>
      <HeroCarouselControls />
    </HeroCarousel>
  );
}

const activeSlide = () => document.querySelector("[data-slot=hero-carousel-slide][data-state=active]");

describe("HeroCarousel", () => {
  it("names the region and slides, and keeps hidden slides inert", () => {
    render(<Hero autoplay={false} />);
    expect(screen.getByRole("region", { name: "Featured" })).toHaveAttribute("aria-roledescription", "carousel");
    const slides = document.querySelectorAll("[data-slot=hero-carousel-slide]");
    expect(slides[0]).toHaveAttribute("aria-label", "1 of 3");
    expect(slides[0]).toHaveAttribute("aria-roledescription", "slide");
    expect(slides[1]).toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: /slideshow/ })).not.toBeInTheDocument();
  });

  it("moves with buttons, arrow keys and the segment tabs", async () => {
    const user = userEvent.setup();
    render(<Hero autoplay={false} />);
    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 of 3");
    await user.keyboard("{ArrowRight}");
    expect(activeSlide()).toHaveAttribute("aria-label", "3 of 3");
    await user.keyboard("{ArrowRight}");
    expect(activeSlide()).toHaveAttribute("aria-label", "1 of 3");
    await user.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(activeSlide()).toHaveAttribute("aria-label", "3 of 3");
    await user.click(screen.getByRole("tab", { name: "Slide 2 of 3" }));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 of 3");
  });

  it("rotates on a timer, is quiet while rotating, and pauses on hover", async () => {
    vi.useFakeTimers();
    render(<Hero />);
    const viewport = document.querySelector("[data-slot=hero-carousel-viewport]")!;
    expect(viewport).toHaveAttribute("aria-live", "off");
    await act(async () => vi.advanceTimersByTime(4100));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 of 3");

    fireEvent.pointerEnter(screen.getByRole("region", { name: "Featured" }), { pointerType: "mouse" });
    await act(async () => vi.advanceTimersByTime(9000));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 of 3");
    expect(viewport).toHaveAttribute("aria-live", "polite");

    fireEvent.pointerLeave(screen.getByRole("region", { name: "Featured" }), { pointerType: "mouse" });
    await act(async () => vi.advanceTimersByTime(4100));
    expect(activeSlide()).toHaveAttribute("aria-label", "3 of 3");
  });

  it("stops for good with the Pause button (WCAG 2.2.2)", async () => {
    vi.useFakeTimers();
    render(<Hero />);
    act(() => screen.getByRole("button", { name: "Pause slideshow" }).click());
    expect(screen.getByRole("button", { name: "Play slideshow" })).toBeInTheDocument();
    await act(async () => vi.advanceTimersByTime(20000));
    expect(activeSlide()).toHaveAttribute("aria-label", "1 of 3");
    expect(document.querySelector("[data-slot=hero-carousel-viewport]")).toHaveAttribute("aria-live", "polite");
  });

  it("never starts rotating under reduced motion", async () => {
    document.documentElement.setAttribute("data-motion", "reduced");
    vi.useFakeTimers();
    render(<Hero />);
    await act(async () => vi.advanceTimersByTime(10000));
    expect(activeSlide()).toHaveAttribute("aria-label", "1 of 3");
    expect(screen.getByRole("button", { name: "Play slideshow" })).toBeInTheDocument();
  });

  it("has no axe violations (slide and fade)", async () => {
    for (const transition of ["slide", "fade"] as const) {
      const { container, unmount } = render(<Hero transition={transition} />);
      expect(await axeViolations(container)).toEqual([]);
      unmount();
    }
  });
});

/* -------------------------------------------------------------------------- */

function Stories(props: Partial<React.ComponentProps<typeof StoryViewer>>) {
  return (
    <StoryViewer label="Stories from Lena" duration={3000} {...props}>
      <StoryViewerProgress />
      <StoryViewerPlayPause />
      <StoryViewerContent>
        <StoryViewerItem>First</StoryViewerItem>
        <StoryViewerItem>Second</StoryViewerItem>
        <StoryViewerItem>Third</StoryViewerItem>
      </StoryViewerContent>
    </StoryViewer>
  );
}

const activeStory = () => document.querySelector("[data-slot=story-viewer-item][data-state=active]");

describe("StoryViewer", () => {
  it("advances on its own and completes after the last story", async () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(<Stories onComplete={onComplete} />);
    expect(activeStory()).toHaveTextContent("First");
    await act(async () => vi.advanceTimersByTime(3100));
    expect(activeStory()).toHaveTextContent("Second");
    await act(async () => vi.advanceTimersByTime(3100));
    expect(activeStory()).toHaveTextContent("Third");
    await act(async () => vi.advanceTimersByTime(3100));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Play stories" })).toBeInTheDocument();
  });

  it("taps right for next, left for previous; arrow keys and Space work", async () => {
    const user = userEvent.setup();
    render(<Stories defaultPlaying={false} />);
    await user.click(screen.getByRole("button", { name: "Next story" }));
    expect(activeStory()).toHaveTextContent("Second");
    await user.click(screen.getByRole("button", { name: "Previous story" }));
    expect(activeStory()).toHaveTextContent("First");
    await user.keyboard("{ArrowRight}");
    expect(activeStory()).toHaveTextContent("Second");
    await user.keyboard(" ");
    expect(screen.getByRole("button", { name: "Pause stories" })).toBeInTheDocument();
  });

  it("pauses while held", async () => {
    vi.useFakeTimers();
    render(<Stories />);
    const next = screen.getByRole("button", { name: "Next story" });
    fireEvent.pointerDown(next, { button: 0 });
    await act(async () => vi.advanceTimersByTime(300));
    await act(async () => vi.advanceTimersByTime(8000));
    expect(activeStory()).toHaveTextContent("First");
    fireEvent.pointerUp(next);
    fireEvent.click(next);
    // the release after a hold is not a tap
    expect(activeStory()).toHaveTextContent("First");
    await act(async () => vi.advanceTimersByTime(3100));
    expect(activeStory()).toHaveTextContent("Second");
  });

  it("has no axe violations", async () => {
    const { container } = render(<Stories defaultPlaying={false} />);
    expect(await axeViolations(container)).toEqual([]);
  });
});

/* -------------------------------------------------------------------------- */

describe("CompareSlider", () => {
  it("is a labelled native range with a spoken value", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <CompareSlider label="Colour grade" onValueChange={onValueChange}>
        <CompareSliderLayer side="after">after</CompareSliderLayer>
        <CompareSliderLayer side="before">before</CompareSliderLayer>
        <CompareSliderLabel side="before">Before</CompareSliderLabel>
        <CompareSliderLabel side="after">After</CompareSliderLabel>
      </CompareSlider>,
    );
    const slider = screen.getByRole("slider", { name: "Colour grade" });
    expect(slider).toHaveAttribute("aria-valuetext", "50% before");
    fireEvent.change(slider, { target: { value: "62" } });
    expect(onValueChange).toHaveBeenCalledWith(62);
    expect(slider).toHaveAttribute("aria-valuetext", "62% before");
    expect((container.firstChild as HTMLElement).style.getPropertyValue("--compare")).toBe("62%");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("moves with Up and Down when vertical", async () => {
    const user = userEvent.setup();
    render(
      <CompareSlider orientation="vertical" defaultValue={40}>
        <CompareSliderLayer side="after">a</CompareSliderLayer>
        <CompareSliderLayer side="before">b</CompareSliderLayer>
      </CompareSlider>,
    );
    const slider = screen.getByRole("slider");
    slider.focus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(slider).toHaveValue("42");
  });
});

/* -------------------------------------------------------------------------- */

describe("LogoMarquee", () => {
  it("exposes one list; the loop copy is hidden and inert", async () => {
    const animate = vi.fn(() => ({ cancel() {}, pause() {}, play() {}, updatePlaybackRate() {}, playbackRate: 1, effect: null, currentTime: 0 }));
    const original = Element.prototype.animate;
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
    try {
      const user = userEvent.setup();
      const { container } = render(
        <LogoMarquee label="Customers">
          {["Northwind", "Halden", "Okapi"].map((n) => (
            <LogoMarqueeLogo key={n}>{n}</LogoMarqueeLogo>
          ))}
        </LogoMarquee>,
      );
      await flush();
      const region = screen.getByRole("region", { name: "Customers" });
      expect(within(region).getAllByRole("list")).toHaveLength(1);
      expect(within(region).getAllByRole("listitem")).toHaveLength(3);
      expect(container.querySelector("[data-copy]")).toHaveAttribute("aria-hidden", "true");
      expect(animate).toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Pause scrolling" }));
      expect(region).toHaveAttribute("data-state", "paused");
      expect(await axeViolations(container)).toEqual([]);
    } finally {
      Element.prototype.animate = original;
    }
  });

  it("is a still, wrapped list under reduced motion", async () => {
    document.documentElement.setAttribute("data-motion", "reduced");
    render(
      <LogoMarquee label="Customers">
        <LogoMarqueeLogo>Northwind</LogoMarqueeLogo>
        <LogoMarqueeLogo>Halden</LogoMarqueeLogo>
      </LogoMarquee>,
    );
    await flush();
    expect(screen.getByRole("region", { name: "Customers" })).toHaveAttribute("data-state", "static");
    expect(document.querySelector("[data-copy]")).toBeNull();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */

describe("CardCarousel and ProductCarousel", () => {
  it("names each card among all cards and is axe-clean", async () => {
    const { container } = render(
      <CardCarousel label="Case studies" perView={{ base: 1, md: 2 }}>
        <CardCarouselNav />
        <CardCarouselContent>
          {["A", "B", "C", "D", "E"].map((t, i) => (
            <CardCarouselItem key={t} index={i}>
              <article>{t}</article>
            </CardCarouselItem>
          ))}
        </CardCarouselContent>
      </CardCarousel>,
    );
    await flush();
    const slides = container.querySelectorAll("[data-slot=card-carousel-item]");
    expect(slides).toHaveLength(5);
    expect(slides[2]).toHaveAttribute("aria-label", "3 of 5");
    expect(screen.getByRole("button", { name: "Next slide" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("labels the product row by its heading", async () => {
    const { container } = render(
      <ProductCarousel>
        {["Watch", "Notebook", "Loupe"].map((p, i) => (
          <ProductCarouselItem key={p} index={i}>
            <a href={`#${p}`}>{p}</a>
          </ProductCarouselItem>
        ))}
      </ProductCarousel>,
    );
    await flush();
    expect(screen.getByRole("region", { name: "You may also like" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "You may also like" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("VerticalCarousel and CoverflowCarousel", () => {
  it("vertical: Up and Down move, nav is a column of controls", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <VerticalCarousel label="How it works">
        <VerticalCarouselContent>
          {["Connect", "Review", "Ship"].map((t, i) => (
            <VerticalCarouselItem key={t} index={i}>
              {t}
            </VerticalCarouselItem>
          ))}
        </VerticalCarouselContent>
        <VerticalCarouselNav />
      </VerticalCarousel>,
    );
    await flush();
    screen.getByRole("button", { name: "Next slide" }).focus();
    await user.keyboard("{ArrowDown}");
    await flush();
    // Audit 09: dots are buttons with aria-current
    expect(screen.getByRole("button", { name: "Slide 2 of 3" })).toHaveAttribute("aria-current", "true");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("coverflow: renders named slides and drops the effect under reduced motion", async () => {
    document.documentElement.setAttribute("data-motion", "reduced");
    const { container } = render(
      <CoverflowCarousel label="Covers">
        <CoverflowCarouselContent>
          {["One", "Two", "Three"].map((t, i) => (
            <CoverflowCarouselItem key={t} index={i}>
              {t}
            </CoverflowCarouselItem>
          ))}
        </CoverflowCarouselContent>
      </CoverflowCarousel>,
    );
    await flush();
    const slides = container.querySelectorAll("[data-slot=coverflow-carousel-item]");
    expect(slides[1]).toHaveAttribute("aria-label", "2 of 3");
    expect(slides[1]).toHaveAttribute("data-effect", "off");
    expect(await axeViolations(container)).toEqual([]);
  });
});

/* -------------------------------------------------------------------------- */

describe("LightboxCarousel", () => {
  const images = [
    { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", alt: "Kitchen", caption: "North light all morning" },
    { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", alt: "Living room", caption: "Oak floor, restored" },
    { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", alt: "Balcony" },
  ];

  it("opens at an image, zooms with keys, and returns focus to the thumbnail on close", async () => {
    const user = userEvent.setup();
    render(
      <LightboxCarousel images={images} label="Photos of the flat">
        {images.map((img, i) => (
          <LightboxCarouselTrigger key={img.alt} index={i} aria-label={`Open ${img.alt}`}>
            <img src={img.src} alt="" />
          </LightboxCarouselTrigger>
        ))}
      </LightboxCarousel>,
    );
    await user.click(screen.getByRole("button", { name: "Open Living room" }));
    await flush();
    const dialog = screen.getByRole("dialog", { name: "Photos of the flat" });
    expect(within(dialog).getByText("Oak floor, restored")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Zoom out" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("+");
    expect(within(dialog).getByText("150%")).toBeInTheDocument();
    await user.keyboard("0");
    expect(within(dialog).getByText("100%")).toBeInTheDocument();
    expect(await axeViolations(dialog)).toEqual([]);
    await user.keyboard("{Escape}");
    await flush();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open Living room" }));
  });
});
