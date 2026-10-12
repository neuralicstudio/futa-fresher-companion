// Owner: Frontend. Front door: the three things a fresher comes here for.
import { Link } from 'react-router-dom';
import Icon, { type IconName } from '../components/icons';

const SHORTCUTS: { to: string; label: string; body: string; icon: IconName }[] = [
  {
    to: '/academics',
    label: 'Academics',
    body: 'Find your faculty, department and lecturers.',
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
      <h1>FUTA Fresher Companion</h1>
      <p className="muted lead">Navigate · Find · Learn · Connect · Thrive</p>
      <p className="muted">
        Everything here is checked and dated. Works without data once it has loaded.
      </p>

      <ul className="cards">
        {SHORTCUTS.map((s) => (
          <li key={s.to}>
            <Link className="card card--row" to={s.to}>
              <Icon name={s.icon} />
              <span>
                <span className="card__title">{s.label}</span>
                <span className="muted">{s.body}</span>
              </span>
              <Icon name="chevron" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}