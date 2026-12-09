import type { ReactNode } from 'react';
import type { RoomKind } from '../../domain/dungeon';

/** Same ink as the outlines in the pictures. */
const OUTLINE = '#241A3F';
const INK = '#5A3A22';
const GOLD = '#FFC93C';

const line = { stroke: OUTLINE, strokeWidth: 2.2, strokeLinejoin: 'round' } as const;

interface IconProps {
  readonly size?: number;
  readonly className?: string;
}

function Svg({ size = 48, className, children }: IconProps & { readonly children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** The cellar door with the purple light of the stairs behind it. */
export function DoorIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="24" cy="24" r="21" fill="#B48CFF" opacity="0.3" />
      <path d="M8 44V22a16 16 0 0 1 32 0v22z" fill="#B8AFC4" {...line} />
      <path d="M14 44V23a10 10 0 0 1 20 0v21z" fill="#B99CF2" {...line} />
      <path d="M17 34h14M18.5 38.5h11M20 42.5h8" stroke="#6E4FC0" strokeWidth={2} />
      <circle cx="21" cy="25" r="1.4" fill="#FFFFFF" />
      <circle cx="27" cy="20" r="1.1" fill="#FFFFFF" />
    </Svg>
  );
}

/** A floor plan: rooms on a grid joined by corridors. */
export function FloorIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="5" width="40" height="38" rx="6" fill="#F6E6C6" {...line} />
      <path d="M16 15h8M24 15v9M24 24h9M15 24v10" stroke="#B4532A" strokeWidth={3} />
      <rect x="9" y="10" width="10" height="10" rx="2.5" fill="#FFF6E2" {...line} />
      <rect x="21" y="10" width="10" height="10" rx="2.5" fill="#FFF6E2" {...line} />
      <rect x="21" y="20" width="10" height="10" rx="2.5" fill="#FFE9B0" {...line} />
      <rect x="10" y="29" width="10" height="10" rx="2.5" fill="#3B2F5C" {...line} />
      <path
        d="M13.4 32.6q1.6-2 3.2 0-1.6 1.3-1.6 2.6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={1.4}
      />
      <circle cx="15" cy="37" r="0.9" fill="#FFFFFF" />
    </Svg>
  );
}

/** A rolled-out map scroll. */
export function MapIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 10q16-5 32 0v28q-16-5-32 0z" fill="#F6E6C6" {...line} />
      <path d="M8 10v28" stroke={OUTLINE} strokeWidth={4.4} strokeLinecap="round" />
      <path d="M40 10v28" stroke={OUTLINE} strokeWidth={4.4} strokeLinecap="round" />
      <path d="M8 10v28M40 10v28" stroke="#C9874E" strokeWidth={2} strokeLinecap="round" />
      <path
        d="M14 16q6 4 11 1t9 4M14 25q7 4 12 1M15 33q8-4 18 0"
        fill="none"
        stroke="#B4532A"
        strokeWidth={1.8}
        strokeDasharray="3 3"
        strokeLinecap="round"
      />
      <circle cx="34" cy="21" r="2.6" fill={GOLD} {...line} strokeWidth={1.4} />
    </Svg>
  );
}

/** What each kind of explored room shows on the plan. */
export function RoomKindIcon({ kind, ...props }: IconProps & { readonly kind: RoomKind }) {
  return <Svg {...props}>{ROOM_DRAWINGS[kind]}</Svg>;
}

const ROOM_DRAWINGS: Readonly<Record<RoomKind, ReactNode>> = {
  entrance: (
    <>
      <path d="M10 40h28M14 32h20M18 24h12" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path
        d="M24 6v12M18 12l6-6 6 6"
        fill="none"
        stroke="#7C5CD6"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  chamber: (
    <>
      <path d="M14 12q10-3 20 0 3 12 0 24-10 3-20 0-3-12 0-24z" fill="#C98B55" {...line} />
      <path
        d="M12.5 18q11.5-3 23 0M12.5 30q11.5 3 23 0"
        fill="none"
        stroke="#66728A"
        strokeWidth={2.6}
      />
      <path d="M20 13v22M28 13v22" stroke="#8A5530" strokeWidth={1.4} opacity="0.7" />
    </>
  ),
  treasure: (
    <>
      <path d="M9 22q0-11 15-11t15 11z" fill="#A8683E" {...line} />
      <rect x="9" y="22" width="30" height="17" rx="3" fill="#C9874E" {...line} />
      <path d="M15 22v17M33 22v17" stroke="#E8B53C" strokeWidth={2.4} />
      <rect x="21" y="25" width="6" height="7" rx="1.5" fill={GOLD} {...line} strokeWidth={1.6} />
    </>
  ),
  guardian: (
    <>
      <path d="M10 34q0-20 14-20t14 20z" fill="#9C93A8" {...line} />
      <path d="M13 18l-3-7 7 4M35 18l3-7-7 4" fill="#9C93A8" {...line} />
      <path
        d="M16 27q3 2 6 0M26 27q3 2 6 0"
        fill="none"
        stroke={OUTLINE}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <path
        d="M33 9h6l-6 6h6"
        fill="none"
        stroke="#7C5CD6"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  stairs: (
    <>
      <path
        d="M10 14h12v8h8v8h8v8"
        fill="none"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 24v12M9 31l5 5 5-5"
        fill="none"
        stroke="#7C5CD6"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  hoard: (
    <>
      <path d="M7 40q4-14 17-15 13 1 17 15z" fill={GOLD} {...line} />
      <circle cx="17" cy="33" r="3.4" fill="#FFE07A" {...line} strokeWidth={1.4} />
      <circle cx="29" cy="31" r="3.4" fill="#FFE07A" {...line} strokeWidth={1.4} />
      <path d="M15 20l3-9 6 6 6-6 3 9z" fill={GOLD} {...line} />
    </>
  ),
};

/** Pufek's little head, to show where he stands on a floor plan. */
export function PufekMarker({ size = 20, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M12 5q-1-3 1-4"
        fill="none"
        stroke="#3D8E5A"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <ellipse cx="12" cy="14" rx="10" ry="9" fill="#7FE0C4" stroke={OUTLINE} strokeWidth={1.8} />
      <circle cx="8.6" cy="14" r="2" fill={OUTLINE} />
      <circle cx="15.4" cy="14" r="2" fill={OUTLINE} />
      <circle cx="9.2" cy="13.3" r="0.7" fill="#FFFFFF" />
      <circle cx="16" cy="13.3" r="0.7" fill="#FFFFFF" />
    </svg>
  );
}
