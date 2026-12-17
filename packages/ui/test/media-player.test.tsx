import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioPlayer } from "../src/components/audio-player.tsx";
import { Video } from "../src/components/video.tsx";
import { clampIndex, shuffledOrder, stepIndex } from "../src/lib/media-playlist.ts";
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
