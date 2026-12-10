"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import FileDropzone from "./FileDropzone";
import WaveformEditor, { type WaveformEditorHandle } from "./WaveformEditor";
import SelectionControls, { type SelectionMode } from "./SelectionControls";
import ExportPanel from "./ExportPanel";
import FileInfoCard from "./FileInfoCard";
import AdSlot, { adsEnabled } from "@/components/ads/AdSlot";
import ToolWorkspace from "@/components/tools/ToolWorkspace";
import ErrorBanner from "@/components/ui/ErrorBanner";
import ReplaceFileDrop from "@/components/ui/ReplaceFileDrop";
import StatusToast from "@/components/ui/StatusToast";
import {
  decodeAudioFile,
  decodeErrorMessage,
  getFadedBuffer,
  removeRange,
  sliceAudioBuffer,
} from "@/lib/audio/decode";
import { exportAudioBuffer, type ExportFormat } from "@/lib/audio/encode";
import { downloadBlob, outputFileName } from "@/lib/utils/download";
import type { Range } from "@/lib/presets";

export interface CutterPreset {
  /** Initial selection length in seconds (defaults to the whole file) */
  selectionLength?: number;
  /** Longest selection the user can drag to, in seconds */
  maxSelection?: number;
  fadeIn?: number;
  fadeOut?: number;
  /** Appended to the downloaded file name, e.g. "ringtone" → song-ringtone.mp3 */
  fileSuffix?: string;
  /** Export formats offered, first one selected (defaults to MP3 and WAV) */
  formats?: ExportFormat[];
  /** A caution shown once the selection passes `seconds`, e.g. an iPhone's ringtone limit */
  lengthWarning?: { seconds: number; message: string };
}

interface MP3CutterProps {
  preset?: CutterPreset;
}

interface LoadedAudio {
  file: File;
  buffer: AudioBuffer;
  /** Distinguishes two loads of the same file, so the waveform starts fresh */
  id: number;
}

