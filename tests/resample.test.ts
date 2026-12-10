import { describe, expect, it } from "vitest";
import { resampleChannels, resampleRange } from "@/lib/audio/resample";

const RATE = 48000;

const tone = (hz: number, length: number, rate = RATE, amp = 0.5): Float32Array =>
  Float32Array.from({ length }, (_, i) => Math.sin((2 * Math.PI * hz * i) / rate) * amp);

/** RMS of the middle of a signal, skipping the filter's start-up and tail. */
const rms = (data: Float32Array, margin = 200): number => {
  let sum = 0;
  let n = 0;
  for (let i = margin; i < data.length - margin; i++) {
    sum += data[i] * data[i];
    n++;
  }
  return Math.sqrt(sum / n);
};

const resample = (src: Float32Array, step: number): Float32Array => {
  const dst = new Float32Array(Math.floor(src.length / step));
  resampleRange(src, dst, step);
  return dst;
};

describe("band-limited resampler", () => {
  it("keeps an in-band tone's level when halving the rate", () => {
    const src = tone(1000, RATE / 4);
    const out = resample(src, 2);
    expect(rms(out) / rms(src)).toBeCloseTo(1, 2);
  });

  it("removes content above the new Nyquist instead of folding it back", () => {
    // 18 kHz can't exist at 24 kHz; linear interpolation would alias it to 6 kHz
    const src = tone(18000, RATE / 4);
    const out = resample(src, 2);
    expect(rms(out) / rms(src)).toBeLessThan(0.01);
  });

  it("interpolates accurately when upsampling", () => {
    const src = tone(500, 4800);
    const out = resample(src, 0.5);
    for (let j = 400; j < out.length - 400; j += 37) {
      const expected = Math.sin((2 * Math.PI * 500 * (j * 0.5)) / RATE) * 0.5;
      expect(out[j]).toBeCloseTo(expected, 2);
    }
  });

  it("passes a signal through unchanged at step 1", () => {
    const src = tone(440, 2000);
    const out = resample(src, 1);
    for (let i = 100; i < 1900; i += 50) expect(out[i]).toBeCloseTo(src[i], 3);
  });

  it("resamples every channel to the requested length and finishes the progress bar", async () => {
    const seen: number[] = [];
    const out = await resampleChannels([tone(440, 1000), tone(880, 1000)], 1.5, 666, (p) => seen.push(p));
    expect(out).toHaveLength(2);
    expect(out[0]).toHaveLength(666);
    expect(seen.at(-1)).toBe(1);
  });
});
