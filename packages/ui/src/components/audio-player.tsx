"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { logicalKey } from "../lib/direction.ts";
import {
  ListMusicIcon,
  MusicIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
  SkipBackIcon,
  SkipForwardIcon,
  TriangleAlertIcon,
  VolumeIcon,
  VolumeOffIcon,
} from "../lib/icons.tsx";
import { setMediaSession, useMediaPlaylist, type MediaPlaylistItem, type RepeatMode } from "../lib/media-playlist.ts";
import { describeDuration } from "../lib/time.ts";

export type AudioTrack = MediaPlaylistItem;

export interface AudioPlayerLabels {
  /** Name of the player group; title is the current track's title. */
  player: (title?: string) => string;
  play: string;
  pause: string;
  seek: string;
  /** Spoken scrubber value; durations come from `duration`. */
  position: (current: string, total: string) => string;
  /** A duration in words, for assistive tech. Default describeDuration (English). */
  duration: (ms: number) => string;
  previous: string;
  next: string;
  /** The repeat button names the current mode. */
  repeat: (mode: RepeatMode) => string;
  shuffle: string;
  mute: string;
  unmute: string;
  volume: string;
  /** Playback speed button, e.g. "Playback speed 1.5×". */
  speed: (rate: number) => string;
  playlist: string;
  /** Spoken position of a playlist row: "Track 2 of 3". */
  trackOf: (n: number, total: number) => string;
  /** Shown instead of a duration for streams with no end. */
  live: string;
  empty: string;
  error: string;
}

export const defaultAudioPlayerLabels: AudioPlayerLabels = {
  player: (title) => (title ? `Audio: ${title}` : "Audio player"),
  play: "Play",
  pause: "Pause",
  seek: "Seek",
  position: (current, total) => `${current} of ${total}`,
  duration: describeDuration,
  previous: "Previous track",
  next: "Next track",
  repeat: (mode) => (mode === "one" ? "Repeat: this track" : mode === "all" ? "Repeat: all tracks" : "Repeat: off"),
  shuffle: "Shuffle",
  mute: "Mute",
  unmute: "Unmute",
  volume: "Volume",
  speed: (rate) => `Playback speed ${rate}×`,
  playlist: "Playlist",
  trackOf: (n, total) => `Track ${n} of ${total}`,
  live: "Live",
  empty: "Nothing to play yet",
  error: "This track could not be played.",
};

export interface AudioPlayerProps extends Omit<React.ComponentProps<"div">, "title" | "onPlay" | "onPause" | "onEnded" | "onError" | "children"> {
  /** A playlist. Previous and next move through it; the end of a track moves on. */
  playlist?: readonly AudioTrack[];
  /** One file, when there is no playlist. */
  src?: string;
  title?: string;
  artist?: string;
  album?: string;
  cover?: string;
  /** "full": big cover, title, controls. "compact": small cover beside one row. "minimal": play, scrubber and time. Default "full". */
  layout?: "full" | "compact" | "minimal";
  /** Previous and next buttons. Default: shown when the playlist has more than one track. */
  showSkip?: boolean;
  /** The repeat button (off → all → one). Default true in full, false otherwise. */
  showRepeat?: boolean;
  /** The shuffle button. Default false. */
  showShuffle?: boolean;
  /** The list of tracks under the player. Default false. */
  showPlaylist?: boolean;
  /** Mute and volume. Default true except in minimal. */
  showVolume?: boolean;
  /** Speeds the speed button cycles through, e.g. [1, 1.25, 1.5, 2]. No button when unset. */
  playbackRates?: readonly number[];
  /** Controlled current track. */
  trackIndex?: number;
  defaultTrackIndex?: number;
  onTrackChange?: (index: number) => void;
  repeat?: RepeatMode;
  defaultRepeat?: RepeatMode;
  onRepeatChange?: (mode: RepeatMode) => void;
  shuffle?: boolean;
  defaultShuffle?: boolean;
  onShuffleChange?: (on: boolean) => void;
  onPlay?: (track: AudioTrack, index: number) => void;
  onPause?: (track: AudioTrack, index: number) => void;
  /** A track reached its end (before any repeat or advance). */
  onEnded?: (track: AudioTrack, index: number) => void;
  onError?: (track: AudioTrack, index: number) => void;
  /** The <audio> element. */
  audioRef?: React.Ref<HTMLAudioElement>;
  /** Default "metadata". */
  preload?: "none" | "metadata" | "auto";
  crossOrigin?: "anonymous" | "use-credentials";
  /** Every string, for translation. Defaults in defaultAudioPlayerLabels. */
  labels?: Partial<AudioPlayerLabels>;
}

