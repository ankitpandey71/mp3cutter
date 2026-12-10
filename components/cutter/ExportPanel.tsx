"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import { AAC_BITRATE_KBPS, NO_AAC_MESSAGE, canEncodeAac } from "@/lib/audio/aac";
import { estimateExportBytes, maxMp3Bitrate, type ExportFormat } from "@/lib/audio/encode";
import { formatBytes, formatTime } from "@/lib/utils/formatTime";

interface ExportPanelProps {
  start: number;
  end: number;
  /** Length of the file that gets written, when it isn't end − start (a speed change, a cut-out middle) */
  outputDuration?: number;
  fileName: string;
  isExporting: boolean;
  progress: number;
  onExport: (format: ExportFormat, bitrate: number, fadeIn: number, fadeOut: number) => void;
  defaultFadeIn?: number;
  defaultFadeOut?: number;
  actionLabel?: string;
  showFades?: boolean;
  /** Upper bound for each fade slider, in seconds */
  fadeLimit?: number;
  /** Used for the file-size estimate and to cap the bitrate at low sample rates */
  sampleRate?: number;
  channels?: number;
  /** The formats offered, in order; the first is selected to start with */
  formats?: ExportFormat[];
  /** A caution shown above the download button, e.g. that the clip is too long for an iPhone */
  notice?: string;
}

const DEFAULT_FORMATS: ExportFormat[] = ["mp3", "wav"];

const FORMAT_HINTS: Record<ExportFormat, string> = {
  mp3: "Compressed — plays everywhere",
  m4r: "iPhone ringtone format (AAC)",
  wav: "Uncompressed, lossless — about 10× bigger",
};

/** Spelled out so Tailwind sees each class */
const FORMAT_COLUMNS: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };

const BITRATES = [128, 192, 256, 320];

const BITRATE_HINTS: Record<number, string> = {
  128: "Smallest file — fine for speech and podcasts",
  192: "Good quality for music — a sensible default",
  256: "High quality",
  320: "Highest MP3 quality — biggest file",
};

