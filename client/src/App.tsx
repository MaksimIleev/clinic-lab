import { useEffect, useState } from 'react';
import { getHealth } from './api';
import { BookingView } from './views/BookingView';
import { IntakeView } from './views/IntakeView';
import { PatientsView } from './views/PatientsView';
import { LabResultsView } from './views/LabResultsView';
import { LoginView } from './views/LoginView'

type Route = 'patients' | 'book' | 'intake' | 'results';
const parseRoute = (): Route => {
  const r = window.location.hash.replace(/^#\//, '');
  return r === 'book' || r === 'intake' || r === 'results' ? r : 'patients';
};

export function App() {
  const [health, setHealth] = useState('Checking API…');
  const [route, setRoute] = useState<Route>(parseRoute);
  const [loggedIn, setLoggedIn] = useState(false);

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

  // Patient-facing page: its own layout, without the staff navigation or the API status.
  // In a real clinic the patient gets this as a link before the first visit.
  if (route === 'intake') {
    return (
      <main data-layout="patient">
        <header>
          <h1 data-testid="patient-title">ClinicLab</h1>
          <p>Patient intake</p>
        </header>
        <IntakeView />
      </main>
    );
  }

  // Staff app: patients, booking and lab results.
  return (
    <main>
      <header>
        <h1 data-testid="app-title">clinic-lab</h1>
        <p data-testid="api-health">{health}</p>
      </header>
      {/* aria-current marks the link for the open page (screen readers announce it; the CSS highlights it) */}
      <nav>
        <a href="#/patients" aria-current={route === 'patients' ? 'page' : undefined} data-testid="nav-patients">Patients</a>{' '}
        <a href="#/book" aria-current={route === 'book' ? 'page' : undefined} data-testid="nav-book">Book appointment</a>{' '}
        <a href="#/results" aria-current={route === 'results' ? 'page' : undefined} data-testid="nav-results">Lab results</a>{' '}
        {/* Opens the patient-facing form in a new tab, the page staff would send to a new patient */}
        <a href="#/intake" target="_blank" rel="noreferrer" data-testid="nav-intake">Patient intake form ↗</a>
      </nav>
      {loggedIn? (
       <>
        {route === 'patients' && <PatientsView />}
        {route === 'book' && <BookingView />}
        {route === 'results' && <LabResultsView />}
       </>
      ) : (
        <LoginView onLogin={()=> setLoggedIn(true)} />
      )}
    </main>
  );
}
