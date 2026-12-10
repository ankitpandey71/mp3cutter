/**
 * Ad container. Renders nothing until ads are switched on with
 * NEXT_PUBLIC_ADS_ENABLED=true — an empty "Advertisement" box on a live site
 * costs trust and layout space while earning nothing. Once an AdSense/Ezoic
 * publisher ID is available, swap the inner markup for the network's
 * <ins class="adsbygoogle"> tag (see /monetization for setup notes).
 */
export const adsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === "true";

interface AdSlotProps {
  slot: string;
  orientation?: "horizontal" | "vertical";
}

const AdSlot = ({ slot, orientation = "horizontal" }: AdSlotProps) => {
  if (!adsEnabled) return null;
  const isVertical = orientation === "vertical";
  return (
    <div
      data-ad-slot={slot}
      role="complementary"
      aria-label="Advertisement"
      className={`flex items-center justify-center rounded-2xl border border-dashed border-zinc-900/10 bg-white/30 text-[11px] font-medium uppercase tracking-wider text-zinc-400 backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-600 ${
        isVertical ? "h-64 w-full" : "h-24 w-full"
      }`}
    >
      Advertisement
    </div>
  );
};

export default AdSlot;
