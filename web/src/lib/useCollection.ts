// Screens read from the offline cache (IndexedDB), never straight from the API.
// Dexie is pulled in with a dynamic import so it stays out of the first-load bundle.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CollectionName } from './offline';

export type Offline = typeof import('./offline');

let offlineModule: Promise<Offline> | null = null;
const offline = () => (offlineModule ??= import('./offline'));

export type LoadState = 'loading' | 'ready' | 'error';

export type Collection<T> = {
  items: T[];
  state: LoadState;
  /** Set when the network refresh failed but a saved copy is on screen. */
  stale: boolean;
  error: string | null;
  isOnline: boolean;
  refresh: () => void;
};

/**
 * Reads `name` out of IndexedDB. Shows the saved copy immediately, then refreshes
 * in the background when the device is online. Cold cache + online = sync first.
 */
export function useCollection<T>(
  name: CollectionName,
  read: (offline: Offline) => Promise<T[]>,
): Collection<T> {
  const [items, setItems] = useState<T[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [stale, setStale] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      alive.current = false;
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const load = useCallback(async () => {
    setError(null);
    setStale(false);
    const off = await offline();
    try {
      const cached = await read(off);
      if (!alive.current) return;
      setItems(cached);
      setState('ready');

      if (!navigator.onLine) return;
      if (cached.length === 0) {
        await off.syncOnce();
        if (!alive.current) return;
        setItems(await read(off));
      } else {
        // Refresh quietly; a failure here is not an error, the saved copy stands.
        off
          .syncOnce()
          .then(() => read(off))
          .then((rows) => {
            if (!alive.current) return;
            setItems(rows);
          })
          .catch(() => {
            if (alive.current) setStale(true);
          });
      }
    } catch (e) {
      if (!alive.current) return;
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setState((prev) => (prev === 'ready' ? 'ready' : 'error'));
      setStale(true);
    }
  }, [name, read]);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = useCallback(() => {
    setState('loading');
    void load();
  }, [load]);

  return { items, state, stale, error, isOnline, refresh };
}

/** True/false for the network, shared by the banner and every screen. */
export function useIsOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}