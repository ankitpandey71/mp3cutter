import { afterEach, describe, expect, it, vi } from "vitest";
import { makeBuffer } from "./setup";
import { NO_AAC_MESSAGE, canEncodeAac, encodeM4a } from "@/lib/audio/aac";
import { AudioFileError } from "@/lib/audio/decode";
import { estimateExportBytes, exportAudioBuffer } from "@/lib/audio/encode";
import { AAC_FRAME_SAMPLES, aacLcAudioSpecificConfig, muxAacToMp4 } from "@/lib/audio/mp4";

// ---------- a small MP4 reader, enough to check what the muxer wrote ----------

interface Box {
  type: string;
  start: number;
  size: number;
}

const CONTAINERS = new Set(["moov", "trak", "edts", "mdia", "minf", "dinf", "stbl"]);

const concatBytes = (parts: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

const reader = (bytes: Uint8Array) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u32 = (at: number) => view.getUint32(at);
  const u16 = (at: number) => view.getUint16(at);
  const text = (at: number, length: number) => String.fromCharCode(...bytes.subarray(at, at + length));

  const boxesIn = (start: number, end: number): Box[] => {
    const boxes: Box[] = [];
    let pos = start;
    while (pos < end) {
      const size = u32(pos);
      expect(size, `box at ${pos}`).toBeGreaterThanOrEqual(8);
      expect(pos + size, `box at ${pos}`).toBeLessThanOrEqual(end);
      boxes.push({ type: text(pos + 4, 4), start: pos, size });
      pos += size;
    }
    expect(pos).toBe(end);
    return boxes;
  };

  /** Follows a path like ["moov", "trak", "mdia", "mdhd"] from the top of the file */
  const find = (path: string[]): Box | undefined => {
    let boxes = boxesIn(0, bytes.length);
    let found: Box | undefined;
    for (const type of path) {
      found = boxes.find((b) => b.type === type);
      if (!found) return undefined;
      boxes = CONTAINERS.has(type) ? boxesIn(found.start + 8, found.start + found.size) : [];
    }
    return found;
  };

  const get = (path: string[]): Box => {
    const box = find(path);
    if (!box) throw new Error(`missing ${path.join("/")}`);
    return box;
  };

  return { bytes, u32, u16, text, boxesIn, find, get };
};

const STBL = ["moov", "trak", "mdia", "minf", "stbl"];

/** Frames of varying size and content, so misplaced offsets show up */
const makeFrames = (count: number): Uint8Array<ArrayBuffer>[] =>
  Array.from({ length: count }, (_, n) => Uint8Array.from({ length: 150 + ((n * 37) % 90) }, (_, i) => (n * 7 + i) & 0xff));

const mux = (frames: Uint8Array<ArrayBuffer>[], extra: { presentationSamples?: number; channels?: number } = {}) =>
  reader(
    concatBytes(
      muxAacToMp4({
        frames,
        audioSpecificConfig: aacLcAudioSpecificConfig(48000, extra.channels ?? 2),
        sampleRate: 48000,
        channels: extra.channels ?? 2,
        presentationSamples: extra.presentationSamples,
      })
    )
  );

describe("aacLcAudioSpecificConfig", () => {
  it("encodes profile, rate index and channels like every AAC encoder does", () => {
    expect([...aacLcAudioSpecificConfig(48000, 2)]).toEqual([0x11, 0x90]);
    expect([...aacLcAudioSpecificConfig(44100, 2)]).toEqual([0x12, 0x10]);
    expect([...aacLcAudioSpecificConfig(44100, 1)]).toEqual([0x12, 0x08]);
  });

  it("refuses rates and layouts AAC can't describe", () => {
    expect(() => aacLcAudioSpecificConfig(50000, 2)).toThrow(RangeError);
    expect(() => aacLcAudioSpecificConfig(48000, 0)).toThrow(RangeError);
  });
});

