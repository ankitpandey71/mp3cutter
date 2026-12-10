import { describe, expect, it } from "vitest";
import { buildLlmsFullTxt, buildLlmsTxt } from "@/lib/llms";
import { tools } from "@/lib/tools";

describe("llms.txt", () => {
  it("follows the llmstxt.org shape: H1, summary blockquote, link sections", () => {
    const lines = buildLlmsTxt().split("\n");
    expect(lines[0]).toBe("# MP3 Cut Karo");
    expect(lines[2]).toMatch(/^> \S/);
    expect(lines).toContain("## Tools");
  });

  it("links every tool exactly once", () => {
    const txt = buildLlmsTxt();
    for (const tool of tools) {
      expect(txt.split(`- [${tool.name}](`).length - 1, tool.name).toBe(1);
    }
  });

  it("does not mention hidden pages", () => {
    expect(buildLlmsTxt()).not.toContain("/monetization");
    expect(buildLlmsFullTxt()).not.toContain("/monetization");
  });

  it("includes every tool's FAQs in the full version", () => {
    const full = buildLlmsFullTxt();
    for (const tool of tools) {
      expect(full).toContain(`## ${tool.name}\n`);
      for (const faq of tool.faqs) expect(full).toContain(`**${faq.question}**`);
    }
  });
});
