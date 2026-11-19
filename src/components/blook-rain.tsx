import { useMemo } from "react";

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

/** A chunky rounded block with a darker bottom edge, like a 3D tile. */
function Blook() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" fill="none" aria-hidden="true">
      <rect x="0" y="0" width="100" height="100" rx="12" fill="currentColor" />
      <rect x="0" y="0" width="100" height="100" rx="12" fill="var(--blook-shade)" />
      <rect x="0" y="0" width="100" height="84" rx="12" fill="currentColor" />
    </svg>
  );
}

/** Decorative rain of blocks drifting down the screen. */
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
            <Blook />
          </div>
        </div>
      ))}
    </div>
  );
}
