import type { ReactNode } from 'react';

/*
 * The little pictures by the titles of the book's cards, as on the player's design: drawn in
 * brown ink and coloured in with tan, on a 24 × 24 grid. Decorative — the titles say the same.
 */

const INK = '#6b4a2b';
const TAN = '#ebcd95';
const LIGHT = '#f7e7c4';

const stroke = {
  stroke: INK,
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const ICONS = {
  clipboard: (
    <>
      <rect x="5" y="4.5" width="14" height="16.5" rx="2.2" fill={TAN} {...stroke} />
      <rect
        x="8.3"
        y="2.8"
        width="7.4"
        height="3.6"
        rx="1.2"
        fill={LIGHT}
        stroke={INK}
        strokeWidth={1.5}
      />
      <path d="M8.6 13.4l2.4 2.4 4.4-4.8" fill="none" {...stroke} strokeWidth={1.8} />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.4" fill={LIGHT} {...stroke} />
      <path
        d="M3.5 7.4a2.4 2.4 0 0 1 2.4-2.4h12.2a2.4 2.4 0 0 1 2.4 2.4v2.4h-17z"
        fill={TAN}
        {...stroke}
      />
      <path d="M8 3.2v3.6M16 3.2v3.6" fill="none" {...stroke} />
      <g fill={INK}>
        <circle cx="8" cy="13" r="1" />
        <circle cx="12" cy="13" r="1" />
        <circle cx="16" cy="13" r="1" />
        <circle cx="8" cy="16.6" r="1" />
        <circle cx="12" cy="16.6" r="1" />
      </g>
    </>
  ),
  cards: (
    <>
      <rect
        x="3.4"
        y="5.6"
        width="11"
        height="15"
        rx="2"
        transform="rotate(-10 9 13)"
        fill={LIGHT}
        {...stroke}
      />
      <rect
        x="9"
        y="3.6"
        width="11"
        height="15.4"
        rx="2"
        transform="rotate(6 14.5 11.3)"
        fill={TAN}
        {...stroke}
      />
    </>
  ),
  notebook: (
    <>
      <rect x="5" y="3.4" width="14.5" height="17.8" rx="1.8" fill={LIGHT} {...stroke} />
      <path d="M8.5 9h7.5M8.5 12.4h7.5M8.5 15.8h5" fill="none" {...stroke} strokeWidth={1.4} />
      <path d="M5 3.4h14.5v3.4H5z" fill={TAN} {...stroke} />
    </>
  ),
  pin: (
    <>
      <path d="M10.2 13.8 4 20" fill="none" {...stroke} strokeWidth={1.8} />
      <path
        d="M13.6 3.6l6.8 6.8-2.3 1-3.2 3.2.4 3.4-1.6 1.6-8.1-8.1 1.6-1.6 3.4.4 3.2-3.2z"
        fill="#d9a54a"
        {...stroke}
      />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V3.6" fill="none" {...stroke} strokeWidth={1.8} />
      <path d="M6 4.6q3.2-1.6 6.4 0t6.6 0v8.2q-3.4 1.6-6.6 0t-6.4 0z" fill={TAN} {...stroke} />
    </>
  ),
  progress: (
    <>
      <rect x="4" y="13" width="3.6" height="7" rx="0.8" fill={TAN} {...stroke} />
      <rect x="10.2" y="9.4" width="3.6" height="10.6" rx="0.8" fill={TAN} {...stroke} />
      <rect x="16.4" y="5.4" width="3.6" height="14.6" rx="0.8" fill={TAN} {...stroke} />
      <path d="M3.6 9.6l5-4.2 3.6 2.4 5.6-5" fill="none" {...stroke} strokeWidth={1.4} />
    </>
  ),
  pencil: (
    <>
      <path d="M15.6 4.4l4 4L9.2 18.8 4.4 19.6l.8-4.8z" fill={TAN} {...stroke} />
      <path d="M13.4 6.6l4 4M5.2 14.8l4 4" fill="none" {...stroke} strokeWidth={1.4} />
    </>
  ),
  quill: (
    <>
      <path
        d="M19.8 3.4c-6 .6-10.6 5-11.8 11.2l-.6 3.2 3.4-1c5.8-1.8 9-6.8 9-13.4z"
        fill="#efe3cc"
        {...stroke}
      />
      <path d="M7.4 17.8 4.6 21M10.2 14.6l5.6-7.4" fill="none" {...stroke} strokeWidth={1.3} />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.6" fill={LIGHT} {...stroke} />
      <path d="M12 7.4V12l3 2" fill="none" {...stroke} />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type BookIconName = keyof typeof ICONS;

export function BookIcon({
  name,
  size = 22,
  className,
}: {
  readonly name: BookIconName;
  readonly size?: number;
  readonly className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}
