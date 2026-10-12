// Owner: Frontend. Front door: the three things a fresher comes here for.
import { Link } from 'react-router-dom';
import GateHero from '../components/GateHero';
import Icon, { type IconName } from '../components/icons';

const SHORTCUTS: { to: string; label: string; body: string; icon: IconName }[] = [
  {
    to: '/academics',
    label: 'Academics',
    body: 'Your faculty, department and lecturers.',
    icon: 'academics',
  },
  {
    to: '/announcements',
    label: 'Announcements',
    body: 'What the SUG and the university have said lately.',
    icon: 'announcements',
  },
  {
    to: '/map',
    label: 'Campus map',
    body: 'Gates, lecture halls, library, hostels and food.',
    icon: 'map',
  },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <GateHero />
        <div className="hero__text">
          <h1>Welcome to FUTA</h1>
          <p>Everything here is checked and dated. Save it once and it works without data.</p>
        </div>
      </section>

      <ul className="cards">
        {SHORTCUTS.map((s) => (
          <li key={s.to}>
            <Link className="card card--row" to={s.to}>
              <span className="tile">
                <Icon name={s.icon} />
              </span>
              <span className="card__body">
                <span className="card__title card__lead">{s.label}</span>
                <span className="muted">{s.body}</span>
              </span>
              <Icon name="chevron" />
            </Link>
          </li>
        ))}
      </ul>

      <section className="panel">
        <h2>New here?</h2>
        <p className="muted">
          Create an account with your FUTA email to see announcements for your own department.
        </p>
        <Link className="btn" to="/register">
          Create an account
        </Link>
      </section>
    </>
  );
}