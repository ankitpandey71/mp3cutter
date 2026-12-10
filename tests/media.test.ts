import { describe, expect, it } from "vitest";
import { makeBuffer } from "./setup";
import { acceptAttribute, extensionOf, isAcceptedFile } from "@/lib/audio/formats";
import { computePeaks } from "@/lib/audio/peaks";
import { outputFileName, safeFileStem } from "@/lib/utils/download";
import { formatDuration, formatTime, parseTime } from "@/lib/utils/formatTime";

const file = (name: string, type = "") => ({ name, type });

describe("accepted files", () => {
  it("opens WhatsApp voice notes that arrive without a MIME type", () => {
    expect(isAcceptedFile(file("PTT-20261210-WA0001.opus"), "audio")).toBe(true);
    expect(isAcceptedFile(file("voice.ogg", "application/octet-stream"), "audio")).toBe(true);
  });

  it("lets audio tools open videos, but not the reverse", () => {
    expect(isAcceptedFile(file("clip.mp4", "video/mp4"), "audio")).toBe(true);
    expect(isAcceptedFile(file("song.mp3", "audio/mpeg"), "video")).toBe(false);
  });

  it("turns away files that aren't media", () => {
    expect(isAcceptedFile(file("notes.txt", "text/plain"), "audio")).toBe(false);
    expect(isAcceptedFile(file("archive.zip"), "audio")).toBe(false);
  });

  it("offers the extensions to the file picker too", () => {
    const accept = acceptAttribute("audio");
    expect(accept).toContain("audio/*");
    expect(accept).toContain(".opus");
    expect(accept).toContain(".m4a");
    expect(extensionOf("Track.FLAC")).toBe("flac");
  });
});

describe("download names", () => {
  it("strips characters that Windows and macOS refuse", () => {
    expect(safeFileStem('my:song*"final"?')).toBe("my song final");
    expect(safeFileStem("..hidden")).toBe("hidden");
    expect(safeFileStem("...")).toBe("audio");
  });

  it("builds the export name from the source", () => {
    expect(outputFileName("Song (live).mp3", "cut", "mp3")).toBe("Song (live)-cut.mp3");
    expect(outputFileName(".mp3", "ringtone", "mp3")).toBe("audio-ringtone.mp3");
  });
});

describe("time display", () => {
  it("rounds before splitting minutes, so it never shows :60", () => {
    expect(formatTime(59.999)).toBe("01:00.00");
  });

  it("reads lengths like a person would", () => {
    expect(formatDuration(45)).toBe("45 s");
    expect(formatDuration(185)).toBe("3 min 05 s");
    expect(formatDuration(7620)).toBe("2 h 07 min");
  });

  it("accepts a bare fraction or trailing dot", () => {
    expect(parseTime(".5")).toBe(0.5);
    expect(parseTime("5.")).toBe(5);
  });
});

describe("waveform peaks", () => {
  it("returns copies, never the decoded audio itself", () => {
    const buffer = makeBuffer(2, 1000, 1000, () => 0.5);
    const [left] = computePeaks(buffer, 100);
    expect(left).not.toBe(buffer.getChannelData(0));
    left[0] = 9;
    expect(buffer.getChannelData(0)[0]).toBe(0.5);
  });

  it("keeps a single-sample spike after downsampling", () => {
    const buffer = makeBuffer(1, 10_000, 1000, (i) => (i === 4321 ? -0.9 : 0.01));
    const [peaks] = computePeaks(buffer, 10);
    expect(Math.min(...peaks)).toBeCloseTo(-0.9, 5);
  });

  it("draws at most two channels", () => {
    expect(computePeaks(makeBuffer(6, 100, 1000), 10)).toHaveLength(2);
  });
});
