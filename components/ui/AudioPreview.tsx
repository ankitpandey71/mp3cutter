"use client";

import { useRef } from "react";

interface AudioPreviewProps {
  src: string;
  label: string;
  autoPlay?: boolean;
  /** Seconds to jump to once the file is ready, e.g. just before an edit */
  startAt?: number;
}

/**
 * A native audio player with one repair: Chrome's MediaRecorder writes WebM
 * files with no duration in the header, so the player shows "Infinity" and
 * can't seek. Seeking far past the end makes the browser scan the file and
 * learn the real duration, after which we jump back.
 */
const AudioPreview = ({ src, label, autoPlay = false, startAt = 0 }: AudioPreviewProps) => {
  const ref = useRef<HTMLAudioElement>(null);

  const handleLoadedMetadata = (): void => {
    const el = ref.current;
    if (!el) return;
    if (Number.isFinite(el.duration)) {
      if (startAt > 0) el.currentTime = Math.min(startAt, el.duration);
      return;
    }
    const restore = (): void => {
      if (!Number.isFinite(el.duration)) return;
      el.removeEventListener("durationchange", restore);
      el.removeEventListener("timeupdate", restore);
      el.currentTime = Math.min(Math.max(0, startAt), el.duration);
    };
    el.addEventListener("durationchange", restore);
    el.addEventListener("timeupdate", restore);
    el.currentTime = 1e101;
  };

  return (
    <audio
      ref={ref}
      key={src}
      controls
      preload="metadata"
      autoPlay={autoPlay}
      src={src}
      aria-label={label}
      onLoadedMetadata={handleLoadedMetadata}
      className="w-full"
    />
  );
};

export default AudioPreview;
