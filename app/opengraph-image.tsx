import { OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "MP3 Cut Karo — free online MP3 cutter that runs in your browser";
export const size = OG_SIZE;
export const contentType = "image/png";

const OpengraphImage = () =>
  renderOgImage({
    eyebrow: "Free online tool",
    title: "Free online MP3 cutter",
    subtitle: "Trim, fade & export in your browser — no uploads, no signup.",
  });

export default OpengraphImage;
