/** Same ink as the outlines in the room pictures. */
const OUTLINE = '#241A3F';

interface ClosetIconProps {
  readonly size?: number;
  readonly className?: string;
}

/** Decorative open wardrobe with clothes on hangers, like the one in the Garderoba. */
export function ClosetIcon({ size = 48, className }: ClosetIconProps) {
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
      <path d="M8 7h32v34H8z" fill="#8A4E2C" {...line} />
      <path d="M11 11h26v19H11z" fill="#4A2A1A" {...line} strokeWidth={1.6} />
      <path d="M11 13h26" stroke="#C9A06A" strokeWidth={1.6} />
      <path d="M14 14h5v15h-5z" fill="#5B8DEF" {...line} strokeWidth={1.4} />
      <path d="M21 14h5v15h-5z" fill="#E2474F" {...line} strokeWidth={1.4} />
      <path d="M28 14h6v15h-6z" fill="#F7C84A" {...line} strokeWidth={1.4} />
      <path d="M11 33h26v5H11z" fill="#A8683E" {...line} strokeWidth={1.6} />
      <path d="M22 35.5h4" stroke={OUTLINE} strokeWidth={1.8} strokeLinecap="round" />
      <path d="M8 7 3 10v32l5-1z" fill="#A8683E" {...line} />
      <path d="M40 7l5 3v32l-5-1z" fill="#A8683E" {...line} />
    </svg>
  );
}
