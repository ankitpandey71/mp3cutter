"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type WaveSurfer from "wavesurfer.js";
import type { Region } from "wavesurfer.js/plugins/regions";
import { computePeaks } from "@/lib/audio/peaks";
import { formatTime } from "@/lib/utils/formatTime";

interface InsertPointPickerProps {
  file: File;
  /** The decoded song; the waveform is drawn from it instead of decoding the file again */
  buffer: AudioBuffer;
  position: number;
  onPositionChange: (seconds: number) => void;
}

const NUDGES = [-5, -1, -0.1, 0.1, 1, 5];

const InsertPointPicker = ({ file, buffer, position, onPositionChange }: InsertPointPickerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const waveSurferRef = useRef<WaveSurfer | null>(null);
  const markerRef = useRef<Region | null>(null);
  const onChangeRef = useRef(onPositionChange);
  const positionRef = useRef(position);
  const [isReady, setIsReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const duration = buffer.duration;

  useEffect(() => {
    onChangeRef.current = onPositionChange;
    positionRef.current = position;
  }, [onPositionChange, position]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let ws: WaveSurfer | null = null;
    const objectUrl = URL.createObjectURL(file);
    const peaks = computePeaks(buffer);

    void Promise.all([import("wavesurfer.js"), import("wavesurfer.js/plugins/regions")])
      .then(([{ default: WaveSurferLib }, { default: RegionsPlugin }]) => {
        if (disposed) return;
        const regions = RegionsPlugin.create();
        ws = WaveSurferLib.create({
          container,
          waveColor: ["#c4b5fd", "#a78bfa", "#c4b5fd"],
          progressColor: ["#8b5cf6", "#c026d3", "#8b5cf6"],
          cursorColor: "#a78bfa",
          cursorWidth: 1,
          height: 120,
          barWidth: 3,
          barGap: 2,
          barRadius: 3,
          normalize: true,
          url: objectUrl,
          peaks,
          duration,
          plugins: [regions],
        });
        waveSurferRef.current = ws;

        ws.on("ready", () => {
          markerRef.current = regions.addRegion({
            start: positionRef.current,
            color: "#e879f9",
            drag: true,
            content: "Insert here",
          });
          setIsReady(true);
        });

        // Clicking anywhere on the waveform moves the insert point there
        ws.on("interaction", (time) => {
          markerRef.current?.setOptions({ start: time });
          onChangeRef.current(time);
        });
        regions.on("region-updated", (region) => onChangeRef.current(region.start));
        ws.on("timeupdate", setCurrentTime);
        ws.on("play", () => setIsPlaying(true));
        ws.on("pause", () => setIsPlaying(false));
        ws.on("finish", () => setIsPlaying(false));
      })
      .catch(() => {
        if (!disposed) setLoadError("The waveform couldn't load — you can still type the time with the buttons below.");
      });

    return () => {
      disposed = true;
      ws?.destroy();
      waveSurferRef.current = null;
      markerRef.current = null;
      URL.revokeObjectURL(objectUrl);
    };
  }, [file, buffer, duration]);

  const setPosition = useCallback(
    (seconds: number) => {
      const clamped = Math.max(0, Math.min(duration, seconds));
      markerRef.current?.setOptions({ start: clamped });
      waveSurferRef.current?.setTime(clamped);
      onPositionChange(clamped);
    },
    [duration, onPositionChange]
  );

  /** Plays the 3 seconds leading up to the insert point so the user can hear the cut. */
  const playLeadIn = (): void => {
    const ws = waveSurferRef.current;
    if (!ws) return;
    if (ws.isPlaying()) {
      ws.pause();
      return;
    }
    if (position <= 0.05) {
      void ws.play(0, Math.min(duration, 3));
      return;
    }
    void ws.play(Math.max(0, position - 3), position);
  };

  const togglePlay = (): void => {
    void waveSurferRef.current?.playPause();
  };

  return (
    <div className="glass-card w-full overflow-hidden p-0!">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-900/5 px-5 py-3 dark:border-white/5">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {isReady
            ? "Click the waveform or drag the pink marker to choose where the audio goes"
            : "Drawing waveform…"}
        </p>
        <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
          {formatTime(currentTime)} / {formatTime(duration)}
        </p>
      </div>

      <div className="bg-linear-to-b from-violet-500/[0.04] to-transparent px-3 py-5 sm:px-5">
        <div ref={containerRef} className="waveform min-h-[120px] w-full" />
      </div>

      {loadError && (
        <p className="border-t border-amber-500/20 bg-amber-500/10 px-5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
          {loadError}
        </p>
      )}

      <div className="flex flex-col items-center gap-4 border-t border-zinc-900/5 px-5 py-4 dark:border-white/5">
        <div className="text-center" aria-live="polite">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Insert point
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-white">
            {formatTime(position)}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-1" role="group" aria-label="Nudge the insert point">
          {NUDGES.map((delta) => (
            <button
              key={delta}
              type="button"
              onClick={() => setPosition(position + delta)}
              aria-label={`${delta > 0 ? "Later" : "Earlier"} by ${Math.abs(delta)} seconds`}
              className="rounded-lg border border-zinc-900/10 px-2.5 py-1.5 font-mono text-xs text-zinc-600 transition hover:border-violet-500/40 hover:text-violet-700 dark:border-white/10 dark:text-zinc-300 dark:hover:text-violet-300"
            >
              {delta > 0 ? "+" : "−"}
              {Math.abs(delta)}s
            </button>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setPosition(0)}
            className="rounded-xl border border-zinc-900/10 px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
          >
            Start
          </button>
          <button
            type="button"
            onClick={playLeadIn}
            disabled={!isReady}
            className="rounded-xl border border-violet-500/30 bg-violet-500/5 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-500/10 disabled:opacity-50 dark:text-violet-300"
          >
            {isPlaying ? "Stop" : "▶ Hear 3s before the point"}
          </button>
          <button
            type="button"
            onClick={togglePlay}
            disabled={!isReady}
            className="rounded-xl border border-zinc-900/10 px-4 py-2 text-sm font-medium text-zinc-600 transition hover:bg-zinc-900/5 disabled:opacity-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
          >
            {isPlaying ? "Pause" : "Play song"}
          </button>
          <button
            type="button"
            onClick={() => setPosition(duration)}
            className="rounded-xl border border-zinc-900/10 px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-900/5 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
          >
            End
          </button>
        </div>
      </div>
    </div>
  );
};

export default InsertPointPicker;
