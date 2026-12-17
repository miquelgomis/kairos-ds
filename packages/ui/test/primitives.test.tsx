import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AddToCalendar,
  Announcer,
  Badge,
  Button,
  ChoiceCard,
  ChoiceCardGroup,
  ColorPicker,
  CopyButton,
  CopyField,
  Countdown,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Fab,
  Icon,
  InlineEdit,
  Input,
  KeyboardShortcuts,
  LiveRegion,
  LoadingBar,
  LoadingOverlay,
  OfflineIndicator,
  PageSkeleton,
  Popconfirm,
  Presence,
  QrCode,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  SaveBar,
  SecretField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ShowMore,
  Skeleton,
  SkeletonCard,
  SkeletonRegion,
  SkeletonTable,
  SkeletonText,
  SpeedDial,
  StatusDot,
  Tabs,
  TabsList,
  TabsTrigger,
  Tag,
  TagGroup,
  Tour,
  buildIcs,
  countdownParts,
  describeCountdown,
  encodeQr,
  googleCalendarUrl,
  hasReadableText,
  hexToOklch,
  maskSecret,
  normalizeHex,
  oklchToHex,
  outlookCalendarUrl,
  parseOklch,
  useHotkey,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const Heart = (p: React.ComponentProps<"svg">) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path d="M12 21l-8-8a5 5 0 0 1 8-6 5 5 0 0 1 8 6z" />
  </svg>
);

