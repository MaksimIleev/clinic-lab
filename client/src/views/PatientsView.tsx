import { useEffect, useState } from 'react';
import { listPatients, type PatientListItem } from '../api';
import { patientAppointmentsId, patientRowId, TID } from '../testids';

export function PatientsView() {
  const [q, setQ] = useState('');
  const [patients, setPatients] = useState<PatientListItem[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      listPatients(q)
        .then((list) => {
          if (!current) return;
          setPatients(list);
          setError('');
        })
        .catch((err: Error) => current && setError(err.message));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [q]);

  return (
    <section>
      <h2>Patients</h2>
      <input
        type="search"
        placeholder="Search name or email"
        aria-label="Search patients"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        data-testid={TID.patients.search}
      />
      {error && <p role="alert" data-testid={TID.patients.error}>{error}</p>}
      {patients?.length === 0 && !error && <p data-testid={TID.patients.empty}>No patients found.</p>}
      {patients && patients.length > 0 && (
        <table data-testid={TID.patients.table}>
          <thead>
            <tr><th>Name</th><th>Date of birth</th><th>Email</th><th>Phone</th><th>Appointments</th></tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id} data-testid={patientRowId(p.id)}>
                <td>{p.firstName} {p.lastName}</td>
                <td>{p.dateOfBirth}</td>
                <td>{p.email ?? '—'}</td>
                <td>{p.phone ?? '—'}</td>
                <td data-testid={patientAppointmentsId(p.id)}>{p.appointmentCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
