import { extensionOf, isVideoFile } from "@/lib/audio/formats";
import { formatBytes, formatDuration } from "@/lib/utils/formatTime";

/** Thrown for problems we can explain to the visitor, rather than a decoder fault. */
export class AudioFileError extends Error {}

/** Prefers our own explanation over a generic decoder failure message. */
export const decodeErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof AudioFileError ? error.message : fallback;

/** Every rate an MP3 can be written at. */
export const MP3_SAMPLE_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

type AudioContextCtor = new (options?: AudioContextOptions) => AudioContext;

let sharedContext: AudioContext | null = null;

/**
 * The context every buffer in the app is decoded into and created from.
 *
 * Decoding resamples to the context's rate, so the rate is chosen with export in
 * mind: hi-res audio interfaces run the default context at 88.2, 96 or 192 kHz,
 * none of which an MP3 can hold, and a Bluetooth headset in call mode drops it
 * to 16 or 8 kHz — which would decode every song at telephone quality. On those
 * machines decode at 48 kHz instead.
 */
export const getAudioContext = (): AudioContext => {
  if (sharedContext && sharedContext.state !== "closed") return sharedContext;

  const scope = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  const Ctor = scope.AudioContext ?? scope.webkitAudioContext;
  if (!Ctor) {
    throw new AudioFileError(
      "This browser can't process audio — the Web Audio API is missing or switched off. Try a current version of Chrome, Edge, Firefox or Safari."
    );
  }

  let ctx = new Ctor();
  if (ctx.sampleRate < 44100 || !MP3_SAMPLE_RATES.includes(ctx.sampleRate)) {
    try {
      const fixed = new Ctor({ sampleRate: 48000 });
      const previous = ctx;
      ctx = fixed;
      previous.close().catch(() => {});
    } catch {
      // Older engines reject the option; the encoder resamples as a fallback
    }
  }
  sharedContext = ctx;
  return ctx;
};

/**
 * Hard ceiling on what we'll read into memory at all. Below it, the real limit
 * is the decoded size, which is checked against the device in
 * {@link checkMemoryBudget} — a 200 MB video can be fine, a 200 MB MP3 is hours.
 */
export const MAX_FILE_BYTES = 1024 * 1024 * 1024;

/** Files smaller than this can't decode to anything dangerous, so skip the probe. */
const PROBE_MIN_BYTES = 24 * 1024 * 1024;

/**
 * How much decoded audio this tab can reasonably hold. Phones get killed far
 * earlier than desktops, and `deviceMemory` (Chromium only) is the best hint.
 */
const decodeBudgetBytes = (): number => {
  const GB = 1024 * 1024 * 1024;
  if (typeof navigator === "undefined") return 3 * GB;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    userAgentData?: { mobile?: boolean };
  };
  if (nav.deviceMemory) return Math.min(3, Math.max(0.75, nav.deviceMemory * 0.375)) * GB;
  const mobile =
    nav.userAgentData?.mobile ?? /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent ?? "");
  return (mobile ? 1 : 3) * GB;
};

/** Reads just the header to learn a file's length; null when the browser can't tell. */
const probeDuration = (file: File, timeoutMs = 2500): Promise<number | null> =>
  new Promise((resolve) => {
    if (typeof document === "undefined" || typeof URL.createObjectURL !== "function") {
      resolve(null);
      return;
    }
    const url = URL.createObjectURL(file);
    const media = document.createElement(isVideoFile(file) ? "video" : "audio");
    let settled = false;
    const finish = (value: number | null): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      media.removeAttribute("src");
      media.load();
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    media.preload = "metadata";
    media.muted = true;
    media.onloadedmetadata = () =>
      finish(Number.isFinite(media.duration) && media.duration > 0 ? media.duration : null);
    media.onerror = () => finish(null);
    media.src = url;
  });

/**
 * Refuses, with an explanation, a file whose decoded audio would not fit.
 * Without this the tab is simply killed mid-decode ("Aw, Snap!"), which looks
 * like the site is broken. Decoded audio costs 4 bytes per sample per channel.
 */
