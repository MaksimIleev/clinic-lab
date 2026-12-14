import { useEffect, useState } from 'react';
import { getHealth } from './api';
import { BookingView } from './views/BookingView';
import { IntakeView } from './views/IntakeView';
import { PatientsView } from './views/PatientsView';
import { LabResultsView } from './views/LabResultsView';

type Route = 'patients' | 'book' | 'intake' | 'results';
const parseRoute = (): Route => {
  const r = window.location.hash.replace(/^#\//, '');
  return r === 'book' || r === 'intake' || r === 'results' ? r : 'patients';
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
      <h1 data-testid="app-title">clinic-lab</h1>
      <p data-testid="api-health">{health}</p>
      <nav>
        <a href="#/patients" data-testid="nav-patients">Patients</a>{' '}
        <a href="#/book" data-testid="nav-book">Book appointment</a>{' '}
        <a href="#/intake" data-testid="nav-intake">New patient intake</a>{' '}
        <a href="#/results" data-testid="nav-results">Lab Results</a>
      </nav>
      {route === 'patients' && <PatientsView />}
      {route === 'book' && <BookingView />}
      {route === 'intake' && <IntakeView />}
      {route === 'results' && <LabResultsView />}
    </main>
  );
}
