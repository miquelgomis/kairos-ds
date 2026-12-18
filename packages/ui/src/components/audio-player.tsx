"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { logicalKey } from "../lib/direction.ts";
import {
  ListMusicIcon,
  LyricsIcon,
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
import { activeLyricIndex, isLyricsUrl, parseLyrics, type LyricLine, type Lyrics, type LyricsInput } from "../lib/lyrics.ts";
import { setMediaSession, useMediaPlaylist, type MediaPlaylistItem, type RepeatMode } from "../lib/media-playlist.ts";
import { describeDuration } from "../lib/time.ts";

export { activeLyricIndex, parseLrc, parseLyrics, type LyricLine, type Lyrics, type LyricsInput } from "../lib/lyrics.ts";

/** One track: the shared playlist item plus optional lyrics. */
export interface AudioTrack extends MediaPlaylistItem {
  /**
   * LRC text ("[00:12.50] line"), parsed lines ({ time, text }[]), plain text (shown unsynced),
   * or the URL of an .lrc or .txt file, fetched only when the lyrics are shown.
   */
  lyrics?: LyricsInput;
}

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
  /** The lyrics button and the name of the lyrics list. */
  lyrics: string;
  lyricsLoading: string;
  /** Shown, quietly, when a lyrics file cannot be fetched or holds nothing. */
  lyricsError: string;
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
  lyrics: "Lyrics",
  lyricsLoading: "Loading lyrics…",
  lyricsError: "The lyrics could not be loaded.",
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
  /** Lyrics of the single track (see AudioTrack.lyrics). */
  lyrics?: LyricsInput;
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
  /** Lyrics shown, controlled. They take the playlist's place while shown (below the controls in minimal). */
  showLyrics?: boolean;
  defaultShowLyrics?: boolean;
  onShowLyricsChange?: (shown: boolean) => void;
  /** The lyrics button, shown only when the current track has lyrics. Default true except in minimal. */
  showLyricsButton?: boolean;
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

// A track without a file (src "") has nothing to play: it is left out, like a lone src="".
const validTrack = (t: unknown): t is AudioTrack =>
  !!t && typeof t === "object" && typeof (t as AudioTrack).src === "string" && (t as AudioTrack).src.trim() !== "";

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
  lyrics,
  layout = "full",
  showSkip,
  showRepeat,
  showShuffle = false,
  showPlaylist = false,
  showVolume,
  playbackRates,
  showLyrics: showLyricsProp,
  defaultShowLyrics = false,
  onShowLyricsChange,
  showLyricsButton,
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
    return typeof src === "string" && src ? [{ src, title: title ?? "", artist, album, cover, lyrics }] : [];
  }, [playlist, src, title, artist, album, cover, lyrics]);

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

  // Lyrics: shown or not (controlled or not), loaded lazily, the active line found by binary search.
  const [lyricsInner, setLyricsInner] = React.useState(defaultShowLyrics);
  const lyricsWanted = showLyricsProp ?? lyricsInner;
  const setLyricsShown = (on: boolean) => {
    if (showLyricsProp === undefined) setLyricsInner(on);
    onShowLyricsChange?.(on);
  };
  const lyricsState = useLyrics(track?.lyrics, lyricsWanted);
  const hasLyrics = lyricsState.available;
  const lyricsShown = lyricsWanted && hasLyrics;
  const lyricLines = lyricsState.lyrics?.synced ? lyricsState.lyrics.lines : null;
  const activeLine = lyricLines ? activeLyricIndex(lyricLines, time) : -1;
  const seekRef = React.useRef<(to: number) => void>(() => {});
  React.useLayoutEffect(() => {
    seekRef.current = (to: number) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(to)) return;
      audio.currentTime = Math.max(0, knownDuration ? Math.min(to, knownDuration) : to);
      setTime(audio.currentTime);
      if (audio.paused) play();
    };
  });
  const seekToLine = React.useCallback((to: number) => seekRef.current(to), []);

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

  const lyricsButtonShown = hasLyrics && (showLyricsButton ?? layout !== "minimal");
  const lyricsButton = lyricsButtonShown ? (
    <AudioButton label={t.lyrics} pressed={lyricsShown} onClick={() => setLyricsShown(!lyricsWanted)} data-slot="audio-player-lyrics-button">
      <LyricsIcon />
    </AudioButton>
  ) : null;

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
    speedButton || volumeControl || lyricsButton || (!flanked && (shuffleButton || repeatButton)) ? (
      <div data-slot="audio-player-extras" dir="ltr" className="flex shrink-0 items-center gap-1">
        {speedButton}
        {lyricsButton}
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

  const lyricsPanel = lyricsShown ? (
    <LyricsPanel
      key={`${track?.src}-${queue.index}`}
      lyrics={lyricsState.lyrics}
      status={lyricsState.status}
      active={activeLine}
      onSeek={seekToLine}
      size={layout === "full" ? "lg" : "sm"}
      label={t.lyrics}
      loadingText={t.lyricsLoading}
      errorText={t.lyricsError}
    />
  ) : null;

  const list =
    showPlaylist && tracks.length && !lyricsShown ? (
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
            // The file plays, so it is not broken: a later network error stays on this track.
            skipBroken.current = false;
            skips.current = 0;
            onPlay?.(track, queue.index);
          }}
          onPause={() => {
            setPlaying(false);
            resume.current = false;
            onPause?.(track, queue.index);
          }}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            skipBroken.current = false;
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
            {/* With speed or lyrics beside the transport, narrow players move them to a second row. */}
            <div
              className={cn(
                "grid items-center gap-2",
                speedButton || lyricsButton ? "grid-cols-2 @sm/audio:grid-cols-[1fr_auto_1fr]" : "grid-cols-[1fr_auto_1fr]",
              )}
            >
              <div className="flex items-center justify-start gap-1">
                {speedButton}
                {lyricsButton}
              </div>
              <div className={cn("flex justify-center", (speedButton || lyricsButton) && "order-first col-span-2 @sm/audio:order-none @sm/audio:col-span-1")}>{transport}</div>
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
      {lyricsPanel}
      {list}
    </div>
  );
}