const ExportPanel = ({
  start,
  end,
  outputDuration,
  fileName,
  isExporting,
  progress,
  onExport,
  defaultFadeIn = 0,
  defaultFadeOut = 0,
  actionLabel = "Cut & Download",
  showFades = true,
  fadeLimit = 5,
  sampleRate = 44100,
  channels = 2,
  formats = DEFAULT_FORMATS,
  notice,
}: ExportPanelProps) => {
  const [format, setFormat] = useState<ExportFormat>(formats[0] ?? "mp3");
  // null until the browser has answered whether it can encode AAC
  const [aacSupported, setAacSupported] = useState<boolean | null>(null);
  const offersM4r = formats.includes("m4r");
  const [bitrate, setBitrate] = useState(192);
  const [fadeIn, setFadeIn] = useState(defaultFadeIn);
  const [fadeOut, setFadeOut] = useState(defaultFadeOut);
  const id = useId();

  useEffect(() => {
    if (!offersM4r) return;
    let cancelled = false;
    void canEncodeAac().then((supported) => {
      if (!cancelled) setAacSupported(supported);
    });
    return () => {
      cancelled = true;
    };
  }, [offersM4r]);

  const duration = Math.max(0, outputDuration ?? end - start);
  const maxFade = showFades ? Math.max(0, Math.min(fadeLimit, duration / 2)) : 0;
  // A slider value can outlive a shrinking selection; show and use what will actually apply
  const appliedFadeIn = Math.min(fadeIn, maxFade);
  const appliedFadeOut = Math.min(fadeOut, maxFade);
  const bitrateCap = maxMp3Bitrate(sampleRate);
  const estimate = estimateExportBytes(duration, format, bitrate, sampleRate, channels);

  const fillOf = (value: number): CSSProperties =>
    ({ "--fill": `${maxFade > 0 ? (value / maxFade) * 100 : 0}%` }) as CSSProperties;
  const labelClass =
    "mb-2.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400";
  const segment = (active: boolean): string =>
    `rounded-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${
      active
        ? "bg-white text-violet-700 shadow-sm dark:bg-zinc-800 dark:text-white"
        : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
    }`;

  return (
    <div className="glass-card w-full p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white">Export settings</h2>
          <p className="mt-1 max-w-xs truncate text-sm text-zinc-500 sm:max-w-sm dark:text-zinc-400" title={fileName}>
            {fileName}
          </p>
        </div>
        <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 font-mono text-xs font-medium text-violet-700 dark:text-violet-300">
          {formatTime(duration)} {outputDuration === undefined ? "clip" : "result"}
        </span>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <span className={labelClass} id={`${id}-format`}>
            Format
          </span>
          <div
            role="group"
            aria-labelledby={`${id}-format`}
            className={`grid ${FORMAT_COLUMNS[formats.length] ?? "grid-cols-3"} gap-1 rounded-xl bg-zinc-900/5 p-1 dark:bg-white/5`}
          >
            {formats.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                disabled={f === "m4r" && aacSupported !== true}
                aria-pressed={format === f}
                title={f === "m4r" && aacSupported === false ? NO_AAC_MESSAGE : FORMAT_HINTS[f]}
                className={`${segment(format === f)} px-2 py-2 text-sm font-semibold uppercase`}
              >
                {f}
              </button>
            ))}
          </div>
          {offersM4r && aacSupported === false && (
            <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              M4R needs Chrome or Edge on Windows or Mac, or Safari 26+. The MP3 works as an iPhone ringtone on iOS 26
              and later.
            </p>
          )}
        </div>

        <div className={`transition-opacity ${format !== "mp3" ? "opacity-40" : ""}`}>
          <span className={labelClass} id={`${id}-bitrate`}>
            <span>
              Bitrate <span className="font-mono normal-case tracking-normal">kbps</span>
            </span>
          </span>
          <div role="group" aria-labelledby={`${id}-bitrate`} className="grid grid-cols-4 gap-1 rounded-xl bg-zinc-900/5 p-1 dark:bg-white/5">
            {BITRATES.map((b) => (
              <button
                key={b}
                type="button"
                disabled={format !== "mp3" || b > bitrateCap}
                onClick={() => setBitrate(b)}
                aria-pressed={bitrate === b}
                title={BITRATE_HINTS[b]}
                className={`${segment(bitrate === b)} px-1 py-2 font-mono text-xs font-semibold`}
              >
                {b}
              </button>
            ))}
          </div>
          {format === "mp3" && bitrate > bitrateCap && (
            <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-400">
              This audio&apos;s sample rate limits MP3 to {bitrateCap} kbps.
            </p>
          )}
        </div>

        {showFades && (
          <>
            <label className="block">
              <span className={labelClass}>
                Fade in{" "}
                <span className="font-mono normal-case tracking-normal text-zinc-900 dark:text-white">
                  {appliedFadeIn.toFixed(1)}s
                </span>
              </span>
              <input
                type="range"
                min={0}
                max={maxFade}
                step={0.1}
                value={appliedFadeIn}
                disabled={maxFade <= 0}
                onChange={(e) => setFadeIn(Number(e.target.value))}
                className="range-premium w-full"
                style={fillOf(appliedFadeIn)}
              />
            </label>

            <label className="block">
              <span className={labelClass}>
                Fade out{" "}
                <span className="font-mono normal-case tracking-normal text-zinc-900 dark:text-white">
                  {appliedFadeOut.toFixed(1)}s
                </span>
              </span>
              <input
                type="range"
                min={0}
                max={maxFade}
                step={0.1}
                value={appliedFadeOut}
                disabled={maxFade <= 0}
                onChange={(e) => setFadeOut(Number(e.target.value))}
                className="range-premium w-full"
                style={fillOf(appliedFadeOut)}
              />
            </label>
          </>
        )}
      </div>

      {notice && (
        <p role="status" className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {notice}
        </p>
      )}

      <button
        type="button"
        disabled={isExporting || duration <= 0}
        aria-busy={isExporting}
        onClick={() => onExport(format, Math.min(bitrate, bitrateCap), appliedFadeIn, appliedFadeOut)}
        className="btn-primary mt-7 w-full overflow-hidden px-6 py-4 text-base"
      >
        {isExporting && (
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 bg-white/15 transition-all"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        )}
        <span className="relative flex items-center gap-2">
          {isExporting ? (
            <>
              <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Processing… {Math.round(progress * 100)}%
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              {actionLabel} {format.toUpperCase()}
            </>
          )}
        </span>
      </button>
      <p className="mt-2.5 text-center text-xs text-zinc-500 dark:text-zinc-400">
        {duration > 0 ? (
          <>
            About <span className="font-medium text-zinc-700 dark:text-zinc-300">{formatBytes(estimate)}</span> ·{" "}
            {format === "mp3"
              ? `MP3 ${Math.min(bitrate, bitrateCap)} kbps`
              : format === "m4r"
                ? `M4R ringtone · AAC ${AAC_BITRATE_KBPS} kbps`
                : "16-bit WAV"}
          </>
        ) : (
          "Select a part of the audio to export"
        )}
      </p>
    </div>
  );
};

export default ExportPanel;