/* ------------------------------------------------------------------ */
describe("Icon contract", () => {
  it("adapts a component, an element, an icon font and an image", () => {
    const { container } = render(
      <>
        <Icon as={Heart} />
        <Icon as={<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg>} size="lg" />
        <Icon name="home" font="material-symbols-rounded" size={20} />
        <Icon src="/brand.svg" label="Stripe" />
      </>,
    );
    const icons = container.querySelectorAll("[data-icon]");
    expect(icons).toHaveLength(4);
    expect(icons[0]).toHaveAttribute("aria-hidden", "true");
    expect(icons[1]?.getAttribute("class")).toContain("size-5");
    expect(icons[2]?.tagName).toBe("SPAN");
    // The font class sits on an inner glyph sized to the box, so a host's 16px slot can't clip a 24px font glyph.
    const glyph = icons[2]!.firstElementChild as HTMLElement;
    expect(glyph).toHaveClass("material-symbols-rounded");
    expect(glyph.style.fontSize).toBe("100cqmin");
    expect(icons[2]).toHaveClass("[container-type:size]");
    expect(icons[2]).toHaveAttribute("translate", "no");
    expect((icons[2] as HTMLElement).style.width).toBe("20px");
    expect(screen.getByRole("img", { name: "Stripe" }).tagName).toBe("IMG");
  });

  it("leaves sizing to the host when no size is given", () => {
    const { container } = render(<Icon as={Heart} />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("class")).not.toMatch(/\bsize-/);
    expect(svg).toHaveAttribute("data-size", "auto");
  });

  it("Button places startIcon and endIcon, decorative, with any source", () => {
    render(
      <Button startIcon={<Heart />} endIcon={<Icon name="chevron_right" font="material-symbols-rounded" />}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    const wrappers = button.querySelectorAll("[data-slot=button-icon]");
    expect(wrappers).toHaveLength(2);
    expect(wrappers[0]).toHaveAttribute("data-position", "start");
    expect(wrappers[0]).toHaveAttribute("aria-hidden", "true");
    expect(button.className).toContain("[&_[data-icon]");
  });

  it("Button asChild keeps the icons inside the slotted link", () => {
    render(
      <Button asChild startIcon={<Heart />}>
        <a href="/x">Open</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open" });
    expect(link.querySelector("[data-slot=button-icon]")).not.toBeNull();
  });

  it("warns in development when an icon-only button has no name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Button size="icon"><Heart /></Button>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("no accessible name"));
    warn.mockClear();
    render(<Button size="icon" aria-label="Like"><Heart /></Button>);
    render(<Button size="icon-sm"><Heart /><span className="sr-only">Like</span></Button>);
    expect(warn).not.toHaveBeenCalled();
  });

  it("hasReadableText ignores aria-hidden and unlabelled icons", () => {
    expect(hasReadableText(<span aria-hidden="true">x</span>)).toBe(false);
    expect(hasReadableText(<Icon name="home" font="f" />)).toBe(false);
    expect(hasReadableText(<Icon name="home" font="f" label="Home" />)).toBe(true);
    expect(hasReadableText(["  ", <b key="b">Go</b>])).toBe(true);
  });

  it("Badge, Tabs, Input, Select and menu items take start icons", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Badge startIcon={<Heart />}>Loved</Badge>
        <Tabs defaultValue="a">
          <TabsList>
            <TabsTrigger value="a" startIcon={<Heart />} endIcon={<span>3</span>}>
              Inbox
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Input aria-label="Search" startIcon={<Heart />} />
        <DropdownMenu>
          <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem startIcon={<Heart />}>Like</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </>,
    );
    expect(screen.getByText("Loved").closest("[data-slot=badge]")!.querySelector("[data-slot=badge-icon]")).not.toBeNull();
    expect(screen.getByRole("tab", { name: /Inbox/ }).querySelector("[data-slot=tabs-trigger-icon]")).not.toBeNull();
    const input = screen.getByRole("textbox", { name: "Search" });
    expect(input.closest("[data-slot=input-wrapper]")).not.toBeNull();
    expect(input.className).toContain("ps-9");
    await user.click(screen.getByText("Menu"));
    const item = await screen.findByRole("menuitem", { name: "Like" });
    expect(item.querySelector("[data-slot=dropdown-menu-item-icon]")).toHaveAttribute("aria-hidden", "true");
  });

  it("Select items carry their icon into the trigger", () => {
    render(
      <Select defaultValue="es" defaultOpen>
        <SelectTrigger aria-label="Country">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="es" startIcon={<Heart data-testid="flag" />}>
            Spain
          </SelectItem>
        </SelectContent>
      </Select>,
    );
    expect(screen.getAllByTestId("flag").length).toBeGreaterThan(0);
    expect(screen.getByRole("option", { name: "Spain" })).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("Skeleton", () => {
  it("is decorative, visible on cards, and keeps the old API", () => {
    const { container } = render(<Skeleton className="h-4 w-20" />);
    const el = container.firstElementChild!;
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el.className).toContain("bg-foreground/15");
    expect(el.className).toContain("h-4");
  });

  it("masks children while loading and reveals them after", () => {
    const { rerender } = render(
      <Skeleton loading>
        <h2>Ana López</h2>
      </Skeleton>,
    );
    const mask = document.querySelector("[data-slot=skeleton]")!;
    expect(mask).toHaveAttribute("data-state", "loading");
    expect(mask).toHaveAttribute("inert");
    rerender(
      <Skeleton loading={false}>
        <h2>Ana López</h2>
      </Skeleton>,
    );
    const heading = screen.getByRole("heading", { name: "Ana López" });
    expect(heading).toHaveAttribute("data-state", "ready");
    expect(heading.className).toContain("animate-enter-content");
  });

  it("draws text lines at the type scale with a shorter last line", () => {
    const { container } = render(<SkeletonText lines={3} size="body-sm" />);
    const lines = container.querySelectorAll("[data-slot=skeleton-line]");
    expect(lines).toHaveLength(3);
    expect(container.firstElementChild).toHaveClass("text-body-sm");
    expect((lines[2]!.firstElementChild as HTMLElement).style.width).toBe("60%");
  });

  it("SkeletonRegion is busy and speaks once for a slow load", async () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <SkeletonRegion loading label="Loading orders" doneLabel="Orders loaded">
        <SkeletonCard />
      </SkeletonRegion>,
    );
    const region = document.querySelector("[data-slot=skeleton-region]")!;
    expect(region).toHaveAttribute("aria-busy", "true");
    act(() => vi.advanceTimersByTime(700));
    act(() => vi.advanceTimersByTime(100));
    expect(document.querySelector("[data-kairos-announcer]")?.textContent).toBe("Loading orders");
    rerender(<SkeletonRegion loading={false} label="Loading orders" doneLabel="Orders loaded">done</SkeletonRegion>);
    act(() => vi.advanceTimersByTime(100));
    expect(document.querySelector("[data-kairos-announcer]")?.textContent).toBe("Orders loaded");
    expect(region).not.toHaveAttribute("aria-busy");
  });

  it("table skeleton has a desktop table and a mobile stacked form", () => {
    const { container } = render(<SkeletonTable rows={3} columns={4} />);
    expect(container.querySelector(".sm\\:block")).not.toBeNull();
    expect(container.querySelector(".sm\\:hidden")).not.toBeNull();
  });

  it.each(["dashboard", "list", "detail", "article", "settings", "chat"] as const)("PageSkeleton %s is axe-clean", async (layout) => {
    const { container } = render(<PageSkeleton layout={layout} />);
    expect(container.querySelector("[data-slot=page-skeleton]")).toHaveAttribute("data-layout", layout);
    const v = await axeViolations(container);
    expect(v).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
describe("CopyButton and SecretField", () => {
  it("copies, confirms and announces", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const onCopy = vi.fn();
    render(<CopyButton value="ord_123" label="Copy order ID" onCopy={onCopy} />);
    await userEvent.click(screen.getByRole("button", { name: "Copy order ID" }));
    expect(writeText).toHaveBeenCalledWith("ord_123");
    expect(onCopy).toHaveBeenCalledWith("ord_123");
    expect(screen.getByRole("button", { name: "Copied" })).toHaveAttribute("data-state", "copied");
  });

  it("CopyField is a named read-only field with its button", () => {
    render(<CopyField label="Webhook URL" value="https://x.test/hook" />);
    expect(screen.getByRole("textbox", { name: "Webhook URL" })).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Copy webhook URL" })).toBeInTheDocument();
  });

  it("masks the secret out of the DOM until revealed", async () => {
    const secret = "kai_live_demo0000example9f3a";
    const { container } = render(<SecretField label="Secret key" value={secret} prefix="kai_live_" />);
    expect(container.textContent).not.toContain(secret);
    expect(container.textContent).toContain("kai_live_");
    expect(container.textContent).toContain("9f3a");
    await userEvent.click(screen.getByRole("button", { name: "Show secret key" }));
    expect(container.textContent).toContain(secret);
    expect(screen.getByRole("button", { name: "Hide secret key" })).toHaveAttribute("aria-pressed", "true");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("maskSecret keeps the prefix and the tail", () => {
    expect(maskSecret("kai_whk_abcdefghijklmnop", { prefix: "kai_whk_", dots: 4 })).toBe("kai_whk_••••mnop");
    expect(maskSecret("short", { dots: 3 })).toBe("•••");
  });
});

/* ------------------------------------------------------------------ */
describe("Tag, StatusDot, ShowMore, Result", () => {
  it("selectable tags are toggle buttons; removable tags remove with a key", async () => {
    const onRemove = vi.fn();
    const Selectable = () => {
      const [on, setOn] = React.useState(false);
      return <Tag selected={on} onSelectedChange={setOn}>In stock</Tag>;
    };
    const { container } = render(
      <TagGroup label="Filters" max={1}>
        <Selectable />
        <Tag onRemove={onRemove}>Ana López</Tag>
      </TagGroup>,
    );
    const toggle = screen.getByRole("button", { name: "In stock" });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Show 1 more" }));
    const remove = screen.getByRole("button", { name: "Remove Ana López" });
    remove.focus();
    await userEvent.keyboard("{Backspace}");
    expect(onRemove).toHaveBeenCalled();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("status dot shows its word; presence labels the dot", () => {
    render(
      <>
        <StatusDot status="busy" />
        <StatusDot status="degraded" label={false} />
        <Presence status="away"><span>AL</span></Presence>
      </>,
    );
    expect(screen.getByText("Busy")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Degraded" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Away" })).toBeInTheDocument();
  });

  it("ShowMore shows its button only when the text overflows", () => {
    const sh = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(200);
    const ch = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(60);
    render(<ShowMore lines={3}>Long text</ShowMore>);
    const button = screen.getByRole("button", { name: "Read more" });
    fireEvent.click(button);
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");
    sh.mockRestore();
    ch.mockRestore();
    render(<ShowMore>Short</ShowMore>);
    expect(screen.queryAllByRole("button", { name: "Read more" })).toHaveLength(0);
  });

  it("Result is a live outcome with a title", async () => {
    const { container } = render(
      <Result status="error" live>
        <ResultIcon />
        <ResultTitle>Payment failed</ResultTitle>
        <ResultDescription>Your card was declined.</ResultDescription>
        <ResultActions><Button>Try another card</Button></ResultActions>
      </Result>,
    );
    expect(screen.getByRole("alert")).toHaveAttribute("data-status", "error");
    expect(screen.getByRole("heading", { name: "Payment failed" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
describe("Countdown", () => {
  it("splits time and describes it in words", () => {
    const parts = countdownParts(2 * 86_400_000 + 4 * 3_600_000 + 12 * 60_000 + 9_000);
    expect(parts).toMatchObject({ days: 2, hours: 4, minutes: 12, seconds: 9 });
    expect(describeCountdown(parts, "en")).toBe("2 days, 4 hours, and 12 minutes");
  });

  it("ticks, then ends once", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const onComplete = vi.fn();
    render(<Countdown to={new Date("2026-01-01T00:00:03Z")} onComplete={onComplete} completedLabel="Sale ended" />);
    act(() => vi.advanceTimersByTime(10));
    const timer = screen.getByRole("timer");
    expect(timer).toHaveAttribute("data-state", "running");
    expect(timer.textContent).toContain("03");
    act(() => vi.advanceTimersByTime(3100));
    expect(timer).toHaveAttribute("data-state", "ended");
    expect(timer.textContent).toContain("Sale ended");
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

/* ------------------------------------------------------------------ */
describe("QrCode", () => {
  it("encodes with the smallest version and the right size", () => {
    const m = encodeQr("https://kairos.miquelgomis.es", "M");
    expect(m.version).toBe(3);
    expect(m.size).toBe(29);
    // finder pattern corners are dark
    expect(m.modules[0]![0]).toBe(true);
    expect(m.modules[0]![m.size - 1]).toBe(true);
    expect(m.modules[m.size - 1]![0]).toBe(true);
    expect(encodeQr("x".repeat(271), "L").version).toBe(10);
    expect(encodeQr("x".repeat(272), "L").version).toBe(11);
    expect(() => encodeQr("x".repeat(3000), "L")).toThrow(RangeError);
  });

  it("renders a named image with a text fallback on a light tile", () => {
    render(<QrCode value="https://example.com" />);
    expect(screen.getByRole("img", { name: "QR code for https://example.com" })).toBeInTheDocument();
    expect(screen.getByText("https://example.com")).toBeInTheDocument();
    expect(document.querySelector("[data-slot=qr-code-tile]")).toHaveAttribute("data-theme", "light");
  });
});

/* ------------------------------------------------------------------ */
describe("ChoiceCard", () => {
  it("radio cards select one; checkbox cards select many", async () => {
    const onMany = vi.fn();
    const { container } = render(
      <>
        <ChoiceCardGroup aria-label="Plan" defaultValue="free">
          <ChoiceCard value="free" title="Free" description="For trying it out" />
          <ChoiceCard value="pro" title="Pro" aside="€12" />
        </ChoiceCardGroup>
        <ChoiceCardGroup type="checkbox" aria-label="Uses" onValueChange={onMany}>
          <ChoiceCard value="shop" title="Selling online" />
          <ChoiceCard value="blog" title="Writing" />
        </ChoiceCardGroup>
      </>,
    );
    const pro = screen.getByRole("radio", { name: "Pro" });
    await userEvent.click(pro);
    expect(pro).toHaveAttribute("data-state", "checked");
    expect(screen.getByRole("radio", { name: "Free" })).toHaveAccessibleDescription("For trying it out");
    await userEvent.click(screen.getByRole("checkbox", { name: "Selling online" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Writing" }));
    expect(onMany).toHaveBeenLastCalledWith(["shop", "blog"]);
    expect(await axeViolations(container)).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
describe("SaveBar", () => {
  it("appears when dirty, saves with the shortcut, and blocks links when asked", async () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    render(
      <>
        <a href="/elsewhere">Elsewhere</a>
        <SaveBar open onSave={onSave} onDiscard={onDiscard} guard="links" />
      </>,
    );
    expect(screen.getByRole("region", { name: "Unsaved changes" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "s", metaKey: true });
    expect(onSave).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(onDiscard).toHaveBeenCalled();
    const link = screen.getByRole("link", { name: "Elsewhere" });
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
  });

  it("renders nothing when clean", () => {
    const { container } = render(<SaveBar open={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});

/* ------------------------------------------------------------------ */
describe("Loading", () => {
  it("LoadingBar appears after its delay and finishes", () => {
    vi.useFakeTimers();
    const { rerender } = render(<LoadingBar loading />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    act(() => vi.advanceTimersByTime(150));
    expect(screen.getByRole("progressbar", { name: "Loading page" })).toHaveAttribute("data-state", "running");
    rerender(<LoadingBar loading={false} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "done");
    act(() => vi.advanceTimersByTime(500));
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("LoadingOverlay makes content inert and busy", () => {
    vi.useFakeTimers();
    render(
      <LoadingOverlay loading label="Refreshing orders">
        <button type="button">Inside</button>
      </LoadingOverlay>,
    );
    const root = document.querySelector("[data-slot=loading-overlay]")!;
    expect(root).toHaveAttribute("aria-busy", "true");
    expect(document.querySelector("[data-slot=loading-overlay-content]")).toHaveAttribute("inert");
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByRole("progressbar", { name: "Refreshing orders" })).toBeInTheDocument();
  });

  it("OfflineIndicator shows offline and then back online", () => {
    vi.useFakeTimers();
    const { rerender, container } = render(<OfflineIndicator online />);
    expect(container).toBeEmptyDOMElement();
    rerender(<OfflineIndicator online={false} />);
    expect(container.querySelector("[data-slot=offline-indicator]")).toHaveAttribute("data-state", "offline");
    rerender(<OfflineIndicator online />);
    expect(container.querySelector("[data-slot=offline-indicator]")).toHaveAttribute("data-state", "restored");
    act(() => vi.advanceTimersByTime(3100));
    expect(container).toBeEmptyDOMElement();
  });
});

/* ------------------------------------------------------------------ */
describe("Overlays", () => {
  it("Tour steps through, with progress, and remembers completion", async () => {
    localStorage.clear();
    const onFinish = vi.fn();
    render(
      <>
        <button id="a">A</button>
        <Tour
          defaultOpen
          storageKey="tour-test"
          onFinish={onFinish}
          steps={[
            { target: "#a", title: "First", content: "One" },
            { title: "Second", content: "Two" },
          ]}
        />
      </>,
    );
    expect(await screen.findByRole("dialog", { name: "First" })).toBeInTheDocument();
    expect(screen.getByText("1 of 2")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("dialog", { name: "Second" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onFinish).toHaveBeenCalled();
    expect(localStorage.getItem("tour-test")).toBe("done");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Popconfirm focuses Cancel and confirms", async () => {
    const onConfirm = vi.fn();
    render(
      <Popconfirm title="Remove Ana?" confirmLabel="Remove" onConfirm={onConfirm}>
        <Button>Remove member</Button>
      </Popconfirm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove member" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Remove Ana?" });
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(onConfirm).toHaveBeenCalled();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it("KeyboardShortcuts opens on ? and filters", async () => {
    render(
      <KeyboardShortcuts
        searchable
        groups={[
          { title: "Navigation", shortcuts: [{ keys: "g i", description: "Go to inbox" }] },
          { title: "Actions", shortcuts: [{ keys: "mod+k", description: "Open command menu" }] },
        ]}
      />,
    );
    fireEvent.keyDown(window, { key: "?", shiftKey: true });
    expect(await screen.findByRole("dialog", { name: "Keyboard shortcuts" })).toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox", { name: "Filter shortcuts" }), "inbox");
    expect(screen.getByText("Go to inbox")).toBeInTheDocument();
    expect(screen.queryByText("Open command menu")).toBeNull();
  });

  it("useHotkey handles sequences", () => {
    const handler = vi.fn();
    const Probe = () => {
      useHotkey("g i", handler);
      return null;
    };
    render(<Probe />);
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.keyDown(window, { key: "i" });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

/* ------------------------------------------------------------------ */
describe("ColorPicker and InlineEdit", () => {
  it("converts hex and OKLCH both ways", () => {
    expect(normalizeHex("#B71")).toBe("#bb7711");
    const ok = hexToOklch("#b71971")!;
    expect(oklchToHex(ok)).toBe("#b71971");
    expect(parseOklch("oklch(62.8% 0.258 29.23)")).toMatchObject({ l: 0.628 });
    expect(oklchToHex(parseOklch("oklch(62.8% 0.2577 29.23)")!)).toBe("#ff0000");
  });

  it("picks a swatch and validates typed colours", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <ColorPicker eyedropper={false} defaultValue="#0c2d21" onValueChange={onValueChange} swatches={[{ value: "#b71971", name: "Raspberry" }, "#0c2d21"]} />,
    );
    await userEvent.click(screen.getByRole("radio", { name: "Raspberry (#b71971)" }));
    expect(onValueChange).toHaveBeenLastCalledWith("#b71971");
    const input = screen.getByRole("textbox", { name: /Colour as hex code/ });
    await userEvent.clear(input);
    await userEvent.type(input, "zz");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("InlineEdit saves on Enter, cancels on Escape, rolls back on error", async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error("Name taken")).mockResolvedValue(undefined);
    render(<InlineEdit label="Project name" value="Atlas" onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: /Edit project name/ }));
    const field = screen.getByRole("textbox", { name: "Project name" });
    await userEvent.clear(field);
    await userEvent.type(field, "Orion{Enter}");
    expect(onSave).toHaveBeenCalledWith("Orion");
    expect(await screen.findByText("Name taken")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Edit project name/ })).toHaveTextContent("Atlas");
    await userEvent.click(screen.getByRole("button", { name: /Edit project name/ }));
    await userEvent.keyboard("{Escape}");
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});

/* ------------------------------------------------------------------ */
describe("LiveRegion, AddToCalendar, Fab", () => {
  it("Announcer speaks through the shared region; LiveRegion is a status", () => {
    vi.useFakeTimers();
    render(
      <>
        <Announcer message="3 results" />
        <LiveRegion>Showing 3 of 12</LiveRegion>
      </>,
    );
    act(() => vi.advanceTimersByTime(100));
    expect(document.querySelector("[data-kairos-announcer]")?.textContent).toBe("3 results");
    expect(screen.getByText("Showing 3 of 12")).toHaveAttribute("role", "status");
  });

  it("builds a valid ICS and provider links in UTC", () => {
    const event = { title: "Launch; party, v2", start: "2027-01-20T17:00:00Z", end: "2027-01-20T18:30:00Z", location: "Online", description: "Line one\nLine two" };
    const ics = buildIcs(event, new Date("2026-12-14T10:00:00Z"));
    expect(ics).toContain("DTSTART:20270120T170000Z\r\n");
    expect(ics).toContain("DTEND:20270120T183000Z\r\n");
    expect(ics).toContain("SUMMARY:Launch\\; party\\, v2\r\n");
    expect(ics).toContain("DESCRIPTION:Line one\\nLine two");
    expect(ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(googleCalendarUrl(event)).toContain("dates=20270120T170000Z%2F20270120T183000Z");
    expect(outlookCalendarUrl(event, "office")).toContain("outlook.office.com");
    const allDay = buildIcs({ title: "Fair", start: new Date(2027, 4, 2), end: new Date(2027, 4, 3), allDay: true });
    expect(allDay).toContain("DTSTART;VALUE=DATE:20270502");
    expect(allDay).toContain("DTEND;VALUE=DATE:20270504");
  });

  it("AddToCalendar opens a menu of calendars", async () => {
    render(<AddToCalendar event={{ title: "Launch", start: "2027-01-20T17:00:00Z" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Add to calendar" }));
    expect(await screen.findByRole("menuitem", { name: "Google Calendar" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Apple Calendar" })).toBeInTheDocument();
  });

  it("Fab and SpeedDial", async () => {
    const onSelect = vi.fn();
    render(
      <>
        <Fab icon={<Heart />} aria-label="New message" position="static" />
        <SpeedDial position="static" actions={[{ label: "New note", icon: <Heart />, onSelect }]} />
      </>,
    );
    expect(screen.getByRole("button", { name: "New message" })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Quick actions" });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("button", { name: "New note" }));
    expect(onSelect).toHaveBeenCalled();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
