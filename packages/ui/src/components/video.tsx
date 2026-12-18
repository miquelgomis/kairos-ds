"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  CaptionsIcon,
  CheckIcon,
  MaximizeIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
  SkipBackIcon,
  SkipForwardIcon,
  VolumeIcon,
  VolumeOffIcon,
} from "../lib/icons.tsx";
import { useMediaPlaylist, type MediaPlaylistItem, type RepeatMode } from "../lib/media-playlist.ts";
import { isSrtUrl, plainCueText, srtToVtt } from "../lib/subtitles.ts";
import { describeDuration } from "../lib/time.ts";
import { resolveAspectRatio, type AspectRatioValue } from "./aspect-ratio.tsx";
import { FigureCaption } from "./figure.tsx";

export { srtToVtt } from "../lib/subtitles.ts";

export interface VideoTrack {
  /** A WebVTT file, or an .srt file (fetched and converted in the browser). */
  src?: string;
  /** The subtitles themselves, SRT or WebVTT text, instead of a file. */
  content?: string;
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
  /** The subtitles menu button, with the language shown (undefined when off). */
  subtitles: (current?: string) => string;
  /** The first option of the subtitles menu. */
  subtitlesOff: string;
  mute: string;
  unmute: string;
  fullScreen: string;
  exitFullScreen: string;
  previous: string;
  next: string;
  /** The repeat button names the current mode. */
  repeat: (mode: RepeatMode) => string;
  shuffle: string;
  playlist: string;
  /** Spoken position of a playlist row: "Video 2 of 3". */
  itemOf: (n: number, total: number) => string;
  /** Shown when there is no video to play (no src, an empty playlist). */
  empty: string;
}

/** One video of a playlist: the shared playlist item plus a poster and its own captions. */
export interface VideoPlaylistItem extends MediaPlaylistItem {
  poster?: string;
  tracks?: readonly VideoTrack[];
}

export const defaultVideoLabels: VideoLabels = {
  player: (title) => (title ? `Video: ${title}` : "Video player"),
  play: "Play",
  pause: "Pause",
  seek: "Seek",
  position: (current, total) => `${current} of ${total}`,
  duration: describeDuration,
  captions: "Captions",
  subtitles: (current) => (current ? `Subtitles: ${current}` : "Subtitles: off"),
  subtitlesOff: "Off",
  mute: "Mute",
  unmute: "Unmute",
  fullScreen: "Full screen",
  exitFullScreen: "Exit full screen",
  previous: "Previous video",
  next: "Next video",
  repeat: (mode) => (mode === "one" ? "Repeat: this video" : mode === "all" ? "Repeat: all videos" : "Repeat: off"),
  shuffle: "Shuffle",
  playlist: "Playlist",
  itemOf: (n, total) => `Video ${n} of ${total}`,
  empty: "Nothing to play yet",
};

export interface VideoProps extends Omit<React.ComponentProps<"video">, "controls" | "src" | "title"> {
  /** One source. Use `sources` to offer several formats. */
  src?: string;
  sources?: readonly { src: string; type?: string }[];
  /** Captions and subtitles: WebVTT or SRT files, or inline text. Captions are expected for any video with speech. */
  tracks?: readonly VideoTrack[];
  /** The subtitle language shown (a track's srclang), null for none. Controlled. Kept across playlist items. */
  subtitle?: string | null;
  /** Default: the srclang of the track marked default, else none. */
  defaultSubtitle?: string | null;
  onSubtitleChange?: (srclang: string | null) => void;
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
  /** Several videos played in turn. Each item brings its src, title, poster and captions; src, poster and tracks props are the fallback. */
  playlist?: readonly VideoPlaylistItem[];
  /** Previous and next buttons. Default: shown when the playlist has more than one video. */
  showSkip?: boolean;
  /** The repeat button (off → all → one). Default false. */
  showRepeat?: boolean;
  /** The shuffle button. Default false. */
  showShuffle?: boolean;
  /** The list of videos beside the player (under it in narrow containers). Default false. */
  showPlaylist?: boolean;
  /** Controlled current video of the playlist. */
  trackIndex?: number;
  defaultTrackIndex?: number;
  onTrackChange?: (index: number) => void;
  repeat?: RepeatMode;
  defaultRepeat?: RepeatMode;
  onRepeatChange?: (mode: RepeatMode) => void;
  shuffle?: boolean;
  defaultShuffle?: boolean;
  onShuffleChange?: (on: boolean) => void;
}

