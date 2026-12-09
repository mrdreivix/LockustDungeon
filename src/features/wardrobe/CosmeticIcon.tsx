import type { ReactNode } from 'react';
import type { CosmeticId } from '../../domain/wardrobe';

/** Same ink as the outlines in the room pictures; the colours match Pufek's real clothes. */
const OUTLINE = '#241A3F';
const RED = '#E2474F';
const CREAM = '#FFF4E8';
const GOLD = '#FFC93C';

const line = {
  stroke: OUTLINE,
  strokeWidth: 2.4,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

interface CosmeticIconProps {
  readonly item: CosmeticId;
  readonly size?: number;
  readonly className?: string;
}

/** Decorative 48 × 48 picture of a hat, glasses, a scarf…; the text next to it names it. */
export function CosmeticIcon({ item, size = 48, className }: CosmeticIconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      {DRAWINGS[item]}
    </svg>
  );
}

function star(cx: number, cy: number, outer: number, inner: number): string {
  return (
    Array.from({ length: 10 }, (_, i) => {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outer : inner;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join('') + 'Z'
  );
}

const DRAWINGS: Readonly<Record<CosmeticId, ReactNode>> = {
  beanie: (
    <>
      <path d="M10 30C10 13 38 13 38 30z" fill={RED} {...line} />
      <path d="M13 21.5h22" stroke={CREAM} strokeWidth={3} />
      <rect x="8" y="28" width="32" height="8" rx="3" fill={CREAM} {...line} />
      <circle cx="24" cy="11" r="5" fill={CREAM} {...line} />
    </>
  ),
  mortarboard: (
    <>
      <rect x="15" y="21" width="18" height="11" rx="3" fill="#2E2550" {...line} />
      <path d="M4 19l20-8 20 8-20 8z" fill="#3B3170" {...line} />
      <path d="M24 19q10 1 12 10" fill="none" stroke={GOLD} strokeWidth={2.6} />
      <rect x="34" y="28" width="5" height="9" rx="2" fill={GOLD} {...line} strokeWidth={1.8} />
      <circle cx="24" cy="19" r="2.2" fill={GOLD} />
    </>
  ),
  explorerHat: (
    <>
      <ellipse cx="24" cy="33" rx="21" ry="6" fill="#A8743F" {...line} />
      <path d="M12 33C12 14 36 14 36 33z" fill="#C08A4E" {...line} />
      <path d="M12.6 28.5c6 2.2 16.8 2.2 22.8 0" fill="none" stroke="#5B3A1E" strokeWidth={4} />
    </>
  ),
  crown: (
    <>
      <path d="M8 35V15l8 9 8-12 8 12 8-9v20z" fill="#F7C84A" {...line} />
      <rect x="8" y="29" width="32" height="7" rx="2" fill="#E5A92E" {...line} />
      <circle cx="16" cy="32.5" r="1.8" fill="#E2474F" />
      <circle cx="24" cy="32.5" r="1.8" fill="#5B8DEF" />
      <circle cx="32" cy="32.5" r="1.8" fill="#3FB487" />
    </>
  ),
  wizardHat: (
    <>
      <path d="M11 36 27 5l9 31z" fill="#6A4FD8" {...line} />
      <ellipse cx="24" cy="37" rx="19" ry="5" fill="#5B3FD6" {...line} />
      <path d={star(25, 23, 4.5, 1.9)} fill={GOLD} />
      <path d={star(20, 31, 2.6, 1.1)} fill={GOLD} />
    </>
  ),
  readingGlasses: (
    <>
      <path d="M4 22l3-2M44 22l-3-2" {...line} />
      <circle cx="15" cy="26" r="8" fill="rgba(234,244,255,0.75)" {...line} />
      <circle cx="33" cy="26" r="8" fill="rgba(234,244,255,0.75)" {...line} />
      <path d="M23 25.5q1-2 2 0" fill="none" {...line} />
      <path d="M11 22.5a5 5 0 0 1 4-2" fill="none" stroke="#FFFFFF" strokeWidth={1.8} />
    </>
  ),
  sunglasses: (
    <>
      <path d="M4 21l3-1M44 21l-3-1" {...line} />
      <rect x="6" y="19" width="16" height="13" rx="6" fill="#2B2340" {...line} />
      <rect x="26" y="19" width="16" height="13" rx="6" fill="#2B2340" {...line} />
      <path d="M22 23q2-2 4 0" fill="none" {...line} />
      <path d="M10 23.5l4-2M30 23.5l4-2" stroke="#9C8FD0" strokeWidth={2} />
    </>
  ),
  scarf: (
    <>
      <rect x="26" y="17" width="10" height="23" rx="3" fill={RED} {...line} />
      <path d="M28 25h6M28 31h6" stroke={CREAM} strokeWidth={3} />
      <path d="M28 41v3M31 41v3M34 41v3" stroke={RED} strokeWidth={2} />
      <ellipse cx="22" cy="17" rx="15" ry="6.5" fill={RED} {...line} />
      <path d="M14 13.5v7M20 11.5v11M26 11.5v11M32 13.5v7" stroke={CREAM} strokeWidth={2.4} />
    </>
  ),
  bowtie: (
    <>
      <path d="M24 24 7 14v20zM24 24l17-10v20z" fill="#7C5CFF" {...line} />
      <circle cx="24" cy="24" r="4.6" fill="#5B3FD6" {...line} />
    </>
  ),
  cape: (
    <>
      <path d="M14 9h20q6 18 9 31-19 5-38 0 3-13 9-31z" fill="#E23D5A" {...line} />
      <path d="M14 9q10 7 20 0" fill="none" {...line} />
      <circle cx="24" cy="12.5" r="2.6" fill={GOLD} {...line} strokeWidth={1.6} />
    </>
  ),
  wings: (
    <>
      <g fill="#BFE7FF" {...line}>
        <ellipse cx="14" cy="18" rx="10" ry="7" transform="rotate(-25 14 18)" />
        <ellipse cx="34" cy="18" rx="10" ry="7" transform="rotate(25 34 18)" />
      </g>
      <g fill="#E3D4FF" {...line}>
        <ellipse cx="16" cy="31" rx="7" ry="5" transform="rotate(25 16 31)" />
        <ellipse cx="32" cy="31" rx="7" ry="5" transform="rotate(-25 32 31)" />
      </g>
      <path d="M24 16v20" {...line} strokeWidth={3} />
    </>
  ),
};
