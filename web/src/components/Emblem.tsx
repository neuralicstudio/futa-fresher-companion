// Placeholder mark. Swap for the real logo in web/public/icons/ when the lead adds it.
export default function Emblem({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  return (
    <span className={`emblem${size === 'lg' ? ' emblem--lg' : ''}`} aria-hidden="true">
      FUTA
    </span>
  );
}