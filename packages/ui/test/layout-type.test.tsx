import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  AppShell,
  AppShellHeader,
  AppShellMain,
  AppShellSidebar,
  AppShellSkipLink,
  Blockquote,
  Box,
  Center,
  Cluster,
  Container,
  DividerWithLabel,
  Flex,
  Gallery,
  Grid,
  GridItem,
  Heading,
  HighlightText,
  HStack,
  Icon,
  Image,
  InlineCode,
  Link,
  PageHeader,
  PageHeaderActions,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderTitle,
  Prose,
  Section,
  Spacer,
  SplitView,
  SplitViewBack,
  SplitViewDetail,
  SplitViewList,
  Stack,
  Text,
  ThemeToggle,
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  TypographyDescriptionDetails,
  TypographyDescriptionItem,
  TypographyDescriptionList,
  TypographyDescriptionTerm,
  TypographyList,
  TypographyListItem,
  Video,
  VisuallyHidden,
  setTheme,
  themeScript,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

const css = (el: Element, name: string) => (el as HTMLElement).style.getPropertyValue(name);

describe("Grid", () => {
  it("turns responsive columns into static classes and CSS variables", () => {
    render(<Grid data-testid="g" cols={{ base: 1, md: 2, lg: 4 }} gap={{ base: 3, lg: 6 }} />);
    const grid = screen.getByTestId("g");
    expect(grid).toHaveAttribute("data-slot", "grid");
    expect(grid.className).toContain("grid-cols-(--k-cols)");
    expect(grid.className).toContain("md:grid-cols-(--k-cols-md)");
    expect(grid.className).toContain("lg:grid-cols-(--k-cols-lg)");
    expect(grid.className).not.toContain("sm:grid-cols");
    expect(css(grid, "--k-cols")).toBe("repeat(1, minmax(0, 1fr))");
    expect(css(grid, "--k-cols-lg")).toBe("repeat(4, minmax(0, 1fr))");
    expect(css(grid, "--k-gap-lg")).toBe("calc(var(--spacing) * 6)");
  });

  it("fits columns by minimum item width", () => {
    render(<Grid data-testid="g" minItemWidth="14rem" autoFit="fit" />);
    expect(css(screen.getByTestId("g"), "--k-cols")).toBe("repeat(auto-fit, minmax(min(14rem, 100%), 1fr))");
  });

  it("places items by span and start per breakpoint, carrying values forward", () => {
    render(
      <Grid cols={12}>
        <GridItem data-testid="a" span={{ base: "full", md: 6 }} start={{ lg: 4 }} />
        <GridItem data-testid="b" span={3} />
      </Grid>,
    );
    const a = screen.getByTestId("a");
    expect(css(a, "--k-col")).toBe("1 / -1");
    expect(css(a, "--k-col-md")).toBe("span 6 / span 6");
    expect(css(a, "--k-col-lg")).toBe("4 / span 6");
    expect(css(screen.getByTestId("b"), "--k-col")).toBe("span 3 / span 3");
  });

  it("renders a semantic list and merges user styles", () => {
    render(<Grid as="ul" aria-label="Products" cols={3} style={{ color: "red" }}><li>One</li></Grid>);
    const list = screen.getByRole("list", { name: "Products" });
    expect(list.className).toContain("list-none");
    expect(list.style.color).toBe("red");
  });
});

