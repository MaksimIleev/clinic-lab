// no 'use client': pages are Server Components by default
import PatientFilter from './PatientFilter';// the Client Component lives in its own file

type PatientsResponse = { patients: { firstName: string; lastName: string }[] };

export default async function PatientsPage() {
  console.log('MARK_SERVER_PAGE render');
  const res = await fetch('http://127.0.0.1:3000/api/patients', { cache: 'no-store'});
  const { patients } = (await res.json()) as PatientsResponse;
  const names = patients.map((p) => `${p.firstName} ${p.lastName}`);
  return (
    <main>
      <h1 data-testid="next-patients-title">Patients ({ names.length })</h1>
      <PatientFilter names={names} />
    </main>
  );
}