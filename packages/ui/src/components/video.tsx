"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  CaptionsIcon,
  MaximizeIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  VolumeIcon,
  VolumeOffIcon,
} from "../lib/icons.tsx";
import { describeDuration } from "../lib/time.ts";
import { resolveAspectRatio, type AspectRatioValue } from "./aspect-ratio.tsx";
import { FigureCaption } from "./figure.tsx";

export interface VideoTrack {
  src: string;
  /** BCP 47 language of the track, e.g. "en". */
  srclang: string;
  /** Shown in the browser's track menu, e.g. "English". */
  label: string;
  /** Default "captions". */
  kind?: "captions" | "subtitles" | "descriptions" | "chapters";
  default?: boolean;
}

export interface VideoLabels {
  /** Name of the player group; title is the title prop when given. */
  player: (title?: string) => string;
  play: string;
  pause: string;
  seek: string;
  /** Spoken scrubber value; durations come from `duration`. */
  position: (current: string, total: string) => string;
  /** A duration in words, for assistive tech. Default describeDuration (English). */
  duration: (ms: number) => string;
  captions: string;
  mute: string;
  unmute: string;
  fullScreen: string;
  exitFullScreen: string;
}

export const defaultVideoLabels: VideoLabels = {
  player: (title) => (title ? `Video: ${title}` : "Video player"),
  play: "Play",
  pause: "Pause",
  seek: "Seek",
  position: (current, total) => `${current} of ${total}`,
  duration: describeDuration,
  captions: "Captions",
  mute: "Mute",
  unmute: "Unmute",
  fullScreen: "Full screen",
  exitFullScreen: "Exit full screen",
};

export interface VideoProps extends Omit<React.ComponentProps<"video">, "controls" | "src" | "title"> {
  /** One source. Use `sources` to offer several formats. */
  src?: string;
  sources?: readonly { src: string; type?: string }[];
  /** Captions and subtitles. Captions are expected for any video with speech. */
  tracks?: readonly VideoTrack[];
  /** Default "16:9". */
  ratio?: AspectRatioValue;
  /** "custom": Kairos controls under the picture. "native": the browser's. "none": no controls (decorative loops). Default "custom". */
  controls?: "custom" | "native" | "none";
  /** Names the player for assistive technology: "Product tour". */
  title?: string;
  /** Wraps the player in a <figure> with this caption. */
  caption?: React.ReactNode;
  rounded?: "none" | "md" | "lg" | "xl" | "2xl" | "3xl";
  /** Classes for the outer element. `className` goes to the <video>. */
  frameClassName?: string;
  /** Every string of the custom controls, for translation. Defaults in defaultVideoLabels. */
  labels?: Partial<VideoLabels>;
}

const roundedClass = { none: "rounded-none", md: "rounded-md", lg: "rounded-lg", xl: "rounded-xl", "2xl": "rounded-2xl", "3xl": "rounded-3xl" } as const;

