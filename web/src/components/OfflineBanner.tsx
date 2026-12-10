import { useIsOnline } from '../lib/useCollection';

export default function OfflineBanner() {
  const online = useIsOnline();

  if (online) return null;
  return <div className="banner" role="status">You&rsquo;re offline. Showing saved information.</div>;
}