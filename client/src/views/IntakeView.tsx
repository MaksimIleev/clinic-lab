import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiRequestError, submitIntake, type IntakeInput } from '../api';
import { intakeErrorId, TID, type IntakeField } from '../testids';

type Values = {
  firstName: string; lastName: string; dateOfBirth: string; sex: string; email: string; phone: string;
  addressLine: string; city: string; postalCode: string; insuranceProvider: string; allergies: string;
  consentTreatment: boolean;
};
const EMPTY: Values = {
  firstName: '', lastName: '', dateOfBirth: '', sex: '', email: '', phone: '', addressLine: '', city: '',
  postalCode: '', insuranceProvider: '', allergies: '', consentTreatment: false,
};

const SEX_OPTIONS = [
  { value: 'female', label: 'Female', testId: TID.intake.sexFemale },
  { value: 'male', label: 'Male', testId: TID.intake.sexMale },
  { value: 'other', label: 'Other', testId: TID.intake.sexOther },
  { value: 'prefer_not_to_say', label: 'Prefer not to say', testId: TID.intake.sexUndisclosed },
];
const INSURANCE_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'fake_health_plus', label: 'Fake Health Plus' },
  { value: 'demo_mutual', label: 'Demo Mutual' },
  { value: 'sample_care', label: 'Sample Care' },
];

export function IntakeView() {
  const [v, setV] = useState<Values>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const set = (key: keyof Values) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((prev) => ({ ...prev, [key]: e.target instanceof HTMLInputElement && e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const err = (field: IntakeField) =>
    fieldErrors[field] ? <span role="alert" data-testid={intakeErrorId(field)}>{fieldErrors[field]}</span> : null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSuccess('');
    setError('');
    setFieldErrors({});
    // Empty optional inputs are left out of the request; required ones go as-is so the server names what is missing.
    const body: Record<string, unknown> = { consentTreatment: v.consentTreatment };
    for (const [key, value] of Object.entries(v)) if (key !== 'consentTreatment' && value !== '') body[key] = value;
    try {
      const saved = await submitIntake({ ...(body as Partial<IntakeInput>) } as IntakeInput);
      setSuccess(`Patient #${saved.patientId} registered`);
      setV(EMPTY);
    } catch (caught) {
      const e2 = caught as Error;
      setError(e2.message);
      if (caught instanceof ApiRequestError) setFieldErrors(caught.fields);
    }
  }

  return (
    <section>
      <h2>New patient intake</h2>
      <form onSubmit={onSubmit} noValidate data-testid={TID.intake.form}>
        <p><label>First name <input type="text" value={v.firstName} onChange={set('firstName')} data-testid={TID.intake.firstName} /></label> {err('firstName')}</p>
        <p><label>Last name <input type="text" value={v.lastName} onChange={set('lastName')} data-testid={TID.intake.lastName} /></label> {err('lastName')}</p>
        <p><label>Date of birth <input type="date" value={v.dateOfBirth} onChange={set('dateOfBirth')} data-testid={TID.intake.dateOfBirth} /></label> {err('dateOfBirth')}</p>
        <fieldset>
          <legend>Sex</legend>
          {SEX_OPTIONS.map((o) => (
            <label key={o.value}>
              <input type="radio" name="sex" value={o.value} checked={v.sex === o.value} onChange={set('sex')} data-testid={o.testId} /> {o.label}{' '}
            </label>
          ))}
          {err('sex')}
        </fieldset>
        <p><label>Email <input type="email" value={v.email} onChange={set('email')} data-testid={TID.intake.email} /></label> {err('email')}</p>
        <p><label>Phone <input type="tel" value={v.phone} onChange={set('phone')} data-testid={TID.intake.phone} /></label> {err('phone')}</p>
        <p><label>Address <input type="text" value={v.addressLine} onChange={set('addressLine')} data-testid={TID.intake.addressLine} /></label> {err('addressLine')}</p>
        <p><label>City <input type="text" value={v.city} onChange={set('city')} data-testid={TID.intake.city} /></label> {err('city')}</p>
        <p><label>Postal code <input type="text" value={v.postalCode} onChange={set('postalCode')} data-testid={TID.intake.postalCode} /></label> {err('postalCode')}</p>
        <p>
          <label>
            Insurance provider{' '}
            <select value={v.insuranceProvider} onChange={set('insuranceProvider')} data-testid={TID.intake.insuranceProvider}>
              <option value="">Select…</option>
              {INSURANCE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>{' '}
          {err('insuranceProvider')}
        </p>
        <p><label>Allergies <textarea value={v.allergies} onChange={set('allergies')} data-testid={TID.intake.allergies} /></label> {err('allergies')}</p>
        <p><label><input type="checkbox" checked={v.consentTreatment} onChange={set('consentTreatment')} data-testid={TID.intake.consentTreatment} /> I consent to treatment</label> {err('consentTreatment')}</p>
        <button type="submit" data-testid={TID.intake.submit}>Submit intake</button>
      </form>
      {success && <p role="status" data-testid={TID.intake.success}>{success}</p>}
      {error && <p role="alert" data-testid={TID.intake.error}>{error}</p>}
    </section>
  );
}
