import type { AchievementGroup } from '../../domain/achievements';

/** Same ink as the outlines in the room pictures. */
const OUTLINE = '#241A3F';

interface MedalColors {
  readonly straps: readonly [string, string];
  readonly disc: string;
  readonly rim: string;
  readonly star: string;
}

const GOLD = { disc: '#F7C84A', rim: '#D99A1E', star: '#FFF1BF' } as const;
const SILVER = { disc: '#D5DEEA', rim: '#9AA8BE', star: '#FFFFFF' } as const;

/** Each group of achievements has its own ribbon; the disc is bronze, gold or silver. */
const COLORS: Readonly<Record<AchievementGroup, MedalColors>> = {
  start: { straps: ['#F07F5A', '#FFC36B'], disc: '#E8A05C', rim: '#C27436', star: '#FFE2B8' },
  time: { straps: ['#5B8DEF', '#A9CBFF'], ...GOLD },
  sessions: { straps: ['#3FB487', '#A2E8C4'], ...SILVER },
  focus: { straps: ['#9B6BDF', '#D2B8FF'], ...GOLD },
  streak: { straps: ['#E2574C', '#FFA27F'], ...GOLD },
  special: { straps: ['#EC6FA6', '#FFB8D6'], ...SILVER },
};

/** Not earned yet: the same medal, pale grey. */
const LOCKED: MedalColors = {
  straps: ['#CFC6DA', '#E4DDEC'],
  disc: '#E2DCE9',
  rim: '#BDB3CB',
  star: '#F3EFF7',
};

/** A five-pointed star in the middle of the disc. */
const STAR =
  Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? 6.4 : 2.7;
    const x = 24 + radius * Math.cos(angle);
    const y = 31 + radius * Math.sin(angle);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join('') + 'Z';

interface MedalIconProps {
  readonly group: AchievementGroup;
  readonly earned: boolean;
  readonly size?: number;
  readonly className?: string;
}

/** Decorative medal on a ribbon; the text next to it says what it is for. */
export function MedalIcon({ group, earned, size = 48, className }: MedalIconProps) {
  const colors = earned ? COLORS[group] : LOCKED;
  const line = { stroke: OUTLINE, strokeWidth: 2, strokeLinejoin: 'round' } as const;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3h9l7 19-8 3z" fill={colors.straps[0]} {...line} />
      <path d="M36 3h-9l-7 19 8 3z" fill={colors.straps[1]} {...line} />
      <circle cx="24" cy="31" r="13" fill={colors.disc} {...line} strokeWidth={2.2} />
      <circle cx="24" cy="31" r="9" fill="none" stroke={colors.rim} strokeWidth={1.6} />
      <path
        d={STAR}
        fill={colors.star}
        stroke={colors.rim}
        strokeWidth={1}
        strokeLinejoin="round"
      />
      {earned && (
        <path
          d="M16 27a9.5 9.5 0 0 1 5.5-5"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.85}
          strokeWidth={2}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
