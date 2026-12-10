// Inline SVG icons: no icon font, no image request, ~0 KB of data.
type IconProps = { name: IconName };

export type IconName =
  | 'home'
  | 'academics'
  | 'announcements'
  | 'map'
  | 'account'
  | 'chevron'
  | 'calendar'
  | 'search'
  | 'bus'
  | 'building'
  | 'clipboard'
  | 'laptop'
  | 'graduation'
  | 'check'
  | 'clock'
  | 'compass'
  | 'walk';

const PATHS: Record<IconName, string> = {
  home: 'M3 10.5 12 3l9 7.5V21H14v-6h-4v6H3z',
  academics: 'M12 3 2 8l10 5 10-5zM6 11v4c0 1.7 2.7 3 6 3s6-1.3 6-3v-4l-6 3z',
  announcements: 'M4 10v4h3l5 4V6L7 10zm13.5-2a4 4 0 0 1 0 8M20 5a8 8 0 0 1 0 14',
  map: 'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5A2.5 2.5 0 1 0 12 11.5 2.5 2.5 0 0 0 12 6.5z',
  account: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9m0 2c-4 0-8 2-8 5v3h16v-3c0-3-4-5-8-5z',
  chevron: 'M9 6l6 6-6 6',
  calendar: 'M8 2v3m8-3v3M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  search: 'M11 4a7 7 0 1 0 4.95 11.95L20 20',
  bus: 'M8 6v6m8-6v6M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2 13v2m12-2v2M2 11h20',
  building: 'M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 9h1m-1 4h1m-1 4h1m5-8h1m-1 4h1m-1 4h1',
  clipboard: 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z',
  laptop: 'M4 6h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm-2 13h20',
  graduation: 'M22 10v6M2 10l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5',
  check: 'M20 6 9 17l-5-5',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4v6l4 2',
  compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm4.24-14.24-2.83 8.48-8.48 2.83 2.83-8.48 8.48-2.83z',
  walk: 'M13 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-3 8-1 9m4-9 2 4 2 5m-5-8 3-2 3 1v4m-5-3-2 3-2-1v-4h2',
};

export default function Icon({ name }: IconProps) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}