/** "1:05" or "1:02:05": the media clock (not the agent's T+ timecode). */
function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds % 60);
  const m = Math.floor(seconds / 60) % 60;
  const h = Math.floor(seconds / 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/**
 * A video player with calm, accessible controls: play, a scrubber with the
 * media clock, captions, mute and full screen. Autoplay is always muted and
 * is skipped entirely when the user asks for reduced motion.
 */
/** Shows or hides every captions and subtitles track of the video. */
function showCaptions(video: HTMLVideoElement | null, on: boolean) {
  const list = video?.textTracks;
  if (!list) return;
  for (let i = 0; i < list.length; i++) {
    const track = list[i];
    if (track && (track.kind === "captions" || track.kind === "subtitles")) track.mode = on ? "showing" : "hidden";
  }
}

const finite = (n: number) => (Number.isFinite(n) ? n : 0);

export function Video({
  src,
  sources,
  tracks,
  poster,
  ratio = "16:9",
  controls = "custom",
  title,
  caption,
  rounded = "2xl",
  autoPlay = false,
  muted: mutedProp,
  frameClassName,
  className,
  onPlay,
  onPause,
  onTimeUpdate,
  onLoadedMetadata,
  onDurationChange,
  onVolumeChange,
  onEnded,
  ref,
  labels: labelsProp,
  ...props
}: VideoProps) {
  const t = { ...defaultVideoLabels, ...labelsProp };
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [time, setTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [muted, setMuted] = React.useState(autoPlay || Boolean(mutedProp));
  const [captionsOn, setCaptionsOn] = React.useState(() => Boolean(tracks?.some((t) => t.default)));
  const [fullscreen, setFullscreen] = React.useState(false);
  const hasCaptions = Boolean(tracks?.some((t) => t.kind === undefined || t.kind === "captions" || t.kind === "subtitles"));

  const setVideoRef = React.useCallback(
    (node: HTMLVideoElement | null) => {
      videoRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // Autoplay never has sound, and never runs when the user asked for less motion.
  // Metadata can arrive before hydration attaches onLoadedMetadata: read it once on mount.
  React.useEffect(() => {
    const video = videoRef.current;
    if (video && video.readyState >= 1) setDuration(finite(video.duration));
  }, []);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!autoPlay || !video) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    video.muted = true;
    Promise.resolve().then(() => video.play()).catch(() => {});
  }, [autoPlay]);

  React.useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  React.useEffect(() => {
    showCaptions(videoRef.current, captionsOn);
  }, [captionsOn]);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) Promise.resolve().then(() => video.play()).catch(() => {});
    else video.pause();
  };
  const seek = (to: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(Math.max(to, 0), Number.isFinite(video.duration) ? video.duration : to);
    setTime(video.currentTime);
  };
  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };
  const toggleFullscreen = () => {
    const root = rootRef.current;
    if (!root) return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else root.requestFullscreen?.().catch(() => {});
  };

  const custom = controls === "custom";
  const progress = duration > 0 ? (time / duration) * 100 : 0;

  const player = (
    <div
      ref={rootRef}
      role={custom ? "group" : undefined}
      aria-label={custom ? t.player(title || undefined) : undefined}
      data-slot="video"
      data-state={playing ? "playing" : "paused"}
      data-controls={controls}
      onKeyDown={
        custom
          ? (event) => {
              const target = event.target as HTMLElement;
              const onSlider = target.getAttribute("type") === "range";
              const onButton = target.tagName === "BUTTON";
              const key = event.key.toLowerCase();
              if (key === "k" || (key === " " && !onButton && !onSlider)) toggle();
              else if (key === "m") toggleMute();
              else if (key === "f") toggleFullscreen();
              else if (key === "c" && hasCaptions) setCaptionsOn((on) => !on);
              else if (!onSlider && key === "arrowright") seek(time + 5);
              else if (!onSlider && key === "arrowleft") seek(time - 5);
              else return;
              event.preventDefault();
            }
          : undefined
      }
      className={cn(
        "group/video relative isolate flex min-w-0 flex-col overflow-hidden border border-border bg-card",
        roundedClass[rounded],
        fullscreen && "rounded-none border-0",
        frameClassName,
      )}
    >
      <div
        data-slot="video-stage"
        className={cn("relative bg-ink", fullscreen && "min-h-0 flex-1")}
        style={fullscreen ? undefined : { aspectRatio: String(resolveAspectRatio(ratio)) }}
      >
        <video
          ref={setVideoRef}
          src={sources ? undefined : src}
          poster={poster}
          muted={muted}
          playsInline
          preload="metadata"
          controls={controls === "native"}
          onClick={custom ? toggle : undefined}
          onPlay={(e) => {
            setPlaying(true);
            setStarted(true);
            onPlay?.(e);
          }}
          onPause={(e) => {
            setPlaying(false);
            onPause?.(e);
          }}
          onTimeUpdate={(e) => {
            setTime(e.currentTarget.currentTime);
            onTimeUpdate?.(e);
          }}
          onLoadedMetadata={(e) => {
            setDuration(finite(e.currentTarget.duration));
            onLoadedMetadata?.(e);
          }}
          onDurationChange={(e) => {
            setDuration(finite(e.currentTarget.duration));
            onDurationChange?.(e);
          }}
          onVolumeChange={(e) => {
            setMuted(e.currentTarget.muted);
            onVolumeChange?.(e);
          }}
          onEnded={(e) => {
            setPlaying(false);
            onEnded?.(e);
          }}
          className={cn("absolute inset-0 size-full object-contain", custom && "cursor-pointer", className)}
          {...props}
        >
          {sources?.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
          {tracks?.map((t) => (
            <track key={t.src} src={t.src} srcLang={t.srclang} label={t.label} kind={t.kind ?? "captions"} default={t.default} />
          ))}
        </video>
        {custom && !started ? (
          <button
            type="button"
            data-slot="video-play-overlay"
            onClick={toggle}
            aria-label={t.play}
            className="absolute inset-0 m-auto grid size-14 place-content-center rounded-full border border-border bg-popover text-foreground shadow-md pressable hover:bg-raised focus-ring"
          >
            <PlayIcon className="size-5 translate-x-px" />
          </button>
        ) : null}
      </div>

      {custom ? (
        <div data-slot="video-controls" className="flex items-center gap-1.5 border-t border-border px-2 py-1.5">
          <VideoButton label={playing ? t.pause : t.play} onClick={toggle}>
            {playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
          </VideoButton>
          <span data-slot="video-time" className="shrink-0 px-1 font-mono text-caption text-muted-foreground tabular-nums" aria-hidden="true">
            <span className="text-foreground">{clock(time)}</span> / {clock(duration)}
          </span>
          <input
            type="range"
            data-slot="video-scrubber"
            aria-label={t.seek}
            aria-valuetext={t.position(t.duration(time * 1000), t.duration(duration * 1000))}
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(time, duration || 0)}
            onChange={(e) => seek(Number(e.currentTarget.value))}
            disabled={!duration}
            className={cn(
              "mx-1 h-6 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent focus-ring disabled:cursor-default",
              "[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-(image:--video-track)",
              "[&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-foreground",
              "[&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-(image:--video-track)",
              "[&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-foreground",
            )}
            style={
              {
                // unfilled track at foreground/15 so it stays visible on card in the dark theme
                "--video-track": `linear-gradient(to right, var(--foreground) ${progress}%, color-mix(in oklab, var(--foreground) 15%, transparent) ${progress}%)`,
              } as React.CSSProperties
            }
          />
          {hasCaptions ? (
            <VideoButton label={t.captions} pressed={captionsOn} onClick={() => setCaptionsOn((on) => !on)}>
              <CaptionsIcon className="size-4" />
            </VideoButton>
          ) : null}
          <VideoButton label={muted ? t.unmute : t.mute} onClick={toggleMute}>
            {muted ? <VolumeOffIcon className="size-4" /> : <VolumeIcon className="size-4" />}
          </VideoButton>
          <VideoButton label={fullscreen ? t.exitFullScreen : t.fullScreen} onClick={toggleFullscreen}>

            {fullscreen ? <MinimizeIcon className="size-4" /> : <MaximizeIcon className="size-4" />}
          </VideoButton>
        </div>
      ) : null}
    </div>
  );

  if (!caption) return player;
  return (
    <figure data-slot="video-figure" className="grid min-w-0 gap-2.5">
      {player}
      <FigureCaption>{caption}</FigureCaption>
    </figure>
  );
}

function VideoButton({ label, pressed, ...props }: React.ComponentProps<"button"> & { label: string; pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      data-slot="video-button"
      data-state={pressed === undefined ? undefined : pressed ? "on" : "off"}
      className={cn(
        "grid size-8 shrink-0 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        "data-[state=on]:bg-accent data-[state=on]:text-foreground",
      )}
      {...props}
    />
  );
}
