import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { AudioPlayer } from "../src/components/audio-player.tsx";
import { Image } from "../src/components/image.tsx";
import { Video } from "../src/components/video.tsx";

// Audit 09 (Media): Image failed before hydration, AudioPlayer late errors and empty src, Video muted and empty playlist.

/* jsdom has no media playback: play and pause flip a paused flag and fire the events. */
const paused = new WeakMap<HTMLMediaElement, boolean>();
const originals = {
  play: HTMLMediaElement.prototype.play,
  pause: HTMLMediaElement.prototype.pause,
  paused: Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "paused"),
};
beforeAll(() => {
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    paused.set(this, false);
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function (this: HTMLMediaElement) {
    paused.set(this, true);
    this.dispatchEvent(new Event("pause"));
  };
  Object.defineProperty(HTMLMediaElement.prototype, "paused", {
    configurable: true,
    get(this: HTMLMediaElement) {
      return paused.get(this) ?? true;
    },
  });
});
afterAll(() => {
  HTMLMediaElement.prototype.play = originals.play;
  HTMLMediaElement.prototype.pause = originals.pause;
  if (originals.paused) Object.defineProperty(HTMLMediaElement.prototype, "paused", originals.paused);
});

describe("Image that failed before hydration (MEDIA 3)", () => {
  it("shows the fallback instead of an endless skeleton", () => {
    const complete = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "complete");
    const natural = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "naturalWidth");
    Object.defineProperty(HTMLImageElement.prototype, "complete", { configurable: true, get: () => true });
    Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", { configurable: true, get: () => 0 });
    try {
      const onStatusChange = vi.fn();
      const { container } = render(<Image src="/missing.jpg" alt="Broken" onStatusChange={onStatusChange} />);
      expect(container.querySelector("img")).toHaveAttribute("data-state", "error");
      expect(onStatusChange).toHaveBeenCalledWith("error");
    } finally {
      if (complete) Object.defineProperty(HTMLImageElement.prototype, "complete", complete);
      if (natural) Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", natural);
    }
  });
});

const tracks = [
  { src: "/a.m4a", title: "One" },
  { src: "/b.m4a", title: "Two" },
  { src: "/c.m4a", title: "Three" },
];

describe("AudioPlayer late errors and empty src (MEDIA 4)", () => {
  it("a network error while a track plays stays on that track", () => {
    const onTrackChange = vi.fn();
    const { container } = render(<AudioPlayer playlist={tracks} onTrackChange={onTrackChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Next track" }));
    expect(onTrackChange).toHaveBeenLastCalledWith(1);
    const audio = container.querySelector("audio")!;
    fireEvent.play(audio);
    fireEvent.error(audio);
    expect(onTrackChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("group", { name: "Audio: Two" })).toHaveAttribute("data-state", "error");
  });

  it("a playlist entry with src \"\" is the empty state, like a lone src=\"\"", () => {
    render(<AudioPlayer playlist={[{ src: "", title: "Empty" }]} />);
    expect(screen.getByRole("group")).toHaveAttribute("data-state", "empty");
  });
});

describe("Video muted and empty playlist (MEDIA 5)", () => {
  it("muted follows the prop after mount", () => {
    const { container, rerender } = render(<Video src="/v.mp4" muted={false} />);
    const video = container.querySelector("video")!;
    expect(video.muted).toBe(false);
    rerender(<Video src="/v.mp4" muted />);
    expect(video.muted).toBe(true);
    expect(screen.getByRole("button", { name: "Unmute" })).toBeInTheDocument();
    rerender(<Video src="/v.mp4" muted={false} />);
    expect(video.muted).toBe(false);
  });

  it("an empty playlist shows the empty state with its controls disabled", () => {
    render(<Video playlist={[]} />);
    const group = screen.getByRole("group");
    expect(group).toHaveAttribute("data-state", "empty");
    expect(screen.getByText("Nothing to play yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Play" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Mute" })).toBeDisabled();
  });

  it("items without a file are left out", () => {
    render(<Video playlist={[{ src: "", title: "Nothing" }]} />);
    expect(screen.getByRole("group")).toHaveAttribute("data-state", "empty");
  });
});
