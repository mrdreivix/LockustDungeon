/** Simple stroke icons drawn on a 24 × 24 grid. */
const PATHS = {
  house: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5.5h4V20',
  salon:
    'M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2',
  kitchen:
    'M4 10h16M5 10v5a5 5 0 0 0 5 5h4a5 5 0 0 0 5-5v-5M2 10h2M20 10h2M9 7c0-1.5 1-1.5 1-3M14 7c0-1.5 1-1.5 1-3',
  chronicle:
    'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13',
  wardrobe: 'M10 6a2 2 0 1 1 2 2v1.5M12 9.5 3 16h18zM3 16v1.5h18V16',
  cellar: 'M4 20V10a8 8 0 0 1 16 0v10M8 20v-3h8v3M10 17v-3h4v3',
  armory:
    'M4 4l3 .5 8.5 8.5-2.5 2.5L4.5 7zM20 4l-3 .5-8.5 8.5 2.5 2.5L19.5 7zM10.5 18 18 10.5M13.5 18 6 10.5M15.5 15.5l3 3M8.5 15.5l-3 3M17 20.5l3.5-3.5M7 20.5 3.5 17',
  shop: 'M3.5 9 5 4h14l1.5 5M3.5 9a2.83 2.83 0 0 0 5.67 0 2.83 2.83 0 0 0 5.66 0 2.83 2.83 0 0 0 5.67 0M5 11.5V20h14v-8.5M10 20v-4.5h4V20',
  lock: 'M7.5 11V8.5a4.5 4.5 0 0 1 9 0V11M6 11h12v9H6zM12 14.5v2',
  music:
    'M9 17V6l10-2v11M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  musicOff: 'M9 17V9.5M9 6.6V6l10-2v9M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM4 4l16 16',
  pause: 'M9 6v12M15 6v12',
  play: 'M8 5.5v13l10.5-6.5z',
  stop: 'M7 7h10v10H7z',
  hammer: 'M14.5 3.5l6 6-2.5 2.5-6-6zM12 9 4 17l3 3 8-8',
  close: 'M6 6l12 12M18 6 6 18',
  calendar: 'M4 6.5h16V20H4zM4 10.5h16M8.5 3.5v5M15.5 3.5v5',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5',
  chevron: 'M14.5 5.5 8 12l6.5 6.5',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.3 15.3 20 20',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  pencil: 'M15.5 4.5l4 4L9 19H5v-4zM13.5 6.5l4 4',
  pin: 'M9 3.5h6M10 3.5v5.5l-3.5 4h11L14 9V3.5M12 13v7.5',
  clipboard: 'M9 3.5h6v3H9zM9 5H6v15.5h12V5h-3M9.5 13l2 2 3.5-4',
  cards: 'M8.5 7h11v13h-11zM5 4h11M5 4v12.5h3.5',
  notebook: 'M6 3.5h10.5l3 3v14H6zM9.5 9h6.5M9.5 12.5h6.5M9.5 16h4M4 7h3.5M4 11h3.5M4 15h3.5',
  flag: 'M6 21V3.5M6 4.5q3-1.5 6 0t6.5 0v8q-3.5 1.5-6.5 0t-6 0',
  progress: 'M4 19l5.5-5.5 3.5 3.5L20 9.5M15 9.5h5v5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  sparkle: 'M12 3.5l1.9 6.6 6.6 1.9-6.6 1.9-1.9 6.6-1.9-6.6L3.5 12l6.6-1.9z',
  flame:
    'M12 21c3.6 0 6.3-2.5 6.3-6 0-3.3-2.3-5.4-3.5-8.7-1.8 1.3-2.9 3.2-2.8 5.1-1.2-.7-2-2-2.1-3.6-2.1 1.5-4.2 4.2-4.2 7.2 0 3.5 2.7 6 6.3 6z',
  book: 'M4.5 5.5a2 2 0 0 1 2-2H19v14H6.5a2 2 0 0 0-2 2zM4.5 19.5a2 2 0 0 0 2 2H19v-4',
  quill:
    'M19.5 4.5C13 4.5 8.5 9 7.5 15.5L6 20.5M7.6 15c3.6-.2 7.4-2.4 9.4-6.2M10.3 11.1c2.4-.4 4.6-1.8 6.1-3.9',
} as const;

export type LineIconName = keyof typeof PATHS;

interface LineIconProps {
  readonly name: LineIconName;
  readonly size?: number;
  readonly className?: string;
}

export function LineIcon({ name, size = 24, className }: LineIconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
