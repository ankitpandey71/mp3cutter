import { describe, expect, it } from "vitest";
import { makeBuffer } from "./setup";
import {
  NORMALIZE_PEAK,
  applyGain,
  changeSpeed,
  getPeak,
  insertAudio,
  loudestWindowDb,
} from "@/lib/audio/effects";

const RATE = 8000;

describe("applyGain", () => {
  it("normalizes the loudest peak to the target, not below it", () => {
    const quiet = makeBuffer(2, 1000, RATE, (i) => Math.sin(i / 10) * 0.2);
    const result = applyGain(quiet, 0, { normalize: true });
    expect(getPeak(result)).toBeCloseTo(NORMALIZE_PEAK, 3);
  });

  it("leaves silence silent when normalizing", () => {
    const silent = makeBuffer(1, 100, RATE);
    expect(getPeak(applyGain(silent, 0, { normalize: true }))).toBe(0);
  });

  it("never lets a boost go past full scale", () => {
    const loud = makeBuffer(1, 1000, RATE, (i) => Math.sin(i / 10) * 0.9);
    expect(getPeak(applyGain(loud, 12))).toBeLessThanOrEqual(1);
  });
});

describe("insertAudio", () => {
  const song = () => makeBuffer(1, RATE * 4, RATE, (i) => Math.sin(i / 7) * 0.8);
  const clip = () => makeBuffer(1, RATE, RATE, (i) => Math.sin(i / 5) * 0.8);

  it("mixes on top without touching the song outside the clip", () => {
    const original = song();
    const result = insertAudio(original, clip(), 1, { mode: "overlay" });
    const before = original.getChannelData(0);
    const after = result.getChannelData(0);
    expect(result.length).toBe(original.length);
    // Before the clip and after it, the song is bit-for-bit the same
    for (let i = 0; i < RATE; i += 13) expect(after[i]).toBe(before[i]);
    for (let i = RATE * 2; i < RATE * 4; i += 13) expect(after[i]).toBe(before[i]);
    // Where they overlap, the sum is kept below full scale
    for (let i = RATE; i < RATE * 2; i++) expect(Math.abs(after[i])).toBeLessThanOrEqual(1);
  });

  it("pauses the song for the clip in insert mode", () => {
    const original = song();
    const result = insertAudio(original, clip(), 2, { mode: "insert" });
    expect(result.length).toBe(original.length + RATE);
    const before = original.getChannelData(0);
    const after = result.getChannelData(0);
    // Well away from the joins, both halves of the song are copied exactly
    expect(after[RATE]).toBe(before[RATE]);
    expect(after[RATE * 4]).toBe(before[RATE * 3]);
  });

  it("extends the song when an overlay runs past its end", () => {
    const result = insertAudio(song(), clip(), 3.5, { mode: "overlay" });
    expect(result.length).toBe(RATE * 4.5);
  });
});

describe("changeSpeed", () => {
  it("shortens the audio by the speed factor when the pitch may change", async () => {
    const buffer = makeBuffer(2, RATE * 2, RATE, (i) => Math.sin(i / 9) * 0.5);
    const faster = await changeSpeed(buffer, 2, false);
    expect(faster.length).toBe(RATE);
    expect(faster.numberOfChannels).toBe(2);
  });
});

describe("loudestWindowDb", () => {
  it("tells silence apart from a full-scale tone", () => {
    expect(loudestWindowDb(makeBuffer(1, RATE, RATE))).toBeLessThan(-100);
    const tone = makeBuffer(1, RATE, RATE, (i) => Math.sin((2 * Math.PI * 440 * i) / RATE));
    expect(loudestWindowDb(tone)).toBeCloseTo(-3, 0);
  });
});
