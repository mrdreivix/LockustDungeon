/*
 * Hand-drawn bits of the calendar pages, in the style of the player's design: dark brown ink
 * on cream paper. All decorative — the words around them say the same for screen readers.
 */

const INK = 'var(--calendar-ink, #3a2418)';

interface DoodleProps {
  readonly className?: string;
  readonly size?: number;
}

/** A star: a task to do. */
export function StarDoodle({ className, size = 16 }: DoodleProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.6l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.6l-5.6 3.2 1.3-6.3-4.8-4.4 6.4-.6z"
        fill="#F6C445"
        stroke={INK}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A cat's face: a meeting with someone. */
export function CatDoodle({ className, size = 16 }: DoodleProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5.2 9.6 5.6 3.6l4.3 3.3q2.1-.6 4.2 0l4.3-3.3.4 6q2 2.6 1.3 5.6-1.3 5.4-8.1 5.4T3.9 15.2q-.7-3 1.3-5.6z"
        fill="#F7C08A"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="9.1" cy="12.6" r="1.15" fill={INK} />
      <circle cx="14.9" cy="12.6" r="1.15" fill={INK} />
      <path
        d="M11.2 14.6h1.6l-.8.9zM10 16.5q1 1 2-.1 1 1.1 2 .1M2.8 13.4l3.6.7M2.9 16.3l3.5-.6M21.2 13.4l-3.6.7M21.1 16.3l-3.5-.6"
        fill="none"
        stroke={INK}
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A graduation cap: an exam. */
export function CapDoodle({ className, size = 16 }: DoodleProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6.4 10.6v4.9q5.6 4.2 11.2 0v-4.9"
        fill="#4F6CC0"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12 4.2 22 8.9 12 13.6 2 8.9z"
        fill="#7894E6"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12 8.9l7 1.6v4.6"
        fill="none"
        stroke={INK}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="16.4" r="1.5" fill="#F6C445" stroke={INK} strokeWidth="1.1" />
    </svg>
  );
}

/** A pencil: a test or a quiz at school. */
export function PencilDoodle({ className, size = 16 }: DoodleProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <g transform="rotate(-45 12 12)" stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M2.2 12 7 8.9v6.2z" fill="#F3D2A2" />
        <path d="M2.2 12 4.4 10.6v2.8z" fill={INK} />
        <path d="M7 8.9h10.4v6.2H7z" fill="#F6C445" />
        <path d="M17.4 8.9h1.7v6.2h-1.7z" fill="#C9CED6" />
        <path d="M19.1 8.9h1.4q1.5 0 1.5 1.5v3.2q0 1.5-1.5 1.5h-1.4z" fill="#F49AA8" />
      </g>
    </svg>
  );
}

/** A little flag: another event to remember. */
export function FlagDoodle({ className, size = 16 }: DoodleProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6.2 4.6q3.4-1.5 6.6.2t6.9.1v7.7q-3.4 1.5-6.9-.1t-6.6-.2z"
        fill="#E8715F"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M6.2 21V3.6" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="6.2" cy="3.2" r="1.3" fill="#F6C445" stroke={INK} strokeWidth="1.1" />
    </svg>
  );
}

/** A cup: every task of the day is done. */
export function CupDoodle({ className, size = 16 }: DoodleProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 5.5H4.4a2.6 2.6 0 0 0 3.2 4.6M17 5.5h2.6a2.6 2.6 0 0 1-3.2 4.6"
        fill="none"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M6.8 3.5h10.4v4.6a5.2 5.2 0 0 1-10.4 0zM12 13.3v3.6M8.4 20.6h7.2l-.9-3.7H9.3z"
        fill="#F2C14E"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M9.4 5.6v2.3" stroke="#FFF3C4" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** The pencil ring around today's number. */
export function TodayRing({ className }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 40" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M26 4.2C37.5 4 45 10 44.4 19.6 43.8 30 34 35.8 22.6 35.6 11 35.4 3.6 29 4 19.6 4.4 10.4 12.6 4.6 27.8 6"
        fill="none"
        stroke="#D9532F"
        strokeWidth="2.4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** The wobbly line under the month's name. */
export function Underline({ className }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 300 8" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M2 5.2C52 3.4 98 6.4 150 4.6 200 2.9 246 5.8 298 4.2"
        fill="none"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** One ring of the spiral binding: through a hole in the page and up over its top edge. */
export function Ring({ className }: { readonly className?: string }) {
  const loop = 'M8.2 34.6C4.6 25 4.4 12.4 12 7.6c6.4-4 12.6.6 12 10.4-.4 6.4-1.8 11.4-3.6 16.2';
  return (
    <svg className={className} viewBox="0 0 30 44" aria-hidden="true">
      <ellipse cx="14.6" cy="35" rx="7.4" ry="4.6" fill="#2A1A12" />
      <path d={loop} fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <path d={loop} fill="none" stroke="#51443F" strokeWidth="4.8" strokeLinecap="round" />
      <path
        d="M8.4 25.4C7.6 18 9 12.6 12.8 10.2"
        fill="none"
        stroke="#A3958E"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The bottom right corner of the page, curling up. */
export function PageCurl({ className }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 60" aria-hidden="true">
      <defs>
        <linearGradient id="calendar-curl" x1="1" y1="1" x2="0.2" y2="0.2">
          <stop offset="0" stopColor="#FBF1DC" />
          <stop offset="0.55" stopColor="#EFDAB0" />
          <stop offset="1" stopColor="#D9BD86" />
        </linearGradient>
      </defs>
      <path d="M4 58.5 58.5 4 58.5 58.5z" fill="rgba(58, 36, 24, 0.16)" />
      <path
        d="M4 58.5C12 44 17 30 30 25.4 40 21.8 50 15 58.5 4"
        fill="url(#calendar-curl)"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M4 58.5C16.5 52 30 43 39 32 45 25 52 15 58.5 4"
        fill="none"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
