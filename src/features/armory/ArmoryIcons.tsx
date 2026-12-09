/** Same ink as the outlines in the room pictures. */
const OUTLINE = '#241A3F';

const line = { stroke: OUTLINE, strokeWidth: 2.2, strokeLinejoin: 'round' } as const;

interface IconProps {
  readonly size?: number;
  readonly className?: string;
}

/** Decorative pair of crossed swords on a little rack, like the one in the Zbrojownia. */
export function RackIcon({ size = 48, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 39h36v6H6z" fill="#A8683E" {...line} />
      <g transform="rotate(-38 24 24)">
        <path d="M21 33V9l3-5 3 5v24z" fill="#E4E9F0" {...line} />
        <path d="M15.5 33h17" stroke={OUTLINE} strokeWidth={5.4} strokeLinecap="round" />
        <path d="M15.5 33h17" stroke="#F2B934" strokeWidth={2.8} strokeLinecap="round" />
        <path d="M24 35.5v7" stroke={OUTLINE} strokeWidth={5.4} strokeLinecap="round" />
        <path d="M24 35.5v7" stroke="#7A4A2A" strokeWidth={2.6} strokeLinecap="round" />
      </g>
      <g transform="rotate(38 24 24)">
        <path d="M21 33V9l3-5 3 5v24z" fill="#EBB97F" {...line} />
        <path d="M15.5 33h17" stroke={OUTLINE} strokeWidth={5.4} strokeLinecap="round" />
        <path d="M15.5 33h17" stroke="#8A5530" strokeWidth={2.8} strokeLinecap="round" />
        <path d="M24 35.5v7" stroke={OUTLINE} strokeWidth={5.4} strokeLinecap="round" />
        <path d="M24 35.5v7" stroke="#6B3F22" strokeWidth={2.6} strokeLinecap="round" />
      </g>
    </svg>
  );
}

interface ChestIconProps extends IconProps {
  /** A padlock hangs on the chest while it does not open yet. */
  readonly locked?: boolean;
}

/** Decorative treasure chest; open with gold inside, or shut with a padlock. */
export function ChestIcon({ size = 48, className, locked = false }: ChestIconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      {locked ? (
        <path d="M6 22q0-12 18-12t18 12z" fill="#B8743F" {...line} />
      ) : (
        <>
          <path d="M8 21 11 6h26l3 15z" fill="#8A4E2C" {...line} />
          <circle cx="17" cy="20" r="4" fill="#FFC93C" {...line} strokeWidth={1.6} />
          <circle cx="24" cy="18" r="4" fill="#FFC93C" {...line} strokeWidth={1.6} />
          <circle cx="31" cy="20" r="4" fill="#FFC93C" {...line} strokeWidth={1.6} />
          <path d="M22 17l2-3 2 3-2 3z" fill="#4FD8F0" {...line} strokeWidth={1.2} />
        </>
      )}
      <path d="M6 22h36v20H6z" fill="#C9874E" {...line} />
      <path d="M6 22h36v5H6z" fill="#A8683E" {...line} />
      <path d="M12 22v20M36 22v20" stroke="#E8B53C" strokeWidth={2.6} />
      {locked ? (
        <>
          <path d="M19.5 28v-3a4.5 4.5 0 0 1 9 0v3" fill="none" stroke={OUTLINE} strokeWidth={4} />
          <path d="M19.5 28v-3a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="#FFC93C" strokeWidth={2} />
          <rect x="17.5" y="28" width="13" height="11" rx="2.5" fill="#FFC93C" {...line} />
          <circle cx="24" cy="32.6" r="1.6" fill={OUTLINE} />
        </>
      ) : (
        <rect x="20.5" y="26" width="7" height="8" rx="1.6" fill="#FFC93C" {...line} />
      )}
    </svg>
  );
}
