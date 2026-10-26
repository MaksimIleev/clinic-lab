import { useEffect, useState } from 'react';
import { getHealth } from './api';

export function App() {
  const [health, setHealth] = useState('Checking API…');

  useEffect(() => {
    getHealth()
      .then((h) => setHealth(`API: ${h.status} · DB: ${h.db}`))
      .catch(() => setHealth('API unreachable'));
  }, []);

  return (
    <main>
      <h1 data-testid="app-title">clinic-lab</h1>
      <p data-testid="api-health">{health}</p>
    </main>
  );
}