// An item without a file (src "") has nothing to play: it is left out, as tracks are.
const validItem = (t: unknown): t is VideoPlaylistItem =>
  !!t && typeof t === "object" && typeof (t as VideoPlaylistItem).src === "string" && (t as VideoPlaylistItem).src.trim() !== "";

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
  playlist,
  showSkip,
  showRepeat = false,
  showShuffle = false,
  showPlaylist = false,
  trackIndex,
  defaultTrackIndex,
  onTrackChange,
  repeat: repeatProp,
  defaultRepeat,
  onRepeatChange,
  shuffle: shuffleProp,
  defaultShuffle,
  onShuffleChange,
  subtitle: subtitleProp,
  defaultSubtitle,
  onSubtitleChange,
  ...props
}: VideoProps) {
  const t = { ...defaultVideoLabels, ...labelsProp };
  const items = React.useMemo(() => (Array.isArray(playlist) ? playlist.filter(validItem) : null), [playlist]);
  const queue = useMediaPlaylist({
    length: items?.length ?? 0,
    index: trackIndex,
    defaultIndex: defaultTrackIndex,
    onIndexChange: onTrackChange,
    repeat: repeatProp,
    defaultRepeat,
    onRepeatChange,
    shuffle: shuffleProp,
    defaultShuffle,
    onShuffleChange,
  });
  const item = items ? items[queue.index] : undefined;
  if (items) {
    src = item?.src;
    poster = item?.poster ?? item?.cover ?? poster;
    tracks = item?.tracks ?? tracks;
    title = item?.title || title;
    sources = undefined;
  }
  const many = (items?.length ?? 0) > 1;
  const skipShown = Boolean(items) && (showSkip ?? many);
  const repeatShown = Boolean(items) && showRepeat;
  const shuffleShown = Boolean(items) && showShuffle;
  const resume = React.useRef(false);
  // With a visible playlist, frameClassName sizes the player and its list together.
  const listShown = Boolean(items && showPlaylist && items.length);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [time, setTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [muted, setMuted] = React.useState(autoPlay || Boolean(mutedProp));
  // muted is controlled like on a <video>: a new value from the parent mutes or unmutes after mount too.
  const [prevMutedProp, setPrevMutedProp] = React.useState(mutedProp);
  if (mutedProp !== prevMutedProp) {
    setPrevMutedProp(mutedProp);
    if (mutedProp !== undefined) setMuted(mutedProp);
  }
  // Nothing to play: no src, no sources, or a playlist with no playable item.
  const empty = !src && !sources?.some((s) => Boolean(s.src));
  const [fullscreen, setFullscreen] = React.useState(false);
  const custom = controls === "custom";

  // Text tracks: files and inline text resolved to URLs; the chosen language kept by srclang.
  const allTracks = React.useMemo(() => (Array.isArray(tracks) ? tracks.filter(validTrack) : []), [tracks]);
  const trackUrls = useTrackUrls(allTracks);
  const textTracks = allTracks.filter(isTextTrack);
  const [subtitleInner, setSubtitleInner] = React.useState<string | null>(() =>
    defaultSubtitle !== undefined ? defaultSubtitle : (allTracks.find((x) => x.default && isTextTrack(x))?.srclang ?? null),
  );
  const chosen = subtitleProp !== undefined ? subtitleProp : subtitleInner;
  const lastChoice = React.useRef<string | null>(chosen);
  const setSubtitle = (srclang: string | null) => {
    if (srclang) lastChoice.current = srclang;
    if (subtitleProp === undefined) setSubtitleInner(srclang);
    onSubtitleChange?.(srclang);
  };
  const activeText = textTracks.find((x) => x.srclang === chosen) ?? null;
  const hasCaptions = textTracks.length > 0;
  const toggleSubtitles = () => {
    if (activeText) setSubtitle(null);
    else setSubtitle(textTracks.find((x) => x.srclang === lastChoice.current)?.srclang ?? textTracks[0]?.srclang ?? null);
  };
  const [cue, setCue] = React.useState("");
  const urlsKey = trackUrls.join("|");
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let picked: TextTrack | null = null;
    video.querySelectorAll<HTMLTrackElement>("track[data-text]").forEach((el) => {
      const tt = el.track;
      if (!tt) return;
      const on = !picked && el.dataset.srclang === activeText?.srclang;
      // Custom controls draw the cue themselves: the track is loaded but hidden.
      tt.mode = on ? (custom ? "hidden" : "showing") : "disabled";
      if (on) picked = tt;
    });
    const track = picked as TextTrack | null;
    if (!custom || !track) {
      setCue("");
      return;
    }
    const update = () => {
      const cues = track.activeCues;
      const lines: string[] = [];
      for (let i = 0; cues && i < cues.length; i++) lines.push(plainCueText((cues[i] as TextTrackCue & { text?: string }).text ?? ""));
      setCue(lines.join("\n").trim());
    };
    update();
    track.addEventListener("cuechange", update);
    return () => track.removeEventListener("cuechange", update);
  }, [activeText?.srclang, custom, urlsKey, src]);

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

  // A new video of the playlist: reset the clock and keep playing when asked.
  const shown = React.useRef({ src, index: queue.index });
  React.useEffect(() => {
    const before = shown.current;
    if (before.src === src && before.index === queue.index) return;
    shown.current = { src, index: queue.index };
    const video = videoRef.current;
    // The same file under another item does not reload: rewind it by hand.
    if (video && before.src === src) video.currentTime = 0;
    setTime(0);
    if (before.src !== src) setDuration(0);
    if (video && resume.current) Promise.resolve().then(() => video.play()).catch(() => {});
  }, [src, queue.index]);

  const toggle = () => {
    const video = videoRef.current;
    if (!video || empty) return;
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
  const goNext = () => {
    resume.current = playing;
    queue.next();
  };
  const goPrevious = () => {
    const video = videoRef.current;
    if (queue.previous(video?.currentTime ?? time) === "restart") seek(0);
    else resume.current = playing;
  };
  const choose = (i: number) => {
    resume.current = true;
    if (i === queue.index) {
      seek(0);
      toggle();
    } else queue.select(i);
  };
  const toggleFullscreen = () => {
    const root = rootRef.current;
    if (!root) return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else root.requestFullscreen?.().catch(() => {});
  };

  const progress = duration > 0 ? (time / duration) * 100 : 0;

  const player = (
    <div
      ref={rootRef}
      role={custom ? "group" : undefined}
      aria-label={custom ? t.player(title || undefined) : undefined}
      data-slot="video"
      data-state={empty ? "empty" : playing ? "playing" : "paused"}
      data-controls={controls}
      onKeyDown={
        custom
          ? (event) => {
              if (event.defaultPrevented || empty) return;
              const target = event.target as HTMLElement;
              const onSlider = target.getAttribute("type") === "range";
              const onButton = target.tagName === "BUTTON";
              const key = event.key.toLowerCase();
              if (key === "k" || (key === " " && !onButton && !onSlider)) toggle();
              else if (key === "m") toggleMute();
              else if (key === "f") toggleFullscreen();
              else if (key === "c" && hasCaptions) toggleSubtitles();
              else if (!onSlider && key === "arrowright") seek(time + 5);
              else if (!onSlider && key === "arrowleft") seek(time - 5);
              else return;
              event.preventDefault();
            }
          : undefined
      }
      className={cn(
        "group/video @container/video relative isolate flex min-w-0 flex-col overflow-hidden border border-border bg-card",
        roundedClass[rounded],
        fullscreen && "rounded-none border-0",
        !listShown && frameClassName,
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
            resume.current = true;
            onPlay?.(e);
          }}
          onPause={(e) => {
            setPlaying(false);
            resume.current = false;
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
            if (!items) return;
            const video = e.currentTarget;
            const result = queue.ended();
            if (result.action === "replay") {
              video.currentTime = 0;
              Promise.resolve().then(() => video.play()).catch(() => {});
            } else resume.current = result.action === "advance";
          }}
          className={cn("absolute inset-0 size-full object-contain", custom && "cursor-pointer", className)}
          {...props}
        >
          {sources?.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
          {allTracks.map((x, i) =>
            trackUrls[i] ? (
              <track
                key={`${i}-${x.srclang}-${trackUrls[i]}`}
                src={trackUrls[i]}
                srcLang={x.srclang}
                label={x.label}
                kind={x.kind ?? "captions"}
                data-srclang={x.srclang}
                data-text={isTextTrack(x) ? "" : undefined}
                default={!custom && isTextTrack(x) && x.srclang === activeText?.srclang ? true : undefined}
              />
            ) : null,
          )}
        </video>
        {custom && cue ? (
          <div data-slot="video-cue" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[5%] flex justify-center px-[5%]">
            <span className="rounded-md bg-ink/80 px-[0.5em] py-[0.15em] text-center text-[clamp(0.8125rem,2.6cqw,2.25rem)] leading-snug font-medium whitespace-pre-line text-ink-foreground [box-decoration-break:clone]">
              {cue}
            </span>
          </div>
        ) : null}
        {custom && empty ? (
          <p data-slot="video-empty" className="absolute inset-0 m-auto grid place-content-center px-4 text-center text-body-sm text-ink-foreground/80">
            {t.empty}
          </p>
        ) : null}
        {custom && !started && !empty ? (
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
        <div
          data-slot="video-controls"
          className={cn(
            "flex items-center gap-1.5 border-t border-border px-2 py-1.5",
            // With playlist buttons, narrow players put the clock and scrubber on a row of their own.
            (skipShown || repeatShown || shuffleShown) &&
              "flex-wrap @max-md/video:[&>[data-slot=video-scrubber]]:order-first @max-md/video:[&>[data-slot=video-time]]:order-first @max-md/video:[&>[data-slot=video-controls-break]]:order-first",
          )}
        >
          {skipShown ? (
            <VideoButton label={t.previous} onClick={goPrevious} disabled={empty}>
              <SkipBackIcon className="size-4" />
            </VideoButton>
          ) : null}
          <VideoButton label={playing ? t.pause : t.play} onClick={toggle} disabled={empty}>
            {playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
          </VideoButton>
          {skipShown ? (
            <VideoButton label={t.next} onClick={goNext} disabled={empty || !queue.hasNext}>
              <SkipForwardIcon className="size-4" />
            </VideoButton>
          ) : null}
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
          {skipShown || repeatShown || shuffleShown ? <span data-slot="video-controls-break" aria-hidden="true" className="hidden basis-full @max-md/video:block" /> : null}
          {shuffleShown ? (
            <VideoButton label={t.shuffle} pressed={queue.shuffle} onClick={() => queue.setShuffle(!queue.shuffle)} disabled={!many}>
              <ShuffleIcon className="size-4" />
            </VideoButton>
          ) : null}
          {repeatShown ? (
            <VideoButton label={t.repeat(queue.repeat)} pressed={queue.repeat !== "off"} data-mode={queue.repeat} onClick={queue.cycleRepeat}>
              {queue.repeat === "one" ? <RepeatOneIcon className="size-4" /> : <RepeatIcon className="size-4" />}
            </VideoButton>
          ) : null}
          {textTracks.length > 1 ? (
            <SubtitleMenu
              label={t.subtitles(activeText?.label)}
              menuLabel={t.captions}
              offLabel={t.subtitlesOff}
              options={textTracks.map((x) => ({ value: x.srclang, label: x.label }))}
              value={activeText?.srclang ?? null}
              onChange={setSubtitle}
            />
          ) : hasCaptions ? (
            <VideoButton label={t.captions} pressed={Boolean(activeText)} onClick={toggleSubtitles}>
              <CaptionsIcon className="size-4" />
            </VideoButton>
          ) : null}
          <VideoButton label={muted ? t.unmute : t.mute} onClick={toggleMute} disabled={empty}>
            {muted ? <VolumeOffIcon className="size-4" /> : <VolumeIcon className="size-4" />}
          </VideoButton>
          <VideoButton label={fullscreen ? t.exitFullScreen : t.fullScreen} onClick={toggleFullscreen} disabled={empty}>

            {fullscreen ? <MinimizeIcon className="size-4" /> : <MaximizeIcon className="size-4" />}
          </VideoButton>
        </div>
      ) : null}
    </div>
  );

  const list =
    items && listShown ? (
      <div data-slot="video-playlist" className="min-w-0 @2xl/video-layout:relative">
        <div className="grid content-start gap-1 @2xl/video-layout:absolute @2xl/video-layout:inset-0 @2xl/video-layout:overflow-y-auto">
          <p className="flex items-center gap-1.5 px-1 text-label text-muted-foreground">{t.playlist}</p>
          <ol className="grid gap-1">
            {items.map((entry, i) => {
              const current = i === queue.index;
              const thumb = entry.poster ?? entry.cover;
              return (
                <li key={`${entry.src}-${i}`}>
                  <button
                    type="button"
                    data-slot="video-playlist-item"
                    aria-current={current ? "true" : undefined}
                    aria-label={[entry.title, t.itemOf(i + 1, items.length)].filter(Boolean).join(", ")}
                    onClick={() => choose(i)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-1.5 text-start pressable hover:bg-accent focus-ring",
                      current && "bg-highlight text-highlight-foreground hover:bg-highlight/90",
                    )}
                  >
                    <span aria-hidden="true" className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-ink">
                      {thumb ? <img src={thumb} alt="" className="absolute inset-0 size-full object-cover" /> : null}
                      {Number.isFinite(entry.duration) && (entry.duration ?? 0) > 0 ? (
                        <span className="absolute end-1 bottom-1 rounded-xs bg-ink/80 px-1 font-mono text-caption text-ink-foreground tabular-nums">
                          {clock(entry.duration as number)}
                        </span>
                      ) : null}
                    </span>
                    <span className="line-clamp-2 min-w-0 flex-1 text-label">{entry.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    ) : null;

  const body = list ? (
    <div data-slot="video-layout" className={cn("@container/video-layout min-w-0", frameClassName)}>
      <div className="grid min-w-0 gap-3 @2xl/video-layout:grid-cols-[minmax(0,1fr)_17rem]">
        {player}
        {list}
      </div>
    </div>
  ) : (
    player
  );

  if (!caption) return body;
  return (
    <figure data-slot="video-figure" className="grid min-w-0 gap-2.5">
      {body}
      <FigureCaption>{caption}</FigureCaption>
    </figure>
  );
}

const isTextTrack = (x: VideoTrack) => x.kind === undefined || x.kind === "captions" || x.kind === "subtitles";
const validTrack = (x: unknown): x is VideoTrack =>
  !!x &&
  typeof x === "object" &&
  typeof (x as VideoTrack).srclang === "string" &&
  ((typeof (x as VideoTrack).src === "string" && (x as VideoTrack).src !== "") || (typeof (x as VideoTrack).content === "string" && (x as VideoTrack).content !== ""));

/**
 * A URL per track for the <track> elements. WebVTT files are used as they are (also on the
 * server); inline text and .srt files become WebVTT Blob URLs in the browser, revoked when
 * the tracks change or the player unmounts. A failed .srt fetch leaves that track out.
 */
/** Track URLs usable as they are: WebVTT files. Inline text and .srt files wait for the browser. */
const directUrls = (entries: readonly (readonly [string, string])[]) => entries.map(([src, content]) => (!content && src && !isSrtUrl(src) ? src : undefined));

function useTrackUrls(list: readonly VideoTrack[]): (string | undefined)[] {
  const signature = JSON.stringify(list.map((x) => [x.src ?? "", x.content ?? ""]));
  const [state, setState] = React.useState(() => ({ signature, urls: directUrls(JSON.parse(signature) as [string, string][]) }));
  React.useEffect(() => {
    const entries = JSON.parse(signature) as [string, string][];
    const urls = directUrls(entries);
    const made: string[] = [];
    const controller = new AbortController();
    const canBlob = typeof URL !== "undefined" && typeof URL.createObjectURL === "function" && typeof Blob !== "undefined";
    const toBlob = (text: string) => {
      const url = URL.createObjectURL(new Blob([srtToVtt(text)], { type: "text/vtt" }));
      made.push(url);
      return url;
    };
    if (canBlob) entries.forEach(([, content], i) => content && (urls[i] = toBlob(content)));
    setState({ signature, urls: [...urls] });
    if (canBlob && typeof fetch === "function") {
      entries.forEach(([src, content], i) => {
        if (content || !src || !isSrtUrl(src)) return;
        fetch(src, { signal: controller.signal })
          .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.text();
          })
          .then((text) => {
            if (controller.signal.aborted) return;
            urls[i] = toBlob(text);
            setState({ signature, urls: [...urls] });
          })
          .catch(() => {});
      });
    }
    return () => {
      controller.abort();
      for (const url of made) URL.revokeObjectURL(url);
    };
  }, [signature]);
  return state.signature === signature ? state.urls : directUrls(JSON.parse(signature) as [string, string][]);
}

interface SubtitleMenuProps {
  label: string;
  menuLabel: string;
  offLabel: string;
  options: readonly { value: string; label: string }[];
  value: string | null;
  onChange: (value: string | null) => void;
}

/**
 * The subtitles menu: Off plus one radio item per language. It opens above the control bar,
 * inside the player, so it also works in full screen. Arrow keys move, Escape closes.
 */
function SubtitleMenu({ label, menuLabel, offLabel, options, value, onChange }: SubtitleMenuProps) {
  const [open, setOpen] = React.useState(false);
  const root = React.useRef<HTMLDivElement | null>(null);
  const button = React.useRef<HTMLButtonElement | null>(null);
  const menuId = React.useId();
  const items: { value: string | null; label: string }[] = [{ value: null, label: offLabel }, ...options];

  React.useEffect(() => {
    if (!open) return;
    const el = root.current?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]') ?? root.current?.querySelector<HTMLElement>('[role="menuitemradio"]');
    el?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const close = (focus = true) => {
    setOpen(false);
    if (focus) button.current?.focus();
  };

  const onMenuKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const all = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);
    const at = all.indexOf(document.activeElement as HTMLElement);
    let to: number | null = null;
    if (event.key === "ArrowDown") to = (at + 1) % all.length;
    else if (event.key === "ArrowUp") to = (at - 1 + all.length) % all.length;
    else if (event.key === "Home") to = 0;
    else if (event.key === "End") to = all.length - 1;
    else if (event.key === "Escape") close();
    else if (event.key === "Tab") {
      setOpen(false);
      return;
    } else if (event.key !== "Enter" && event.key !== " ") return;
    if (to !== null) all[to]?.focus();
    // Handled here, so the player does not also seek or toggle playback.
    if (event.key !== "Enter" && event.key !== " ") event.preventDefault();
    else event.stopPropagation();
  };

  return (
    <div ref={root} data-slot="video-subtitles" className="relative shrink-0">
      <VideoButton
        ref={button}
        label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        data-state={value ? "on" : "off"}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <CaptionsIcon className="size-4" />
      </VideoButton>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={menuLabel}
          data-slot="video-subtitles-menu"
          onKeyDown={onMenuKey}
          className="absolute end-0 bottom-full z-10 mb-2 grid max-h-60 min-w-40 overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {items.map((item) => {
            const checked = item.value === value;
            return (
              <button
                key={item.value ?? "off"}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                tabIndex={-1}
                data-slot="video-subtitles-option"
                onClick={() => {
                  onChange(item.value);
                  close();
                }}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-start text-body-sm hover:bg-accent focus-ring focus-visible:bg-accent"
              >
                <CheckIcon className={cn("size-4 shrink-0", !checked && "invisible")} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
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
