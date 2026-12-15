import { useEffect, useState } from 'react';
import { listPatients, getPatientLabResults, type PatientListItem } from '../api';
import type { LabResult } from '../../../server/src/domain/types';
import { LabResultsTable } from '../components/LabResultsTable';

type PatientsState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'error', message: string }
    | { status: 'success', labResults: LabResult[] }

export function LabResultsView() {
   const [patients, setPatients] = useState<PatientListItem[]>([]);
   const [patientId, setPatientId] = useState<number>();
   const [state, setState] = useState<PatientsState>({ status: 'idle' })

   useEffect(() => {
       listPatients().then(setPatients).catch((err: Error) => setState({ status: 'error', message: err.message }));
    }, []);

    useEffect(() => {
        if (!patientId) {
            setState({ status: 'idle' });
            return;
        }
        let current = true;
        setState({ status: 'loading'});
        getPatientLabResults(patientId)
          .then((results) => {
            if (current)
              setState({ status: 'success', labResults: results })
          })
          .catch((err: Error) => {
            if (current)
              setState({ status: 'error', message: err.message });
          })
        return () => { current = false }
    }, [patientId])

    const selectPatient = () => {
        return (
            <select
              value={patientId ?? ''}
              onChange={(e) => setPatientId(Number(e.target.value))}
              data-testid="lab-patient">
                <option value="">Select a patient...</option>
                {patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.firstName} {p.lastName} - ({p.id})</option>
                  ))}
            </select>
        )
    }

    return (
        <section>
            <h2>Lab results</h2>
            {selectPatient()}
            {state.status === 'loading' && <p data-testid="lab-results-loading">Loading…</p>}
            {state.status === 'error' && <p role="alert" data-testid="lab-results-error">{state.message}</p>}
            {state.status === 'success' && state.labResults.length === 0 && <p data-testid="lab-results-empty">No lab results.</p>}
            {state.status === 'success' && state.labResults.length > 0 && <LabResultsTable results={state.labResults}/>}
        </section>
    )
}