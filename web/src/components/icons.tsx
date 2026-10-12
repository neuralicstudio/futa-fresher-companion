// Inline SVG icons: no icon font, no image request, ~0 KB of data.
type IconProps = { name: IconName };

export type IconName = 'home' | 'academics' | 'announcements' | 'map' | 'account' | 'chevron';

const PATHS: Record<IconName, string> = {
  home: 'M3 10.5 12 3l9 7.5V21H14v-6h-4v6H3z',
  academics: 'M12 3 2 8l10 5 10-5zM6 11v4c0 1.7 2.7 3 6 3s6-1.3 6-3v-4l-6 3z',
  announcements: 'M4 10v4h3l5 4V6L7 10zm13.5-2a4 4 0 0 1 0 8M20 5a8 8 0 0 1 0 14',
  map: 'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5A2.5 2.5 0 1 0 12 11.5 2.5 2.5 0 0 0 12 6.5z',
  account: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9m0 2c-4 0-8 2-8 5v3h16v-3c0-3-4-5-8-5z',
  chevron: 'M9 6l6 6-6 6',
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