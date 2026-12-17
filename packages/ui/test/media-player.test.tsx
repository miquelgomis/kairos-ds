import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioPlayer } from "../src/components/audio-player.tsx";
import { Video } from "../src/components/video.tsx";
import { activeLyricIndex, isLyricsUrl, parseLrc, parseLyrics } from "../src/lib/lyrics.ts";
import { clampIndex, shuffledOrder, stepIndex } from "../src/lib/media-playlist.ts";
import { plainCueText, srtToVtt } from "../src/lib/subtitles.ts";
import { axeViolations } from "./axe.ts";

/* jsdom has no media playback: play and pause flip a paused flag and fire the events. */
const paused = new WeakMap<HTMLMediaElement, boolean>();
const originals = {
  play: HTMLMediaElement.prototype.play,
  pause: HTMLMediaElement.prototype.pause,
  paused: Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "paused"),
};
let plays = 0;
function fakePlay(this: HTMLMediaElement) {
  plays += 1;
  paused.set(this, false);
  this.dispatchEvent(new Event("play"));
  return Promise.resolve();
}
const play = { mockClear: () => (plays = 0) };
beforeAll(() => {
  HTMLMediaElement.prototype.play = fakePlay;
  HTMLMediaElement.prototype.pause = function (this: HTMLMediaElement) {
    paused.set(this, true);
    this.dispatchEvent(new Event("pause"));
  };
  Object.defineProperty(HTMLMediaElement.prototype, "paused", { configurable: true, get(this: HTMLMediaElement) { return (this && typeof this === "object" ? paused.get(this) : undefined) ?? true; } });
});
afterAll(() => {
  HTMLMediaElement.prototype.play = originals.play;
  HTMLMediaElement.prototype.pause = originals.pause;
  if (originals.paused) Object.defineProperty(HTMLMediaElement.prototype, "paused", originals.paused);
});
beforeEach(() => play.mockClear());

const tracks = [
  { src: "/a.m4a", title: "Pine morning", artist: "Kairos ensemble", cover: "/a.jpg", duration: 18 },
  { src: "/b.m4a", title: "Pink hour", artist: "Kairos ensemble", cover: "/b.jpg", duration: 75 },
  { src: "/c.m4a", title: "Paper boats", artist: "Kairos ensemble", cover: "/c.jpg", duration: 16 },
];
const flush = () => act(() => Promise.resolve());
const audio = (c: Element) => c.querySelector("audio") as HTMLAudioElement;
/** Sets a read-only media property on one element. */
const setMedia = (el: HTMLMediaElement, prop: "duration" | "currentTime", value: number) =>
  Object.defineProperty(el, prop, { configurable: true, writable: true, value });