const checkMemoryBudget = async (file: File, sampleRate: number): Promise<void> => {
  if (file.size < PROBE_MIN_BYTES) return;
  const duration = await probeDuration(file);
  if (!duration) return;

  const bytesPerSecond = sampleRate * 2 * 4;
  const needed = duration * bytesPerSecond + file.size;
  const budget = decodeBudgetBytes();
  if (needed <= budget) return;

  const fitsMinutes = Math.max(5, Math.floor((budget - file.size) / bytesPerSecond / 60 / 5) * 5);
  throw new AudioFileError(
    `This file is ${formatDuration(duration)} long — about ${formatBytes(needed)} once decoded, which is more than a browser tab can safely hold on this device. Split it into parts of about ${fitsMinutes} minutes and edit them one at a time.`
  );
};

/** Works with both the promise and the legacy callback form of decodeAudioData. */
const decodeWith = (ctx: BaseAudioContext, data: ArrayBuffer): Promise<AudioBuffer> =>
  new Promise((resolve, reject) => {
    try {
      const pending = ctx.decodeAudioData(data, resolve, (err) =>
        reject(err ?? new Error("Unable to decode audio data"))
      );
      if (pending && typeof pending.then === "function") pending.then(resolve, reject);
    } catch (err) {
      reject(err);
    }
  });

/** Turns a decoder failure into advice that depends on what the file actually is. */
export const describeDecodeFailure = (file: Pick<File, "name" | "type">, error?: unknown): string => {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? "");
  if (error instanceof RangeError || /memory|allocation/i.test(text)) {
    return "Your device ran out of memory while decoding that file. Close other tabs or apps and try again, or use a shorter file.";
  }
  switch (extensionOf(file.name)) {
    case "wma":
    case "wmv":
    case "asf":
      return "Windows Media (WMA/WMV) files can't be decoded by web browsers. Convert the file to MP3 with a desktop app first.";
    case "amr":
    case "awb":
    case "3gp":
    case "3gpp":
      return "This looks like an AMR/3GP phone recording, which most browsers can't decode. Safari on a Mac or iPhone may open it; otherwise convert it to MP3 or M4A first.";
    case "aif":
    case "aiff":
    case "aifc":
    case "caf":
      return "AIFF and CAF files only open in Safari. Try Safari, or export the file as WAV.";
    case "mkv":
    case "mka":
      return "MKV files only open in Chrome and Edge. Try one of those browsers, or convert the file to MP4.";
    case "opus":
    case "ogg":
    case "oga":
      return "This browser can't decode Ogg/Opus audio (Safari only supports it from version 17). Try Chrome, Edge or Firefox, or update Safari.";
    case "m4a":
    case "m4b":
      return "We couldn't decode that M4A. Files encoded with Apple Lossless (ALAC) only open in Safari — try Safari, or export it as AAC or MP3.";
  }
  if (isVideoFile(file)) {
    return "We couldn't find an audio track this browser can decode in that video. MP4 (AAC) and WEBM work everywhere; for MOV or MKV try Chrome or Edge. A video with no sound has nothing to extract.";
  }
  return "We couldn't decode that file. It may be damaged, or use a codec this browser doesn't support — MP3, WAV, M4A, OGG and FLAC work everywhere.";
};

export const decodeAudioFile = async (file: File): Promise<AudioBuffer> => {
  if (file.size === 0) {
    throw new AudioFileError("That file is empty.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new AudioFileError(
      `That file is ${formatBytes(file.size)}. Files over ${formatBytes(
        MAX_FILE_BYTES
      )} can't be decoded in the browser — trim it first or use a smaller export.`
    );
  }

  const ctx = getAudioContext();
  await checkMemoryBudget(file, ctx.sampleRate);

  let data: ArrayBuffer;
  try {
    data = await file.arrayBuffer();
  } catch {
    // Moved/deleted since it was picked, or a cloud placeholder never downloaded
    throw new AudioFileError(
      "We couldn't read that file from your device. If it lives on a cloud drive (iCloud, Google Drive, OneDrive), download it to the device first, then try again."
    );
  }

  // A suspended context decodes fine. Awaiting resume() here could hang forever
  // when the file arrived by drag-and-drop with no click on the page yet.
  try {
    const decoded = await decodeWith(ctx, data);
    if (!decoded || decoded.length === 0) throw new Error("Decoded to nothing");
    return decoded;
  } catch (err) {
    throw new AudioFileError(describeDecodeFailure(file, err));
  }
};

