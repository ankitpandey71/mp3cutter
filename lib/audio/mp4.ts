/**
 * A minimal MP4 (ISO BMFF) writer for a single AAC track — which is all an
 * .m4a file or an iPhone .m4r ringtone is.
 *
 * The layout follows what ffmpeg's "ipod" muxer writes, since that's what
 * iTunes and Finder are known to accept: an "M4A " brand, the movie header
 * (moov) before the audio (mdat) so nothing has to be patched afterwards, an
 * esds carrying the decoder's AudioSpecificConfig, and the audio grouped into
 * chunks of a second or so. Creation times are left at zero, so the same
 * audio always produces the same bytes.
 */

export interface AacTrack {
  /** Raw AAC frames (no ADTS headers), each holding 1024 samples per channel */
  frames: Uint8Array<ArrayBuffer>[];
  /** AudioSpecificConfig — tells the decoder the profile, sample rate and channels */
  audioSpecificConfig: Uint8Array;
  sampleRate: number;
  channels: number;
  /**
   * How many samples to play — the source's length. Encoders pad the start
   * and end, so the frames hold a little more than went in; an edit list
   * keeps that padding out of the stated duration. It matters for ringtones:
   * iPhones refuse one that runs even a fraction of a second over the limit.
   */
  presentationSamples?: number;
}

export const AAC_FRAME_SAMPLES = 1024;

/** ~1.4 s of audio per chunk at 48 kHz */
const FRAMES_PER_CHUNK = 64;

/** Index i is AAC's samplingFrequencyIndex i */
const AAC_SAMPLE_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];

/** The 2-byte AudioSpecificConfig for AAC-LC, for when the encoder doesn't hand one over. */
export const aacLcAudioSpecificConfig = (sampleRate: number, channels: number): Uint8Array<ArrayBuffer> => {
  const index = AAC_SAMPLE_RATES.indexOf(sampleRate);
  if (index < 0) throw new RangeError(`AAC can't store a ${sampleRate} Hz sample rate`);
  if (!Number.isInteger(channels) || channels < 1 || channels > 7) {
    throw new RangeError(`AAC can't store ${channels} channels this way`);
  }
  const objectType = 2; // AAC LC
  return Uint8Array.of((objectType << 3) | (index >> 1), ((index & 1) << 7) | (channels << 3));
};