describe("muxAacToMp4", () => {
  it("writes ftyp, moov and mdat in that order, with sizes that add up", () => {
    const file = mux(makeFrames(200));
    expect(file.boxesIn(0, file.bytes.length).map((b) => b.type)).toEqual(["ftyp", "moov", "mdat"]);
    expect(file.text(8, 4)).toBe("M4A ");
  });

  it("points every chunk offset at the right frames", () => {
    const frames = makeFrames(200);
    const file = mux(frames);
    const stsz = file.get([...STBL, "stsz"]);
    const stsc = file.get([...STBL, "stsc"]);
    const stco = file.get([...STBL, "stco"]);

    expect(file.u32(stsz.start + 16)).toBe(frames.length);
    const sizes = frames.map((_, i) => file.u32(stsz.start + 20 + i * 4));
    expect(sizes).toEqual(frames.map((f) => f.length));

    // 200 frames in chunks of 64: three full chunks, then 8
    const runs = Array.from({ length: file.u32(stsc.start + 12) }, (_, i) => [
      file.u32(stsc.start + 16 + i * 12),
      file.u32(stsc.start + 20 + i * 12),
    ]);
    expect(runs).toEqual([
      [1, 64],
      [4, 8],
    ]);

    const chunkCount = file.u32(stco.start + 12);
    expect(chunkCount).toBe(4);
    let frame = 0;
    for (let chunk = 0; chunk < chunkCount; chunk++) {
      let offset = file.u32(stco.start + 16 + chunk * 4);
      const inChunk = chunk < 3 ? 64 : 8;
      for (let k = 0; k < inChunk; k++, frame++) {
        expect([...file.bytes.subarray(offset, offset + frames[frame].length)], `frame ${frame}`).toEqual([
          ...frames[frame],
        ]);
        offset += frames[frame].length;
      }
    }
    const mdat = file.get(["mdat"]);
    expect(file.u32(stco.start + 16)).toBe(mdat.start + 8);
  });

  it("times the track in samples, 1024 per frame", () => {
    const file = mux(makeFrames(100));
    const mvhd = file.get(["moov", "mvhd"]);
    const mdhd = file.get(["moov", "trak", "mdia", "mdhd"]);
    const stts = file.get([...STBL, "stts"]);
    expect(file.u32(mvhd.start + 20)).toBe(48000);
    expect(file.u32(mvhd.start + 24)).toBe(100 * AAC_FRAME_SAMPLES);
    expect(file.u32(mdhd.start + 20)).toBe(48000);
    expect(file.u32(mdhd.start + 24)).toBe(100 * AAC_FRAME_SAMPLES);
    expect([file.u32(stts.start + 12), file.u32(stts.start + 16), file.u32(stts.start + 20)]).toEqual([
      1,
      100,
      AAC_FRAME_SAMPLES,
    ]);
    expect(file.find(["moov", "trak", "edts"])).toBeUndefined();
  });

  it("states the source's exact length, leaving the encoder's padding unplayed", () => {
    // A 2-second selection: the encoder's 94 frames hold 96,256 samples
    const file = mux(makeFrames(94), { presentationSamples: 96000 });
    const mvhd = file.get(["moov", "mvhd"]);
    const tkhd = file.get(["moov", "trak", "tkhd"]);
    const mdhd = file.get(["moov", "trak", "mdia", "mdhd"]);
    const elst = file.get(["moov", "trak", "edts", "elst"]);
    expect(file.u32(mvhd.start + 24)).toBe(96000);
    expect(file.u32(tkhd.start + 28)).toBe(96000);
    expect(file.u32(mdhd.start + 24)).toBe(94 * AAC_FRAME_SAMPLES);
    // One edit: 96,000 samples from media time 0 at normal rate
    expect([file.u32(elst.start + 12), file.u32(elst.start + 16), file.u32(elst.start + 20), file.u16(elst.start + 24)]).toEqual([
      1, 96000, 0, 1,
    ]);
  });

  it("describes the audio in the sample entry and esds", () => {
    const file = mux(makeFrames(10), { channels: 1 });
    const stsd = file.get([...STBL, "stsd"]);
    const mp4a = stsd.start + 16;
    expect(file.text(mp4a + 4, 4)).toBe("mp4a");
    expect(file.u16(mp4a + 24)).toBe(1); // channels
    expect(file.u16(mp4a + 26)).toBe(16); // sample size
    expect(file.u32(mp4a + 32) / 0x10000).toBe(48000);
    const esds = file.bytes.subarray(mp4a + 36, stsd.start + stsd.size);
    expect(String.fromCharCode(...esds.subarray(4, 8))).toBe("esds");
    const hex = [...esds].map((b) => b.toString(16).padStart(2, "0")).join("");
    expect(hex).toContain("4015"); // MPEG-4 audio, audio stream
    expect(hex).toContain("058080800211" + "88"); // DecoderSpecificInfo: the 48 kHz mono ASC
    expect(hex.endsWith("068080800102")).toBe(true); // SLConfig: MP4
  });

  it("writes the same bytes for the same audio", () => {
    const frames = makeFrames(30);
    expect(mux(frames).bytes).toEqual(mux(frames).bytes);
  });
});

// ---------- the WebCodecs glue, against a stand-in encoder ----------

interface FakeInit {
  numberOfFrames: number;
  numberOfChannels: number;
  sampleRate: number;
  data: Float32Array;
}

class FakeAudioData {
  readonly init: FakeInit;
  constructor(init: FakeInit) {
    this.init = init;
  }
  close() {}
}

interface FakeOptions {
  supported: (config: AudioEncoderConfig) => boolean;
  adts?: boolean;
  description?: boolean;
  failOnEncode?: boolean;
}

const ADTS_HEADER = [0xff, 0xf1, 0x4c, 0x80, 0x00, 0x00, 0xfc];

