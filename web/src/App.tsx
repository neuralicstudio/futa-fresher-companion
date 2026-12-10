import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import FirstSyncScreen from './components/FirstSyncScreen';
import InstallBanner from './components/InstallBanner';
import OfflineBanner from './components/OfflineBanner';
import SyncNotice from './components/SyncNotice';
import { dismissFirstSync, showFirstSyncScreen, useSyncView } from './lib/syncStatus';
import Academics from './pages/Academics';
import Announcements from './pages/Announcements';
import FacultyPage from './pages/FacultyPage';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';

// Heavy / rarely used screens are lazy-loaded to protect the first-load budget.
const MapPage = lazy(() => import('./pages/MapPage'));
const Admin = lazy(() => import('./pages/Admin'));

// The offline store (Dexie) is loaded on demand, so it stays out of the first load.
function retrySync() {
  import('./lib/offline')
    .then((m) => m.syncReferenceData())
    .catch(() => {});
}

export default function App() {
  const sync = useSyncView();
  const firstSync = showFirstSyncScreen(sync);

  useEffect(() => {
    // Prime the offline cache in the background. Fails silently when offline / API not ready.
    if (navigator.onLine) retrySync();
    // Retry when the connection comes back, so a failed sync does not wait for a reload.
    window.addEventListener('online', retrySync);
    return () => window.removeEventListener('online', retrySync);
  }, []);

  return (
    <AppShell>
      <OfflineBanner />
      <InstallBanner />
      <SyncNotice onRetry={retrySync} />
      <main>
        {firstSync ? (
          <FirstSyncScreen progress={sync.progress} onContinue={dismissFirstSync} />
        ) : (
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/academics" element={<Academics />} />
              <Route path="/academics/:facultyId" element={<FacultyPage />} />
              <Route path="/announcements" element={<Announcements />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        )}
      </main>
    </AppShell>
  );
}

function NotFound() {
  return (
    <div className="glass-page">
      <header className="page-head">
        <p className="page-head__kicker">404</p>
        <h1 className="page-head__title">Page not found</h1>
        <p className="page-head__sub">That link does not lead anywhere in the app.</p>
      </header>
      <Link className="btn btn--ghost" to="/">
        Go home
      </Link>
    </div>
  );
}
