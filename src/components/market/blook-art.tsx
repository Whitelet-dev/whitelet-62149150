import { cn } from "@/lib/utils";
import { spaceBlookArt } from "@/lib/space-blooks";
import { emojiBlookArt } from "@/lib/emoji-blooks";
import { marketIconArt } from "@/lib/blooks";

type Props = { hue: number; feature: string; locked?: boolean; className?: string };

/** A cute collectible blook: chunky rounded block with a face and a little extra on top. */
export function BlookArt({ hue, feature, locked = false, className }: Props) {
  const custom = spaceBlookArt(feature) ?? emojiBlookArt(feature) ?? marketIconArt(feature);
  if (custom && !locked) {
    return <img src={custom.art.url} alt={custom.name} className={cn("h-full w-full object-contain", className)} />;
  }
  const body = locked ? "var(--blook-locked)" : `oklch(0.8 0.11 ${hue})`;
  const accent = locked ? "var(--blook-locked)" : `oklch(0.66 0.14 ${hue})`;
  const gold = locked ? "var(--blook-locked)" : "var(--blook-gold)";
  const bow = locked ? "var(--blook-locked)" : "var(--blook-bow)";
  const ink = locked ? "var(--blook-locked)" : "var(--blook-ink)";

  return (
    <svg viewBox="0 0 100 100" className={cn("h-full w-full", className)} fill="none" aria-hidden="true">
      {feature === "ears" && (
        <>
          <circle cx="24" cy="28" r="12" fill={accent} />
          <circle cx="76" cy="28" r="12" fill={accent} />
        </>
      )}

      <rect x="12" y="24" width="76" height="72" rx="14" fill={body} />
      <rect x="12" y="24" width="76" height="72" rx="14" fill="var(--blook-shade)" />
      <rect x="12" y="24" width="76" height="62" rx="14" fill={body} />

      {locked ? (
        <text
          x="50"
          y="71"
          textAnchor="middle"
          fontSize="34"
          fontFamily="var(--font-display)"
          fill="var(--blook-locked-ink)"
        >
          ?
        </text>
      ) : (
        <>
          <circle cx="36" cy="52" r="7" fill={ink} />
          <circle cx="64" cy="52" r="7" fill={ink} />
          <circle cx="38.5" cy="49.5" r="2.4" fill="var(--blook-eye-shine)" />
          <circle cx="66.5" cy="49.5" r="2.4" fill="var(--blook-eye-shine)" />
          <ellipse cx="26" cy="64" rx="5" ry="3" fill="var(--blook-cheek)" />
          <ellipse cx="74" cy="64" rx="5" ry="3" fill="var(--blook-cheek)" />
          {feature === "beak" ? (
            <polygon points="43,61 57,61 50,71" fill="var(--blook-beak)" />
          ) : (
            <path d="M43 65 Q50 72 57 65" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
          )}
        </>
      )}

      {feature === "crown" && <polygon points="30,27 30,9 40,18 50,5 60,18 70,9 70,27" fill={gold} />}
      {feature === "horn" && <polygon points="42,26 58,26 50,3" fill={gold} />}
      {feature === "halo" && <ellipse cx="50" cy="12" rx="22" ry="6" stroke={gold} strokeWidth="4" />}
      {feature === "antenna" && (
        <>
          <line x1="50" y1="25" x2="50" y2="9" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <circle cx="50" cy="8" r="5" fill={gold} />
        </>
      )}
      {feature === "bow" && (
        <>
          <polygon points="72,24 60,14 60,34" fill={bow} />
          <polygon points="72,24 84,14 84,34" fill={bow} />
          <circle cx="72" cy="24" r="4.5" fill={bow} />
        </>
      )}
    </svg>
  );
}

/** A gift box in the box's colour. */
export function BoxArt({ hue, className }: { hue: number; className?: string }) {
  const main = `oklch(0.72 0.13 ${hue})`;
  const lid = `oklch(0.8 0.12 ${hue})`;
  const ribbon = `oklch(0.56 0.13 ${hue})`;
  return (
    <svg viewBox="0 0 100 100" className={cn("h-full w-full", className)} fill="none" aria-hidden="true">
      <ellipse cx="40" cy="22" rx="11" ry="7" fill={ribbon} transform="rotate(-20 40 22)" />
      <ellipse cx="60" cy="22" rx="11" ry="7" fill={ribbon} transform="rotate(20 60 22)" />
      <rect x="14" y="40" width="72" height="54" rx="8" fill={main} />
      <rect x="14" y="40" width="72" height="54" rx="8" fill="var(--blook-shade)" />
      <rect x="14" y="40" width="72" height="46" rx="8" fill={main} />
      <rect x="44" y="40" width="12" height="54" fill={ribbon} />
      <rect x="10" y="27" width="80" height="18" rx="6" fill={lid} />
      <rect x="44" y="27" width="12" height="18" fill={ribbon} />
    </svg>
  );
}