/** Browsers refuse zero-length buffers, so every helper allocates at least one frame. */
const createBufferLike = (source: AudioBuffer, length: number, channels = source.numberOfChannels) =>
  getAudioContext().createBuffer(channels, Math.max(1, length), source.sampleRate);

/** Returns a new AudioBuffer containing only the [startSec, endSec) slice. */
export const sliceAudioBuffer = (
  buffer: AudioBuffer,
  startSec: number,
  endSec: number
): AudioBuffer => {
  const { sampleRate } = buffer;
  const startSample = Math.min(buffer.length, Math.max(0, Math.floor(startSec * sampleRate)));
  const endSample = Math.min(buffer.length, Math.ceil(endSec * sampleRate));
  const frameCount = Math.max(0, endSample - startSample);

  const sliced = createBufferLike(buffer, frameCount);
  if (frameCount === 0) return sliced;

  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    sliced.getChannelData(channel).set(buffer.getChannelData(channel).subarray(startSample, endSample));
  }
  return sliced;
};

/**
 * Returns the buffer with [startSec, endSec) taken out — "cut out the middle".
 * The two sides are joined with a short equal-power crossfade, so the edit is
 * click-free without an audible dip.
 */
export const removeRange = (
  buffer: AudioBuffer,
  startSec: number,
  endSec: number,
  crossfadeSec = 0.01
): AudioBuffer => {
  const { sampleRate, length } = buffer;
  const a = Math.min(length, Math.max(0, Math.floor(startSec * sampleRate)));
  const b = Math.min(length, Math.max(a, Math.ceil(endSec * sampleRate)));
  const tail = length - b;
  const overlap = Math.min(Math.floor(crossfadeSec * sampleRate), a, tail);
  const outLength = a + tail - overlap;
  const result = createBufferLike(buffer, outLength);
  if (outLength <= 0) return result;

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch);
    const dst = result.getChannelData(ch);
    dst.set(src.subarray(0, a - overlap), 0);
    for (let i = 0; i < overlap; i++) {
      const t = (i + 0.5) / overlap;
      dst[a - overlap + i] =
        src[a - overlap + i] * Math.cos((t * Math.PI) / 2) + src[b + i] * Math.sin((t * Math.PI) / 2);
    }
    dst.set(src.subarray(b + overlap), a);
  }
  return result;
};

export const getFadedBuffer = (
  buffer: AudioBuffer,
  fadeInSec: number,
  fadeOutSec: number
): AudioBuffer => {
  if (!(fadeInSec > 0) && !(fadeOutSec > 0)) return buffer;
  const { sampleRate } = buffer;
  const result = createBufferLike(buffer, buffer.length);
  const fadeInSamples = Math.min(buffer.length, Math.floor(Math.max(0, fadeInSec) * sampleRate));
  const fadeOutSamples = Math.min(buffer.length, Math.floor(Math.max(0, fadeOutSec) * sampleRate));

  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const src = buffer.getChannelData(channel);
    const dst = result.getChannelData(channel);
    dst.set(src);
    for (let i = 0; i < fadeInSamples; i++) {
      dst[i] *= i / fadeInSamples;
    }
    for (let i = 0; i < fadeOutSamples; i++) {
      const idx = dst.length - 1 - i;
      dst[idx] *= i / fadeOutSamples;
    }
  }
  return result;
};

/**
 * Concatenates buffers end to end with optional silence between them.
 * All buffers are decoded by the shared AudioContext, so they share its sample rate;
 * mono inputs are copied to every output channel.
 */
/**
 * Folds surround audio down to stereo. MP3 holds at most two channels, and
 * most players choke on a 6-channel WAV — but simply keeping channels 0 and 1
 * (what a naive encoder does) throws away the centre channel, which is where
 * film and TV put the dialogue. Coefficients follow the Web Audio spec's
 * "speakers" down-mix; the result is scaled down only if it would clip.
 */
