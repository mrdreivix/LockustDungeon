import type { ReactNode } from 'react';
import type { CraftingStation, RecipeId } from '../../domain/crafting';

/** Same ink as the outlines in the room pictures. */
const OUTLINE = '#241A3F';
const GLASS = '#EAF4FF';
const CORK = '#B07A4A';

const line = {
  stroke: OUTLINE,
  strokeWidth: 2.5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

interface RecipeIconProps {
  readonly recipe: RecipeId;
  readonly size?: number;
  readonly className?: string;
}

/** Each station is represented by its signature recipe. */
export const STATION_ICON: Readonly<Record<CraftingStation, RecipeId>> = {
  cauldron: 'focusElixir',
  stove: 'oatCookies',
};

/** Decorative 48 × 48 picture of a potion or a dish; the text next to it names it. */
export function RecipeIcon({ recipe, size = 48, className }: RecipeIconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      {DRAWINGS[recipe]}
    </svg>
  );
}

interface PointProps {
  readonly x: number;
  readonly y: number;
}

function Shine({ x, y }: PointProps) {
  return <ellipse cx={x} cy={y} rx={2.2} ry={4} fill="#FFFFFF" opacity={0.7} />;
}

/** Four-pointed glint with curved sides. */
function twinklePath(x: number, y: number, r = 5, pinch = 0.8): string {
  return (
    `M${x} ${y - r}Q${x + pinch} ${y - pinch} ${x + r} ${y}` +
    `Q${x + pinch} ${y + pinch} ${x} ${y + r}` +
    `Q${x - pinch} ${y + pinch} ${x - r} ${y}` +
    `Q${x - pinch} ${y - pinch} ${x} ${y - r}Z`
  );
}

function Twinkle({ x, y, color }: PointProps & { readonly color: string }) {
  return <path d={twinklePath(x, y)} fill={color} />;
}

function Steam({ x }: { readonly x: number }) {
  return (
    <g fill="none" stroke="#B9A8CC" strokeWidth={2.2} strokeLinecap="round">
      <path d={`M${x} 10.5c-2.5-2.5 2.5-4.5 0-7.5`} />
      <path d={`M${x + 7} 10.5c-2.5-2.5 2.5-4.5 0-7.5`} />
    </g>
  );
}

interface MarshmallowProps extends PointProps {
  readonly fill: string;
  readonly tilt?: number;
}

function Marshmallow({ x, y, fill, tilt = 0 }: MarshmallowProps) {
  return (
    <rect
      x={x}
      y={y}
      width={6.5}
      height={5.5}
      rx={1.5}
      fill={fill}
      {...line}
      strokeWidth={1.8}
      transform={`rotate(${tilt} ${x + 3.25} ${y + 2.75})`}
    />
  );
}

const FLASK = 'M20 10H28V18.6A13 13 0 1 1 20 18.6Z';
const BOTTLE = 'M21 11H27V16L33 21V41A4 4 0 0 1 29 45H19A4 4 0 0 1 15 41V21L21 16Z';
const ERLENMEYER = 'M20 9H28V18L39 38A4 4 0 0 1 35.5 44H12.5A4 4 0 0 1 9 38L20 18Z';
const FLAME =
  'M24 31.4c1.3 1.7 2.7 2.6 2.7 4.3a2.7 2.7 0 0 1-5.4 0c0-1.2.6-1.7 1.2-2.3' +
  '.1.8.4 1.2.8 1.4 0-1.4.2-2.4.7-3.4Z';
const MUG_HANDLE = 'M33 23h3.5a5 5 0 0 1 0 10H33';

const COOKIE_CHIPS: readonly (readonly [number, number])[] = [
  [14, 25],
  [22, 23],
  [18, 32],
  [25, 33],
  [12, 32],
  [31, 13],
  [36, 19],
];

