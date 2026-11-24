import type { CSSProperties } from "react";

/**
 * The Market stall from the owner's Scratch market screen.
 * Coordinates are pixels of that 945x708 screenshot, offset by (600, 140).
 */
const SCALLOPS = [22, 98, 174, 250];
const SCALLOP_W = 77;
const SAG = 20;

function bulbsFor(x: number) {
  return [0.08, 0.3, 0.5, 0.7, 0.92].map((t) => {
    const bx = x + SCALLOP_W * t;
    // Quadratic sag: y = 131 + 2*SAG*t*(1-t) for control point at depth SAG*2
    const by = 131 + 2 * SAG * t * (1 - t) + 3;
    return { bx, by };
  });
}

export function MarketStand({ className, style }: { className?: string; style?: CSSProperties }) {
  const ink = "var(--stand-ink)";
  return (
    <svg viewBox="0 0 347 430" className={className} style={style} fill="none" aria-hidden="true">
      {/* Counter body */}
      <path d="M112 304 L322 304 L307 418 L127 418 Z" fill="var(--stand-wood)" stroke={ink} strokeWidth="5" strokeLinejoin="round" />

      {/* Poles */}
      <rect x="116" y="128" width="15" height="146" fill="var(--stand-pole)" stroke="var(--stand-pole-edge)" strokeWidth="1" />
      <rect x="302" y="128" width="15" height="146" fill="var(--stand-pole)" stroke="var(--stand-pole-edge)" strokeWidth="1" />

      {/* Shopkeeper */}
      <rect x="182" y="198" width="96" height="78" fill="var(--stand-face)" stroke={ink} strokeWidth="3" />
      <rect x="177" y="181" width="102" height="21" fill="var(--stand-hat)" stroke={ink} strokeWidth="3" />
      <rect x="169" y="197" width="62" height="14" fill="var(--stand-brim)" stroke={ink} strokeWidth="3" />
      <circle cx="192" cy="228" r="4.5" fill={ink} />
      <circle cx="235" cy="228" r="4.5" fill={ink} />
      <path d="M211 241 Q219 248 227 240" stroke={ink} strokeWidth="3" strokeLinecap="round" />

      {/* Register */}
      <rect x="116" y="232" width="51" height="32" fill="var(--stand-register)" stroke="var(--stand-register-edge)" strokeWidth="2" />
      <rect x="116" y="262" width="74" height="22" fill="var(--stand-register)" stroke="var(--stand-register-edge)" strokeWidth="2" />
      <rect x="125" y="271" width="32" height="5" fill="var(--stand-brim)" stroke="var(--stand-register-edge)" strokeWidth="1" />

      {/* Tips jar */}
      <rect x="266" y="240" width="34" height="45" rx="5" fill="var(--stand-glass)" stroke={ink} strokeWidth="2.5" />
      <rect x="269" y="262" width="28" height="20" rx="3" fill="var(--stand-money)" />
      <rect x="265" y="228" width="36" height="13" rx="4" fill="var(--stand-wood-light)" stroke={ink} strokeWidth="2.5" />
      <rect x="268" y="244" width="30" height="13" fill="var(--stand-face)" stroke={ink} strokeWidth="1.5" />
      <text x="283" y="255" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="var(--font-scratch)" fill={ink}>
        Tips
      </text>

      {/* Counter top + hand */}
      <rect x="108" y="270" width="220" height="35" fill="var(--stand-wood)" stroke={ink} strokeWidth="4" />
      <ellipse cx="238" cy="272" rx="14" ry="9" fill="var(--stand-face)" stroke={ink} strokeWidth="2.5" />

      {/* Awning scallops */}
      {SCALLOPS.map((x) => (
        <path
          key={x}
          d={`M${x} 131 Q${x + SCALLOP_W / 2} ${131 + SAG * 2} ${x + SCALLOP_W} 131 Z`}
          fill="var(--stand-awning)"
          stroke={ink}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      ))}

      {/* Roof */}
      <path
        d="M19 106 L100 105 C150 104 186 42 212 9 C240 42 282 102 331 104 L331 131 L19 131 Z"
        fill="var(--stand-wood)"
        stroke={ink}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M122 125 L212 42 L306 125 Z" fill="var(--stand-wood-light)" stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      <line x1="19" y1="131" x2="331" y2="131" stroke={ink} strokeWidth="5" />

      {/* String lights */}
      {SCALLOPS.flatMap((x) =>
        bulbsFor(x).map(({ bx, by }) => (
          <g key={`${x}-${bx}`}>
            <rect x={bx - 2.5} y={by - 4} width="5" height="5" fill="var(--stand-socket)" />
            <circle cx={bx} cy={by + 5} r="5" fill="var(--stand-bulb)" />
          </g>
        )),
      )}

      {/* Sign */}
      <line x1="96" y1="131" x2="96" y2="152" stroke="var(--stand-pole-edge)" strokeWidth="2" />
      <rect x="20" y="152" width="92" height="33" fill="var(--stand-wood-dark)" stroke={ink} strokeWidth="2" />
      <text x="66" y="174" textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="Georgia, 'Times New Roman', serif" fill="var(--stand-sign-ink)">
        - Market -
      </text>
    </svg>
  );
}