export const downmixToStereo = (buffer: AudioBuffer): AudioBuffer => {
  const n = buffer.numberOfChannels;
  if (n <= 2) return buffer;

  const out = getAudioContext().createBuffer(2, Math.max(1, buffer.length), buffer.sampleRate);
  const L = out.getChannelData(0);
  const R = out.getChannelData(1);
  const ch = (i: number): Float32Array => buffer.getChannelData(i);
  const g = Math.SQRT1_2;

  // [weight into L, weight into R] for each input channel
  let weights: [number, number][];
  if (n === 4) {
    // Quad: L R SL SR
    weights = [[0.5, 0], [0, 0.5], [0.5, 0], [0, 0.5]];
  } else if (n === 5) {
    // 5.0: L R C SL SR
    weights = [[1, 0], [0, 1], [g, g], [g, 0], [0, g]];
  } else if (n === 6) {
    // 5.1: L R C LFE SL SR — the LFE is left out, as the spec does
    weights = [[1, 0], [0, 1], [g, g], [0, 0], [g, 0], [0, g]];
  } else {
    // Unknown layout: L, R, centre, then the rest alternated at half level
    weights = Array.from({ length: n }, (_, i): [number, number] => {
      if (i === 0) return [1, 0];
      if (i === 1) return [0, 1];
      if (i === 2) return [g, g];
      return i % 2 === 0 ? [0.5, 0] : [0, 0.5];
    });
  }

  weights.forEach(([wl, wr], i) => {
    if (wl === 0 && wr === 0) return;
    const src = ch(i);
    for (let s = 0; s < src.length; s++) {
      L[s] += src[s] * wl;
      R[s] += src[s] * wr;
    }
  });

  let peak = 0;
  for (let s = 0; s < L.length; s++) {
    peak = Math.max(peak, Math.abs(L[s]), Math.abs(R[s]));
  }
  if (peak > 1) {
    const scale = 0.99 / peak;
    for (let s = 0; s < L.length; s++) {
      L[s] *= scale;
      R[s] *= scale;
    }
  }
  return out;
};

/**
 * Joins buffers end to end. `gapSec` inserts silence between them; a positive
 * `crossfadeSec` overlaps neighbours instead, with an equal-power fade (the
 * gap is ignored then). Each overlap is capped at half the shorter neighbour,
 * so a short clip is never swallowed whole by the transition.
 */
export const concatAudioBuffers = (
  buffers: AudioBuffer[],
  gapSec = 0,
  crossfadeSec = 0
): AudioBuffer => {
  if (buffers.length === 0) throw new AudioFileError("Add at least one file to join.");
  // Surround files would otherwise get stereo tracks copied into their centre and rear channels
  const prepared = buffers.map((b) => (b.numberOfChannels > 2 ? downmixToStereo(b) : b));
  const { sampleRate } = prepared[0];
  const numChannels = prepared.reduce((max, b) => Math.max(max, b.numberOfChannels), 1);
  const crossfading = crossfadeSec > 0;
  const gapSamples = crossfading ? 0 : Math.max(0, Math.floor(gapSec * sampleRate));
  const overlaps = prepared.map((b, i) =>
    i === 0 || !crossfading
      ? 0
      : Math.min(Math.floor(crossfadeSec * sampleRate), Math.floor(Math.min(prepared[i - 1].length, b.length) / 2))
  );
  const totalLength =
    prepared.reduce((sum, b) => sum + b.length, 0) +
    gapSamples * (prepared.length - 1) -
    overlaps.reduce((sum, o) => sum + o, 0);

  const result = getAudioContext().createBuffer(numChannels, Math.max(1, totalLength), sampleRate);

  let offset = 0;
  prepared.forEach((buffer, index) => {
    const overlap = overlaps[index];
    const start = offset - overlap;
    for (let channel = 0; channel < numChannels; channel++) {
      const source = buffer.getChannelData(Math.min(channel, buffer.numberOfChannels - 1));
      const target = result.getChannelData(channel);
      for (let i = 0; i < overlap; i++) {
        const t = ((i + 0.5) / overlap) * (Math.PI / 2);
        const mixed = target[start + i] * Math.cos(t) + source[i] * Math.sin(t);
        target[start + i] = Math.max(-1, Math.min(1, mixed));
      }
      target.set(overlap > 0 ? source.subarray(overlap) : source, start + overlap);
    }
    offset = start + buffer.length + gapSamples;
  });

  return result;
};
