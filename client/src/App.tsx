import { useEffect, useState } from 'react';
import { getHealth } from './api';
import { TID } from './testids';
import { BookingView } from './views/BookingView';
import { IntakeView } from './views/IntakeView';
import { PatientsView } from './views/PatientsView';

type Route = 'patients' | 'book' | 'intake';
const parseRoute = (): Route => {
  const r = window.location.hash.replace(/^#\//, '');
  return r === 'book' || r === 'intake' ? r : 'patients';
};

export function App() {
  const [health, setHealth] = useState('Checking API…');
  const [route, setRoute] = useState<Route>(parseRoute);

  useEffect(() => {
    getHealth()
      .then((h) => setHealth(`API: ${h.status} · DB: ${h.db}`))
      .catch(() => setHealth('API unreachable'));
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <main>
      <h1 data-testid={TID.app.title}>clinic-lab</h1>
      <p data-testid={TID.app.health}>{health}</p>
      <nav>
        <a href="#/patients" data-testid={TID.nav.patients}>Patients</a>{' '}
        <a href="#/book" data-testid={TID.nav.book}>Book appointment</a>{' '}
        <a href="#/intake" data-testid={TID.nav.intake}>New patient intake</a>
      </nav>
      {route === 'patients' && <PatientsView />}
      {route === 'book' && <BookingView />}
      {route === 'intake' && <IntakeView />}
    </main>
  );
}
