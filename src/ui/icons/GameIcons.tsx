import type { ReactNode } from 'react';
import type { FireLevel } from '../../domain/streak';
import { cx } from '../cx';
import styles from './GameIcons.module.css';

interface IconProps {
  readonly size?: number;
  readonly className?: string;
}

const OUTLINE = '#7A3E00';

/** Decorative 32 × 32 icon: hidden from screen readers, the text next to it says what it is. */
function GameSvg({ size = 24, className, children }: IconProps & { readonly children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const STAR_PATH =
  'M16 3.8 19.64 11.78 28.36 12.78 21.9 18.72 23.64 27.32 16 23 ' +
  '8.36 27.32 10.1 18.72 3.64 12.78 12.36 11.78Z';

/** Skill point. */
export function StarIcon(props: IconProps) {
  return (
    <GameSvg {...props}>
      <path
        d={STAR_PATH}
        fill="#FFC93C"
        stroke={OUTLINE}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path d="M16 23 23.64 27.32 21.9 18.72 28.36 12.78Z" fill="#F59E0B" opacity={0.55} />
      <ellipse
        cx={12.6}
        cy={12.4}
        rx={2.3}
        ry={1.2}
        transform="rotate(-35 12.6 12.4)"
        fill="#FFFFFF"
        opacity={0.75}
      />
    </GameSvg>
  );
}

/** Dungeon key. */
export function KeyIcon(props: IconProps) {
  const parts = (
    <>
      <circle cx={9.5} cy={16} r={6.2} />
      <rect x={14} y={13.8} width={15} height={4.4} rx={1.6} />
      <rect x={21.5} y={17} width={2.8} height={5} rx={1} />
      <rect x={25.6} y={17} width={2.8} height={6.2} rx={1} />
    </>
  );
  return (
    <GameSvg {...props}>
      <g transform="rotate(-35 16 16)">
        <g fill={OUTLINE} stroke={OUTLINE} strokeWidth={3} strokeLinejoin="round">
          {parts}
        </g>
        <g fill="#FFC93C">{parts}</g>
        <circle cx={9.5} cy={16} r={2.7} fill="#33D6C0" stroke={OUTLINE} strokeWidth={1.4} />
        <rect x={15} y={14.6} width={12} height={1.3} rx={0.6} fill="#FFFFFF" opacity={0.55} />
      </g>
    </GameSvg>
  );
}

const FLAME_COLORS: Readonly<Record<FireLevel, { outer: string; inner: string; scale: number }>> = {
  embers: { outer: '#C9764A', inner: '#F2B36B', scale: 0.72 },
  small: { outer: '#FF8A2A', inner: '#FFE27A', scale: 0.86 },
  steady: { outer: '#FF7A1A', inner: '#FFE27A', scale: 1 },
  roaring: { outer: '#FF5A1F', inner: '#FFF09A', scale: 1.08 },
};

const FLAME_OUTER =
  'M16 2.5C17.6 7 23.5 10.3 23.5 17.6A7.5 7.5 0 0 1 8.5 17.6C8.5 13.6 10.6 11.5 12.4 9.6 ' +
  '12.6 11.8 13.4 13.1 14.6 14 14.6 9.8 15 6.4 16 2.5Z';
const FLAME_INNER =
  'M16 13C17.5 15.2 20 16.8 20 19.8A4 4 0 0 1 12 19.8C12 17.9 13.1 16.9 14 15.8 ' +
  '14.1 16.8 14.6 17.5 15.2 18 15.2 16.2 15.4 14.6 16 13Z';

/** The fireplace flame, sized and coloured by the streak. */
export function FlameIcon({ level, ...props }: IconProps & { readonly level: FireLevel }) {
  const { outer, inner, scale } = FLAME_COLORS[level];
  return (
    <GameSvg {...props}>
      <g transform={`translate(16 29) scale(${scale}) translate(-16 -29)`}>
        <g className={cx(styles.flicker, level === 'embers' && styles.calm)}>
          <path
            d={FLAME_OUTER}
            fill={outer}
            stroke="#8A2E0A"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <path
            d={FLAME_INNER}
            fill={inner}
          />
        </g>
        <rect
          x={9}
          y={25.5}
          width={14}
          height={3.5}
          rx={1.75}
          fill="#7A4A2C"
          stroke="#3A1E10"
          strokeWidth={1}
        />
      </g>
    </GameSvg>
  );
}
