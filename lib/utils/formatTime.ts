/**
 * Splits seconds into whole minutes and a seconds remainder *after* rounding to
 * `decimals`, so 59.999 reads as 01:00.00 rather than the impossible 00:60.00.
 */
const splitMinutes = (seconds: number, decimals: number): [number, string] => {
  const scale = Math.pow(10, decimals);
  const rounded = Math.round(seconds * scale) / scale;
  const mins = Math.floor(rounded / 60);
  const secs = rounded - mins * 60;
  const width = decimals > 0 ? decimals + 3 : 2;
  return [mins, secs.toFixed(decimals).padStart(width, "0")];
};

export const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00.00";
  const [mins, secs] = splitMinutes(seconds, 2);
  return `${mins.toString().padStart(2, "0")}:${secs}`;
};

export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
};

/** Human length for messages: "45 s", "3 min 05 s", "2 h 07 min". */
export const formatDuration = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0 s";
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h} h ${m.toString().padStart(2, "0")} min`;
  if (m > 0) return `${m} min ${s.toString().padStart(2, "0")} s`;
  return `${s} s`;
};

/** `mm:ss.mmm` — the editable, millisecond-accurate form used by the time inputs. */
export const formatPrecise = (seconds: number): string => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const [mins, secs] = splitMinutes(safe, 3);
  return `${mins.toString().padStart(2, "0")}:${secs}`;
};

/**
 * Parses what someone can reasonably type into a time field:
 * `1:23.456`, `01:23`, `83.456`, `83`, `.5`, and `1:02:03` for long recordings.
 * Returns null when the text isn't a time, so the caller can reject the edit.
 */
export const parseTime = (input: string): number | null => {
  const trimmed = input.trim().replace(",", ".");
  if (!trimmed) return null;

  const parts = trimmed.split(":");
  if (parts.length > 3) return null;

  // Only the last part may carry a fraction; the others must be whole numbers
  for (let i = 0; i < parts.length - 1; i++) {
    if (!/^\d+$/.test(parts[i])) return null;
  }
  const last = parts[parts.length - 1];
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(last)) return null;

  // Minutes and seconds beyond the first unit must stay inside their range
  if (parts.length > 1 && Number(last) >= 60) return null;
  if (parts.length === 3 && Number(parts[1]) >= 60) return null;

  const seconds = parts.reduce((total, part) => total * 60 + Number(part), 0);
  return Number.isFinite(seconds) ? seconds : null;
};
