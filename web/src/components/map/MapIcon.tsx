// Inline SVG icons scoped to the lazy-loaded map module (zero icon-font requests).
export type MapIconName = 'map' | 'search' | 'clipboard' | 'compass' | 'walk';

const PATHS: Record<MapIconName, string> = {
  map: 'M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5A2.5 2.5 0 1 0 12 11.5 2.5 2.5 0 0 0 12 6.5z',
  search: 'M11 4a7 7 0 1 0 4.95 11.95L20 20',
  clipboard:
    'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z',
  compass:
    'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm4.24-14.24-2.83 8.48-8.48 2.83 2.83-8.48 8.48-2.83z',
  walk: 'M13 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-3 8-1 9m4-9 2 4 2 5m-5-8 3-2 3 1v4m-5-3-2 3-2-1v-4h2',
};

export default function MapIcon({ name }: { name: MapIconName }) {
  return (
    <svg
      className="map-icon"
      viewBox="0 0 24 24"
      width="20"
      height="20"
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
