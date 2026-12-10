"use client";

import { useCallback, useRef, useState, type CSSProperties } from "react";
import FileDropzone from "@/components/cutter/FileDropzone";
import ExportPanel from "@/components/cutter/ExportPanel";
import AdSlot, { adsEnabled } from "@/components/ads/AdSlot";
import ToolWorkspace from "@/components/tools/ToolWorkspace";
import ErrorBanner from "@/components/ui/ErrorBanner";
import ReplaceFileDrop from "@/components/ui/ReplaceFileDrop";
import {
  AudioFileError,
  concatAudioBuffers,
  decodeAudioFile,
  decodeErrorMessage,
  getFadedBuffer,
} from "@/lib/audio/decode";
import { exportAudioBuffer, type ExportFormat } from "@/lib/audio/encode";
import { acceptAttribute, isAcceptedFile } from "@/lib/audio/formats";
import { formatBytes, formatTime } from "@/lib/utils/formatTime";
import { downloadBlob, outputFileName } from "@/lib/utils/download";

interface Track {
  id: string;
  file: File;
  buffer: AudioBuffer;
}

type Transition = "gap" | "crossfade";

const MAX_GAP = 5;
const MAX_CROSSFADE = 10;

let trackCounter = 0;
const nextTrackId = (): string => `track-${++trackCounter}`;

