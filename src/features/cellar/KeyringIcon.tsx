/** Same ink as the outlines in the pictures (and the dungeon icons). */
const OUTLINE = '#241A3F';

interface KeyProps {
  /** Where the key hangs from the ring (the middle of its bow). */
  readonly x: number;
  readonly y: number;
  /** How far it swings out, in degrees. */
  readonly angle: number;
  readonly fill: string;
}

/** One small key hanging from the ring: bow, shaft and bit. */
function Key({ x, y, angle, fill }: KeyProps) {
  return (
    <g transform={`rotate(${angle} ${x} ${y - 4}) translate(${x} ${y})`}>
      <g stroke={OUTLINE} strokeWidth={1.8} strokeLinejoin="round" fill={fill}>
        <circle cx="0" cy="0" r="3.8" />
        <rect x="-1.3" y="3.4" width="2.6" height="12" rx="1" />
        <path d="M1.3 10.5h3.2v2h-1.4v1.2h1.4v2.1H1.3z" />
      </g>
      <circle cx="0" cy="0" r="1.4" fill={OUTLINE} />
    </g>
  );
}

/**
 * The key ring from the cellar wall: a leather strap, the iron ring and keys hanging from it
 * (a plain one, a silver-blue one, a golden one).
 */
export function KeyringIcon({
  size = 48,
  className,
}: {
  readonly size?: number;
  readonly className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="24" cy="25" r="21" fill="#FFC93C" opacity="0.22" />
      <circle cx="24" cy="17" r="8.5" fill="none" stroke={OUTLINE} strokeWidth="5" />
      <circle cx="24" cy="17" r="8.5" fill="none" stroke="#B4AFC0" strokeWidth="2.6" />
      <rect
        x="20.5"
        y="3"
        width="7"
        height="9"
        rx="2"
        fill="#A0602F"
        stroke={OUTLINE}
        strokeWidth="1.8"
      />
      <circle cx="24" cy="7" r="1.3" fill="#D9D4E2" />
      <Key x={15.5} y={27.5} angle={22} fill="#A88566" />
      <Key x={24} y={29.5} angle={0} fill="#B9D7F2" />
      <Key x={32.5} y={27.5} angle={-22} fill="#FFC93C" />
    </svg>
  );
}
