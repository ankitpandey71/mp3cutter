"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from "react";
import type WaveSurfer from "wavesurfer.js";
import type { Region } from "wavesurfer.js/plugins/regions";
import { computePeaks } from "@/lib/audio/peaks";
import { setBound, type Range } from "@/lib/presets";
import { formatTime } from "@/lib/utils/formatTime";

export interface WaveformEditorHandle {
  /** Moves the region from outside, e.g. a typed time or a preset chip */
  setRegion: (start: number, end: number) => void;
}

interface WaveformEditorProps {
  ref?: Ref<WaveformEditorHandle>;
  file: File;
  /** The decoded audio; the waveform is drawn from it rather than decoding the file again */
  buffer: AudioBuffer;
  /** Selection to start with once the waveform is drawn */
  initialRange: Range;
  onRegionChange: (start: number, end: number) => void;
  maxSelection?: number;
  /** Shows the selection as the part that will be cut out */
  removeMode?: boolean;
}

const KEEP_COLOR = "rgba(139, 92, 246, 0.14)";
const REMOVE_COLOR = "rgba(239, 68, 68, 0.2)";
const LEAD_SECONDS = 3;

/** Keys inside these elements belong to the element, not to the player shortcuts. */
const INTERACTIVE =
  "input, textarea, select, button, a, summary, audio, video, [contenteditable], [role='button'], [role='switch'], [role='slider'], [role='tab'], [role='menuitem']";

