import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site";
import { guides } from "@/lib/guides";
import { mainTools, tools } from "@/lib/tools";

export const OG_SIZE = { width: 1200, height: 630 };

export interface OgCard {
  /** URL slug: the card is served at /og/<slug>.png */
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
}

/**
 * Every page's social card. A card that names the tool ("Pitch Shifter")
 * gets noticeably more clicks in chat apps and search previews than one
 * generic site card reused everywhere.
 */
export const ogCards: OgCard[] = [
  ...tools
    .filter((tool) => tool.path !== "/")
    .map((tool) => ({
      slug: tool.path.slice(1),
      eyebrow: "Free online tool",
      title: tool.name,
      subtitle: tool.tagline,
    })),
  {
    slug: "tools",
    eyebrow: "Free online audio editor",
    title: "Every audio tool you need",
    subtitle: `${mainTools.length} free tools that run in your browser — no uploads, no signup.`,
  },
  {
    slug: "about",
    eyebrow: "About",
    title: `About ${siteConfig.name}`,
    subtitle: "Free, private audio editing that never leaves your device.",
  },
  {
    slug: "guides",
    eyebrow: "Guides",
    title: "Audio how-to guides",
    subtitle: "Step-by-step help for ringtones, cutting, joining and converting.",
  },
  ...guides.map((guide) => ({
    slug: guide.path.slice(1).replace(/\//g, "-"),
    eyebrow: "Guide",
    title: guide.card.title,
    subtitle: guide.card.subtitle,
  })),
  {
    slug: "privacy",
    eyebrow: "Privacy",
    title: "Your audio stays on your device",
    subtitle: "Files are processed in your browser and never uploaded.",
  },
];

// Decorative waveform bar heights (percent)
const BARS = [30, 55, 40, 75, 60, 90, 70, 100, 80, 65, 95, 50, 85, 60, 75, 45, 70, 55, 40, 30];

export const renderOgImage = ({ eyebrow, title, subtitle }: Omit<OgCard, "slug">): ImageResponse =>
  new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          color: "white",
          background:
            "radial-gradient(circle at 15% 0%, rgba(124,58,237,0.55), transparent 55%), radial-gradient(circle at 100% 10%, rgba(192,38,211,0.4), transparent 50%), #07060b",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, fontWeight: 600 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                background: "linear-gradient(135deg, #8b5cf6, #c026d3)",
                display: "flex",
              }}
            />
            {siteConfig.name}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              color: "#e9d5ff",
              padding: "10px 22px",
              borderRadius: 999,
              border: "2px solid rgba(196,181,253,0.35)",
            }}
          >
            {eyebrow}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: title.length > 26 ? 64 : 80, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>
            {title}
          </div>
          <div style={{ fontSize: 32, color: "#c4b5fd", lineHeight: 1.3 }}>{subtitle}</div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 110 }}>
            {BARS.map((h, i) => (
              <div
                key={i}
                style={{
                  width: 18,
                  height: `${h}%`,
                  borderRadius: 9,
                  background: "linear-gradient(180deg, #e879f9, #7c3aed)",
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#a1a1aa" }}>
            No uploads · No signup · No watermark
          </div>
        </div>
      </div>
    ),
    OG_SIZE
  );
