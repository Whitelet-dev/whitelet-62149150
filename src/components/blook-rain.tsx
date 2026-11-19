import { useMemo } from "react";

type Look = "plain" | "ears" | "horn";

const LOOKS: Look[] = ["plain", "ears", "horn"];
const COLOR_SLOTS = 6;

/** Deterministic PRNG so server render and client render match exactly. */
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Blook({ look }: { look: Look }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" fill="none" aria-hidden="true">
      {look === "ears" ? (
        <>
          <rect x="20" y="0" width="17" height="26" rx="8" fill="currentColor" />
          <rect x="63" y="0" width="17" height="26" rx="8" fill="currentColor" />
        </>
      ) : null}
      {look === "horn" ? <path d="M50 0 L64 24 L36 24 Z" fill="currentColor" /> : null}

      <rect x="6" y="10" width="88" height="86" rx="28" fill="currentColor" />
      <circle cx="35" cy="48" r="14" fill="var(--blook-eye)" />
      <circle cx="65" cy="48" r="14" fill="var(--blook-eye)" />
      <circle cx="37" cy="50" r="6.5" fill="var(--blook-ink)" />
      <circle cx="63" cy="50" r="6.5" fill="var(--blook-ink)" />
      <path
        d="M40 70 Q50 79 60 70"
        stroke="var(--blook-ink)"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Decorative rain of blooks drifting down the screen. */
export function BlookRain({ count = 20 }: { count?: number }) {
  const blooks = useMemo(() => {
    const rand = mulberry32(20261119);
    return Array.from({ length: count }, (_, i) => {
      const size = 30 + rand() * 46;
      return {
        id: i,
        left: rand() * 96,
        size,
        color: `var(--blook-${1 + Math.floor(rand() * COLOR_SLOTS)})`,
        look: LOOKS[Math.floor(rand() * LOOKS.length)] ?? "plain",
        duration: 9 + rand() * 11,
        delay: -rand() * 20,
        sway: 3.5 + rand() * 4.5,
        opacity: 0.5 + rand() * 0.5,
      };
    });
  }, [count]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {blooks.map((b) => (
        <div
          key={b.id}
          className="blook-fall absolute top-0"
          style={{
            left: `${b.left}%`,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
          }}
        >
          <div
            className="blook-sway"
            style={{
              width: `${b.size}px`,
              height: `${b.size}px`,
              opacity: b.opacity,
              color: b.color,
              animationDuration: `${b.sway}s`,
            }}
          >
            <Blook look={b.look} />
          </div>
        </div>
      ))}
    </div>
  );
}
