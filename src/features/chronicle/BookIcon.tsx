/** Same ink as the outlines in the room pictures. */
const OUTLINE = '#241A3F';
const PAGE = '#FFF4DC';
const LINES = '#CDA97A';

interface BookIconProps {
  readonly size?: number;
  readonly className?: string;
}

/** Decorative open book, like the one on the Chronicle's lectern. */
export function BookIcon({ size = 48, className }: BookIconProps) {
  const line = { stroke: OUTLINE, strokeWidth: 2.2, strokeLinejoin: 'round' } as const;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 15h40v24l-20 3-20-3z" fill="#B5532E" {...line} />
      <path d="M24 16c-5-4-12-4-17-2v22c5-2 12-2 17 2z" fill={PAGE} {...line} />
      <path d="M24 16c5-4 12-4 17-2v22c-5-2-12-2-17 2z" fill={PAGE} {...line} />
      <g fill="none" stroke={LINES} strokeWidth={1.8} strokeLinecap="round">
        <path d="M11 19.5c3-.8 6-.6 9 .6M11 24.5c3-.8 6-.6 9 .6M11 29.5c3-.8 6-.6 9 .6" />
        <path d="M28 20.1c3-1.2 6-1.4 9-.6M28 25.1c3-1.2 6-1.4 9-.6" />
      </g>
      <path
        d="M30 28l2 3 4-6"
        fill="none"
        stroke="#3FB487"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </svg>
  );
}