const AudioJoiner = () => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [transition, setTransition] = useState<Transition>("gap");
  const [gap, setGap] = useState(0);
  const [crossfade, setCrossfade] = useState(3);
  const [decoding, setDecoding] = useState<{ done: number; total: number } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const addInputRef = useRef<HTMLInputElement>(null);
  /** Bumped by "Clear all", so files still decoding don't reappear afterwards */
  const generationRef = useRef(0);
  const isDecoding = decoding !== null;

  const handleFilesSelected = useCallback(async (files: File[]) => {
    const generation = generationRef.current;
    const audioFiles = files.filter((f) => isAcceptedFile(f, "audio"));
    const skipped = files.length - audioFiles.length;
    if (audioFiles.length === 0) {
      setError("Those files aren't audio. Try MP3, WAV, M4A, OGG or FLAC.");
      return;
    }
    setError(null);
    setDecoding({ done: 0, total: audioFiles.length });
    const failures: { name: string; reason: string }[] = [];

    // One at a time, appending as each finishes: the list fills in progressively
    // and only one file's raw bytes are held in memory at once
    for (const [index, file] of audioFiles.entries()) {
      try {
        const buffer = await decodeAudioFile(file);
        if (generation !== generationRef.current) return;
        setTracks((prev) => [...prev, { id: nextTrackId(), file, buffer }]);
      } catch (err) {
        failures.push({
          name: file.name,
          reason: err instanceof AudioFileError ? err.message : "it couldn't be decoded",
        });
      }
      if (generation !== generationRef.current) return;
      setDecoding({ done: index + 1, total: audioFiles.length });
    }

    setDecoding(null);
    if (failures.length === 1) {
      setError(`Couldn't add “${failures[0].name}”: ${failures[0].reason}`);
    } else if (failures.length > 1) {
      setError(
        `Couldn't add ${failures.length} files (${failures.map((f) => f.name).join(", ")}). Try converting them to MP3 or WAV first.`
      );
    } else if (skipped > 0) {
      setError(`Skipped ${skipped} file(s) that aren't audio.`);
    }
  }, []);

  const moveTrack = (index: number, direction: -1 | 1): void => {
    setTracks((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeTrack = (id: string): void => {
    setTracks((prev) => prev.filter((t) => t.id !== id));
  };

  const clearAll = (): void => {
    generationRef.current += 1;
    setTracks([]);
    setDecoding(null);
    setError(null);
  };

  const transitionSeconds = transition === "gap" ? gap : -crossfade;
  // The joined length, accounting for overlaps capped at half the shorter neighbour
  const totalDuration = tracks.reduce((sum, t, i) => {
    if (i === 0) return t.buffer.duration;
    if (transition === "gap") return sum + gap + t.buffer.duration;
    const overlap = Math.min(crossfade, Math.min(tracks[i - 1].buffer.duration, t.buffer.duration) / 2);
    return sum + t.buffer.duration - overlap;
  }, 0);

  const handleExport = useCallback(
    async (format: ExportFormat, bitrate: number, fadeIn: number, fadeOut: number) => {
      if (tracks.length < 2) return;
      setIsExporting(true);
      setProgress(0);
      setError(null);
      try {
        const joined = concatAudioBuffers(
          tracks.map((t) => t.buffer),
          transition === "gap" ? gap : 0,
          transition === "crossfade" ? crossfade : 0
        );
        const blob = await exportAudioBuffer(getFadedBuffer(joined, fadeIn, fadeOut), format, bitrate, setProgress);
        downloadBlob(blob, outputFileName(tracks[0].file.name, "joined", format));
      } catch (err) {
        setError(decodeErrorMessage(err, "Something went wrong while joining. Please try again."));
      } finally {
        setIsExporting(false);
      }
    },
    [tracks, transition, gap, crossfade]
  );

  const errorBanner = <ErrorBanner message={error} onDismiss={() => setError(null)} />;

  if (tracks.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <FileDropzone
          multiple
          onFilesSelected={(files) => void handleFilesSelected(files)}
          isLoading={isDecoding}
          loadingLabel={decoding ? `Opening ${decoding.done + 1} of ${decoding.total}…` : undefined}
        />
        {errorBanner}
        <AdSlot slot="joiner-empty-state" />
      </div>
    );
  }

  const iconButton =
    "flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-900/5 hover:text-zinc-900 disabled:pointer-events-none disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white";
  const sliderMax = transition === "gap" ? MAX_GAP : MAX_CROSSFADE;
  const sliderValue = transition === "gap" ? gap : crossfade;

  return (
    <ToolWorkspace aside={adsEnabled ? <AdSlot slot="joiner-sidebar" orientation="vertical" /> : undefined}>
      <ReplaceFileDrop
        multiple
        enabled={!isExporting && !isDecoding}
        onFiles={(files) => void handleFilesSelected(files)}
        onReject={setError}
        label="Drop to add tracks"
        hint="They'll be added to the end of the list"
      />

      <div className="glass-card overflow-hidden p-0!">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-900/5 px-5 py-3 dark:border-white/5">
          <p className="text-sm font-semibold text-zinc-900 dark:text-white">
            {tracks.length} {tracks.length === 1 ? "track" : "tracks"}
            <span className="ml-2 font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
              {formatTime(totalDuration)} total
            </span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearAll}
              disabled={isExporting}
              className="rounded-xl px-3 py-2 text-xs font-medium text-zinc-500 transition hover:bg-red-500/5 hover:text-red-600 disabled:opacity-50 dark:text-zinc-400 dark:hover:text-red-400"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => addInputRef.current?.click()}
              disabled={isDecoding}
              aria-busy={isDecoding}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-900/10 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-violet-500/40 hover:text-violet-700 disabled:opacity-50 dark:border-white/10 dark:text-zinc-300 dark:hover:text-violet-300"
            >
              {isDecoding ? (
                <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-violet-500/30 border-t-violet-500" />
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-3.5 w-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              )}
              {decoding ? `Adding ${decoding.done + 1} of ${decoding.total}…` : "Add files"}
            </button>
          </div>
          <input
            ref={addInputRef}
            type="file"
            multiple
            accept={acceptAttribute("audio")}
            tabIndex={-1}
            className="hidden"
            onChange={(e) => {
              void handleFilesSelected(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
        </div>

        <ol className="divide-y divide-zinc-900/5 dark:divide-white/5" aria-label="Tracks in join order">
          {tracks.map((track, i) => (
            <li key={track.id} className="flex items-center gap-3 px-5 py-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 font-mono text-xs font-semibold text-violet-700 dark:text-violet-300">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-white" title={track.file.name}>
                  {track.file.name}
                </p>
                <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {formatTime(track.buffer.duration)} · {formatBytes(track.file.size)}
                </p>
              </div>
              <div className="flex items-center">
                <button type="button" onClick={() => moveTrack(i, -1)} disabled={i === 0} className={iconButton} aria-label={`Move ${track.file.name} up`}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
                  </svg>
                </button>
                <button type="button" onClick={() => moveTrack(i, 1)} disabled={i === tracks.length - 1} className={iconButton} aria-label={`Move ${track.file.name} down`}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => removeTrack(track.id)}
                  className={`${iconButton} hover:bg-red-500/10! hover:text-red-600!`}
                  aria-label={`Remove ${track.file.name}`}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ol>

        <div className="border-t border-zinc-900/5 bg-violet-500/[0.03] px-5 py-4 dark:border-white/5">
          <div role="radiogroup" aria-label="Transition between tracks" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-zinc-900/5 p-1 dark:bg-white/5">
            {(
              [
                { value: "gap", label: "Gap", hint: "Silence between tracks" },
                { value: "crossfade", label: "Crossfade", hint: "Blend each track into the next" },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={transition === option.value}
                title={option.hint}
                onClick={() => setTransition(option.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  transition === option.value
                    ? "bg-white text-violet-700 shadow-sm dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="mb-2.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {transition === "gap" ? "Silence between tracks" : "Crossfade length"}
              <span className="font-mono normal-case tracking-normal text-zinc-900 dark:text-white">
                {sliderValue.toFixed(1)}s
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={sliderMax}
              step={0.1}
              value={sliderValue}
              aria-valuetext={`${sliderValue.toFixed(1)} seconds`}
              onChange={(e) => (transition === "gap" ? setGap : setCrossfade)(Number(e.target.value))}
              className="range-premium w-full"
              style={{ "--fill": `${(sliderValue / sliderMax) * 100}%` } as CSSProperties}
            />
          </label>
        </div>
      </div>

      {tracks.length < 2 ? (
        <p className="glass-card rounded-2xl! px-5 py-4 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Add at least one more file to join — or drop it anywhere on the page.
        </p>
      ) : (
        <ExportPanel
          start={0}
          end={totalDuration}
          fileName={`${tracks.length} tracks, joined in this order${transitionSeconds < 0 ? " with crossfades" : ""}`}
          isExporting={isExporting}
          progress={progress}
          onExport={handleExport}
          actionLabel="Join & Download"
          sampleRate={tracks[0].buffer.sampleRate}
          channels={Math.min(2, Math.max(...tracks.map((t) => t.buffer.numberOfChannels)))}
        />
      )}

      {errorBanner}
    </ToolWorkspace>
  );
};

export default AudioJoiner;
