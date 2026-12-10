import { AAC_BITRATE_KBPS, encodeM4a } from "./aac";
import { AudioFileError, MP3_SAMPLE_RATES, downmixToStereo, getAudioContext } from "./decode";
import { resampleChannels } from "./resample";

export { downmixToStereo };

/** m4r is AAC in an MP4 container — the iPhone ringtone format */
export type ExportFormat = "mp3" | "wav" | "m4r";

export type EncodeProgress = (fraction: number) => void;

const yieldToUi = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const toInt16 = (sample: number): number => {
  const s = sample > 1 ? 1 : sample < -1 ? -1 : sample || 0;
  return Math.round(s < 0 ? s * 0x8000 : s * 0x7fff);
};

/** The legal MP3 rate closest to `rate`, preferring to keep detail (rounding up). */
const nearestMp3Rate = (rate: number): number =>
  MP3_SAMPLE_RATES.find((r) => r >= rate) ?? 48000;

/**
 * The highest bitrate each MPEG version allows. Asking LAME for more than this
 * fails, so a low sample rate quietly caps what the bitrate buttons mean.
 */
export const maxMp3Bitrate = (sampleRate: number): number =>
  sampleRate >= 32000 ? 320 : sampleRate >= 16000 ? 160 : 64;

const resampleBufferTo = async (
  buffer: AudioBuffer,
  targetRate: number,
  onProgress?: EncodeProgress
): Promise<AudioBuffer> => {
  const step = buffer.sampleRate / targetRate;
  const length = Math.max(1, Math.floor(buffer.length / step));
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  const data = await resampleChannels(channels, step, length, onProgress);
  const out = getAudioContext().createBuffer(buffer.numberOfChannels, length, targetRate);
  data.forEach((d, c) => out.getChannelData(c).set(d.subarray(0, length)));
  return out;
};

/**
 * Encodes an AudioBuffer to an MP3 Blob with LAME.
 *
 * The encoder (~100 KB) is loaded on first use rather than with the page, and
 * samples are converted one 1152-sample frame at a time instead of copying
 * whole channels to 16-bit first — that copy alone cost ~700 MB on an hour of
 * stereo audio.
 */
export const encodeMp3 = async (
  input: AudioBuffer,
  bitrateKbps: number = 192,
  onProgress?: EncodeProgress
): Promise<Blob> => {
  let buffer = downmixToStereo(input);

  // Hi-res rates (88.2/96 kHz…) can't be written as MP3 at all
  let progressStart = 0;
  if (!MP3_SAMPLE_RATES.includes(buffer.sampleRate)) {
    const target = nearestMp3Rate(buffer.sampleRate);
    buffer = await resampleBufferTo(buffer, target, (p) => onProgress?.(p * 0.3));
    progressStart = 0.3;
  }

  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const channels = Math.min(2, buffer.numberOfChannels);
  const { sampleRate } = buffer;
  const bitrate = Math.min(bitrateKbps, maxMp3Bitrate(sampleRate));
  const encoder = new Mp3Encoder(channels, sampleRate, bitrate);

  const left = buffer.getChannelData(0);
  const right = channels === 2 ? buffer.getChannelData(1) : null;
  const blockSize = 1152;
  const leftBlock = new Int16Array(blockSize);
  const rightBlock = new Int16Array(blockSize);
  const chunks: BlobPart[] = [];
  const total = left.length;
  const blocksPerYield = 96;
  let block = 0;

  for (let i = 0; i < total; i += blockSize) {
    const n = Math.min(blockSize, total - i);
    for (let k = 0; k < n; k++) leftBlock[k] = toInt16(left[i + k]);
    if (right) for (let k = 0; k < n; k++) rightBlock[k] = toInt16(right[i + k]);

    const encoded = right
      ? encoder.encodeBuffer(leftBlock.subarray(0, n), rightBlock.subarray(0, n))
      : encoder.encodeBuffer(leftBlock.subarray(0, n));
    if (encoded.length > 0) chunks.push(encoded as unknown as BlobPart);

    if (++block % blocksPerYield === 0) {
      onProgress?.(Math.min(0.99, progressStart + (1 - progressStart) * (i / total)));
      await yieldToUi();
    }
  }

  const end = encoder.flush();
  if (end.length > 0) chunks.push(end as unknown as BlobPart);
  onProgress?.(1);

  return new Blob(chunks, { type: "audio/mpeg" });
};

const isLittleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/** WAV's RIFF header stores sizes as 32-bit numbers, so a data chunk can't pass 4 GB. */
const MAX_WAV_DATA_BYTES = 0xffffffff - 36;

/** Encodes an AudioBuffer to a 16-bit PCM WAV Blob (uncompressed, lossless). */
export const encodeWav = (input: AudioBuffer): Blob => {
  const buffer = downmixToStereo(input);
  const numChannels = buffer.numberOfChannels;
  const { sampleRate } = buffer;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  if (dataSize > MAX_WAV_DATA_BYTES) {
    throw new AudioFileError(
      "That's too long for a WAV file, which tops out at 4 GB. Export it as MP3 instead."
    );
  }

  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeString = (offset: number, str: string): void => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  // Interleave straight into an Int16Array — several times faster than a
  // DataView call per sample, which matters on long recordings
  const samples = new Int16Array(numFrames * numChannels);
  for (let ch = 0; ch < numChannels; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0, j = ch; i < numFrames; i++, j += numChannels) samples[j] = toInt16(data[i]);
  }
  if (!isLittleEndian) {
    const bytes = new Uint8Array(samples.buffer);
    for (let i = 0; i < bytes.length; i += 2) {
      const tmp = bytes[i];
      bytes[i] = bytes[i + 1];
      bytes[i + 1] = tmp;
    }
  }

  return new Blob([header, samples], { type: "audio/wav" });
};

/** Approximate size of the downloaded file, for the export button. */
export const estimateExportBytes = (
  durationSec: number,
  format: ExportFormat,
  bitrateKbps: number,
  sampleRate: number,
  channels: number
): number => {
  const seconds = Math.max(0, durationSec);
  if (format === "wav") return 44 + seconds * sampleRate * Math.min(2, Math.max(1, channels)) * 2;
  if (format === "m4r") return 1000 + (seconds * AAC_BITRATE_KBPS * 1000) / 8;
  return (seconds * Math.min(bitrateKbps, maxMp3Bitrate(sampleRate)) * 1000) / 8;
};

export const exportAudioBuffer = async (
  buffer: AudioBuffer,
  format: ExportFormat,
  bitrateKbps: number,
  onProgress?: EncodeProgress
): Promise<Blob> => {
  try {
    if (format === "wav") {
      const blob = encodeWav(buffer);
      onProgress?.(1);
      return blob;
    }
    if (format === "m4r") return await encodeM4a(buffer, onProgress);
    return await encodeMp3(buffer, bitrateKbps, onProgress);
  } catch (err) {
    if (err instanceof AudioFileError) throw err;
    if (err instanceof RangeError) {
      throw new AudioFileError(
        format === "wav"
          ? "Your device ran out of memory building that WAV. Try MP3, which is about 10× smaller, or export a shorter selection."
          : "Your device ran out of memory while encoding. Close other tabs and try again, or export a shorter selection."
      );
    }
    throw err;
  }
};