type LyricsStatus = "loading" | "ready" | "error";

/**
 * Lyrics of the current track. Text and lines are parsed at once; a URL is fetched only
 * while `enabled` (the lyrics are shown), aborted when the track changes, and kept for
 * the life of the player. A failed fetch gives status "error", never a thrown error.
 */
function useLyrics(input: LyricsInput | undefined, enabled: boolean): { available: boolean; lyrics: Lyrics | null; status: LyricsStatus } {
  const url = typeof input === "string" && isLyricsUrl(input) ? input.trim() : null;
  const inline = React.useMemo(() => (input === undefined || url ? null : parseLyrics(input)), [input, url]);
  const cache = React.useRef(new Map<string, Lyrics | null>());
  const [, bump] = React.useReducer((n: number) => n + 1, 0);
  React.useEffect(() => {
    if (!enabled || !url || cache.current.has(url)) return;
    if (typeof fetch !== "function") {
      cache.current.set(url, null);
      bump();
      return;
    }
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((text) => {
        if (controller.signal.aborted) return;
        cache.current.set(url, parseLyrics(text));
        bump();
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        cache.current.set(url, null);
        bump();
      });
    return () => controller.abort();
  }, [enabled, url]);
  if (!url) return { available: Boolean(inline), lyrics: inline, status: inline ? "ready" : "error" };
  if (!cache.current.has(url)) return { available: true, lyrics: null, status: "loading" };
  const fetched = cache.current.get(url) ?? null;
  return { available: true, lyrics: fetched, status: fetched ? "ready" : "error" };
}

/** After the person scrolls the lyrics, auto-scroll waits this long. */
const USER_SCROLL_PAUSE = 4000;

interface LyricsPanelProps {
  lyrics: Lyrics | null;
  status: LyricsStatus;
  active: number;
  onSeek: (time: number) => void;
  size: "lg" | "sm";
  label: string;
  loadingText: string;
  errorText: string;
}

/**
 * The lyrics list. Memoised: it re-renders when the active line changes, not on every
 * timeupdate. The active line is centred (instantly under reduced motion) unless the
 * person scrolled the list in the last few seconds; a line is a button that seeks there.
 */
