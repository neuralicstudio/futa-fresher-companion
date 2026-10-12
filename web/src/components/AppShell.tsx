// Mobile-first shell: fixed header, scrolling content, bottom tab bar with big tap targets.
import { Link, NavLink } from 'react-router-dom';
import Icon, { type IconName } from './icons';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/academics', label: 'Academics', icon: 'academics' },
  { to: '/announcements', label: 'News', icon: 'announcements' },
  { to: '/map', label: 'Map', icon: 'map' },
  { to: '/login', label: 'Account', icon: 'account' },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="shell__header">
        <Link to="/" className="shell__brand">
          FUTA Companion
        </Link>
      </header>
      {children}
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
    </div>
  );
}