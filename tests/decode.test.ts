import { describe, expect, it } from "vitest";
import { makeBuffer } from "./setup";
import {
  AudioFileError,
  MAX_FILE_BYTES,
  concatAudioBuffers,
  decodeAudioFile,
  decodeErrorMessage,
  downmixToStereo,
  getFadedBuffer,
  removeRange,
  sliceAudioBuffer,
} from "@/lib/audio/decode";

const RATE = 1000;

describe("sliceAudioBuffer", () => {
  it("keeps only the requested window and preserves the samples", () => {
    const source = makeBuffer(2, RATE, RATE, (i) => i / RATE);
    const clip = sliceAudioBuffer(source, 0.25, 0.75);

    expect(clip.length).toBe(500);
    expect(clip.numberOfChannels).toBe(2);
    expect(clip.getChannelData(0)[0]).toBeCloseTo(0.25, 5);
    expect(clip.getChannelData(1)[499]).toBeCloseTo(0.749, 5);
  });

  it("clamps a range that runs past either end", () => {
    const source = makeBuffer(1, RATE, RATE, () => 0.5);
    expect(sliceAudioBuffer(source, -5, 99).length).toBe(RATE);
  });

  it("returns a one-frame buffer when the range is inverted", () => {
    // Browsers refuse to create a zero-length AudioBuffer, so "nothing" is one silent frame
    const source = makeBuffer(1, RATE, RATE, () => 0.5);
    const clip = sliceAudioBuffer(source, 0.8, 0.2);
    expect(clip.length).toBe(1);
    expect(clip.getChannelData(0)[0]).toBe(0);
  });
});

describe("getFadedBuffer", () => {
  it("returns the input untouched when both fades are zero", () => {
    const source = makeBuffer(1, 100, RATE, () => 1);
    expect(getFadedBuffer(source, 0, 0)).toBe(source);
  });

  it("ramps in from silence and out to near silence", () => {
    const source = makeBuffer(1, RATE, RATE, () => 1);
    const faded = getFadedBuffer(source, 0.1, 0.1).getChannelData(0);

    expect(faded[0]).toBe(0);
    expect(faded[50]).toBeCloseTo(0.5, 5);
    expect(faded[RATE - 1]).toBe(0);
    expect(faded[500]).toBe(1); // untouched middle
  });

  it("never reads outside the buffer when a fade exceeds its length", () => {
    const source = makeBuffer(1, 10, RATE, () => 1);
    const faded = getFadedBuffer(source, 5, 5).getChannelData(0);
    expect(faded.every((v) => Number.isFinite(v))).toBe(true);
  });
});

describe("concatAudioBuffers", () => {
  it("joins buffers end to end", () => {
    const a = makeBuffer(1, 100, RATE, () => 0.25);
    const b = makeBuffer(1, 150, RATE, () => 0.75);
    const joined = concatAudioBuffers([a, b]);

    expect(joined.length).toBe(250);
    expect(joined.getChannelData(0)[99]).toBeCloseTo(0.25, 5);
    expect(joined.getChannelData(0)[100]).toBeCloseTo(0.75, 5);
  });

  it("inserts silence of the requested length between tracks", () => {
    const a = makeBuffer(1, 100, RATE, () => 1);
    const b = makeBuffer(1, 100, RATE, () => 1);
    const joined = concatAudioBuffers([a, b], 0.5);

    expect(joined.length).toBe(700);
    expect(joined.getChannelData(0)[300]).toBe(0);
    expect(joined.getChannelData(0)[600]).toBe(1);
  });

  it("widens a mono track to match a stereo one", () => {
    const mono = makeBuffer(1, 50, RATE, () => 0.4);
    const stereo = makeBuffer(2, 50, RATE, () => 0.6);
    const joined = concatAudioBuffers([mono, stereo]);

    expect(joined.numberOfChannels).toBe(2);
    expect(joined.getChannelData(1)[0]).toBeCloseTo(0.4, 5);
  });
});

describe("decodeAudioFile guards", () => {
  const fakeFile = (size: number): File =>
    ({ size, name: "track.mp3", arrayBuffer: async () => new ArrayBuffer(size) }) as File;

  it("rejects an empty file", async () => {
    await expect(decodeAudioFile(fakeFile(0))).rejects.toBeInstanceOf(AudioFileError);
  });

  it("rejects a file past the decode ceiling", async () => {
    await expect(decodeAudioFile(fakeFile(MAX_FILE_BYTES + 1))).rejects.toThrow(
      /can't be decoded/
    );
  });
});

