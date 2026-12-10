"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import FileDropzone from "@/components/cutter/FileDropzone";
import ExportPanel from "@/components/cutter/ExportPanel";
import FileInfoCard from "@/components/cutter/FileInfoCard";
import AdSlot, { adsEnabled } from "@/components/ads/AdSlot";
import ToolWorkspace from "@/components/tools/ToolWorkspace";
import AudioPreview from "@/components/ui/AudioPreview";
import ErrorBanner from "@/components/ui/ErrorBanner";
import ReplaceFileDrop from "@/components/ui/ReplaceFileDrop";
import StatusToast from "@/components/ui/StatusToast";
import { decodeAudioFile, decodeErrorMessage, getFadedBuffer } from "@/lib/audio/decode";
import { encodeWav, exportAudioBuffer, type ExportFormat } from "@/lib/audio/encode";
import { useObjectUrls } from "@/lib/hooks/useObjectUrls";
import { downloadBlob, outputFileName } from "@/lib/utils/download";
import { defaultSettings, effectConfigs, type EffectId, type EffectSettings } from "./effects";

interface AudioProcessorProps {
  effect: EffectId;
  /** Skip the dropzone and start with this file (used by the voice recorder) */
  initialFile?: File;
  onReset?: () => void;
  /** Dropzone heading for single-format pages, e.g. "Drop your M4A file here" */
  dropLabel?: string;
}

interface LoadedAudio {
  file: File;
  buffer: AudioBuffer;
  /** Plays the untouched file for comparison */
  url: string;
}

interface ProcessedResult {
  key: string;
  /** The decoded file it was made from — a late result must never apply to a newer file */
  source: AudioBuffer;
  buffer: AudioBuffer;
}

const settingsKey = (settings: EffectSettings): string => JSON.stringify(settings);