const DRAWINGS: Readonly<Record<RecipeId, ReactNode>> = {
  focusElixir: (
    <>
      <path d={FLASK} fill={GLASS} />
      <path d="M11.2 29Q17.5 26.5 24 29T36.8 29A13 13 0 1 1 11.2 29Z" fill="#6FD3FF" />
      <circle cx={20} cy={36} r={2} fill="#FFFFFF" opacity={0.75} />
      <circle cx={28} cy={33} r={1.4} fill="#FFFFFF" opacity={0.75} />
      <path d={FLASK} fill="none" {...line} />
      <rect x={18.5} y={4} width={11} height={7} rx={2} fill={CORK} {...line} />
      <Shine x={16.5} y={25} />
      <Twinkle x={39} y={10} color="#6FD3FF" />
    </>
  ),
  streakTonic: (
    <>
      <path d={BOTTLE} fill={GLASS} />
      <path d="M15 27H33V41A4 4 0 0 1 29 45H19A4 4 0 0 1 15 41Z" fill="#FF8A47" />
      <path d={BOTTLE} fill="none" {...line} />
      <rect x={18} y={29} width={12} height={11} rx={2} fill="#FFF4E0" {...line} strokeWidth={2} />
      <path d={FLAME} fill="#FF5A1F" />
      <rect x={19.5} y={4} width={9} height={8} rx={2} fill={CORK} {...line} />
      <Shine x={19} y={24} />
    </>
  ),
  luckDraught: (
    <>
      <path d={ERLENMEYER} fill={GLASS} />
      <path
        d="M13.4 30Q19 28 24 30T34.6 30L39 38A4 4 0 0 1 35.5 44H12.5A4 4 0 0 1 9 38Z"
        fill="#5BE38A"
      />
      <circle cx={19} cy={38} r={1.8} fill="#FFFFFF" opacity={0.75} />
      <circle cx={27} cy={35} r={1.3} fill="#FFFFFF" opacity={0.75} />
      <path d={ERLENMEYER} fill="none" {...line} />
      <rect x={18.5} y={3.5} width={11} height={7} rx={2} fill={CORK} {...line} />
      <Twinkle x={39} y={14} color="#FFD23F" />
      <Twinkle x={8} y={22} color="#5BE38A" />
    </>
  ),
  oatCookies: (
    <>
      <circle cx={30} cy={19} r={12} fill="#E2A55C" {...line} />
      <circle cx={19} cy={29} r={13} fill="#EDB56A" {...line} />
      {COOKIE_CHIPS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.9} fill="#6B3F24" />
      ))}
      <ellipse cx={15} cy={22} rx={3} ry={1.6} fill="#FFFFFF" opacity={0.45} />
    </>
  ),
  hotCocoa: (
    <>
      <Steam x={17} />
      <path d={MUG_HANDLE} fill="none" stroke={OUTLINE} strokeWidth={6} />
      <path d={MUG_HANDLE} fill="none" stroke="#E2474F" strokeWidth={2} />
      <path d="M9 18h24v18a7 7 0 0 1-7 7H16a7 7 0 0 1-7-7Z" fill="#E2474F" {...line} />
      <ellipse cx={21} cy={18} rx={12} ry={3.4} fill="#7A4A2C" {...line} />
      <Marshmallow x={13} y={13.5} fill="#FFFFFF" />
      <Marshmallow x={20.5} y={12.5} fill="#FFE3EE" tilt={14} />
      <circle cx={15} cy={29} r={1.6} fill="#FFFFFF" opacity={0.8} />
      <circle cx={22} cy={34} r={1.6} fill="#FFFFFF" opacity={0.8} />
      <circle cx={27} cy={27} r={1.6} fill="#FFFFFF" opacity={0.8} />
    </>
  ),
  pumpkinSoup: (
    <>
      <Steam x={18} />
      <path d="M30 24 40 12" stroke={OUTLINE} strokeWidth={5} strokeLinecap="round" />
      <path d="M30 24 40 12" stroke="#E0B24A" strokeWidth={2} strokeLinecap="round" />
      <rect x={17} y={37} width={14} height={5} rx={2} fill="#4A9A8B" {...line} />
      <path d="M6 24H42A18 15 0 0 1 6 24Z" fill="#5FB3A3" {...line} />
      <ellipse cx={24} cy={24} rx={18} ry={4.5} fill="#FF9A3C" {...line} />
      <ellipse cx={19} cy={23.5} rx={3} ry={1.2} fill="#FFD9A8" />
      <path d="M26 22.5q3-2.5 5 0q-2.5 1.5-5 0Z" fill="#6B8E3A" />
      <Shine x={12} y={30} />
    </>
  ),
};