describe("decodeErrorMessage", () => {
  it("surfaces our own explanation", () => {
    expect(decodeErrorMessage(new AudioFileError("too big"), "generic")).toBe("too big");
  });

  it("falls back for any other failure", () => {
    expect(decodeErrorMessage(new TypeError("boom"), "generic")).toBe("generic");
    expect(decodeErrorMessage("boom", "generic")).toBe("generic");
  });
});

describe("removeRange", () => {
  it("cuts the middle out and joins the two sides", () => {
    const source = makeBuffer(1, RATE, RATE, (i) => i);
    const result = removeRange(source, 0.4, 0.6, 0);
    expect(result.length).toBe(800);
    const data = result.getChannelData(0);
    expect(data[399]).toBe(399);
    expect(data[400]).toBe(600);
    expect(data[799]).toBe(999);
  });

  it("overlaps the join by the crossfade length", () => {
    const source = makeBuffer(2, RATE, RATE, () => 0.5);
    const result = removeRange(source, 0.4, 0.6, 0.01);
    expect(result.length).toBe(800 - 10);
    expect(result.numberOfChannels).toBe(2);
  });

  it("crossfades without a gap or a jump in level", () => {
    const source = makeBuffer(1, RATE, RATE, () => 0.5);
    const data = removeRange(source, 0.4, 0.6, 0.02).getChannelData(0);
    for (let i = 1; i < data.length; i++) {
      expect(Math.abs(data[i] - data[i - 1]), `sample ${i}`).toBeLessThan(0.05);
      expect(data[i]).toBeGreaterThan(0.45);
    }
  });

  it("handles a cut that starts at zero or runs to the end", () => {
    const source = makeBuffer(1, RATE, RATE, (i) => i);
    const fromStart = removeRange(source, 0, 0.25);
    expect(fromStart.length).toBe(750);
    expect(fromStart.getChannelData(0)[0]).toBe(250);

    const toEnd = removeRange(source, 0.75, 1);
    expect(toEnd.length).toBe(750);
    expect(toEnd.getChannelData(0)[749]).toBe(749);
  });

  it("never returns an unusable buffer when everything is removed", () => {
    const source = makeBuffer(1, RATE, RATE, () => 1);
    expect(removeRange(source, 0, 1).length).toBe(1);
  });
});

describe("concatAudioBuffers with a crossfade", () => {
  it("overlaps neighbours instead of adding silence", () => {
    const a = makeBuffer(1, 1000, RATE, () => 0.5);
    const b = makeBuffer(1, 1000, RATE, () => 0.5);
    const joined = concatAudioBuffers([a, b], 2, 0.1);
    expect(joined.length).toBe(1900);
  });

  it("caps each overlap at half the shorter track", () => {
    const long = makeBuffer(1, 1000, RATE, () => 0.5);
    const short = makeBuffer(1, 100, RATE, () => 0.5);
    expect(concatAudioBuffers([long, short], 0, 5).length).toBe(1050);
  });

  it("folds surround tracks to stereo before joining", () => {
    const surround = makeBuffer(6, 100, RATE, () => 0.1);
    const stereo = makeBuffer(2, 100, RATE, () => 0.1);
    expect(concatAudioBuffers([surround, stereo]).numberOfChannels).toBe(2);
  });
});

describe("downmixToStereo", () => {
  it("leaves mono and stereo untouched", () => {
    const stereo = makeBuffer(2, 10, RATE);
    expect(downmixToStereo(stereo)).toBe(stereo);
  });

  it("keeps the centre channel in both sides and drops the LFE", () => {
    // 5.1 order: L R C LFE SL SR — only the centre carries signal
    const centreOnly = makeBuffer(6, 10, RATE, (_, c) => (c === 2 ? 0.5 : 0));
    const out = downmixToStereo(centreOnly);
    expect(out.numberOfChannels).toBe(2);
    expect(out.getChannelData(0)[0]).toBeCloseTo(0.5 * Math.SQRT1_2, 5);
    expect(out.getChannelData(1)[0]).toBeCloseTo(0.5 * Math.SQRT1_2, 5);

    const lfeOnly = makeBuffer(6, 10, RATE, (_, c) => (c === 3 ? 0.9 : 0));
    expect(downmixToStereo(lfeOnly).getChannelData(0)[0]).toBe(0);
  });

  it("scales the mix down instead of letting it clip", () => {
    const loud = makeBuffer(6, 10, RATE, () => 0.9);
    const out = downmixToStereo(loud);
    for (const ch of [0, 1]) {
      for (const v of out.getChannelData(ch)) expect(Math.abs(v)).toBeLessThanOrEqual(1);
    }
  });
});