const WaveformEditor = ({
  ref,
  file,
  buffer,
  initialRange,
  onRegionChange,
  maxSelection,
  removeMode = false,
}: WaveformEditorProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const waveSurferRef = useRef<WaveSurfer | null>(null);
  const activeRegionRef = useRef<Region | null>(null);
  const onRegionChangeRef = useRef(onRegionChange);
  const initialRangeRef = useRef(initialRange);
  const removeModeRef = useRef(removeMode);
  /** Set while "preview the cut" is playing its lead-in, to jump over the removed part */
  const cutPreviewRef = useRef<{ jumpAt: number; resumeFrom: number; stopAt: number } | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [zoom, setZoom] = useState(0);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const duration = buffer.duration;

  useEffect(() => {
    onRegionChangeRef.current = onRegionChange;
    removeModeRef.current = removeMode;
  }, [onRegionChange, removeMode]);

  // The parent owns the selection, so expose a way to push one back down
  useImperativeHandle(
    ref,
    () => ({
      setRegion: (start, end) => {
        // Before the waveform is drawn there's no region yet: start it there instead
        if (activeRegionRef.current) activeRegionRef.current.setOptions({ start, end });
        else initialRangeRef.current = { start, end };
      },
    }),
    []
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let ws: WaveSurfer | null = null;
    const objectUrl = URL.createObjectURL(file);
    const peaks = computePeaks(buffer);

    // WaveSurfer is only needed once a file is open, so it isn't in the page bundle
    void Promise.all([import("wavesurfer.js"), import("wavesurfer.js/plugins/regions")])
      .then(([{ default: WaveSurferLib }, { default: RegionsPlugin }]) => {
        if (disposed) return;
        const regions = RegionsPlugin.create();
        ws = WaveSurferLib.create({
          container,
          waveColor: ["#c4b5fd", "#a78bfa", "#c4b5fd"],
          progressColor: ["#8b5cf6", "#c026d3", "#8b5cf6"],
          cursorColor: "#e879f9",
          cursorWidth: 2,
          height: 140,
          barWidth: 3,
          barGap: 2,
          barRadius: 3,
          normalize: true,
          // Playback streams the original file through a media element; the
          // drawing comes from our own decode, so the file is decoded once
          url: objectUrl,
          peaks,
          duration,
          plugins: [regions],
        });
        waveSurferRef.current = ws;

        ws.on("ready", () => {
          const { start, end } = initialRangeRef.current;
          const region = regions.addRegion({
            start,
            end: end > start ? end : duration,
            maxLength: maxSelection,
            color: removeModeRef.current ? REMOVE_COLOR : KEEP_COLOR,
            drag: true,
            resize: true,
          });
          activeRegionRef.current = region;
          setIsReady(true);
        });

        ws.on("timeupdate", (t) => setCurrentTime(t));
        ws.on("play", () => setIsPlaying(true));
        ws.on("pause", () => {
          setIsPlaying(false);
          const cut = cutPreviewRef.current;
          if (!cut || !ws) return;
          cutPreviewRef.current = null;
          // Reached the start of the removed part: carry on from its end
          if (Math.abs(ws.getCurrentTime() - cut.jumpAt) < 0.3) void ws.play(cut.resumeFrom, cut.stopAt);
        });
        ws.on("finish", () => setIsPlaying(false));
        ws.on("error", () =>
          setPlaybackError(
            "This browser can't play this format back, but cutting and downloading still work."
          )
        );

        // Report both the live drag and its end, so the time fields track the handles
        regions.on("region-update", (region) => onRegionChangeRef.current(region.start, region.end));
        regions.on("region-updated", (region) => {
          activeRegionRef.current = region;
          onRegionChangeRef.current(region.start, region.end);
        });
        regions.on("region-clicked", (region, e) => {
          e.stopPropagation();
          cutPreviewRef.current = null;
          region.play(true);
        });
      })
      .catch(() => {
        if (!disposed) setPlaybackError("The waveform couldn't load. Reload the page to try again.");
      });

    return () => {
      disposed = true;
      ws?.destroy();
      waveSurferRef.current = null;
      activeRegionRef.current = null;
      URL.revokeObjectURL(objectUrl);
    };
    // The region is created once per file; later changes arrive through setRegion
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, buffer]);

  useEffect(() => {
    activeRegionRef.current?.setOptions({ color: removeMode ? REMOVE_COLOR : KEEP_COLOR });
  }, [removeMode, isReady]);

  /** Plays the selection and stops at its end (region.play() alone runs on to the end of the file). */
  const togglePlay = useCallback(() => {
    const ws = waveSurferRef.current;
    if (!ws) return;
    cutPreviewRef.current = null;
    if (ws.isPlaying()) {
      ws.pause();
      return;
    }
    const region = activeRegionRef.current;
    if (!region) {
      void ws.play();
      return;
    }
    const t = ws.getCurrentTime();
    const insideSelection = t >= region.start && t < region.end - 0.05;
    void ws.play(insideSelection ? t : region.start, region.end);
  }, []);

  const restart = useCallback(() => {
    const ws = waveSurferRef.current;
    const region = activeRegionRef.current;
    if (!ws || !region) return;
    cutPreviewRef.current = null;
    void ws.play(region.start, region.end);
  }, []);

  /** Plays a few seconds either side of the removed part, skipping over it. */
  const previewCut = useCallback(() => {
    const ws = waveSurferRef.current;
    const region = activeRegionRef.current;
    if (!ws || !region) return;
    if (ws.isPlaying()) ws.pause();
    const resumeFrom = region.end;
    const stopAt = Math.min(duration, region.end + LEAD_SECONDS);
    if (region.start <= 0.01) {
      cutPreviewRef.current = null;
      void ws.play(resumeFrom, stopAt);
      return;
    }
    cutPreviewRef.current = { jumpAt: region.start, resumeFrom, stopAt };
    void ws.play(Math.max(0, region.start - LEAD_SECONDS), region.start);
  }, [duration]);

  /** Moves one edge of the selection to the playhead — easier than dragging on a phone. */
  const setEdgeAtPlayhead = useCallback(
    (side: "start" | "end") => {
      const ws = waveSurferRef.current;
      const region = activeRegionRef.current;
      if (!ws || !region) return;
      const next = setBound({ start: region.start, end: region.end }, side, ws.getCurrentTime(), duration, {
        maxLength: maxSelection ?? duration,
      });
      region.setOptions(next);
      onRegionChangeRef.current(next.start, next.end);
    },
    [duration, maxSelection]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(INTERACTIVE)) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "i" || e.key === "I") {
        setEdgeAtPlayhead("start");
      } else if (e.key === "o" || e.key === "O") {
        setEdgeAtPlayhead("end");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay, setEdgeAtPlayhead]);

  const handleZoom = (value: number): void => {
    setZoom(value);
    try {
      waveSurferRef.current?.zoom(value);
    } catch {
      // Zooming before the waveform exists throws; the slider is disabled then anyway
    }
  };

  const edgeButton =
    "inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-900/10 px-3 text-xs font-medium text-zinc-600 transition hover:border-violet-500/40 hover:text-violet-700 disabled:pointer-events-none disabled:opacity-40 dark:border-white/10 dark:text-zinc-300 dark:hover:text-violet-300";

  return (
    <div className="glass-card w-full overflow-hidden p-0!">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-900/5 px-5 py-3 dark:border-white/5">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400" aria-live="polite">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isPlaying ? "animate-pulse bg-fuchsia-500" : removeMode ? "bg-red-400" : "bg-zinc-300 dark:bg-zinc-600"
            }`}
          />
          {!isReady
            ? "Drawing waveform…"
            : isPlaying
              ? "Playing"
              : removeMode
                ? "The highlighted part will be cut out"
                : "Drag the handles to select"}
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM10.5 7.5v6m3-3h-6" />
          </svg>
          <span className="sr-only">Zoom waveform</span>
          <input
            type="range"
            min={0}
            max={200}
            value={zoom}
            disabled={!isReady}
            onChange={(e) => handleZoom(Number(e.target.value))}
            className="range-premium w-24 sm:w-32"
            style={{ "--fill": `${(zoom / 200) * 100}%` } as CSSProperties}
          />
        </label>
      </div>

      <div className="bg-linear-to-b from-violet-500/[0.04] to-transparent px-3 py-5 sm:px-5">
        <div ref={containerRef} className="waveform min-h-[140px] w-full" />
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-zinc-900/5 px-5 py-4 dark:border-white/5">
        <div className="font-mono text-sm tabular-nums">
          <span className="text-zinc-900 dark:text-white">{formatTime(currentTime)}</span>
          <span className="text-zinc-400 dark:text-zinc-600"> / {formatTime(duration)}</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={restart}
            disabled={!isReady}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-900/10 text-zinc-600 transition hover:bg-zinc-900/5 hover:text-zinc-900 disabled:opacity-40 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
            aria-label="Play the selection from its start"
            title="Restart selection"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          </button>
          <button
            type="button"
            onClick={togglePlay}
            disabled={!isReady}
            className="btn-primary h-14 w-14 rounded-full!"
            aria-label={isPlaying ? "Pause" : "Play selection"}
            title="Play / pause (Space)"
          >
            {isPlaying ? (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="h-5 w-5">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="ml-0.5 h-5 w-5">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>
          <span className="hidden h-10 w-10 sm:block" aria-hidden />
        </div>

        <p className="hidden text-right text-xs text-zinc-400 sm:block dark:text-zinc-500">
          <kbd className="rounded-md border border-zinc-900/10 bg-white/60 px-1.5 py-0.5 font-mono text-[10px] dark:border-white/10 dark:bg-white/5">Space</kbd>{" "}
          to play
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 border-t border-zinc-900/5 px-5 py-3 dark:border-white/5">
        <button type="button" className={edgeButton} disabled={!isReady} onClick={() => setEdgeAtPlayhead("start")} title="Set start at playhead (I)">
          <span aria-hidden className="font-mono text-violet-500">[</span> Start at playhead
        </button>
        <button type="button" className={edgeButton} disabled={!isReady} onClick={() => setEdgeAtPlayhead("end")} title="Set end at playhead (O)">
          End at playhead <span aria-hidden className="font-mono text-violet-500">]</span>
        </button>
        {removeMode && (
          <button type="button" className={edgeButton} disabled={!isReady} onClick={previewCut} title="Hear the join without the removed part">
            ▶ Preview the cut
          </button>
        )}
      </div>

      {playbackError && (
        <p className="border-t border-amber-500/20 bg-amber-500/10 px-5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
          {playbackError}
        </p>
      )}
    </div>
  );
};

export default WaveformEditor;