const u8 = (n: number) => Uint8Array.of(n & 0xff);
const u16 = (n: number) => Uint8Array.of((n >>> 8) & 0xff, n & 0xff);
const u24 = (n: number) => Uint8Array.of((n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff);
const u32 = (n: number) => Uint8Array.of((n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff);
const fourCC = (code: string) => Uint8Array.from(code, (c) => c.charCodeAt(0));
const zeros = (n: number) => new Uint8Array(n);

const concat = (parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  let length = 0;
  for (const part of parts) length += part.length;
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

const box = (type: string, ...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const body = concat(parts);
  return concat([u32(8 + body.length), fourCC(type), body]);
};

const fullBox = (type: string, version: number, flags: number, ...parts: Uint8Array[]) =>
  box(type, u8(version), u24(flags), ...parts);

/** An MPEG-4 descriptor, with the 4-byte length form that ffmpeg and Apple write. */
const descriptor = (tag: number, ...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const body = concat(parts);
  const n = body.length;
  const length = Uint8Array.of(0x80 | ((n >>> 21) & 0x7f), 0x80 | ((n >>> 14) & 0x7f), 0x80 | ((n >>> 7) & 0x7f), n & 0x7f);
  return concat([u8(tag), length, body]);
};

const UNITY_MATRIX = concat([0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].map(u32));

/** Elementary stream descriptor: codec, buffer size, bitrates and the decoder config. */
const esds = (track: AacTrack): Uint8Array<ArrayBuffer> => {
  const sizes = track.frames.map((f) => f.length);
  const framesPerSecond = track.sampleRate / AAC_FRAME_SAMPLES;
  const seconds = sizes.length / framesPerSecond;

  let total = 0;
  let largest = 0;
  // The peak rate is measured over any one-second run of frames
  const windowFrames = Math.max(1, Math.round(framesPerSecond));
  let running = 0;
  let peakWindow = 0;
  sizes.forEach((size, i) => {
    total += size;
    largest = Math.max(largest, size);
    running += size - (i >= windowFrames ? sizes[i - windowFrames] : 0);
    peakWindow = Math.max(peakWindow, running);
  });
  const avgBitrate = seconds > 0 ? Math.round((total * 8) / seconds) : 0;
  const maxBitrate = Math.max(avgBitrate, Math.round((peakWindow * 8 * framesPerSecond) / windowFrames));

  return fullBox(
    "esds",
    0,
    0,
    descriptor(
      0x03, // ES_Descriptor
      u16(0), // ES_ID: 0 inside an MP4 file
      u8(0), // no stream dependency, URL or OCR stream
      descriptor(
        0x04, // DecoderConfigDescriptor
        u8(0x40), // MPEG-4 audio
        u8(0x15), // audio stream, not upstream
        u24(largest),
        u32(maxBitrate),
        u32(avgBitrate),
        descriptor(0x05, track.audioSpecificConfig) // DecoderSpecificInfo
      ),
      descriptor(0x06, u8(0x02)) // SLConfigDescriptor: predefined for MP4
    )
  );
};

/**
 * Wraps AAC frames in an .m4a/.m4r file. Returns the file as parts, ready for
 * `new Blob(parts)`, so the audio itself is never copied into one big array.
 */
export const muxAacToMp4 = (track: AacTrack): Uint8Array<ArrayBuffer>[] => {
  const { frames, sampleRate, channels } = track;
  if (!Number.isInteger(sampleRate) || sampleRate <= 0 || sampleRate > 0xffff) {
    throw new RangeError(`An MP4 audio track can't use a ${sampleRate} Hz sample rate`);
  }
  const count = frames.length;
  // Both the movie and the track are timed in samples, so durations are exact
  const mediaDuration = count * AAC_FRAME_SAMPLES;
  const duration =
    track.presentationSamples === undefined
      ? mediaDuration
      : Math.max(0, Math.min(mediaDuration, Math.round(track.presentationSamples)));

  const chunkLengths: number[] = [];
  for (let i = 0; i < count; i += FRAMES_PER_CHUNK) chunkLengths.push(Math.min(FRAMES_PER_CHUNK, count - i));

  // stsc lists each run of chunks that hold the same number of frames
  const runs: { firstChunk: number; framesPerChunk: number }[] = [];
  chunkLengths.forEach((n, i) => {
    if (runs.at(-1)?.framesPerChunk !== n) runs.push({ firstChunk: i + 1, framesPerChunk: n });
  });

  const ftyp = box("ftyp", fourCC("M4A "), u32(0), fourCC("M4A "), fourCC("mp42"), fourCC("isom"));

  const buildMoov = (dataStart: number): Uint8Array<ArrayBuffer> => {
    const chunkOffsets: number[] = [];
    let offset = dataStart;
    let frame = 0;
    for (const n of chunkLengths) {
      chunkOffsets.push(offset);
      for (let k = 0; k < n; k++) offset += frames[frame++].length;
    }

    const mvhd = fullBox(
      "mvhd", 0, 0,
      u32(0), u32(0), // creation, modification time
      u32(sampleRate), u32(duration),
      u32(0x00010000), u16(0x0100), // rate 1.0, volume 1.0
      zeros(10),
      UNITY_MATRIX,
      zeros(24),
      u32(2) // next track ID
    );
    const tkhd = fullBox(
      "tkhd", 0, 0x000003, // enabled, in the movie
      u32(0), u32(0),
      u32(1), // track ID
      u32(0),
      u32(duration),
      zeros(8),
      u16(0), u16(0), // layer, alternate group
      u16(0x0100), // volume 1.0
      u16(0),
      UNITY_MATRIX,
      u32(0), u32(0) // no width or height: audio
    );
    // Play the media from its start for `duration` samples, leaving the encoder's tail padding unplayed
    const edts =
      duration < mediaDuration
        ? [box("edts", fullBox("elst", 0, 0, u32(1), u32(duration), u32(0), u16(1), u16(0)))]
        : [];
    const mdhd = fullBox(
      "mdhd", 0, 0,
      u32(0), u32(0),
      u32(sampleRate), u32(mediaDuration),
      u16(0x55c4), // language "und"
      u16(0)
    );
    const hdlr = fullBox("hdlr", 0, 0, u32(0), fourCC("soun"), zeros(12), fourCC("SoundHandler"), u8(0));
    const smhd = fullBox("smhd", 0, 0, u16(0), u16(0));
    const dinf = box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1)));
    const mp4a = box(
      "mp4a",
      zeros(6), u16(1), // data reference index
      zeros(8),
      u16(channels), u16(16), // channel count, sample size
      u16(0), u16(0),
      u32(sampleRate * 0x10000), // 16.16 fixed point
      esds(track)
    );
    const stsd = fullBox("stsd", 0, 0, u32(1), mp4a);
    const stts = fullBox("stts", 0, 0, ...(count > 0 ? [u32(1), u32(count), u32(AAC_FRAME_SAMPLES)] : [u32(0)]));
    const stsc = fullBox(
      "stsc", 0, 0,
      u32(runs.length),
      concat(runs.map((run) => concat([u32(run.firstChunk), u32(run.framesPerChunk), u32(1)])))
    );
    const stsz = fullBox("stsz", 0, 0, u32(0), u32(count), concat(frames.map((f) => u32(f.length))));
    const stco = fullBox("stco", 0, 0, u32(chunkOffsets.length), concat(chunkOffsets.map(u32)));

    const stbl = box("stbl", stsd, stts, stsc, stsz, stco);
    const minf = box("minf", smhd, dinf, stbl);
    const mdia = box("mdia", mdhd, hdlr, minf);
    return box("moov", mvhd, box("trak", tkhd, ...edts, mdia));
  };

  let audioBytes = 0;
  for (const frame of frames) audioBytes += frame.length;

  // Offsets are fixed-width, so the moov's size doesn't depend on them: measure it, then build it for real
  const moovSize = buildMoov(0).length;
  // Sizes and offsets are 32-bit — a limit no ringtone gets near
  if (ftyp.length + moovSize + 8 + audioBytes > 0xffffffff) throw new RangeError("That audio is too long for an M4A file");
  const mdatHeader = concat([u32(8 + audioBytes), fourCC("mdat")]);
  const moov = buildMoov(ftyp.length + moovSize + mdatHeader.length);
  return [ftyp, moov, mdatHeader, ...frames];
};
