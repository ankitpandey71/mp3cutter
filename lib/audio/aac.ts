import { AudioFileError, downmixToStereo } from "./decode";
import { aacLcAudioSpecificConfig, muxAacToMp4 } from "./mp4";
import { resampleChannels } from "./resample";

/**
 * AAC encoding for M4R ringtones, through the browser's own encoder
 * (WebCodecs). Chrome and Edge on Windows and Mac, and Safari 26 and later,
 * have one; Firefox and desktop Linux don't, so callers check
 * {@link canEncodeAac} first and offer MP3 instead.
 */

type Progress = (fraction: number) => void;

/** AAC-LC — what iTunes songs and iPhone ringtones use */
const CODEC = "mp4a.40.2";

/** 192 kbps AAC sounds like the source to nearly everyone, and it's the most Windows' encoder offers */
export const AAC_BITRATE_KBPS = 192;
const BITRATES = [192_000, 160_000, 128_000];

export const NO_AAC_MESSAGE =
  "This browser can't create M4R files. Use Chrome or Edge on Windows or Mac, or Safari 26 or later — or download the MP3, which iPhones on iOS 26 and later can use as a ringtone too.";

const ENCODE_FAILED_MESSAGE =
  "Your browser couldn't encode this as M4R. Download the MP3 instead — on iOS 26 and later it works as an iPhone ringtone too.";

const yieldToUi = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const supports = async (config: AudioEncoderConfig): Promise<boolean> => {
  try {
    return (await AudioEncoder.isConfigSupported(config)).supported === true;
  } catch {
    return false;
  }
};

/**
 * The best AAC setup this browser can encode, for audio at `sampleRate` with
 * `channels` (1 or 2). Platform encoders only take 44.1 and 48 kHz, and some
 * only stereo, so the audio's own rate and layout are tried first.
 */
const findConfig = async (sampleRate: number, channels: number): Promise<AudioEncoderConfig | null> => {
  if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") return null;
  const rates = sampleRate % 11025 === 0 ? [44100, 48000] : [48000, 44100];
  const layouts = channels === 1 ? [1, 2] : [2];
  for (const rate of rates) {
    for (const numberOfChannels of layouts) {
      for (const bitrate of BITRATES) {
        const config = { codec: CODEC, sampleRate: rate, numberOfChannels, bitrate };
        if (await supports(config)) return config;
      }
    }
  }
  return null;
};

let support: Promise<boolean> | undefined;

/** Whether this browser can write AAC, and so M4R ringtones. Checked once per page. */
export const canEncodeAac = (): Promise<boolean> => {
  support ??= findConfig(48000, 2).then((config) => config !== null);
  return support;
};

const copyBytes = (source: AllowSharedBufferSource): Uint8Array =>
  ArrayBuffer.isView(source)
    ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength).slice()
    : new Uint8Array(source).slice();

/** ADTS frames carry a 7- or 9-byte header each; an MP4 stores the frames bare. */
const isAdts = (frame: Uint8Array): boolean => frame.length > 9 && frame[0] === 0xff && (frame[1] & 0xf6) === 0xf0;
const stripAdts = (frame: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> => frame.subarray(frame[1] & 0x01 ? 7 : 9);

/**
 * Encodes an AudioBuffer as AAC in an MP4 container — an .m4a file, which
 * with an .m4r name is an iPhone ringtone.
 */
export const encodeM4a = async (input: AudioBuffer, onProgress?: Progress): Promise<Blob> => {
  const source = downmixToStereo(input);
  const config = await findConfig(source.sampleRate, source.numberOfChannels);
  if (!config) throw new AudioFileError(NO_AAC_MESSAGE);
  const { sampleRate, numberOfChannels } = config;

  let planes: Float32Array[] = Array.from({ length: source.numberOfChannels }, (_, c) => source.getChannelData(c));
  let progressStart = 0;
  if (sampleRate !== source.sampleRate) {
    const step = source.sampleRate / sampleRate;
    const length = Math.max(1, Math.floor(source.length / step));
    planes = (await resampleChannels(planes, step, length, (p) => onProgress?.(p * 0.3))).map((p) =>
      p.subarray(0, length)
    );
    progressStart = 0.3;
  }
  // A mono file on an encoder that only takes stereo
  while (planes.length < numberOfChannels) planes.push(planes[0]);
  const total = planes[0].length;

  let frames: Uint8Array<ArrayBuffer>[] = [];
  let description: Uint8Array | undefined;
  let failure: unknown;
  const encoder = new AudioEncoder({
    output: (chunk, metadata) => {
      const bytes = new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      frames.push(bytes);
      const config = metadata?.decoderConfig?.description;
      if (config && !description) description = copyBytes(config);
    },
    error: (error) => {
      failure ??= error;
    },
  });

  try {
    encoder.configure(config);
    // A second of audio per call; the encoder buffers it into 1024-sample frames
    const block = sampleRate;
    for (let i = 0; i < total && failure === undefined; i += block) {
      const n = Math.min(block, total - i);
      const data = new Float32Array(n * numberOfChannels);
      for (let c = 0; c < numberOfChannels; c++) data.set(planes[c].subarray(i, i + n), c * n);
      const audioData = new AudioData({
        format: "f32-planar",
        sampleRate,
        numberOfChannels,
        numberOfFrames: n,
        timestamp: Math.round((i * 1e6) / sampleRate),
        data,
      });
      encoder.encode(audioData);
      audioData.close();
      onProgress?.(progressStart + (1 - progressStart) * 0.95 * ((i + n) / total));
      // Let the encoder catch up instead of queueing the whole song
      do await yieldToUi();
      while (encoder.encodeQueueSize > 2 && failure === undefined);
    }
    if (failure === undefined) await encoder.flush();
  } catch (error) {
    failure ??= error;
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
  if (failure !== undefined || frames.length === 0) throw new AudioFileError(ENCODE_FAILED_MESSAGE);

  if (isAdts(frames[0])) {
    frames = frames.map(stripAdts);
    description = undefined;
  }
  const parts = muxAacToMp4({
    frames,
    audioSpecificConfig: description ?? aacLcAudioSpecificConfig(sampleRate, numberOfChannels),
    sampleRate,
    channels: numberOfChannels,
    presentationSamples: total,
  });
  onProgress?.(1);
  return new Blob(parts, { type: "audio/mp4" });
};
