import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import InstallBanner from './components/InstallBanner';
import OfflineBanner from './components/OfflineBanner';
import Academics from './pages/Academics';
import Announcements from './pages/Announcements';
import FacultyPage from './pages/FacultyPage';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';

// Heavy / rarely used screens are lazy-loaded to protect the first-load budget.
const MapPage = lazy(() => import('./pages/MapPage'));
const Admin = lazy(() => import('./pages/Admin'));

export default function App() {
  useEffect(() => {
    // Prime the offline cache in the background. Fails silently when offline / API not ready.
    const prime = () => {
      if (navigator.onLine) {
        import('./lib/offline')
          .then((m) => m.syncOnce())
          .catch(() => {});
      }
    };
    prime();
    // Coming back online is the moment the cache is most stale.
    window.addEventListener('online', prime);
    return () => window.removeEventListener('online', prime);
  }, []);

  return (
    <>
      <OfflineBanner />
      <InstallBanner />
      <AppShell>
        <main>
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
        </main>
      </AppShell>
    </>
  );
}

function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p className="muted">That link does not lead anywhere in the app.</p>
      <Link className="btn btn--ghost" to="/">
        Go home
      </Link>
    </>
  );
}