describe("Stack and friends", () => {
  it("inserts dividers between children that follow the axis", () => {
    const { container } = render(
      <Stack direction={{ base: "column", md: "row" }} divider>
        <span>A</span>
        <span>B</span>
        <span>C</span>
      </Stack>,
    );
    const stack = container.firstElementChild as HTMLElement;
    expect(stack.querySelectorAll("[data-slot=stack-divider]")).toHaveLength(2);
    expect(css(stack, "--k-dir")).toBe("column");
    expect(css(stack, "--k-dir-md")).toBe("row");
  });

  it("uses list items as dividers inside a list", async () => {
    const { container } = render(
      <Stack as="ul" divider>
        <li>A</li>
        <li>B</li>
      </Stack>,
    );
    expect(container.querySelector("[data-slot=stack-divider]")?.tagName).toBe("LI");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("HStack, Cluster, Flex, Center, Box, Container and Spacer render their slots", () => {
    const { container } = render(
      <Container size="lg">
        <HStack>
          <Box p={4} surface="muted">x</Box>
          <Spacer />
          <Spacer size={{ base: 2, md: 4 }} />
        </HStack>
        <Cluster as="ul"><li>t</li></Cluster>
        <Flex direction="column" align="center" justify="between" wrap>y</Flex>
        <Center minHeight="screen">z</Center>
      </Container>,
    );
    for (const slot of ["container", "hstack", "box", "spacer", "cluster", "flex", "center"]) {
      expect(container.querySelector(`[data-slot=${slot}]`)).not.toBeNull();
    }
    const fixed = container.querySelector("[data-size=fixed]") as HTMLElement;
    expect(fixed).toHaveAttribute("aria-hidden", "true");
    expect(css(fixed, "--k-space-md")).toBe("calc(var(--spacing) * 4)");
    const flex = container.querySelector("[data-slot=flex]") as HTMLElement;
    expect(css(flex, "--k-justify")).toBe("space-between");
    expect(css(flex, "--k-wrap")).toBe("wrap");
  });

  it("Section contains its content and renders as a section", () => {
    render(
      <Section aria-labelledby="s" tone="muted">
        <h2 id="s">Pricing</h2>
      </Section>,
    );
    const region = screen.getByRole("region", { name: "Pricing" });
    expect(region.querySelector("[data-slot=section-container]")).not.toBeNull();
  });
});

describe("PageHeader, Toolbar, AppShell", () => {
  it("PageHeader exposes an h1 and its slots", async () => {
    const { container } = render(
      <PageHeader bordered>
        <PageHeaderContent>
          <PageHeaderTitle>Runs</PageHeaderTitle>
          <PageHeaderDescription>Everything your agents did today.</PageHeaderDescription>
        </PageHeaderContent>
        <PageHeaderActions>
          <button type="button">New run</button>
        </PageHeaderActions>
      </PageHeader>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Runs" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("Toolbar is one tab stop with arrow-key movement", async () => {
    render(
      <Toolbar aria-label="Formatting">
        <ToolbarButton>Bold</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton>Italic</ToolbarButton>
      </Toolbar>,
    );
    expect(screen.getByRole("toolbar", { name: "Formatting" })).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Bold" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "Italic" })).toHaveFocus();
  });

  it("AppShell has a skip link to main and landmark regions", async () => {
    const { container } = render(
      <AppShell header="inset" breakpoint="lg">
        <AppShellSkipLink />
        <AppShellHeader>Acme</AppShellHeader>
        <AppShellSidebar>
          <nav aria-label="Primary">nav</nav>
        </AppShellSidebar>
        <AppShellMain>content</AppShellMain>
      </AppShell>,
    );
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    expect(container.firstElementChild).toHaveAttribute("data-header", "inset");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("SplitView", () => {
  it("switches panes and the back button closes the detail", async () => {
    const onChange = vi.fn();
    function Demo() {
      return (
        <SplitView defaultDetailOpen={false} onDetailOpenChange={onChange}>
          <SplitViewList data-testid="list">list</SplitViewList>
          <SplitViewDetail data-testid="detail">
            <SplitViewBack />
          </SplitViewDetail>
        </SplitView>
      );
    }
    render(<Demo />);
    expect(screen.getByTestId("list")).toHaveAttribute("data-state", "active");
    expect(screen.getByTestId("detail").className).toContain("max-md:hidden");
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

describe("Typography", () => {
  it("Heading separates level from size", () => {
    render(<Heading level={3} size="display">Moment</Heading>);
    const h = screen.getByRole("heading", { level: 3, name: "Moment" });
    expect(h).toHaveAttribute("data-size", "display");
    expect(h.className).toContain("font-display");
  });

  it("Heading renders another element with as", () => {
    render(<Heading as="p" size="h1">Not in the outline</Heading>);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("Text maps tone, size, clamp", () => {
    render(<Text as="span" size="sm" tone="muted" lineClamp={2} tabular>3 files</Text>);
    const t = screen.getByText("3 files");
    expect(t.tagName).toBe("SPAN");
    expect(t.className).toContain("text-muted-foreground");
    expect(t.className).toContain("line-clamp-2");
    expect(t.className).toContain("tabular-nums");
  });

  it("Link marks external links and tells screen readers", () => {
    render(<Link href="https://example.com">Docs</Link>);
    const link = screen.getByRole("link", { name: /Docs/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAccessibleName("Docs, opens in a new tab");
  });

  it("Link renders a router link with asChild", () => {
    render(<Link asChild variant="muted"><a href="/pricing">Pricing</a></Link>);
    const link = screen.getByRole("link", { name: "Pricing" });
    expect(link).toHaveAttribute("data-slot", "link");
    expect(link).not.toHaveAttribute("target");
  });

  it("HighlightText marks every match, case-insensitively", () => {
    const { container } = render(<HighlightText text="Deploy the deploy key" query="deploy" />);
    expect(container.querySelectorAll("mark")).toHaveLength(2);
  });

  it("lists, quotes, code, prose and hidden text are axe-clean", async () => {
    const { container } = render(
      <div>
        <Prose>
          <h2>Title</h2>
          <p>
            Body with <code>code</code> and <a href="/x">a link</a>.
          </p>
        </Prose>
        <Blockquote attribution={<cite>Ada</cite>}>Quoted.</Blockquote>
        <TypographyList variant="decimal">
          <TypographyListItem>One</TypographyListItem>
        </TypographyList>
        <TypographyList variant="icon">
          <TypographyListItem icon={<svg />}>Two</TypographyListItem>
        </TypographyList>
        <TypographyDescriptionList layout="leader">
          <TypographyDescriptionItem>
            <TypographyDescriptionTerm>Subtotal</TypographyDescriptionTerm>
            <TypographyDescriptionDetails>€40.00</TypographyDescriptionDetails>
          </TypographyDescriptionItem>
        </TypographyDescriptionList>
        <InlineCode>pnpm dev</InlineCode>
        <VisuallyHidden>Hidden</VisuallyHidden>
        <DividerWithLabel>or</DividerWithLabel>
      </div>,
    );
    expect(container.querySelector("ol")).not.toBeNull();
    expect(screen.getByText("Quoted.").closest("figure")).not.toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Media", () => {
  it("Image keeps its ratio, then shows a fallback with the alt text on error", () => {
    const { container } = render(<Image src="/missing.png" alt="A red chair" ratio="4:3" caption="Studio chair" />);
    const frame = container.querySelector("[data-slot=image-frame]") as HTMLElement;
    expect(frame.style.aspectRatio).toContain("1.333");
    expect(frame).toHaveAttribute("data-state", "loading");
    expect(container.querySelector("figcaption")).toHaveTextContent("Studio chair");
    fireEvent.error(screen.getByRole("img", { name: "A red chair" }));
    expect(frame).toHaveAttribute("data-state", "error");
    expect(screen.getByRole("img", { name: "A red chair" })).toHaveAttribute("data-slot", "image-fallback");
  });

  it("Image fades in on load", () => {
    const onStatus = vi.fn();
    render(<Image src="/a.png" alt="A" onStatusChange={onStatus} />);
    fireEvent.load(screen.getByRole("img", { name: "A" }));
    expect(onStatus).toHaveBeenCalledWith("loaded");
  });

  it("Gallery opens a lightbox and moves with the arrow keys", async () => {
    const images = [
      { src: "/1.jpg", alt: "First" },
      { src: "/2.jpg", alt: "Second" },
      { src: "/3.jpg", alt: "Third" },
    ];
    render(<Gallery images={images} />);
    await userEvent.click(screen.getByRole("button", { name: "Second" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAccessibleName("Second");
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Third");
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("dialog")).toHaveAccessibleName("First");
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Previous image" }));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Third");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Video names its player and labels its controls", async () => {
    const { container } = render(
      <Video src="/tour.mp4" title="Product tour" tracks={[{ src: "/tour.vtt", srclang: "en", label: "English" }]} />,
    );
    expect(screen.getByRole("group", { name: "Video: Product tour" })).toBeInTheDocument();
    for (const name of ["Play", "Captions", "Mute", "Full screen"]) {
      expect(screen.getAllByRole("button", { name }).length).toBeGreaterThan(0);
    }
    expect(screen.getByRole("slider", { name: "Seek" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("Video autoplay is always muted", () => {
    const { container } = render(<Video src="/loop.mp4" autoPlay controls="none" />);
    expect((container.querySelector("video") as HTMLVideoElement).muted).toBe(true);
  });

  it("Icon is decorative without a label and an image with one", () => {
    const Glyph = (p: React.ComponentProps<"svg">) => <svg {...p} />;
    const { container } = render(
      <>
        <Icon icon={Glyph} size="lg" />
        <Icon icon={Glyph} label="Failed" tone="danger" />
      </>,
    );
    const [decorative] = container.querySelectorAll("svg");
    expect(decorative).toHaveAttribute("aria-hidden", "true");
    expect(decorative?.getAttribute("class")).toContain("size-5");
    expect(screen.getByRole("img", { name: "Failed" })).toBeInTheDocument();
  });
});

describe("ThemeToggle", () => {
  it("sets data-theme on <html> and persists the choice", async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole("radio", { name: "Light" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("kairos-theme")).toBe("light");
    expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
  });

  it("stays in sync with setTheme and cycles in the compact variant", async () => {
    render(<ThemeToggle variant="cycle" />);
    act(() => setTheme("dark"));
    const button = screen.getByRole("button", { name: /Theme: Dark/ });
    await userEvent.click(button);
    expect(document.documentElement.dataset.theme).toBe("system");
  });

  it("ships a boot script", () => {
    expect(themeScript("k")).toContain('localStorage.getItem("k")');
  });
});