const LyricsPanel = React.memo(function LyricsPanel({ lyrics, status, active, onSeek, size, label, loadingText, errorText }: LyricsPanelProps) {
  const scroller = React.useRef<HTMLDivElement | null>(null);
  const userUntil = React.useRef(0);
  const headingId = React.useId();
  const synced = lyrics?.synced ? lyrics.lines : null;

  const holdAutoScroll = () => {
    userUntil.current = Date.now() + USER_SCROLL_PAUSE;
  };

  React.useEffect(() => {
    const box = scroller.current;
    if (!box || !synced || Date.now() < userUntil.current || typeof box.scrollTo !== "function") return;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    const line = active >= 0 ? box.querySelector<HTMLElement>(`[data-index="${active}"]`) : null;
    if (!line) {
      box.scrollTo({ top: 0, behavior });
      return;
    }
    const boxRect = box.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();
    const top = box.scrollTop + (lineRect.top - boxRect.top) - (boxRect.height - lineRect.height) / 2;
    box.scrollTo({ top: Math.max(0, top), behavior });
  }, [active, synced]);

  const onListKey = (event: React.KeyboardEvent<HTMLOListElement>) => {
    const target = event.target as HTMLElement;
    const index = Number(target.closest<HTMLElement>("[data-index]")?.dataset.index);
    if (!synced || !Number.isFinite(index)) return;
    const step = (from: number, dir: 1 | -1) => {
      for (let i = from + dir; i >= 0 && i < synced.length; i += dir) if (synced[i]?.text) return i;
      return from;
    };
    const first = synced.findIndex((l) => l.text);
    const last = synced.length - 1 - [...synced].reverse().findIndex((l) => l.text);
    const to =
      event.key === "ArrowDown" ? step(index, 1) : event.key === "ArrowUp" ? step(index, -1) : event.key === "Home" ? first : event.key === "End" ? last : null;
    if (to === null) return;
    // Handled here, so the player does not also change the volume.
    event.preventDefault();
    holdAutoScroll();
    scroller.current?.querySelector<HTMLElement>(`[data-index="${to}"] button`)?.focus();
  };

  const focusable = synced ? (active >= 0 && synced[active]?.text ? active : synced.findIndex((l) => l.text)) : -1;
  const textClass = size === "lg" ? "font-display text-heading-4" : "text-body";

  return (
    <div data-slot="audio-player-lyrics" data-synced={lyrics ? String(lyrics.synced) : undefined} data-status={status} className="border-t border-border pt-3">
      <p id={headingId} className="mb-1.5 flex items-center gap-1.5 px-2 text-label text-muted-foreground">
        <LyricsIcon className="size-4" />
        {label}
      </p>
      <div
        ref={scroller}
        data-slot="audio-player-lyrics-scroller"
        onWheel={holdAutoScroll}
        onTouchMove={holdAutoScroll}
        onPointerDown={(e) => {
          // The scrollbar itself; a press on a line seeks instead.
          if (e.target === e.currentTarget) holdAutoScroll();
        }}
        className={cn(
          "relative overflow-y-auto overscroll-contain [scrollbar-width:thin]",
          // Lines fade at the edges, so a cut line reads as "more to scroll".
          "[mask-image:linear-gradient(to_bottom,transparent,black_0.75rem,black_calc(100%-1.5rem),transparent)]",
          size === "lg" ? "h-56" : "h-40",
        )}
      >
        {status === "loading" ? (
          <p className="px-2 py-1 text-body-sm text-muted-foreground">{loadingText}</p>
        ) : !lyrics ? (
          <p data-slot="audio-player-lyrics-error" className="px-2 py-1 text-body-sm text-muted-foreground">
            {errorText}
          </p>
        ) : synced ? (
          <ol aria-labelledby={headingId} onKeyDown={onListKey} className="grid gap-0.5 py-1">
            {synced.map((line: LyricLine, i) =>
              line.text ? (
                <li key={`${i}-${line.time}`} data-index={i}>
                  <button
                    type="button"
                    data-slot="audio-player-lyric"
                    data-state={i === active ? "active" : i < active ? "past" : "upcoming"}
                    aria-current={i === active ? "true" : undefined}
                    tabIndex={i === focusable ? 0 : -1}
                    onClick={() => {
                      userUntil.current = 0;
                      onSeek(line.time);
                    }}
                    className={cn(
                      "w-full rounded-lg px-2 py-1 text-start text-balance transition-colors duration-200 motion-reduce:transition-none hover:bg-accent hover:text-foreground focus-ring",
                      textClass,
                      // Other lines stay at muted-foreground (AA contrast); the active one is ink on an accent pill.
                      i === active ? "bg-accent text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {line.text}
                  </button>
                </li>
              ) : (
                <li key={`${i}-${line.time}`} data-index={i} aria-hidden="true" className={cn("px-2 py-1 text-muted-foreground", textClass, i === active && "text-foreground")}>
                  ♪
                </li>
              ),
            )}
          </ol>
        ) : (
          <div className={cn("grid gap-0.5 px-2 py-1 text-muted-foreground", textClass)}>
            {(lyrics.lines as string[]).map((line, i) => (line ? <p key={i}>{line}</p> : <span key={i} aria-hidden="true" className="block h-3" />))}
          </div>
        )}
      </div>
    </div>
  );
});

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
