import { describe, expect, it } from "vitest";
import { answer, starterQuestions, welcome } from "@/lib/assistant";
import { mainTools, tools } from "@/lib/tools";

describe("help assistant", () => {
  it.each([
    ["how do I cut a song", "/"],
    ["trim an mp3", "/"],
    ["how can I cut out the middle of a song", "/"],
    ["merge mp3 files into one", "/audio-joiner"],
    ["combine two songs", "/audio-joiner"],
    ["make my audio louder", "/volume-booster"],
    ["convert m4a to mp3", "/m4a-to-mp3"],
    ["wav to mp3", "/wav-to-mp3"],
    ["flac to mp3 converter", "/flac-to-mp3"],
    ["convert whatsapp voice note to mp3", "/opus-to-mp3"],
    ["mp4 to mp3", "/mp4-to-mp3"],
    ["extract audio from a video", "/video-to-mp3"],
    ["make an iphone ringtone", "/ringtone-maker"],
    ["speed up audio without changing pitch", "/change-audio-speed"],
    ["change the pitch of a song", "/pitch-shifter"],
    ["play a song backwards", "/reverse-audio"],
    ["record my voice", "/voice-recorder"],
    ["remove silence from a recording", "/remove-silence"],
    ["add a fade out to a song", "/fade-in-fade-out"],
    ["add my voice to a song", "/add-audio-to-song"],
    ["make my vocals sound better", "/auto-enhance"],
    ["song cut kaise kare", "/hi"],
  ])("sends “%s” to %s", (message, path) => {
    const reply = answer(message, { path: "/somewhere-else" });
    expect(reply.matched, message).toBe(true);
    expect(reply.topic, `${message} → ${reply.text.slice(0, 80)}`).toBe(path);
  });

  it("answers every FAQ, asked word for word on its own page, with that FAQ's answer", () => {
    for (const tool of tools) {
      for (const faq of tool.faqs) {
        const reply = answer(faq.question, { path: tool.path });
        expect(reply.text, `${tool.name}: ${faq.question}`).toBe(faq.answer);
      }
    }
  });

  it("covers site-wide questions", () => {
    expect(answer("is it free?").text).toMatch(/free/i);
    expect(answer("are my files uploaded to a server").text).toMatch(/never leaves your device|not uploaded|No\./);
    expect(answer("what formats are supported").text).toMatch(/FLAC/);
    expect(answer("does it work on android").text).toMatch(/Android/);
    expect(answer("my file won't open").text).toMatch(/decode/);
  });

  it("says plainly what MP3 Cut Karo can't do, instead of sending people to the wrong tool", () => {
    for (const question of ["how to remove vocals from a song", "youtube to mp3", "transcribe audio to text", "boost bass"]) {
      const reply = answer(question);
      expect(reply.text, question).toMatch(/^(No|There's no)/);
    }
    expect(answer("make my vocals sound better").topic).toBe("/auto-enhance");
  });

  it("understands Hindi in Devanagari and Hinglish", () => {
    expect(answer("रिंगटोन कैसे बनाएं").topic).toBe("/hi");
    expect(answer("gaane ko bich se kaise kate").topic).toBe("/hi");
    expect(answer("kya ye free hai").text).toMatch(/free/i);
  });

  it("keeps follow-up questions on the previous topic", () => {
    const first = answer("make a ringtone", { path: "/" });
    const followUp = answer("how long should it be", { path: "/", topic: first.topic });
    expect(followUp.topic).toBe("/ringtone-maker");
    expect(followUp.text).toMatch(/30 seconds/);
  });

  it("lists every tool when asked what it can do", () => {
    const reply = answer("what can you do?");
    for (const tool of mainTools) expect(reply.links.map((l) => l.href)).toContain(tool.path);
  });

  it("greets, thanks and admits what it doesn't know", () => {
    expect(answer("hello").matched).toBe(true);
    expect(answer("thanks!").text).toMatch(/welcome/);
    const unknown = answer("what's the weather in paris tomorrow");
    expect(unknown.matched).toBe(false);
    expect(unknown.links[0].href).toBe("/tools");
    expect(answer("   ").matched).toBe(false);
  });

  it("doesn't link to the page the visitor is already on", () => {
    const reply = answer("merge mp3 files", { path: "/audio-joiner" });
    expect(reply.topic).toBe("/audio-joiner");
    expect(reply.links.map((l) => l.href)).not.toContain("/audio-joiner");
    expect(reply.text).toMatch(/right page/);
  });

  it("offers starter questions that it can answer itself", () => {
    for (const path of ["/", ...tools.map((t) => t.path)]) {
      for (const question of starterQuestions(path)) {
        expect(answer(question, { path }).matched, `${path}: ${question}`).toBe(true);
      }
    }
    expect(welcome("/hi").text).toMatch(/नमस्ते/);
  });
});
