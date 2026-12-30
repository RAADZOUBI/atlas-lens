import type { ReactNode } from 'react';

// The line icons of the approved boards: same paths, same stroke.
export function Icon({ d, size = 19, children, stroke = 1.6 }: { d?: string; size?: number; children?: ReactNode; stroke?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {d ? <path d={d} /> : children}
    </svg>
  );
}

export function Diamond({ size = 15, colour = 'var(--brand-lock)', filled = false }: { size?: number; colour?: string; filled?: boolean }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 14 14">
      <rect x="3" y="3" width="8" height="8" transform="rotate(45 7 7)" fill={filled ? colour : 'none'} stroke={filled ? 'none' : colour} strokeWidth="1.6" />
    </svg>
  );
}

export const I = {
  overview: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  today: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  hq: 'M4 20V8l8-4 8 4v12M9 20v-5h6v5M8 10h.01M12 10h.01M16 10h.01',
  stockyard: 'M3 20h18M5 20V9l5-3v14M10 20V4l9 4v12M13 9h3M13 12h3M13 15h3',
  market: 'M4 18l5-6 4 3 7-9M15 6h5v5',
  integrations: 'M9 3v5M15 3v5M7 8h10v4a5 5 0 0 1-10 0zM12 17v4',
  more: 'M4 7h16M4 12h16M4 17h16',
  messages: 'M4 5h16v11H9l-5 4z',
  alerts: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
  out: 'M10 5H5v14h5M15 8l4 4-4 4M19 12H9',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  chevron: 'M6 9l6 6 6-6',
  building: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6',
};

export function EngineIcon({ size = 19 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    </Icon>
  );
}

export function SearchIcon({ size = 17 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="11" cy="11" r="6" />
      <path d="M16 16l4 4" />
    </Icon>
  );
}
