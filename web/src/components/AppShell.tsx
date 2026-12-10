// Mobile-first shell: LUTA wordmark, scrolling content, floating Ember bottom nav.
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon, { type IconName } from './icons';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/map', label: 'Map', icon: 'map' },
  { to: '/announcements', label: 'Updates', icon: 'announcements' },
  { to: '/academics', label: 'Schools', icon: 'academics' },
  { to: '/login', label: 'Account', icon: 'account' },
];

type Theme = 'night' | 'day';

function readTheme(): Theme {
  try {
    return localStorage.getItem('luta_theme') === 'day' ? 'day' : 'night';
  } catch {
    return 'night';
  }
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const isAuth = pathname === '/login' || pathname === '/register';
  const isFullBleed = isAuth || pathname === '/map';
  const hideTabs = isAuth;
  const [theme, setTheme] = useState<Theme>(readTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme === 'day' ? 'light' : 'dark';
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'day' ? '#F4EEE3' : '#0B0B0D');
    try {
      localStorage.setItem('luta_theme', theme);
    } catch {
      /* storage unavailable */
    }
  }, [theme]);

  return (
    <div className={`shell shell--glass${isFullBleed ? ' shell--auth' : ''}`}>
      {!isAuth && (
        <header className="shell__topbar">
          <div className="shell__topbar-brand">
            <Link className="wordmark" to="/" aria-label="LUTA home">
              LUTA<span>.</span>
            </Link>
            <span className="shell__topbar-meta">FUTA · Akure</span>
          </div>
          <button
            type="button"
            className="theme-toggle"
            aria-label={theme === 'night' ? 'Switch to day mode' : 'Switch to night mode'}
            aria-pressed={theme === 'day'}
            onClick={() => setTheme((current) => (current === 'night' ? 'day' : 'night'))}
          >
            <span className="theme-toggle__track" aria-hidden="true">
              <span className="theme-toggle__thumb" />
            </span>
            {theme === 'night' ? 'Day' : 'Night'}
          </button>
        </header>
      )}

      {children}

      {!hideTabs && (
        <nav className="tabbar" aria-label="Main">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) => `tabbar__tab${isActive ? ' is-active' : ''}`}
            >
              <Icon name={tab.icon} />
              <span>{tab.label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}