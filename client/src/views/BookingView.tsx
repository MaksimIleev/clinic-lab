import { useEffect, useState, type FormEvent } from 'react';
import { ApiRequestError, bookAppointment, listPatients, type PatientListItem } from '../api';
import InputField from '../components/InputField';

export function BookingView() {
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [patientId, setPatientId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [reason, setReason] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    listPatients().then(setPatients).catch((err: Error) => setError(err.message));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSuccess('');
    setError('');
    try {
      const saved = await bookAppointment({
        patientId: Number(patientId),
        scheduledAt,
        ...(reason ? { reason } : {}),
      });
      setSuccess(`Booked for ${saved.scheduledAt}`);
      setScheduledAt('');
      setReason('');
    } catch (err) {
      const fields = err instanceof ApiRequestError ? Object.values(err.fields) : [];
      setError([(err as Error).message, ...fields.filter((f) => f !== (err as Error).message)].join(' — '));
    }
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
        </p>
        <p>
          <label>
            Date and time{' '}
            <InputField type='datetime-local' value={scheduledAt} onChange={setScheduledAt} testId='booking-datetime'/>
          </label>
        </p>
        <p>
          <label>
            Reason{' '}
            <InputField type='text' value={reason} maxLength={255} onChange={setReason} testId='booking-reason'/>
          </label>
        </p>
        <button type="submit" data-testid="booking-submit">Book</button>
      </form>
      {success && <p role="status" data-testid="booking-success">{success}</p>}
      {error && <p role="alert" data-testid="booking-error">{error}</p>}
    </section>
  );
}
