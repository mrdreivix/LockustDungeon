import type { ReactNode } from 'react';
import type { GearId } from '../../domain/armory';

/** Same ink as the outlines in the room pictures; the colours match the gear Pufek holds. */
const OUTLINE = '#241A3F';
const GOLD = '#FFC93C';
const STEEL = '#DCE2EA';
const WOOD = '#C98B55';

const line = {
  stroke: OUTLINE,
  strokeWidth: 2.4,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;
const thin = { ...line, strokeWidth: 1.8 } as const;

interface GearIconProps {
  readonly item: GearId;
  readonly size?: number;
  readonly className?: string;
}

/** Decorative 48 × 48 picture of a sword, a shield, armour or a charm; the text names it. */
export function GearIcon({ item, size = 48, className }: GearIconProps) {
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

interface SwordLook {
  /** Where the blade's tip is (the sword is drawn upright, then turned). */
  readonly tip: number;
  readonly halfWidth: number;
  readonly blade: string;
  readonly edge: string;
  readonly guard: string;
  readonly guardHalf: number;
  readonly grip: string;
}

/** An upright sword turned 45°, its tip to the top right. */
function sword(look: SwordLook, extra?: ReactNode): ReactNode {
  const { tip, halfWidth: w, guardHalf: g } = look;
  return (
    <g transform="rotate(45 24 24)">
      <path d={`M${24 - w} 31V${tip + 5}L24 ${tip}l${w} 5V31z`} fill={look.blade} {...line} />
      <path d={`M24 ${tip + 4}V29`} stroke={look.edge} strokeWidth={1.6} />
      <rect x={24 - g} y="30" width={2 * g} height="4.6" rx="2" fill={look.guard} {...line} />
      <rect x="21.9" y="34.6" width="4.2" height="6.6" rx="1.4" fill={look.grip} {...thin} />
      <circle cx="24" cy="43.4" r="2.6" fill={look.guard} {...thin} />
      {extra}
    </g>
  );
}

/** A charm on its chain: the chain hangs from the top corners. */
function charm(pendant: ReactNode): ReactNode {
  return (
    <>
      <path d="M11 4q13 26 26 0" fill="none" stroke={OUTLINE} strokeWidth={3.6} />
      <path d="M11 4q13 26 26 0" fill="none" stroke={GOLD} strokeWidth={1.6} />
      {pendant}
    </>
  );
}

function star(cx: number, cy: number, outer: number, inner: number, points = 5): string {
  return (
    Array.from({ length: points * 2 }, (_, i) => {
      const angle = -Math.PI / 2 + (i * Math.PI) / points;
      const r = i % 2 === 0 ? outer : inner;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join('') + 'Z'
  );
}

const HEATER = 'M9 9q15-4 30 0v15q-2 13-15 20Q11 37 9 24z';

const DRAWINGS: Readonly<Record<GearId, ReactNode>> = {
  woodenSword: sword({
    tip: 5,
    halfWidth: 3.6,
    blade: '#EBB97F',
    edge: '#B97A45',
    guard: '#8A5530',
    guardHalf: 9,
    grip: '#6B3F22',
  }),
  dagger: sword({
    tip: 14,
    halfWidth: 3.4,
    blade: STEEL,
    edge: '#8E99AA',
    guard: '#D9A441',
    guardHalf: 7,
    grip: '#5B3A22',
  }),
  steelSword: sword({
    tip: 3.5,
    halfWidth: 3.8,
    blade: STEEL,
    edge: '#8E99AA',
    guard: '#66728A',
    guardHalf: 9.5,
    grip: '#7A4A2A',
  }),
  magicStaff: (
    <>
      <circle cx="34" cy="12" r="10" fill="#C9A2FF" opacity="0.35" />
      <path d="M11 43 31 15" stroke={OUTLINE} strokeWidth={6.4} strokeLinecap="round" />
      <path d="M11 43 31 15" stroke="#A8743F" strokeWidth={3.2} strokeLinecap="round" />
      <path d="M29 18c-6-1-6-9-1-11" fill="none" stroke={OUTLINE} strokeWidth={5} />
      <path d="M29 18c-6-1-6-9-1-11" fill="none" stroke="#A8743F" strokeWidth={2.4} />
      <circle cx="33.5" cy="12" r="5.6" fill="#B58CFF" {...line} />
      <circle cx="31.8" cy="10.2" r="1.8" fill="#FFFFFF" />
      <rect
        x="17.5"
        y="30.5"
        width="5"
        height="3.4"
        rx="1"
        fill={GOLD}
        {...thin}
        transform="rotate(-55 20 32)"
      />
      <path d={star(41, 22, 3.4, 1.3, 4)} fill="#FFFFFF" />
    </>
  ),
  knightSword: sword(
    {
      tip: 2.5,
      halfWidth: 4.2,
      blade: '#EEF3FA',
      edge: '#7E9BC7',
      guard: '#F2B934',
      guardHalf: 11,
      grip: '#3A2E6E',
    },
    <>
      <circle cx="24" cy="32.3" r="2.2" fill="#4FB0FF" {...thin} strokeWidth={1.4} />
      <path d={star(19, 12, 3.6, 1.3, 4)} fill="#FFFFFF" />
    </>,
  ),
  leatherVest: (
    <>
      <path d="M12 13q0-4 4-5l5-2q3 7 6 0l5 2q4 1 4 5l1 27q-13 5-26 0z" fill="#B97A45" {...line} />
      <path d="M21 6q3 7 6 0l-1 34q-2 1-4 0z" fill="#F6E3C4" {...line} />
      <path
        d="M21.6 17l4.8 3M26.4 17l-4.8 3M21.6 25l4.8 3M26.4 25l-4.8 3"
        stroke="#5B3420"
        strokeWidth={1.6}
      />
      <path d="M16 12l1 26M32 12l-1 26" stroke="#FCE3C0" strokeWidth={1.2} strokeDasharray="2 2" />
    </>
  ),
  chainmail: (
    <>
      <path d="M15 8l5-2q4 5 8 0l5 2 8 6-4 7-3-2v22H14V19l-3 2-4-7z" fill="#B7C0CD" {...line} />
      <path
        d="M16 14a2 2 0 0 0 4 0a2 2 0 0 0 4 0a2 2 0 0 0 4 0a2 2 0 0 0 4 0M16 20a2 2 0 0 0 4 0a2 2 0 0 0 4 0a2 2 0 0 0 4 0a2 2 0 0 0 4 0M16 26a2 2 0 0 0 4 0a2 2 0 0 0 4 0a2 2 0 0 0 4 0a2 2 0 0 0 4 0"
        fill="none"
        stroke="#6E7A8E"
        strokeWidth={1.2}
      />
      <rect x="14" y="31" width="20" height="4.4" fill="#6B3F22" {...thin} />
      <rect x="22" y="30.2" width="4.4" height="6" rx="1" fill={GOLD} {...thin} strokeWidth={1.4} />
    </>
  ),
  plateArmor: (
    <>
      <path d="M13 11q11-5 22 0l1 15q0 12-12 17-12-5-12-17z" fill="#C3CBD7" {...line} />
      <path d="M17 13q-2 9 1 20" fill="none" stroke="#FFFFFF" strokeWidth={3} opacity="0.8" />
      <path d="M24.5 13v24" stroke="#7D889B" strokeWidth={1.6} />
      <path d="M14.5 11.4q9.5-4 19 0" fill="none" stroke={GOLD} strokeWidth={2.6} />
      <circle cx="11" cy="12" r="5.8" fill="#AEB8C6" {...line} />
      <circle cx="37" cy="12" r="5.8" fill="#AEB8C6" {...line} />
      <path d="M14 32q10 4 20 0" fill="none" stroke={OUTLINE} strokeWidth={1.8} />
    </>
  ),
  mageRobe: (
    <>
      <path d="M17 6h14l4 6 5 30H8l5-30z" fill="#6A4FD8" {...line} />
      <path d="M22 6h4v36h-4z" fill={GOLD} {...thin} />
      <path d="M17 6q7 6 14 0" fill="none" stroke={OUTLINE} strokeWidth={2.2} />
      <path d={star(14.5, 22, 2.6, 1.1)} fill="#FFE38A" />
      <path d={star(33, 28, 2.6, 1.1)} fill="#FFE38A" />
      <path d={star(13, 35, 2.2, 0.9)} fill="#FFE38A" />
    </>
  ),
  woodenShield: (
    <>
      <circle cx="24" cy="24" r="18" fill={WOOD} />
      <path d="M18 7.1v33.8M24 6v36M30 7.1v33.8" stroke="#8A5530" strokeWidth={1.6} opacity="0.7" />
      <circle cx="24" cy="24" r="16.3" fill="none" stroke="#8C95A6" strokeWidth={3.4} />
      <circle cx="24" cy="24" r="18" fill="none" {...line} />
      <circle cx="24" cy="24" r="4.6" fill="#B7C0CE" {...thin} />
    </>
  ),
  crestShield: (
    <>
      <path d={HEATER} fill="#3F67D2" />
      <path d="M9 9q7.5-2 15-2.2v37Q11 37 9 24z" fill="#5B84EA" />
      <path d="M14 29l10-9 10 9v5l-10-9-10 9z" fill={GOLD} {...thin} />
      <circle cx="24" cy="14.5" r="2.8" fill={GOLD} {...thin} strokeWidth={1.4} />
      <path d={HEATER} fill="none" stroke="#F2C14E" strokeWidth={3} />
      <path d={HEATER} fill="none" {...line} />
    </>
  ),
  crystalShield: (
    <>
      <circle cx="24" cy="25" r="22" fill="#7FE3FF" opacity="0.25" />
      <path d={HEATER} fill="#8EE4F7" />
      <path d="M9 9q7.5-2 15-2.2V26L9 18z" fill="#E6FCFF" />
      <path
        d="M24 7v37M9 18l15 8 15-8M15 8l9 18 9-18"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={1.4}
      />
      <path d={HEATER} fill="none" stroke="#E8FBFF" strokeWidth={3} />
      <path d={HEATER} fill="none" {...line} />
      <path d={star(16, 15, 3.4, 1.2, 4)} fill="#FFFFFF" />
    </>
  ),
  luckyClover: charm(
    <>
      <circle cx="24" cy="30" r="10" fill="#FFF4D6" stroke={GOLD} strokeWidth={3} />
      <circle cx="24" cy="30" r="11.5" fill="none" {...thin} />
      <circle cx="20.6" cy="26.6" r="3.6" fill="#3FB45E" />
      <circle cx="27.4" cy="26.6" r="3.6" fill="#3FB45E" />
      <circle cx="20.6" cy="33.4" r="3.6" fill="#3FB45E" />
      <circle cx="27.4" cy="33.4" r="3.6" fill="#3FB45E" />
      <circle cx="24" cy="30" r="1.4" fill="#2A7A3E" />
    </>,
  ),
  owlAmulet: charm(
    <>
      <path
        d="M14.5 24l1.5-7 5 5h6l5-5 1.5 7q2 15-9.5 16Q12.5 39 14.5 24z"
        fill="#8A6BFF"
        {...line}
      />
      <circle cx="20" cy="27" r="3.6" fill="#FFF4D6" />
      <circle cx="28" cy="27" r="3.6" fill="#FFF4D6" />
      <circle cx="20" cy="27" r="1.7" fill={OUTLINE} />
      <circle cx="28" cy="27" r="1.7" fill={OUTLINE} />
      <path d="M22.4 31h3.2L24 34z" fill="#FFB547" />
    </>,
  ),
  sunAmulet: charm(
    <>
      <path d={star(24, 30, 12.5, 7.5, 8)} fill="#FFB547" {...thin} />
      <circle cx="24" cy="30" r="5.8" fill="#FFE07A" {...thin} />
    </>,
  ),
  dragonEye: charm(
    <>
      <ellipse cx="24" cy="30" rx="9" ry="12" fill="#FFD45C" {...line} />
      <ellipse cx="24" cy="30" rx="6" ry="9" fill="#FF7A2E" />
      <ellipse cx="22.4" cy="26.4" rx="2.4" ry="3.2" fill="#FFE36B" />
      <ellipse cx="24" cy="30" rx="1.4" ry="7" fill={OUTLINE} />
    </>,
  ),
};
