import { useState } from 'react';
import usePatients from '../hooks/usePatients';

export function PatientsView() {
  const [q, setQ] = useState('');
  const state = usePatients(q);

  return (
    <section>
      <h2>Patients</h2>
      <input
        type="search"
        placeholder="Search name or email"
        aria-label="Search patients"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        data-testid="patient-search"
      />
      {state.status === 'loading' && <p role="status" data-testid="patients-loading">Loading...</p>}
      {state.status === 'error' && <p role="alert" data-testid="patients-error">{state.message}</p>}
      {state.status === 'success' && state.patients.length === 0 && <p data-testid="patients-empty">No patients found.</p>}
      {state.status === 'success' && state.patients.length > 0 && (
        <table data-testid="patients-table">
          <thead>
            <tr><th>Name</th><th>Date of birth</th><th>Email</th><th>Phone</th><th>Appointments</th></tr>
          </thead>
          <tbody>
            {state.patients.map((p) => (
              <tr key={p.id} data-testid={`patient-row-${p.id}`}>
                <td>{p.firstName} {p.lastName}</td>
                <td>{p.dateOfBirth}</td>
                <td>{p.email ?? '—'}</td>
                <td>{p.phone ?? '—'}</td>
                <td data-testid={`patient-appointments-${p.id}`}>{p.appointmentCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
