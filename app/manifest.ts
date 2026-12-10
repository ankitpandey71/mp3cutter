import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

const manifest = (): MetadataRoute.Manifest => ({
  id: "/",
  name: siteConfig.title,
  short_name: siteConfig.name,
  description: siteConfig.description,
  start_url: "/",
  scope: "/",
  lang: siteConfig.language,
  dir: "ltr",
  display: "standalone",
  orientation: "any",
  background_color: "#07060b",
  theme_color: "#7c3aed",
  categories: ["music", "utilities", "productivity"],
  icons: [
    { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
    { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icon", sizes: "512x512", type: "image/png", purpose: "maskable" },
    { src: "/apple-icon", sizes: "180x180", type: "image/png" },
  ],
  // Long-press / right-click menu entries on an installed app
  shortcuts: [
    { name: "Cut audio", short_name: "Cut", url: "/", description: "Trim an MP3 or any audio file" },
    { name: "Make a ringtone", short_name: "Ringtone", url: "/ringtone-maker" },
    { name: "Join audio files", short_name: "Join", url: "/audio-joiner" },
    { name: "Record your voice", short_name: "Record", url: "/voice-recorder" },
  ],
});

export default manifest;
