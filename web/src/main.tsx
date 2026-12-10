import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './styles.css';
import './ember.css';

// The single-file preview is opened straight from disk, where path routing and
// service workers cannot work — it uses hash routes and skips registration.
const isSingleFile = import.meta.env.VITE_SINGLE_FILE === 'true';
const Router = isSingleFile ? HashRouter : BrowserRouter;

if (import.meta.env.PROD && !isSingleFile) {
  registerSW({ immediate: true });
} else if (!import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Dev only: a service worker serves stale chunks and API caches, which makes
  // edits look like they had no effect. Unregister it and drop its caches too.
  void navigator.serviceWorker
    .getRegistrations()
    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
    .then(() => caches?.keys?.())
    .then((keys) => Promise.all((keys ?? []).map((k) => caches.delete(k))))
    .catch(() => {});
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>,
);