const fakeWebCodecs = (options: FakeOptions) => {
  const fed: FakeInit[] = [];
  const payloads: number[] = [];
  let configured: AudioEncoderConfig | undefined;

  class FakeAudioEncoder {
    static async isConfigSupported(config: AudioEncoderConfig) {
      return { supported: options.supported(config), config };
    }
    state = "unconfigured";
    encodeQueueSize = 0;
    private pending = 0;
    private emitted = 0;
    private readonly init: { output: (chunk: unknown, meta?: unknown) => void; error: (e: Error) => void };

    constructor(init: { output: (chunk: unknown, meta?: unknown) => void; error: (e: Error) => void }) {
      this.init = init;
    }
    configure(config: AudioEncoderConfig) {
      configured = config;
      this.state = "configured";
    }
    encode(data: FakeAudioData) {
      if (options.failOnEncode) {
        this.state = "closed";
        this.init.error(new Error("encoder broke"));
        return;
      }
      fed.push(data.init);
      this.pending += data.init.numberOfFrames;
      while (this.pending >= AAC_FRAME_SAMPLES) {
        this.pending -= AAC_FRAME_SAMPLES;
        this.emit();
      }
    }
    private emit() {
      const n = this.emitted++;
      const payload = Uint8Array.from({ length: 40 + (n % 5) }, (_, i) => (n + i) & 0xff);
      payloads.push(payload.length);
      const bytes = options.adts ? Uint8Array.from([...ADTS_HEADER, ...payload]) : payload;
      const chunk = { byteLength: bytes.length, copyTo: (dest: Uint8Array) => dest.set(bytes) };
      const meta = n === 0 && options.description ? { decoderConfig: { description: Uint8Array.of(0x11, 0x90) } } : undefined;
      this.init.output(chunk, meta);
    }
    async flush() {
      if (this.pending > 0) {
        this.pending = 0;
        this.emit();
      }
    }
    close() {
      this.state = "closed";
    }
  }

  vi.stubGlobal("AudioEncoder", FakeAudioEncoder);
  vi.stubGlobal("AudioData", FakeAudioData);
  return { fed, payloads, config: () => configured };
};

const readBlob = async (blob: Blob) => reader(new Uint8Array(await blob.arrayBuffer()));

describe("encodeM4a", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("explains itself, rather than failing, where the browser has no AAC encoder", async () => {
    expect(await canEncodeAac()).toBe(false);
    const buffer = makeBuffer(2, 4800, 48000);
    await expect(encodeM4a(buffer)).rejects.toThrow(NO_AAC_MESSAGE);
    await expect(exportAudioBuffer(buffer, "m4r", 192)).rejects.toBeInstanceOf(AudioFileError);
  });

  it("resamples to a rate the encoder takes and states the exact length", async () => {
    const fake = fakeWebCodecs({ supported: (c) => c.sampleRate === 48000 && c.bitrate === 160000, description: true });
    const buffer = makeBuffer(2, 44100 * 2, 44100, (i) => Math.sin(i / 10) * 0.5);
    const file = await readBlob(await encodeM4a(buffer));

    expect(fake.config()).toMatchObject({ codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 });
    const fedSamples = fake.fed.reduce((n, d) => n + d.numberOfFrames, 0);
    expect(fedSamples).toBeGreaterThanOrEqual(95999);
    expect(fedSamples).toBeLessThanOrEqual(96000);
    for (const block of fake.fed) expect(block.numberOfFrames).toBeLessThanOrEqual(48000);

    expect(file.u32(file.get(["moov", "mvhd"]).start + 24)).toBe(fedSamples);
    expect(file.u32(file.get(["moov", "trak", "mdia", "mdhd"]).start + 24)).toBe(fake.payloads.length * AAC_FRAME_SAMPLES);
    expect(file.u32(file.get([...STBL, "stsz"]).start + 16)).toBe(fake.payloads.length);
  });

  it("strips ADTS headers and writes its own decoder config", async () => {
    const fake = fakeWebCodecs({ supported: () => true, adts: true });
    const file = await readBlob(await encodeM4a(makeBuffer(1, 48000, 48000, (i) => (i % 100) / 100)));

    expect(fake.config()).toMatchObject({ sampleRate: 48000, numberOfChannels: 1, bitrate: 192000 });
    const stsz = file.get([...STBL, "stsz"]);
    const sizes = fake.payloads.map((_, i) => file.u32(stsz.start + 20 + i * 4));
    expect(sizes).toEqual(fake.payloads);
    const hex = [...file.bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
    expect(hex).toContain("05808080021188"); // 48 kHz mono
  });

  it("copies mono into both channels for an encoder that only takes stereo", async () => {
    const fake = fakeWebCodecs({ supported: (c) => c.numberOfChannels === 2 });
    await encodeM4a(makeBuffer(1, 48000, 48000, (i) => Math.sin(i / 7)));
    expect(fake.config()).toMatchObject({ numberOfChannels: 2 });
    for (const block of fake.fed) {
      const n = block.numberOfFrames;
      expect([...block.data.subarray(n, 2 * n)]).toEqual([...block.data.subarray(0, n)]);
    }
  });

  it("turns an encoder error into an explanation", async () => {
    fakeWebCodecs({ supported: () => true, failOnEncode: true });
    const result = encodeM4a(makeBuffer(2, 48000, 48000));
    await expect(result).rejects.toBeInstanceOf(AudioFileError);
    await expect(result).rejects.toThrow(/Download the MP3/);
  });

  it("estimates the download at the AAC bitrate", () => {
    expect(estimateExportBytes(30, "m4r", 320, 48000, 2)).toBeCloseTo(1000 + (30 * 192000) / 8, -2);
  });
});
