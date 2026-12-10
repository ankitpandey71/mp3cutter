import { describe, expect, it } from "vitest";
import { makeBuffer } from "./setup";
import {
  encodeMp3,
  encodeWav,
  estimateExportBytes,
  exportAudioBuffer,
  maxMp3Bitrate,
} from "@/lib/audio/encode";

const readWav = async (blob: Blob) => {
  const view = new DataView(await blob.arrayBuffer());
  const str = (offset: number, len: number) =>
    String.fromCharCode(...Array.from({ length: len }, (_, i) => view.getUint8(offset + i)));
  return {
    view,
    riff: str(0, 4),
    wave: str(8, 4),
    fmt: str(12, 4),
    audioFormat: view.getUint16(20, true),
    channels: view.getUint16(22, true),
    sampleRate: view.getUint32(24, true),
    byteRate: view.getUint32(28, true),
    blockAlign: view.getUint16(32, true),
    bitsPerSample: view.getUint16(34, true),
    dataSize: view.getUint32(40, true),
  };
};

describe("encodeWav", () => {
  it("writes a valid 16-bit PCM header", async () => {
    const buffer = makeBuffer(2, 1000, 44100);
    const wav = await readWav(encodeWav(buffer));

    expect(wav.riff).toBe("RIFF");
    expect(wav.wave).toBe("WAVE");
    expect(wav.fmt).toBe("fmt ");
    expect(wav.audioFormat).toBe(1);
    expect(wav.channels).toBe(2);
    expect(wav.sampleRate).toBe(44100);
    expect(wav.bitsPerSample).toBe(16);
    expect(wav.blockAlign).toBe(4);
    expect(wav.byteRate).toBe(44100 * 4);
    expect(wav.dataSize).toBe(1000 * 4);
  });

  it("produces a blob of exactly 44 bytes of header plus the samples", async () => {
    const blob = encodeWav(makeBuffer(1, 500, 22050));
    expect(blob.type).toBe("audio/wav");
    expect(blob.size).toBe(44 + 500 * 2);
  });

  it("interleaves channels and clamps samples beyond full scale", async () => {
    const buffer = makeBuffer(2, 2, 44100, (i, c) => (c === 0 ? 4 : -4));
    const { view } = await readWav(encodeWav(buffer));

    expect(view.getInt16(44, true)).toBe(32767); // left, clamped to +1
    expect(view.getInt16(46, true)).toBe(-32768); // right, clamped to -1
  });

  it("round-trips a mid-scale sample within one quantisation step", async () => {
    const buffer = makeBuffer(1, 1, 44100, () => 0.5);
    const { view } = await readWav(encodeWav(buffer));
    expect(view.getInt16(44, true) / 0x7fff).toBeCloseTo(0.5, 4);
  });
});

describe("exportAudioBuffer", () => {
  it("routes wav through the lossless encoder and reports completion", async () => {
    const seen: number[] = [];
    const blob = await exportAudioBuffer(makeBuffer(1, 100), "wav", 192, (p) => seen.push(p));

    expect(blob.type).toBe("audio/wav");
    expect(seen.at(-1)).toBe(1);
  });

  it("produces an mpeg blob for mp3 and ends at full progress", async () => {
    const seen: number[] = [];
    const buffer = makeBuffer(2, 44100, 44100, (i) => Math.sin(i / 20) * 0.5);
    const blob = await exportAudioBuffer(buffer, "mp3", 128, (p) => seen.push(p));

    expect(blob.type).toBe("audio/mpeg");
    expect(blob.size).toBeGreaterThan(0);
    expect(seen.at(-1)).toBe(1);
  });
});

/** Reads the first MPEG audio frame header of an MP3 blob. */
const firstFrame = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const at = bytes.findIndex((b, i) => b === 0xff && (bytes[i + 1] & 0xe0) === 0xe0);
  expect(at, "no frame sync found").toBeGreaterThanOrEqual(0);
  const versionBits = (bytes[at + 1] >> 3) & 0b11;
  const rateIndex = (bytes[at + 2] >> 2) & 0b11;
  const rates: Record<number, number[]> = {
    0b11: [44100, 48000, 32000], // MPEG-1
    0b10: [22050, 24000, 16000], // MPEG-2
    0b00: [11025, 12000, 8000], // MPEG-2.5
  };
  return {
    sampleRate: rates[versionBits]?.[rateIndex],
    channelMode: bytes[at + 3] >> 6, // 3 = mono
  };
};

const sine = (rate: number, hz: number, amp = 0.5) => (i: number) => Math.sin((2 * Math.PI * hz * i) / rate) * amp;

describe("encodeMp3", () => {
  it("writes real MP3 frames at the buffer's sample rate", async () => {
    const blob = await encodeMp3(makeBuffer(2, 44100, 44100, sine(44100, 440)), 192);
    const frame = await firstFrame(blob);
    expect(frame.sampleRate).toBe(44100);
    expect(frame.channelMode).not.toBe(3);
  });

  it("resamples hi-res audio that MP3 can't hold", async () => {
    const blob = await encodeMp3(makeBuffer(1, 96000, 96000, sine(96000, 440)), 192);
    expect((await firstFrame(blob)).sampleRate).toBe(48000);
  });

  it("caps the bitrate at low sample rates instead of failing", async () => {
    const blob = await encodeMp3(makeBuffer(1, 8000, 8000, sine(8000, 300)), 320);
    expect((await firstFrame(blob)).sampleRate).toBe(8000);
    expect(blob.size).toBeGreaterThan(0);
  });

  it("folds 5.1 down to stereo rather than keeping only the front pair", async () => {
    const blob = await encodeMp3(makeBuffer(6, 44100, 44100, sine(44100, 440)), 128);
    expect((await firstFrame(blob)).channelMode).not.toBe(3);
  });

  it("reports progress that only moves forward and ends at 1", async () => {
    const seen: number[] = [];
    await encodeMp3(makeBuffer(2, 44100 * 3, 44100, sine(44100, 440)), 128, (p) => seen.push(p));
    expect(seen.at(-1)).toBe(1);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
  });
});

describe("encodeWav channel handling", () => {
  it("writes surround input as a stereo file", async () => {
    const wav = await readWav(encodeWav(makeBuffer(6, 100, 48000, () => 0.1)));
    expect(wav.channels).toBe(2);
    expect(wav.dataSize).toBe(100 * 4);
  });

  it("rounds to the nearest 16-bit step", async () => {
    // 0.6 of a step rounds up to 1; truncating would give 0
    const { view } = await readWav(encodeWav(makeBuffer(1, 1, 44100, () => 0.6 / 0x7fff)));
    expect(view.getInt16(44, true)).toBe(1);
  });
});

describe("export size estimate", () => {
  it("matches the bitrate for MP3 and the PCM size for WAV", () => {
    expect(estimateExportBytes(60, "mp3", 192, 44100, 2)).toBe(1_440_000);
    expect(estimateExportBytes(1, "wav", 192, 44100, 2)).toBe(44 + 44100 * 4);
    // A 5.1 source is written as stereo
    expect(estimateExportBytes(1, "wav", 192, 48000, 6)).toBe(44 + 48000 * 4);
  });

  it("knows each MPEG version's bitrate ceiling", () => {
    expect(maxMp3Bitrate(48000)).toBe(320);
    expect(maxMp3Bitrate(22050)).toBe(160);
    expect(maxMp3Bitrate(11025)).toBe(64);
  });
});
