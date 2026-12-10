"use client";

import { useCallback, useId, useRef, useState } from "react";
import { MAX_FILE_BYTES } from "@/lib/audio/decode";
import { MEDIA, acceptAttribute, isAcceptedFile, type MediaKind } from "@/lib/audio/formats";
import { useWindowFileDrop } from "@/lib/hooks/useWindowFileDrop";
import { formatBytes } from "@/lib/utils/formatTime";

export type { MediaKind } from "@/lib/audio/formats";

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  multiple?: boolean;
  isLoading?: boolean;
  /** Replaces the "Decoding…" text while busy, e.g. "Listening to your track…" */
  loadingLabel?: string;
  kind?: MediaKind;
  /** Replaces "Drop your audio file here", e.g. "Drop your M4A file here" */
  label?: string;
}

// Decorative equalizer bar heights
const BARS = [40, 70, 55, 90, 65, 100, 75, 50, 85, 60, 95, 45, 70, 55, 80];

const FileDropzone = ({
  onFilesSelected,
  multiple = false,
  isLoading = false,
  loadingLabel,
  kind = "audio",
  label,
}: FileDropzoneProps) => {
  const [rejection, setRejection] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const media = MEDIA[kind];

  const handleFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const picked = multiple ? files : [files[0]];
      const rightType = picked.filter((file) => isAcceptedFile(file, kind));
      const accepted = rightType.filter((file) => file.size <= MAX_FILE_BYTES);

      // Report the first problem that applies, rather than stacking messages
      if (rightType.length < picked.length) {
        setRejection(
          rightType.length === 0 && picked.length === 1
            ? `“${picked[0].name}” isn't ${kind === "video" ? "a video" : "an audio or video"} file. Try ${media.formats.slice(0, 4).join(", ")} or similar.`
            : `Some files were skipped — please choose ${media.noun} files only (${media.formats.join(", ")}).`
        );
      } else if (accepted.length < rightType.length) {
        setRejection(`Files over ${formatBytes(MAX_FILE_BYTES)} can't be opened in the browser.`);
      } else {
        setRejection(null);
      }

      if (accepted.length > 0) onFilesSelected(accepted);
    },
    [onFilesSelected, multiple, kind, media]
  );

  // While waiting for a file, a drop anywhere on the page counts
  const isDragging = useWindowFileDrop(handleFiles, !isLoading);

  const openPicker = (): void => {
    if (!isLoading) inputRef.current?.click();
  };

  const title = isLoading
    ? (loadingLabel ?? `Decoding your ${media.noun}…`)
    : isDragging
      ? "Release to load"
      : (label ?? `Drop your ${media.noun} ${multiple ? "files" : "file"} here`);

  return (
    <div
      role="button"
      tabIndex={isLoading ? -1 : 0}
      aria-disabled={isLoading}
      aria-busy={isLoading}
      aria-describedby={hintId}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPicker();
        }
      }}
      onClick={openPicker}
      className={`glass-card group flex w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-[2rem]! p-10 text-center outline-none transition duration-300 focus-visible:ring-2 focus-visible:ring-violet-500 sm:p-16 ${
        isLoading ? "cursor-progress" : "cursor-pointer"
      } ${isDragging ? "scale-[1.01] ring-2 ring-violet-500" : isLoading ? "" : "hover:-translate-y-0.5"}`}
    >
      {/* Gradient border glow on hover / drag */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 rounded-[2rem] bg-linear-to-br from-violet-500/10 via-transparent to-fuchsia-500/10 transition-opacity duration-300 ${
          isDragging ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      />

      <input
        ref={inputRef}
        type="file"
        accept={acceptAttribute(kind)}
        multiple={multiple}
        tabIndex={-1}
        className="hidden"
        onChange={(e) => {
          handleFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      <div aria-hidden className="relative flex h-16 items-end gap-1">
        {BARS.map((h, i) => (
          <span
            key={i}
            className={`w-1.5 rounded-full bg-linear-to-t from-violet-600 to-fuchsia-400 ${
              isLoading || isDragging ? "animate-eq" : "opacity-70 group-hover:animate-eq"
            }`}
            style={{ height: `${h}%`, animationDelay: `${i * 80}ms` }}
          />
        ))}
      </div>

      <div className="relative" aria-live="polite">
        <p className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">{title}</p>
        {!isLoading && (
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            or{" "}
            <span className="font-medium text-violet-600 underline-offset-4 group-hover:underline dark:text-violet-400">
              browse your device
            </span>
          </p>
        )}
      </div>

      <div className="relative flex flex-wrap justify-center gap-1.5">
        {media.formats.map((f) => (
          <span
            key={f}
            className="rounded-md border border-zinc-900/10 bg-white/60 px-2 py-0.5 font-mono text-[11px] text-zinc-500 dark:border-white/10 dark:bg-white/5 dark:text-zinc-400"
          >
            {f}
          </span>
        ))}
      </div>

      {rejection && (
        <p
          role="alert"
          className="relative rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300"
        >
          {rejection}
        </p>
      )}

      <p id={hintId} className="relative flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-500">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-3.5 w-3.5 text-emerald-500">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
        </svg>
        Processed locally — never uploaded to a server
      </p>
    </div>
  );
};

export default FileDropzone;