describe("media playlist queue", () => {
  it("clamps indexes and survives hostile values", () => {
    expect(clampIndex(5, 3)).toBe(2);
    expect(clampIndex(-1, 3)).toBe(0);
    expect(clampIndex(Number.NaN, 3)).toBe(0);
    expect(clampIndex(1.7, 3)).toBe(1);
    expect(clampIndex(2, 0)).toBe(0);
  });
  it("steps, wraps only with repeat all, and follows a shuffled order", () => {
    expect(stepIndex(0, 3, 1, "off")).toBe(1);
    expect(stepIndex(2, 3, 1, "off")).toBeNull();
    expect(stepIndex(2, 3, 1, "one")).toBeNull();
    expect(stepIndex(2, 3, 1, "all")).toBe(0);
    expect(stepIndex(0, 3, -1, "all")).toBe(2);
    expect(stepIndex(0, 1, 1, "all")).toBeNull();
    expect(stepIndex(2, 3, 1, "off", [2, 0, 1])).toBe(0);
    const order = shuffledOrder(5, 3, () => 0.5);
    expect(order[0]).toBe(3);
    expect([...order].sort()).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("AudioPlayer", () => {
  it("renders each layout, axe-clean", async () => {
    for (const layout of ["full", "compact", "minimal"] as const) {
      const { container, unmount } = render(<AudioPlayer layout={layout} playlist={tracks} showPlaylist />);
      expect(screen.getByRole("group", { name: "Audio: Pine morning" })).toHaveAttribute("data-layout", layout);
      expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
      expect(screen.getByRole("slider", { name: "Seek" })).toHaveAttribute("aria-valuetext", "0 seconds of 18 seconds");
      expect(await axeViolations(container)).toEqual([]);
      unmount();
    }
  });

  it("shows the cover only when tracks have one, and never in minimal", () => {
    const { container, rerender } = render(<AudioPlayer playlist={tracks} />);
    expect(container.querySelector('[data-slot="audio-player-cover"]')).not.toBeNull();
    rerender(<AudioPlayer src="/a.m4a" title="No cover" />);
    expect(container.querySelector('[data-slot="audio-player-cover"]')).toBeNull();
    rerender(<AudioPlayer layout="minimal" playlist={tracks} />);
    expect(container.querySelector('[data-slot="audio-player-cover"]')).toBeNull();
  });

  it("skip, repeat and shuffle buttons follow their props", () => {
    const { rerender } = render(<AudioPlayer playlist={tracks} />);
    expect(screen.getByRole("button", { name: "Next track" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Repeat: off" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Shuffle" })).toBeNull();
    rerender(<AudioPlayer playlist={tracks} showSkip={false} showRepeat={false} showShuffle />);
    expect(screen.queryByRole("button", { name: "Next track" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Repeat/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Shuffle" })).toHaveAttribute("aria-pressed", "false");
    // One track: no skip buttons unless forced.
    rerender(<AudioPlayer src="/a.m4a" title="Solo" />);
    expect(screen.queryByRole("button", { name: "Previous track" })).toBeNull();
    rerender(<AudioPlayer src="/a.m4a" title="Solo" showSkip />);
    expect(screen.getByRole("button", { name: "Previous track" })).toBeInTheDocument();
  });

  it("next, previous (restart after 3 s) and the playlist rows", async () => {
    const onTrackChange = vi.fn();
    const { container } = render(<AudioPlayer playlist={tracks} showPlaylist onTrackChange={onTrackChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Next track" }));
    expect(onTrackChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole("group", { name: "Audio: Pink hour" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pink hour.*Track 2 of 3/ })).toHaveAttribute("aria-current", "true");

    setMedia(audio(container), "currentTime", 10);
    fireEvent.click(screen.getByRole("button", { name: "Previous track" }));
    expect(onTrackChange).toHaveBeenCalledTimes(1);
    expect(audio(container).currentTime).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Previous track" }));
    expect(onTrackChange).toHaveBeenLastCalledWith(0);

    fireEvent.click(screen.getByRole("button", { name: /Paper boats/ }));
    await flush();
    expect(onTrackChange).toHaveBeenLastCalledWith(2);
    expect(plays).toBeGreaterThan(0);
    // Last track, repeat off: next is disabled.
    expect(screen.getByRole("button", { name: "Next track" })).toBeDisabled();
  });

  it("auto-advances at the end, stops after the last, wraps with repeat all", async () => {
    const { container } = render(<AudioPlayer playlist={tracks} defaultTrackIndex={1} />);
    fireEvent.ended(audio(container));
    await flush();
    expect(screen.getByRole("group", { name: "Audio: Paper boats" })).toBeInTheDocument();
    expect(plays).toBe(1);
    fireEvent.ended(audio(container));
    await flush();
    expect(screen.getByRole("group", { name: "Audio: Paper boats" })).toBeInTheDocument();
    expect(plays).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Repeat: off" }));
    expect(screen.getByRole("button", { name: "Repeat: all tracks" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.ended(audio(container));
    await flush();
    expect(screen.getByRole("group", { name: "Audio: Pine morning" })).toBeInTheDocument();
  });

  it("repeat one plays the same track again", async () => {
    const onEnded = vi.fn();
    const { container } = render(<AudioPlayer playlist={tracks} defaultRepeat="one" onEnded={onEnded} />);
    setMedia(audio(container), "currentTime", 18);
    fireEvent.ended(audio(container));
    await flush();
    expect(onEnded).toHaveBeenCalledWith(tracks[0], 0);
    expect(screen.getByRole("group", { name: "Audio: Pine morning" })).toBeInTheDocument();
    expect(audio(container).currentTime).toBe(0);
    expect(plays).toBe(1);
  });

  it("keyboard: Space and K play, M mutes, arrows seek and change volume", async () => {
    const { container } = render(<AudioPlayer playlist={tracks} />);
    const el = audio(container);
    setMedia(el, "duration", 60);
    fireEvent.loadedMetadata(el);
    const group = screen.getByRole("group");
    fireEvent.keyDown(group, { key: " " });
    await flush();
    expect(plays).toBe(1);
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    fireEvent.keyDown(group, { key: "k" });
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    fireEvent.keyDown(group, { key: "m" });
    expect(el.muted).toBe(true);
    expect(screen.getByRole("button", { name: "Unmute" })).toBeInTheDocument();
    setMedia(el, "currentTime", 20);
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(el.currentTime).toBe(25);
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(el.currentTime).toBe(20);
    el.volume = 0.5;
    fireEvent.volumeChange(el);
    fireEvent.keyDown(group, { key: "ArrowDown" });
    expect(el.volume).toBeCloseTo(0.4);
  });

  it("hostile inputs never throw", () => {
    const hostile = [
      <AudioPlayer key="empty" playlist={[]} />,
      <AudioPlayer key="none" />,
      <AudioPlayer key="index" playlist={tracks} defaultTrackIndex={99} />,
      <AudioPlayer key="nan" playlist={tracks} trackIndex={Number.NaN} />,
      <AudioPlayer key="junk" playlist={[null, { title: "no src" }, tracks[0]] as never} />,
      <AudioPlayer key="dur" playlist={[{ src: "/x.m4a", title: "Odd", duration: Number.NaN }]} playbackRates={[Number.NaN, 0, 1]} />,
    ];
    for (const node of hostile) expect(() => renderToString(node)).not.toThrow();
    const { rerender } = render(<AudioPlayer playlist={[]} showPlaylist />);
    expect(screen.getByRole("group", { name: "Audio player" })).toHaveAttribute("data-state", "empty");
    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    expect(screen.getByText("Nothing to play yet")).toBeInTheDocument();
    rerender(<AudioPlayer playlist={tracks} trackIndex={99} />);
    expect(screen.getByRole("group", { name: "Audio: Paper boats" })).toBeInTheDocument();
  });

  it("a live stream shows Live, and a load error shows a message", () => {
    const { container } = render(<AudioPlayer src="/live" title="Radio" layout="compact" />);
    setMedia(audio(container), "duration", Infinity);
    fireEvent.durationChange(audio(container));
    expect(screen.getByRole("slider", { name: "Seek" })).toHaveAttribute("aria-valuetext", "Live");
    expect(screen.getByRole("slider", { name: "Seek" })).toBeDisabled();
    expect(screen.getByText("Live")).toBeInTheDocument();
    fireEvent.error(audio(container));
    expect(screen.getByText("This track could not be played.")).toBeInTheDocument();
    expect(screen.getByRole("group")).toHaveAttribute("data-state", "error");
  });

  it("skips a broken file only when the person pressed next", async () => {
    const { container } = render(<AudioPlayer playlist={tracks} showPlaylist />);
    fireEvent.click(screen.getByRole("button", { name: "Next track" }));
    fireEvent.error(audio(container));
    expect(screen.getByRole("group", { name: "Audio: Paper boats" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Pink hour/ }));
    fireEvent.error(audio(container));
    expect(screen.getByRole("group", { name: "Audio: Pink hour" })).toBeInTheDocument();
  });

  it("server rendering has no media access and keeps the labels", () => {
    const html = renderToString(<AudioPlayer playlist={tracks} showPlaylist labels={{ play: "Reproducir" }} />);
    expect(html).toContain('aria-label="Reproducir"');
    expect(html).toContain("Pine morning");
  });
});

describe("Video playlist", () => {
  const videos = [
    { src: "/1.webm", title: "Intro", poster: "/1.jpg", duration: 30 },
    { src: "/2.webm", title: "Approvals", poster: "/2.jpg", duration: 45 },
  ];

  it("a single src keeps the old controls", () => {
    render(<Video src="/tour.mp4" title="Product tour" />);
    expect(screen.queryByRole("button", { name: "Next video" })).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("previous, next, repeat and the list, axe-clean", async () => {
    const onTrackChange = vi.fn();
    const { container } = render(<Video playlist={videos} showPlaylist showRepeat onTrackChange={onTrackChange} />);
    expect(screen.getByRole("group", { name: "Video: Intro" })).toBeInTheDocument();
    expect((container.querySelector("video") as HTMLVideoElement).getAttribute("poster")).toBe("/1.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Next video" }));
    expect(onTrackChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole("group", { name: "Video: Approvals" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Approvals, Video 2 of 2/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Next video" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Repeat: off" }));
    expect(screen.getByRole("button", { name: "Repeat: all videos" })).toBeInTheDocument();
    fireEvent.ended(container.querySelector("video") as HTMLVideoElement);
    await flush();
    expect(screen.getByRole("group", { name: "Video: Intro" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("hostile playlists never throw", () => {
    expect(() => renderToString(<Video playlist={[]} showPlaylist />)).not.toThrow();
    expect(() => renderToString(<Video playlist={videos} defaultTrackIndex={-4} showPlaylist />)).not.toThrow();
  });
});

describe("lyrics", () => {
  it("parseLrc: several stamps per line, offset, metadata and bad lines", () => {
    const lines = parseLrc(
      [
        "[ti:Paper boats]",
        "[ar:Kairos]",
        "[offset:+500]",
        "not a lyric line",
        "[00:12.50][00:40.00]Chorus <00:13.00>with <00:13.50>words",
        "[00:02.5]First",
        "[1:05]Late",
        "[00:99.00]Bad seconds",
        "[00:30.00]",
        "[xx:yy]Garbage",
      ].join("\r\n"),
    );
    expect(lines.map((l) => [l.time, l.text])).toEqual([
      [2, "First"],
      [12, "Chorus with words"],
      [29.5, ""],
      [39.5, "Chorus with words"],
      [64.5, "Late"],
    ]);
    expect(parseLrc("[offset:-1000]\n[00:01.000]One")[0]).toEqual({ time: 2, text: "One" });
    expect(parseLrc("[offset:2000]\n[00:01.00]Clamped")[0]?.time).toBe(0);
  });

  it("parseLrc and parseLyrics never throw on hostile input", () => {
    for (const bad of [undefined, null, 42, {}, "", "[[[[", "[00:00.00", "\u0000\u0001", "[99999:00]x".repeat(10)]) {
      expect(() => parseLrc(bad)).not.toThrow();
      expect(() => parseLyrics(bad)).not.toThrow();
    }
    expect(parseLyrics("")).toBeNull();
    expect(parseLyrics("   \n  ")).toBeNull();
    expect(parseLyrics([{ time: Number.NaN, text: "x" }, null, "junk"])).toBeNull();
  });

  it("parseLyrics: plain text stays unsynced; lines are sorted", () => {
    expect(parseLyrics("[ti:Song]\nLine one\n\nLine two\n")).toEqual({ synced: false, lines: ["Line one", "", "Line two"] });
    const parsed = parseLyrics([
      { time: 10, text: "b" },
      { time: 2, text: "a" },
      { time: 10, text: "c" },
    ]);
    expect(parsed).toEqual({ synced: true, lines: [{ time: 2, text: "a" }, { time: 10, text: "b" }, { time: 10, text: "c" }] });
  });

  it("isLyricsUrl tells files from text", () => {
    expect(isLyricsUrl("/demo/song.lrc")).toBe(true);
    expect(isLyricsUrl("https://x.test/lyrics?id=3")).toBe(true);
    expect(isLyricsUrl("song.txt")).toBe(true);
    expect(isLyricsUrl("[00:01.00]Hello")).toBe(false);
    expect(isLyricsUrl("Just one line")).toBe(false);
    expect(isLyricsUrl("/a\n/b")).toBe(false);
  });

  it("activeLyricIndex finds the line by binary search", () => {
    const lines = [0.5, 3, 6, 9].map((time, i) => ({ time, text: `l${i}` }));
    expect(activeLyricIndex(lines, 0)).toBe(-1);
    expect(activeLyricIndex(lines, 0.5)).toBe(0);
    expect(activeLyricIndex(lines, 5.99)).toBe(1);
    expect(activeLyricIndex(lines, 100)).toBe(3);
    expect(activeLyricIndex(lines, Number.NaN)).toBe(-1);
    expect(activeLyricIndex([], 3)).toBe(-1);
  });
});

describe("AudioPlayer lyrics", () => {
  const lrc = "[00:01.00]One\n[00:04.00]Two\n[00:08.00]Three";
  const withLyrics = [
    { ...tracks[0]!, lyrics: lrc },
    { ...tracks[1]!, lyrics: "/lyrics/pink.lrc" },
    { ...tracks[2]! },
  ];

  it("the button shows only for tracks with lyrics; the list highlights and seeks, axe-clean", async () => {
    const onShowLyricsChange = vi.fn();
    const { container } = render(<AudioPlayer playlist={withLyrics} showPlaylist onShowLyricsChange={onShowLyricsChange} />);
    const button = screen.getByRole("button", { name: "Lyrics" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button);
    expect(onShowLyricsChange).toHaveBeenLastCalledWith(true);
    expect(button).toHaveAttribute("aria-pressed", "true");
    // The lyrics take the playlist's place.
    expect(container.querySelector('[data-slot="audio-player-playlist"]')).toBeNull();
    const list = screen.getByRole("list", { name: "Lyrics" });
    expect(list.querySelectorAll("li")).toHaveLength(3);
    expect(container.querySelector("[aria-current]")).toBeNull();

    const el = audio(container);
    setMedia(el, "duration", 10);
    fireEvent.loadedMetadata(el);
    setMedia(el, "currentTime", 5);
    fireEvent.timeUpdate(el);
    expect(screen.getByRole("button", { name: "Two" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Two" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("button", { name: "One" })).toHaveAttribute("data-state", "past");
    expect(container.querySelector('[aria-live]')).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Three" }));
    await flush();
    expect(el.currentTime).toBe(8);
    expect(screen.getByRole("button", { name: "Three" })).toHaveAttribute("aria-current", "true");
    expect(plays).toBe(1);

    // Arrow keys move between lines without changing the volume.
    screen.getByRole("button", { name: "Three" }).focus();
    fireEvent.keyDown(screen.getByRole("button", { name: "Three" }), { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Two" }));
    expect(el.volume).toBe(1);
    expect(await axeViolations(container)).toEqual([]);

    // The third track has no lyrics: no button, no panel.
    fireEvent.click(screen.getByRole("button", { name: "Next track" }));
    fireEvent.click(screen.getByRole("button", { name: "Next track" }));
    expect(screen.queryByRole("button", { name: "Lyrics" })).toBeNull();
    expect(container.querySelector('[data-slot="audio-player-lyrics"]')).toBeNull();
    expect(container.querySelector('[data-slot="audio-player-playlist"]')).not.toBeNull();
  });

  it("plain text shows unsynced; minimal offers lyrics only when forced", () => {
    const { container, rerender } = render(<AudioPlayer src="/a.m4a" title="Talk" lyrics={"First paragraph\n\nSecond"} defaultShowLyrics />);
    expect(container.querySelector('[data-slot="audio-player-lyrics"]')).toHaveAttribute("data-synced", "false");
    expect(screen.getByText("Second")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="audio-player-lyric"]')).toBeNull();
    rerender(<AudioPlayer layout="minimal" src="/a.m4a" title="Talk" lyrics={lrc} />);
    expect(screen.queryByRole("button", { name: "Lyrics" })).toBeNull();
    rerender(<AudioPlayer layout="minimal" src="/a.m4a" title="Talk" lyrics={lrc} showLyricsButton />);
    expect(screen.getByRole("button", { name: "Lyrics" })).toBeInTheDocument();
  });

  it("fetches a lyrics file only when shown, aborts on track change, and fails quietly", async () => {
    const signals: AbortSignal[] = [];
    let resolveSecond: ((r: Response) => void) | undefined;
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      signals.push(init?.signal as AbortSignal);
      if (url.includes("pink")) return new Promise<Response>((r) => (resolveSecond = r));
      return Promise.reject(new Error("offline"));
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const list = [
        { ...tracks[0]!, lyrics: "/lyrics/pine.lrc" },
        { ...tracks[1]!, lyrics: "/lyrics/pink.lrc" },
      ];
      const { container, rerender } = render(<AudioPlayer playlist={list} />);
      expect(fetchMock).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Lyrics" }));
      expect(fetchMock).toHaveBeenCalledWith("/lyrics/pine.lrc", expect.anything());
      await flush();
      await flush();
      expect(container.querySelector('[data-slot="audio-player-lyrics"]')).toHaveAttribute("data-status", "error");
      expect(screen.getByText("The lyrics could not be loaded.")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Next track" }));
      expect(fetchMock).toHaveBeenLastCalledWith("/lyrics/pink.lrc", expect.anything());
      expect(screen.getByText("Loading lyrics…")).toBeInTheDocument();
      // Back to the first track before the second file arrives: its fetch is aborted.
      fireEvent.click(screen.getByRole("button", { name: "Previous track" }));
      expect(signals[signals.length - 1]?.aborted).toBe(true);
      resolveSecond?.(new Response("[00:01.00]Late"));
      await flush();
      expect(screen.queryByText("Late")).toBeNull();
      rerender(<AudioPlayer playlist={list} showLyrics={false} />);
      expect(container.querySelector('[data-slot="audio-player-lyrics"]')).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("hostile lyrics never throw, also on the server", () => {
    const hostile = ["", "   ", "[[[[", "[00:05.00]b\n[00:01.00]a", "/missing.lrc", [] as never, [{ time: "x" }] as never, 42 as never, null as never];
    for (const lyrics of hostile) {
      expect(() => renderToString(<AudioPlayer src="/a.m4a" title="x" lyrics={lyrics} defaultShowLyrics />)).not.toThrow();
      const { unmount } = render(<AudioPlayer src="/a.m4a" title="x" lyrics={lyrics} defaultShowLyrics layout="compact" />);
      unmount();
    }
    const html = renderToString(<AudioPlayer src="/a.m4a" title="x" lyrics={"[00:05.00]b\n[00:01.00]a"} defaultShowLyrics labels={{ lyrics: "Letra" }} />);
    expect(html).toContain("Letra");
    expect(html.indexOf(">a<")).toBeLessThan(html.indexOf(">b<"));
  });
});

describe("subtitles", () => {
  it("srtToVtt converts timings, keeps cue ids and drops ASS tags", () => {
    const vtt = srtToVtt("\uFEFF1\r\n00:00:01,000 --> 00:00:02,500\r\n{\\an8}Hello\r\n<i>there</i>\r\n\r\n2\r\n00:00:03,5 --> 00:00:04,000 X1:10 Y1:20\r\nAgain\r\n");
    expect(vtt).toBe("WEBVTT\n\n1\n00:00:01.000 --> 00:00:02.500\nHello\n<i>there</i>\n\n2\n00:00:03.500 --> 00:00:04.000\nAgain\n");
    expect(srtToVtt("1\n01:02,000 --> 01:03,000\nShort")).toContain("00:01:02.000 --> 00:01:03.000");
  });

  it("srtToVtt keeps WebVTT and never throws on bad input", () => {
    expect(srtToVtt("WEBVTT\n\n00:01.000 --> 00:02.000\nHi")).toBe("WEBVTT\n\n00:01.000 --> 00:02.000\nHi");
    for (const bad of [undefined, 3, "", "garbage", "1\nno timing\ntext", "00:00:01,000 --> \n", "-->\n-->"]) {
      expect(() => srtToVtt(bad)).not.toThrow();
      expect(srtToVtt(bad).startsWith("WEBVTT")).toBe(true);
    }
    expect(srtToVtt("1\n00:00:01,000 --> 00:00:02,000\nA --> B")).toContain("A → B");
    expect(plainCueText("<v Ana><i>Hola</i> &amp; adiós</v>")).toBe("Hola & adiós");
  });
});

describe("Video subtitles", () => {
  const subs = [
    { src: "/en.vtt", srclang: "en", label: "English" },
    { src: "/es.srt", srclang: "es", label: "Español" },
    { content: "1\n00:00:00,000 --> 00:00:01,000\nBonjour", srclang: "fr", label: "Français" },
  ];
  let created: string[] = [];
  let revoked: string[] = [];
  beforeEach(() => {
    created = [];
    revoked = [];
    URL.createObjectURL = vi.fn(() => {
      const url = `blob:kairos/${created.length}`;
      created.push(url);
      return url;
    });
    URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url));
  });

  it("a menu offers Off and each language; the choice is reported and kept, axe-clean", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("1\n00:00:00,000 --> 00:00:01,000\nHola"))));
    try {
      const onSubtitleChange = vi.fn();
      const { container } = render(<Video src="/v.webm" title="Tour" tracks={subs} defaultSubtitle="en" onSubtitleChange={onSubtitleChange} />);
      await flush();
      await flush();
      // WebVTT stays a URL; inline text and the .srt file become WebVTT Blob URLs.
      const srcs = Array.from(container.querySelectorAll("track")).map((t) => t.getAttribute("src"));
      expect(srcs).toContain("/en.vtt");
      expect(srcs.filter((x) => x?.startsWith("blob:"))).toHaveLength(2);

      const button = screen.getByRole("button", { name: "Subtitles: English" });
      expect(button).toHaveAttribute("aria-haspopup", "menu");
      fireEvent.click(button);
      const menu = screen.getByRole("menu", { name: "Captions" });
      const items = screen.getAllByRole("menuitemradio");
      expect(items.map((i) => i.textContent)).toEqual(["Off", "English", "Español", "Français"]);
      expect(items[1]).toHaveAttribute("aria-checked", "true");
      expect(document.activeElement).toBe(items[1]);
      fireEvent.keyDown(menu, { key: "ArrowDown" });
      expect(document.activeElement).toBe(items[2]);
      expect(await axeViolations(container)).toEqual([]);
      fireEvent.click(items[2]!);
      expect(onSubtitleChange).toHaveBeenLastCalledWith("es");
      expect(screen.queryByRole("menu")).toBeNull();
      expect(screen.getByRole("button", { name: "Subtitles: Español" })).toBeInTheDocument();

      // C turns them off and back on to the last language.
      const group = screen.getByRole("group", { name: "Video: Tour" });
      fireEvent.keyDown(group, { key: "c" });
      expect(onSubtitleChange).toHaveBeenLastCalledWith(null);
      expect(screen.getByRole("button", { name: "Subtitles: off" })).toBeInTheDocument();
      fireEvent.keyDown(group, { key: "c" });
      expect(onSubtitleChange).toHaveBeenLastCalledWith("es");

      // Escape closes the menu and returns focus.
      fireEvent.click(screen.getByRole("button", { name: "Subtitles: Español" }));
      fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
      expect(screen.queryByRole("menu")).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Subtitles: Español" }));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("revokes Blob URLs on unmount; one language keeps a toggle", () => {
    const { unmount } = render(<Video src="/v.webm" tracks={[subs[2]!]} />);
    expect(created).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Captions" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "Captions" }));
    expect(screen.getByRole("button", { name: "Captions" })).toHaveAttribute("aria-pressed", "true");
    unmount();
    expect(revoked).toEqual(created);
  });

  it("playlist items keep their own tracks and the language carries over by srclang", () => {
    const videos = [
      { src: "/1.webm", title: "One", tracks: [subs[0]!, { src: "/1.es.vtt", srclang: "es", label: "Español" }] },
      { src: "/2.webm", title: "Two", tracks: [{ src: "/2.en.vtt", srclang: "en", label: "English" }, { src: "/2.es.vtt", srclang: "es", label: "Español" }] },
    ];
    const { container } = render(<Video playlist={videos} defaultSubtitle="es" />);
    expect(screen.getByRole("button", { name: "Subtitles: Español" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next video" }));
    expect(Array.from(container.querySelectorAll("track")).map((t) => t.getAttribute("src"))).toEqual(["/2.en.vtt", "/2.es.vtt"]);
    expect(screen.getByRole("button", { name: "Subtitles: Español" })).toBeInTheDocument();
  });

  it("hostile tracks never throw, also on the server", () => {
    const hostile = [
      [{ srclang: "en", label: "No source" }],
      [{ content: "", srclang: "en", label: "Empty" }],
      [{ content: "garbage", srclang: "en", label: "Garbage" }],
      [null, 3, { src: "/x.vtt" }],
      [{ src: "/bad.srt", srclang: "en", label: "Bad" }],
    ] as never[];
    for (const tracks of hostile) {
      expect(() => renderToString(<Video src="/v.webm" tracks={tracks} defaultSubtitle="en" />)).not.toThrow();
      const { unmount } = render(<Video src="/v.webm" tracks={tracks} />);
      unmount();
    }
    const html = renderToString(<Video src="/v.webm" tracks={subs} />);
    expect(html).toContain('src="/en.vtt"');
    expect(html).not.toContain("blob:");
  });
});
