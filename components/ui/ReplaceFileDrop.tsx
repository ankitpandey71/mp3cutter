"use client";

import { MEDIA, isAcceptedFile, type MediaKind } from "@/lib/audio/formats";
import { useWindowFileDrop } from "@/lib/hooks/useWindowFileDrop";

interface ReplaceFileDropProps {
  /** Only listen while a file is open and nothing is being processed */
  enabled: boolean;
  /** Receives the accepted files: just the first one unless `multiple` */
  onFiles: (files: File[]) => void;
  onReject: (message: string) => void;
  kind?: MediaKind;
  multiple?: boolean;
  label?: string;
  hint?: string;
}

/**
 * Once a file is open the dropzone is gone, so without this a second file
 * dropped on the page did nothing at all. Shows a full-page target while a
 * file is dragged over the window and hands over whatever is dropped.
 */
const ReplaceFileDrop = ({
  enabled,
  onFiles,
  onReject,
  kind = "audio",
  multiple = false,
  label,
  hint = "Your current edit will be replaced",
}: ReplaceFileDropProps) => {
  const media = MEDIA[kind];
  const dragging = useWindowFileDrop((files) => {
    const accepted = files.filter((f) => isAcceptedFile(f, kind));
    if (accepted.length === 0) {
      onReject(
        `That isn't ${kind === "video" ? "a video" : "an audio or video"} file — try ${media.formats.slice(0, 4).join(", ")} or similar.`
      );
      return;
    }
    if (multiple && accepted.length < files.length) {
      onReject(`Skipped ${files.length - accepted.length} file(s) that aren't ${media.noun}.`);
    }
    onFiles(multiple ? accepted : accepted.slice(0, 1));
  }, enabled);

  if (!dragging) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-violet-950/25 p-6 backdrop-blur-sm"
    >
      <div className="rounded-3xl border-2 border-dashed border-violet-400 bg-white/95 px-10 py-8 text-center shadow-2xl dark:bg-zinc-900/95">
        <p className="text-lg font-semibold text-zinc-900 dark:text-white">
          {label ?? `Drop to open a different ${media.noun}`}
        </p>
        {hint && <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{hint}</p>}
      </div>
    </div>
  );
};

export default ReplaceFileDrop;