const AudioProcessor = ({ effect, initialFile, onReset, dropLabel }: AudioProcessorProps) => {
  const config = effectConfigs[effect];
  const [audio, setAudio] = useState<LoadedAudio | null>(null);
  const [settings, setSettings] = useState<EffectSettings>(() => defaultSettings(config));
  const [preview, setPreview] = useState<{ url: string; summary?: string; key: string } | null>(null);
  const [decodingName, setDecodingName] = useState<string | null>(null);
  const [previewProgress, setPreviewProgress] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  /** Length of the processed result for the current settings, once known */
  const [processedMeta, setProcessedMeta] = useState<{
    key: string;
    source: AudioBuffer;
    duration: number;
  } | null>(null);
  const urls = useObjectUrls();
  const cacheRef = useRef<ProcessedResult | null>(null);
  const originalUrlRef = useRef<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  /** Bumped by every new file and reset; stale decodes and previews check it */
  const generationRef = useRef(0);
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const isDecoding = decodingName !== null;
  const isPreviewing = previewProgress !== null;

  /** Swaps the preview, releasing the previous one's audio from memory. */
  const showPreview = useCallback(
    (next: { url: string; summary?: string; key: string } | null) => {
      urls.revoke(previewUrlRef.current);
      previewUrlRef.current = next?.url ?? null;
      setPreview(next);
    },
    [urls]
  );

  const showAudio = useCallback(
    (next: LoadedAudio | null) => {
      urls.revoke(originalUrlRef.current);
      originalUrlRef.current = next?.url ?? null;
      setAudio(next);
    },
    [urls]
  );

  const handleFile = useCallback(
    async (selected: File) => {
      const generation = ++generationRef.current;
      setError(null);
      setDecodingName(selected.name);
      try {
        const buffer = await decodeAudioFile(selected);
        if (generation !== generationRef.current) return;
        cacheRef.current = null;
        setProcessedMeta(null);
        showPreview(null);
        showAudio({ file: selected, buffer, url: urls.create(selected) });
      } catch (err) {
        if (generation !== generationRef.current) return;
        setError(
          decodeErrorMessage(
            err,
            config.kind === "video"
              ? "We couldn't read the audio track from that video. Try an MP4 or WEBM file."
              : "We couldn't read that file. Try a different file or format (MP3, WAV, M4A, OGG)."
          )
        );
      } finally {
        if (generation === generationRef.current) setDecodingName(null);
      }
    },
    [config.kind, showPreview, showAudio, urls]
  );

  const initialFileHandled = useRef(false);
  useEffect(() => {
    if (initialFile && !initialFileHandled.current) {
      initialFileHandled.current = true;
      void handleFile(initialFile);
    }
  }, [initialFile, handleFile]);

  const handleReset = (): void => {
    generationRef.current += 1;
    cacheRef.current = null;
    setProcessedMeta(null);
    showPreview(null);
    showAudio(null);
    setDecodingName(null);
    setPreviewProgress(null);
    setError(null);
    onReset?.();
  };

  const updateSetting = (key: string, value: number | boolean): void => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    showPreview(null);
  };

  /** Runs the effect, reusing the last result when settings haven't changed. */
  const getProcessed = async (
    buffer: AudioBuffer,
    current: EffectSettings,
    onProgress?: (p: number) => void
  ): Promise<AudioBuffer> => {
    if (!config.process) return buffer;
    const key = settingsKey(current);
    const cached = cacheRef.current;
    if (cached?.key === key && cached.source === buffer) return cached.buffer;
    const result = await config.process(buffer, current, onProgress);
    cacheRef.current = { key, source: buffer, buffer: result };
    setProcessedMeta({ key, source: buffer, duration: result.duration });
    return result;
  };

  const handlePreview = async (): Promise<void> => {
    if (!audio) return;
    const generation = generationRef.current;
    const current = settings;
    setPreviewProgress(0);
    setError(null);
    try {
      const processed = await getProcessed(audio.buffer, current, (p) => setPreviewProgress(p));
      // The file changed, or a slider moved while this was running: this result is stale
      if (generation !== generationRef.current || settingsKey(settingsRef.current) !== settingsKey(current)) return;
      showPreview({
        url: urls.create(encodeWav(processed)),
        key: settingsKey(current),
        summary: config.describe?.(audio.buffer, processed, current),
      });
    } catch (err) {
      if (generation === generationRef.current) {
        setError(decodeErrorMessage(err, "Something went wrong while processing. Please try again."));
      }
    } finally {
      if (generation === generationRef.current) setPreviewProgress(null);
    }
  };

  const handleExport = async (
    format: ExportFormat,
    bitrate: number,
    fadeIn: number,
    fadeOut: number
  ): Promise<void> => {
    if (!audio) return;
    setIsExporting(true);
    setProgress(0);
    setError(null);
    // Heavy effects get the first half of the progress bar, encoding the rest
    const alreadyDone =
      processedMeta?.key === settingsKey(settings) && processedMeta.source === audio.buffer;
    const split = config.process && !alreadyDone ? 0.5 : 0;
    try {
      const processed = await getProcessed(audio.buffer, settings, (p) => setProgress(p * split));
      const faded = getFadedBuffer(processed, fadeIn, fadeOut);
      const blob = await exportAudioBuffer(faded, format, bitrate, (p) =>
        setProgress(split + p * (1 - split))
      );
      downloadBlob(blob, outputFileName(audio.file.name, config.fileSuffix, format));
    } catch (err) {
      setError(decodeErrorMessage(err, "Something went wrong while exporting. Please try again."));
    } finally {
      setIsExporting(false);
    }
  };

  const errorBanner = <ErrorBanner message={error} onDismiss={() => setError(null)} />;

  if (!audio) {
    if (initialFile) {
      return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <p className="glass-card p-6 text-center text-sm text-zinc-600 dark:text-zinc-400" role="status">
            {isDecoding ? "Preparing your recording…" : "Couldn't load the recording."}
          </p>
          {errorBanner}
          {!isDecoding && (
            <button type="button" onClick={handleReset} className="btn-primary mx-auto px-5 py-2.5 text-sm">
              Back to the recorder
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <FileDropzone
          kind={config.kind}
          label={dropLabel}
          onFilesSelected={(files) => void handleFile(files[0])}
          isLoading={isDecoding}
          loadingLabel={decodingName ? `Opening ${decodingName}…` : undefined}
        />
        {errorBanner}
        <AdSlot slot={`${effect}-empty-state`} />
      </div>
    );
  }

  const { file, buffer } = audio;
  const labelClass =
    "mb-2.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400";
  const outputDuration =
    processedMeta?.key === settingsKey(settings) && processedMeta.source === buffer
      ? processedMeta.duration
      : config.expectedDuration?.(buffer.duration, settings);
  const previewIsCurrent = preview?.key === settingsKey(settings);

  return (
    <ToolWorkspace aside={adsEnabled ? <AdSlot slot={`${effect}-sidebar`} orientation="vertical" /> : undefined}>
      {!initialFile && (
        <ReplaceFileDrop
          kind={config.kind}
          enabled={!isExporting && !isDecoding && !isPreviewing}
          onFiles={(files) => void handleFile(files[0])}
          onReject={setError}
        />
      )}
      <StatusToast message={decodingName ? `Opening ${decodingName}…` : null} />

      <FileInfoCard file={file} buffer={buffer} onReset={handleReset} />

      <div className="glass-card flex flex-col gap-5 p-6">
        {config.controls.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2">
            {config.controls.map((control) => {
              if (control.type === "toggle") {
                const checked = settings[control.key] as boolean;
                const switchId = `${effect}-${control.key}`;
                const hintId = `${switchId}-hint`;
                return (
                  <div key={control.key} className="flex items-start gap-3">
                    <button
                      id={switchId}
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      aria-describedby={hintId}
                      onClick={() => updateSetting(control.key, !checked)}
                      className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                        checked ? "bg-linear-to-r from-violet-500 to-fuchsia-500" : "bg-zinc-900/10 dark:bg-white/10"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          checked ? "translate-x-5" : ""
                        }`}
                      />
                    </button>
                    <div>
                      <label htmlFor={switchId} className="block cursor-pointer text-sm font-medium text-zinc-900 dark:text-white">
                        {control.label}
                      </label>
                      <span id={hintId} className="block text-xs text-zinc-500 dark:text-zinc-400">
                        {control.hint}
                      </span>
                    </div>
                  </div>
                );
              }
              const value = settings[control.key] as number;
              const disabled = control.disabledBy ? Boolean(settings[control.disabledBy]) : false;
              const fill = ((value - control.min) / (control.max - control.min)) * 100;
              return (
                <label key={control.key} className={`block transition-opacity ${disabled ? "opacity-40" : ""}`}>
                  <span className={labelClass}>
                    {control.label}
                    <span className="font-mono normal-case tracking-normal text-zinc-900 dark:text-white">
                      {control.format(value)}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    value={value}
                    disabled={disabled}
                    aria-valuetext={control.format(value)}
                    onChange={(e) => updateSetting(control.key, Number(e.target.value))}
                    className="range-premium w-full"
                    style={{ "--fill": `${fill}%` } as CSSProperties}
                  />
                </label>
              );
            })}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className={labelClass}>Original</span>
            <AudioPreview src={audio.url} label="Original audio" />
          </div>
          {config.process && (
            <div>
              <span className={labelClass}>Result</span>
              {preview && previewIsCurrent ? (
                <AudioPreview src={preview.url} label="Processed audio preview" autoPlay />
              ) : (
                <button
                  type="button"
                  onClick={handlePreview}
                  disabled={isPreviewing || isExporting}
                  aria-busy={isPreviewing}
                  className="flex h-[54px] w-full items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/5 text-sm font-semibold text-violet-700 transition hover:bg-violet-500/10 disabled:opacity-60 dark:text-violet-300"
                >
                  {isPreviewing ? (
                    <>
                      <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-violet-500/30 border-t-violet-500" />
                      Processing… {previewProgress > 0 ? `${Math.round(previewProgress * 100)}%` : ""}
                    </>
                  ) : (
                    <>
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="h-4 w-4">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                      Preview result
                    </>
                  )}
                </button>
              )}
              {preview?.summary && previewIsCurrent && (
                <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400" role="status">
                  {preview.summary}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <ExportPanel
        start={0}
        end={buffer.duration}
        outputDuration={outputDuration}
        fileName={file.name}
        isExporting={isExporting}
        progress={progress}
        onExport={handleExport}
        actionLabel={config.actionLabel}
        showFades={Boolean(config.fades)}
        fadeLimit={config.fades?.limit}
        defaultFadeIn={config.fades?.fadeIn}
        defaultFadeOut={config.fades?.fadeOut}
        sampleRate={buffer.sampleRate}
        channels={buffer.numberOfChannels}
      />

      {errorBanner}
    </ToolWorkspace>
  );
};

export default AudioProcessor;
