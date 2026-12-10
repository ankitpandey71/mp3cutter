/** Drops only the final extension: "my.song.mp3" → "my.song". */
export const baseName = (name: string): string => name.replace(/\.[^/.]+$/, "");

/**
 * Makes a name every OS will save: no path separators or reserved characters
 * (Windows rejects \ / : * ? " < > |), no control characters, no leading dots
 * (hidden files on macOS/Linux), and a sane length. Falls back to "audio" when
 * nothing usable is left — e.g. for a file literally named ".mp3".
 */
export const safeFileStem = (name: string, maxLength = 100): string => {
  const cleaned = name
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .replace(/[. ]+$/, "");
  const trimmed = Array.from(cleaned).slice(0, maxLength).join("").trim();
  return trimmed || "audio";
};

/** "Song (final).mp3" + "cut" + "mp3" → "Song (final)-cut.mp3" */
export const outputFileName = (sourceName: string, suffix: string, extension: string): string =>
  `${safeFileStem(baseName(sourceName))}-${suffix}.${extension}`;

/**
 * Triggers a browser download for an in-memory Blob.
 *
 * The object URL is revoked on a delay, not straight after click(): Firefox and
 * Safari start the download asynchronously, and revoking first makes it fail
 * with a "file not found" error.
 */
export const downloadBlob = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
