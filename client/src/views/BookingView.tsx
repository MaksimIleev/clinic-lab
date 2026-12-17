import { useEffect, useState, type FormEvent } from 'react';
import { ApiRequestError, bookAppointment, listPatients } from '../api';
import InputField from '../components/InputField';
import type { PatientListItem } from '../../../server/src/domain/types';

type BookingState =
    | { status: 'idle' }
    | { status: 'submitting' }
    | { status: 'success', scheduledAt: string }
    | { status: 'error', message: string, fields: Record<string, string> }

type BookedItem = {
  id: number;
  patientName: string;
  scheduledAt: string
};

export function BookingView() {
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [patientId, setPatientId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [reason, setReason] = useState('');
  const [state, setState] = useState<BookingState>({ status: 'idle' });
  const [recent, setRecent] = useState<BookedItem[]>([]);

  useEffect(() => {
    listPatients().then(setPatients).catch((err: Error) => setState({ status: 'error', message: err.message, fields: {} }));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setState({ status: 'submitting' });
    try {
      const saved = await bookAppointment({
        patientId: Number(patientId),
        scheduledAt,
        ...(reason ? { reason } : {}),
      });
      setState({ status: 'success', scheduledAt: saved.scheduledAt });
      const patient = patients.find((p) => p.id === Number(patientId));
      const item: BookedItem = {
        id: saved.id,
        patientName: `${patient?.firstName} ${patient?.lastName}`,
        scheduledAt: saved.scheduledAt,
      }
      setRecent((prev) => [...prev, item ]);
      setScheduledAt('');
      setReason('');
    } catch (err) {
      const fields = err instanceof ApiRequestError ? err.fields : {};
      setState({ status: 'error', message: (err as Error).message, fields })
    }
  }

  function dismiss(id: number) {
    setRecent((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <section>
      <h2>Book an appointment</h2>
      <form onSubmit={onSubmit} data-testid="booking-form">
        <p>
          <label>
            Patient{' '}
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)} data-testid="booking-patient">
              <option value="">Select a patient…</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.lastName}, {p.firstName} ({p.id})</option>
              ))}
            </select>
          </label>
          {state.status === 'error' && state.fields.patientId &&
            <span role="alert" data-testid="booking-error-patient-id">{state.fields.patientId}</span>
          }
        </p>
        <p>
          <label>
            Date and time{' '}
            <InputField type='datetime-local' value={scheduledAt} onChange={setScheduledAt} testId='booking-datetime'/>
          </label>
          {state.status === 'error' && state.fields.scheduledAt &&
            <span role="alert" data-testid="booking-error-scheduled-at">{state.fields.scheduledAt}</span>
          }
        </p>
        <p>
          <label>
            Reason{' '}
            <InputField type='text' value={reason} maxLength={255} onChange={setReason} testId='booking-reason'/>
          </label>
          {state.status === 'error' && state.fields.reason &&
            <span role="alert" data-testid="booking-error-reason">{state.fields.reason}</span>
          }
        </p>
        <button disabled={state.status === 'submitting'} type="submit" data-testid="booking-submit">Book</button>
      </form>
      {state.status === 'success' && <p role="status" data-testid="booking-success">Booked for { state.scheduledAt }</p>}
      {state.status === 'error' && <p role="alert" data-testid="booking-error">{ state.message }</p>}
      {recent.length > 0 &&
        <ul data-testid="booked-list">
          {recent.map((b) => (
            <li key={b.id} data-testid={`booked-row-${b.id}`}>
             {b.patientName}, {b.scheduledAt}
             <button type="button" onClick={() => dismiss(b.id)} data-testid={`booked-dismiss-${b.id}`}>Dismiss</button>
            </li>
          ))}
        </ul>
      }
    </section>
  );
}
