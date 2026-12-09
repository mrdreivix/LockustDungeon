import type { ReactNode } from 'react';
import type { XpSource } from '../../domain/level';
import { FlameIcon } from '../../ui/icons/GameIcons';
import { BookIcon } from '../chronicle/BookIcon';
import { MedalIcon } from '../chronicle/MedalIcon';
import { DoorIcon } from '../dungeon/DungeonIcons';

/** Same ink as the outlines in the pictures. */
const OUTLINE = '#241A3F';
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

/** An hourglass: a long session, studied without running off. */
function HourglassIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M15 8c0 10 8 12 8 16s-8 6-8 16h18c0-10-8-12-8-16s8-6 8-16z"
        fill="#E8F4FF"
        {...line}
      />
      <path d="M18.5 13h11c-1.2 3.4-5.5 5.6-5.5 8.5 0-2.9-4.3-5.1-5.5-8.5z" fill="#FFC93C" />
      <path d="M24 28.5c0 2.2-6.8 5.4-7.4 9.5h14.8c-.6-4.1-7.4-7.3-7.4-9.5z" fill="#FFC93C" />
      <rect x="11" y="4" width="26" height="5.5" rx="2.2" fill="#C98B55" {...line} />
      <rect x="11" y="38.5" width="26" height="5.5" rx="2.2" fill="#C98B55" {...line} />
    </Svg>
  );
}

/** A quill writing a line: the session described. */
function QuillIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 42.5h28" stroke="#8A5530" strokeWidth={3} strokeLinecap="round" />
      <path
        d="M38 5C27.5 7 19 15.5 16 28l-2.6 9.2 3.4-1.4c3.6-1.5 5.8-4 6.8-7.2C33.8 24.2 38.4 15 38 5z"
        fill="#FFF6E8"
        {...line}
      />
      <path d="M34.5 10.5 15.5 36" stroke={OUTLINE} strokeWidth={1.6} strokeLinecap="round" />
      <path
        d="M24.5 20.5c2.6.4 5 .3 7.2-.4M21 26.5c2.2.5 4.4.5 6.4 0"
        stroke="#C9B59A"
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** A calendar page with a tick: a plan done. */
function PlanIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="7" y="10" width="34" height="32" rx="5" fill="#FFF6E8" {...line} />
      <path d="M7 15a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v4H7z" fill="#E2474F" {...line} />
      <path d="M15 6.5v7M33 6.5v7" stroke={OUTLINE} strokeWidth={3.2} strokeLinecap="round" />
      <path
        d="M16 30l5.5 5.5L32.5 24"
        fill="none"
        stroke="#2F9E5B"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Decorative picture for each kind of experience; the text next to it names it. */
export function XpSourceIcon({
  source,
  size = 36,
}: {
  readonly source: XpSource;
  readonly size?: number;
}) {
  switch (source) {
    case 'study':
      return <BookIcon size={size} />;
    case 'streak':
      return <FlameIcon level="steady" size={size} />;
    case 'focus':
      return <HourglassIcon size={size} />;
    case 'notes':
      return <QuillIcon size={size} />;
    case 'plans':
      return <PlanIcon size={size} />;
    case 'achievements':
      return <MedalIcon group="time" earned size={size} />;
    case 'dungeon':
      return <DoorIcon size={size} />;
  }
}