/** "1:05" or "1:02:05": the media clock. */
export function mediaClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds % 60);
  const m = Math.floor(seconds / 60) % 60;
  const h = Math.floor(seconds / 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

const validTrack = (t: unknown): t is AudioTrack => !!t && typeof t === "object" && typeof (t as AudioTrack).src === "string";

/**
 * An audio player on a native <audio> element: one track or a playlist, with
 * cover art or without, previous/next, repeat, shuffle, volume and speed.
 * Playback controls stay left to right in RTL pages, as media controls do.
 */
export function AudioPlayer({
  playlist,
  src,
  title,
  artist,
  album,
  cover,
  layout = "full",
  showSkip,
  showRepeat,
  showShuffle = false,
  showPlaylist = false,
  showVolume,
  playbackRates,
  trackIndex,
  defaultTrackIndex,
  onTrackChange,
  repeat: repeatProp,
  defaultRepeat,
  onRepeatChange,
  shuffle: shuffleProp,
  defaultShuffle,
  onShuffleChange,
  onPlay,
  onPause,
  onEnded,
  onError,
  audioRef: audioRefProp,
  preload = "metadata",
  crossOrigin,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: AudioPlayerProps) {
  const t = { ...defaultAudioPlayerLabels, ...labelsProp };
  const tracks = React.useMemo<AudioTrack[]>(() => {
    if (Array.isArray(playlist)) return playlist.filter(validTrack);
    return typeof src === "string" && src ? [{ src, title: title ?? "", artist, album, cover }] : [];
  }, [playlist, src, title, artist, album, cover]);

  const queue = useMediaPlaylist({
    length: tracks.length,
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
  const track = tracks[queue.index];
  const empty = !track;

  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const [time, setTime] = React.useState(0);
  const [mediaDuration, setMediaDuration] = React.useState<number | null>(null);
  const [muted, setMuted] = React.useState(false);
  const [volume, setVolume] = React.useState(1);
  const [rate, setRate] = React.useState(1);
  const [failed, setFailed] = React.useState(false);
  // Set when a change of track should keep playing (playing, next, auto-advance, a playlist row).
  const resume = React.useRef(false);
  // Set when the change came from next or auto-advance: a broken file is then skipped.
  const skipBroken = React.useRef(false);
  const skips = React.useRef(0);

  const setAudioRef = React.useCallback(
    (node: HTMLAudioElement | null) => {
      audioRef.current = node;
      if (typeof audioRefProp === "function") audioRefProp(node);
      else if (audioRefProp) audioRefProp.current = node;
    },
    [audioRefProp],
  );

  const duration = mediaDuration ?? (track && Number.isFinite(track.duration) && (track.duration ?? 0) > 0 ? (track.duration as number) : 0);
  const live = mediaDuration === Infinity;
  const knownDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;

  const play = React.useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    Promise.resolve()
      .then(() => audio.play())
      .catch(() => {});
  }, []);

  // A new track: reset the clock and keep playing when asked.
  const src0 = track?.src;
  React.useEffect(() => {
    setTime(0);
    setMediaDuration(null);
    setFailed(false);
    const audio = audioRef.current;
    if (!audio || !src0) return;
    // The same file under another item does not reload: rewind it by hand.
    if (audio.currentTime > 0) audio.currentTime = 0;
    if (resume.current) play();
  }, [src0, queue.index, play]);

  // defaultPlaybackRate survives the load of the next track.
  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.defaultPlaybackRate = rate;
    audio.playbackRate = rate;
  }, [rate, src0]);

  // Metadata can arrive before hydration attaches onLoadedMetadata: read it once on mount.
  React.useEffect(() => {
    const audio = audioRef.current;
    if (audio && audio.readyState >= 1 && !Number.isNaN(audio.duration)) setMediaDuration(audio.duration);
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio || empty) return;
    if (audio.paused) play();
    else audio.pause();
  };
  const seek = (to: number) => {
    const audio = audioRef.current;
    if (!audio || !knownDuration) return;
    audio.currentTime = Math.min(Math.max(to, 0), knownDuration);
    setTime(audio.currentTime);
  };
  const goNext = () => {
    resume.current = playing;
    skipBroken.current = true;
    skips.current = 0;
    queue.next();
  };
  const goPrevious = () => {
    const audio = audioRef.current;
    const result = queue.previous(audio?.currentTime ?? time);
    if (result === "restart") {
      if (audio) audio.currentTime = 0;
      setTime(0);
      return;
    }
    resume.current = playing;
    skipBroken.current = false;
  };
  const choose = (i: number) => {
    resume.current = true;
    skipBroken.current = false;
    if (i === queue.index) {
      const audio = audioRef.current;
      if (audio) audio.currentTime = 0;
      play();
    } else queue.select(i);
  };
  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setMuted(audio.muted);
  };
  const changeVolume = (to: number) => {
    const audio = audioRef.current;
    const v = Math.min(Math.max(Number.isFinite(to) ? to : 1, 0), 1);
    setVolume(v);
    if (!audio) return;
    audio.volume = v;
    if (v > 0 && audio.muted) {
      audio.muted = false;
      setMuted(false);
    }
  };
  const rates = (playbackRates ?? []).filter((r) => Number.isFinite(r) && r > 0);
  const cycleRate = () => {
    if (!rates.length) return;
    const i = rates.indexOf(rate);
    setRate(rates[(i + 1) % rates.length] ?? 1);
  };

  // Lock screen, headphones and media keys follow the player while it plays.
  const handlers = React.useRef({ toggle, goNext, goPrevious });
  React.useLayoutEffect(() => {
    handlers.current = { toggle, goNext, goPrevious };
  });
  React.useEffect(() => {
    if (!playing || !track) return;
    return setMediaSession(track, {
      play: () => handlers.current.toggle(),
      pause: () => handlers.current.toggle(),
      previoustrack: tracks.length > 1 ? () => handlers.current.goPrevious() : null,
      nexttrack: tracks.length > 1 ? () => handlers.current.goNext() : null,
    });
  }, [playing, track, tracks.length]);

  const skipShown = showSkip ?? (layout !== "minimal" && tracks.length > 1);
  const repeatShown = showRepeat ?? layout === "full";
  const volumeShown = showVolume ?? layout !== "minimal";
  const progress = knownDuration ? (Math.min(time, knownDuration) / knownDuration) * 100 : 0;
  // Covers are all or nothing for a playlist, so the layout does not jump between tracks.
  const covered = layout !== "minimal" && !empty && tracks.some((x) => x.cover);

  const onKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || empty) return;
    const target = event.target as HTMLElement;
    const onSlider = target.getAttribute("type") === "range";
    const onButton = target.tagName === "BUTTON";
    const key = logicalKey(event).toLowerCase();
    if (key === "k" || (key === " " && !onButton && !onSlider)) toggle();
    else if (key === "m") toggleMute();
    else if (!onSlider && key === "arrowright") seek((audioRef.current?.currentTime ?? time) + 5);
    else if (!onSlider && key === "arrowleft") seek((audioRef.current?.currentTime ?? time) - 5);
    else if (!onSlider && key === "arrowup") changeVolume((muted ? 0 : volume) + 0.1);
    else if (!onSlider && key === "arrowdown") changeVolume(volume - 0.1);
    else return;
    event.preventDefault();
  };

  const repeatIcon = queue.repeat === "one" ? <RepeatOneIcon /> : <RepeatIcon />;
  const timeText = (
    <>
      <span data-slot="audio-player-current" className="text-foreground">
        {mediaClock(time)}
      </span>
      <span data-slot="audio-player-duration">{live ? t.live : mediaClock(knownDuration)}</span>
    </>
  );

  const scrubber = (
    <input
      type="range"
      data-slot="audio-player-scrubber"
      aria-label={t.seek}
      aria-valuetext={live ? t.live : t.position(t.duration(time * 1000), t.duration(knownDuration * 1000))}
      min={0}
      max={knownDuration || 0}
      step={0.1}
      value={Math.min(time, knownDuration || 0)}
      onChange={(e) => seek(Number(e.currentTarget.value))}
      disabled={!knownDuration || empty || failed}
      className={cn(rangeClass, "min-w-0 flex-1")}
      style={{ "--audio-track": trackFill(progress) } as React.CSSProperties}
    />
  );

  const playButton = (
    <button
      type="button"
      data-slot="audio-player-play"
      aria-label={playing ? t.pause : t.play}
      onClick={toggle}
      disabled={empty}
      className={cn(
        "grid shrink-0 place-content-center rounded-full bg-primary text-primary-foreground pressable hover:bg-primary/90 focus-ring disabled:pointer-events-none disabled:opacity-50",
        layout === "full" ? "size-14 [&_svg]:size-5" : layout === "compact" ? "size-10 [&_svg]:size-4" : "size-9 [&_svg]:size-4",
      )}
    >
      {playing ? <PauseIcon /> : <PlayIcon className="translate-x-px" />}
    </button>
  );

  const shuffleButton = showShuffle ? (
    <AudioButton label={t.shuffle} pressed={queue.shuffle} onClick={() => queue.setShuffle(!queue.shuffle)} disabled={tracks.length < 2}>
      <ShuffleIcon />
    </AudioButton>
  ) : null;
  const repeatButton = repeatShown ? (
    <AudioButton label={t.repeat(queue.repeat)} pressed={queue.repeat !== "off"} onClick={queue.cycleRepeat} disabled={empty} data-mode={queue.repeat}>
      {repeatIcon}
    </AudioButton>
  ) : null;
  // Full: shuffle and repeat flank the transport. Compact and minimal: they sit with volume, so the main row stays short.
  const flanked = layout === "full";
  const transport = (
    <div data-slot="audio-player-transport" dir="ltr" className={cn("flex shrink-0 items-center", flanked ? "justify-center gap-2" : "gap-1")}>
      {flanked ? shuffleButton : null}
      {skipShown ? (
        <AudioButton label={t.previous} onClick={goPrevious} disabled={empty}>
          <SkipBackIcon />
        </AudioButton>
      ) : null}
      {playButton}
      {skipShown ? (
        <AudioButton label={t.next} onClick={goNext} disabled={!queue.hasNext}>
          <SkipForwardIcon />
        </AudioButton>
      ) : null}
      {flanked ? repeatButton : null}
    </div>
  );

  const speedButton = rates.length ? (
          <button
            type="button"
            data-slot="audio-player-speed"
            aria-label={t.speed(rate)}
            onClick={cycleRate}
            disabled={empty}
            className="h-8 shrink-0 rounded-full px-2 font-mono text-caption text-muted-foreground tabular-nums pressable hover:bg-accent hover:text-foreground focus-ring disabled:pointer-events-none disabled:opacity-50"
          >
            {rate}×
          </button>
  ) : null;
  const volumeControl = volumeShown ? (
          <div data-slot="audio-player-volume-group" dir="ltr" className="flex items-center">
            <AudioButton label={muted ? t.unmute : t.mute} onClick={toggleMute} disabled={empty}>
              {muted || volume === 0 ? <VolumeOffIcon /> : <VolumeIcon />}
            </AudioButton>
            {layout === "full" ? (
              <input
                type="range"
                data-slot="audio-player-volume"
                aria-label={t.volume}
                aria-valuetext={`${Math.round((muted ? 0 : volume) * 100)}%`}
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => changeVolume(Number(e.currentTarget.value))}
                disabled={empty}
                className={cn(rangeClass, "hidden w-20 shrink-0 @sm/audio:block")}
                style={{ "--audio-track": trackFill((muted ? 0 : volume) * 100) } as React.CSSProperties}
              />
            ) : null}
          </div>
  ) : null;
  const extras =
    speedButton || volumeControl || (!flanked && (shuffleButton || repeatButton)) ? (
      <div data-slot="audio-player-extras" dir="ltr" className="flex shrink-0 items-center gap-1">
        {speedButton}
        {flanked ? null : shuffleButton}
        {flanked ? null : repeatButton}
        {volumeControl}
      </div>
    ) : null;

  const artwork = (size: "lg" | "sm") => (
    <div
      data-slot="audio-player-cover"
      className={cn(
        "relative grid shrink-0 place-content-center overflow-hidden border border-border bg-muted text-muted-foreground",
        size === "lg" ? "mx-auto aspect-square w-full max-w-60 rounded-xl @sm/audio:mx-0 @sm/audio:size-28 @md/audio:size-32 [&_svg]:size-10" : "size-12 rounded-lg [&_svg]:size-5",
      )}
    >
      {track?.cover ? <img src={track.cover} alt="" className="absolute inset-0 size-full object-cover" /> : <MusicIcon />}
    </div>
  );

  const heading = track ? (
    <div data-slot="audio-player-meta" className="min-w-0">
      {track.title ? (
        <p data-slot="audio-player-title" className={cn("truncate font-display", layout === "full" ? "text-heading-3" : "text-label")}>
          {track.title}
        </p>
      ) : null}
      {track.artist || track.album ? (
        <p data-slot="audio-player-artist" className="truncate text-body-sm text-muted-foreground">
          {[track.artist, layout === "full" ? track.album : undefined].filter(Boolean).join(" · ")}
        </p>
      ) : null}
    </div>
  ) : (
    <p data-slot="audio-player-empty" className="text-body-sm text-muted-foreground">
      {t.empty}
    </p>
  );

  const errorNote = failed ? (
    <p data-slot="audio-player-error" className="flex items-center gap-1.5 text-body-sm text-destructive">
      <TriangleAlertIcon className="size-4 shrink-0" />
      {t.error}
    </p>
  ) : null;

  const timeline = (
    <div data-slot="audio-player-timeline" dir="ltr" className={cn("flex min-w-0 items-center gap-2", layout === "full" && "flex-wrap")}>
      {layout === "full" ? (
        <>
          {scrubber}
          <span data-slot="audio-player-time" aria-hidden="true" className="flex basis-full justify-between font-mono text-caption text-muted-foreground tabular-nums">
            {timeText}
          </span>
        </>
      ) : (
        <>
          <span aria-hidden="true" className="w-10 shrink-0 text-end font-mono text-caption text-foreground tabular-nums">
            {mediaClock(time)}
          </span>
          {scrubber}
          <span aria-hidden="true" className="w-10 shrink-0 font-mono text-caption text-muted-foreground tabular-nums">
            {live ? t.live : mediaClock(knownDuration)}
          </span>
        </>
      )}
    </div>
  );

  const list =
    showPlaylist && tracks.length ? (
      <div data-slot="audio-player-playlist" className="border-t border-border pt-3">
        <p className="mb-1.5 flex items-center gap-1.5 px-2 text-label text-muted-foreground">
          <ListMusicIcon className="size-4" />
          {t.playlist}
        </p>
        <ol className="grid gap-0.5">
          {tracks.map((item, i) => {
            const current = i === queue.index;
            return (
              <li key={`${item.src}-${i}`}>
                <button
                  type="button"
                  data-slot="audio-player-track"
                  aria-current={current ? "true" : undefined}
                  aria-label={[item.title, item.artist, t.trackOf(i + 1, tracks.length)].filter(Boolean).join(", ")}
                  onClick={() => choose(i)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-start pressable hover:bg-accent focus-ring",
                    current && "bg-highlight text-highlight-foreground hover:bg-highlight/90",
                  )}
                >
                  <span aria-hidden="true" className="grid w-5 shrink-0 place-content-center font-mono text-caption tabular-nums">
                    {current && playing ? <EqualizerGlyph /> : i + 1}
                  </span>
                  {item.cover ? <img src={item.cover} alt="" className="size-9 shrink-0 rounded-md object-cover" /> : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-label">{item.title}</span>
                    {item.artist ? <span className={cn("block truncate text-caption", current ? "opacity-80" : "text-muted-foreground")}>{item.artist}</span> : null}
                  </span>
                  {Number.isFinite(item.duration) && (item.duration ?? 0) > 0 ? (
                    <span aria-hidden="true" className={cn("shrink-0 font-mono text-caption tabular-nums", !current && "text-muted-foreground")}>
                      {mediaClock(item.duration as number)}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    ) : null;

  return (
    <div
      role="group"
      aria-label={t.player(track?.title || undefined)}
      data-slot="audio-player"
      data-layout={layout}
      data-state={empty ? "empty" : failed ? "error" : playing ? "playing" : "paused"}
      onKeyDown={onKey}
      className={cn(
        "@container/audio min-w-0 rounded-2xl border border-border bg-card text-card-foreground",
        layout === "full" ? "grid gap-4 p-4" : layout === "compact" ? "grid gap-2 p-3" : "grid gap-2 px-2 py-1.5",
        className,
      )}
      {...props}
    >
      {track ? (
        <audio
          ref={setAudioRef}
          src={track.src || undefined}
          preload={preload}
          crossOrigin={crossOrigin}
          onPlay={() => {
            setPlaying(true);
            setFailed(false);
            resume.current = true;
            onPlay?.(track, queue.index);
          }}
          onPause={() => {
            setPlaying(false);
            resume.current = false;
            onPause?.(track, queue.index);
          }}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            if (!Number.isNaN(e.currentTarget.duration)) setMediaDuration(e.currentTarget.duration);
          }}
          onDurationChange={(e) => {
            if (!Number.isNaN(e.currentTarget.duration)) setMediaDuration(e.currentTarget.duration);
          }}
          onVolumeChange={(e) => {
            setMuted(e.currentTarget.muted);
            setVolume(e.currentTarget.volume);
          }}
          onError={() => {
            setFailed(true);
            setPlaying(false);
            onError?.(track, queue.index);
            // Skip a broken file only when the person was moving on (next, or the end of the last track).
            if (skipBroken.current && queue.hasNext && skips.current < tracks.length - 1) {
              skips.current += 1;
              resume.current = true;
              queue.next();
            }
          }}
          onEnded={(e) => {
            setPlaying(false);
            onEnded?.(track, queue.index);
            const result = queue.ended();
            if (result.action === "replay") {
              e.currentTarget.currentTime = 0;
              play();
            } else if (result.action === "advance") {
              resume.current = true;
              skipBroken.current = true;
              skips.current = 0;
            } else resume.current = false;
          }}
        />
      ) : null}

      {layout === "full" ? (
        <>
          <div data-slot="audio-player-header" className="grid gap-4 @sm/audio:flex @sm/audio:items-center">
            {covered ? artwork("lg") : null}
            <div className={cn("min-w-0", covered && "text-center @sm/audio:text-start")}>{heading}</div>
          </div>
          <div className="grid gap-1">
            {timeline}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="flex justify-start">{speedButton}</div>
              {transport}
              <div className="flex justify-end">{volumeControl}</div>
            </div>
          </div>
          {errorNote}
        </>
      ) : layout === "compact" ? (
        <>
          <div className="flex min-w-0 items-center gap-3">
            {covered ? artwork("sm") : null}
            <div className="min-w-0 flex-1">{heading}</div>
            {transport}
          </div>
          <div className="flex min-w-0 items-center gap-1">
            <div className="min-w-0 flex-1">{timeline}</div>
            {extras}
          </div>
          {errorNote}
        </>
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-1.5">
            {transport}
            <div className="min-w-0 flex-1">{timeline}</div>
            {extras}
          </div>
          {errorNote}
          {empty ? <span className="sr-only">{t.empty}</span> : null}
        </>
      )}
      {list}
    </div>
  );
}

const rangeClass = cn(
  "h-6 cursor-pointer appearance-none bg-transparent focus-ring disabled:cursor-default",
  "[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-(image:--audio-track)",
  "[&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-foreground",
  "[&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-(image:--audio-track)",
  "[&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-foreground",
);

// unfilled track at foreground/15 so it stays visible on card in the dark theme
const trackFill = (pct: number) =>
  `linear-gradient(to right, var(--foreground) ${pct}%, color-mix(in oklab, var(--foreground) 15%, transparent) ${pct}%)`;

/** Three static bars marking the playing row (no looping animation). */
function EqualizerGlyph() {
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true" focusable="false" fill="currentColor">
      <rect x="2.5" y="6" width="2.5" height="7" rx="1" />
      <rect x="6.75" y="3" width="2.5" height="10" rx="1" />
      <rect x="11" y="8" width="2.5" height="5" rx="1" />
    </svg>
  );
}

function AudioButton({ label, pressed, ...props }: React.ComponentProps<"button"> & { label: string; pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      data-slot="audio-player-button"
      data-state={pressed === undefined ? undefined : pressed ? "on" : "off"}
      className={cn(
        "grid size-8 shrink-0 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring disabled:pointer-events-none disabled:opacity-40",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "data-[state=on]:bg-accent data-[state=on]:text-foreground",
      )}
      {...props}
    />
  );
}