const MP3Cutter = ({ preset = {} }: MP3CutterProps) => {
  const [audio, setAudio] = useState<LoadedAudio | null>(null);
  const [range, setRange] = useState<Range>({ start: 0, end: 0 });
  const [mode, setMode] = useState<SelectionMode>("keep");
  const [decodingName, setDecodingName] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<WaveformEditorHandle>(null);
  /** Bumped on every new file or reset, so a slow decode can't land on top of a newer one */
  const requestRef = useRef(0);
  const rangeRef = useRef(range);
  useEffect(() => {
    rangeRef.current = range;
  }, [range]);

  // A capped tool (ringtones) has no use for cutting out the middle of a song
  const allowRemoveMode = !preset.maxSelection;
  const isDecoding = decodingName !== null;

  const initialRangeFor = useCallback(
    (duration: number): Range => {
      const length = Math.min(duration, preset.selectionLength ?? preset.maxSelection ?? duration);
      return { start: 0, end: length };
    },
    [preset.selectionLength, preset.maxSelection]
  );

  const handleFileSelected = useCallback(
    async (selected: File) => {
      const request = ++requestRef.current;
      setError(null);
      setDecodingName(selected.name);
      try {
        const buffer = await decodeAudioFile(selected);
        if (request !== requestRef.current) return;
        setRange(initialRangeFor(buffer.duration));
        setMode("keep");
        setAudio({ file: selected, buffer, id: request });
      } catch (err) {
        if (request !== requestRef.current) return;
        setError(
          decodeErrorMessage(
            err,
            "We couldn't read that file. Try a different file or format (MP3, WAV, M4A, OGG)."
          )
        );
      } finally {
        if (request === requestRef.current) setDecodingName(null);
      }
    },
    [initialRangeFor]
  );

  const handleReset = (): void => {
    requestRef.current += 1;
    setAudio(null);
    setRange({ start: 0, end: 0 });
    setMode("keep");
    setDecodingName(null);
    setError(null);
  };

  /** Edits from the time fields and presets have to reach the waveform too. */
  const handleRangeChange = useCallback((next: Range) => {
    setRange(next);
    editorRef.current?.setRegion(next.start, next.end);
  }, []);

  const handleModeChange = (next: SelectionMode): void => {
    setMode(next);
    if (next !== "remove" || !audio) return;
    // Cutting out (nearly) everything leaves nothing to download — start from the middle fifth
    const { duration } = audio.buffer;
    if (range.end - range.start >= duration * 0.9) {
      handleRangeChange({ start: duration * 0.4, end: duration * 0.6 });
    }
  };

  const handleExport = useCallback(
    async (format: ExportFormat, bitrate: number, fadeIn: number, fadeOut: number) => {
      if (!audio) return;
      setIsExporting(true);
      setProgress(0);
      setError(null);
      try {
        const { start, end } = rangeRef.current;
        const edited =
          mode === "remove"
            ? removeRange(audio.buffer, start, end)
            : sliceAudioBuffer(audio.buffer, start, end);
        const clip = getFadedBuffer(edited, fadeIn, fadeOut);
        const blob = await exportAudioBuffer(clip, format, bitrate, setProgress);
        const suffix = mode === "remove" ? "edited" : (preset.fileSuffix ?? "cut");
        downloadBlob(blob, outputFileName(audio.file.name, suffix, format));
      } catch (err) {
        setError(decodeErrorMessage(err, "Something went wrong while exporting. Please try again."));
      } finally {
        setIsExporting(false);
      }
    },
    [audio, mode, preset.fileSuffix]
  );

  const errorBanner = <ErrorBanner message={error} onDismiss={() => setError(null)} />;

  if (!audio) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <FileDropzone
          onFilesSelected={(files) => void handleFileSelected(files[0])}
          isLoading={isDecoding}
          loadingLabel={decodingName ? `Opening ${decodingName}…` : undefined}
        />
        {errorBanner}
        <AdSlot slot="cutter-empty-state" />
      </div>
    );
  }

  const { file, buffer } = audio;
  const selectionLength = Math.max(0, range.end - range.start);

  return (
    <ToolWorkspace aside={adsEnabled ? <AdSlot slot="cutter-sidebar" orientation="vertical" /> : undefined}>
      <ReplaceFileDrop
        enabled={!isExporting && !isDecoding}
        onFiles={(files) => void handleFileSelected(files[0])}
        onReject={setError}
      />
      <StatusToast message={decodingName ? `Opening ${decodingName}…` : null} />

      <FileInfoCard file={file} buffer={buffer} onReset={handleReset} />

      <WaveformEditor
        key={audio.id}
        ref={editorRef}
        file={file}
        buffer={buffer}
        initialRange={range}
        onRegionChange={(start, end) => setRange({ start, end })}
        maxSelection={preset.maxSelection}
        removeMode={mode === "remove"}
      />

      <SelectionControls
        range={range}
        duration={buffer.duration}
        onChange={handleRangeChange}
        maxSelection={preset.maxSelection}
        mode={mode}
        onModeChange={allowRemoveMode ? handleModeChange : undefined}
      />

      <ExportPanel
        start={range.start}
        end={range.end}
        outputDuration={mode === "remove" ? Math.max(0, buffer.duration - selectionLength) : undefined}
        fileName={file.name}
        isExporting={isExporting}
        progress={progress}
        onExport={handleExport}
        defaultFadeIn={preset.fadeIn}
        defaultFadeOut={preset.fadeOut}
        actionLabel={mode === "remove" ? "Cut Out & Download" : "Cut & Download"}
        sampleRate={buffer.sampleRate}
        channels={buffer.numberOfChannels}
        formats={preset.formats}
        notice={
          preset.lengthWarning && mode === "keep" && selectionLength > preset.lengthWarning.seconds
            ? preset.lengthWarning.message
            : undefined
        }
      />

      {errorBanner}
    </ToolWorkspace>
  );
};

export default MP3Cutter;
