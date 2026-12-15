import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiRequestError, submitIntake, type IntakeInput } from '../api';

type Values = {
  firstName: string; lastName: string; dateOfBirth: string; sex: string; email: string; phone: string;
  addressLine: string; city: string; postalCode: string; insuranceProvider: string; allergies: string;
  consentTreatment: boolean;
};
const EMPTY: Values = {
  firstName: '', lastName: '', dateOfBirth: '', sex: '', email: '', phone: '', addressLine: '', city: '',
  postalCode: '', insuranceProvider: '', allergies: '', consentTreatment: false,
};

// Inline error ids: 'firstName' → 'intake-error-first-name'.
type IntakeField = keyof Values;
const errorId = (field: IntakeField) => `intake-error-${field.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

const SEX_OPTIONS = [
  { value: 'female', label: 'Female', testId: 'intake-sex-female' },
  { value: 'male', label: 'Male', testId: 'intake-sex-male' },
  { value: 'other', label: 'Other', testId: 'intake-sex-other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say', testId: 'intake-sex-undisclosed' },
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
    fieldErrors[field] ? <span role="alert" data-testid={errorId(field)}>{fieldErrors[field]}</span> : null;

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
      setSuccess(`Thank you, you're registered (patient #${saved.patientId}). The clinic will review your answers before your visit.`);
      setV(EMPTY);
    } catch (caught) {
      const e2 = caught as Error;
      setError(e2.message);
      if (caught instanceof ApiRequestError) setFieldErrors(caught.fields);
    }
  }

  return (
    <section>
      <h2>Before your first visit</h2>
      <p>Tell us about yourself so the clinic can prepare for your visit.</p>
      <form onSubmit={onSubmit} noValidate data-testid="intake-form">
        <p><label>First name <input type="text" value={v.firstName} onChange={set('firstName')} data-testid="intake-first-name" /></label> {err('firstName')}</p>
        <p><label>Last name <input type="text" value={v.lastName} onChange={set('lastName')} data-testid="intake-last-name" /></label> {err('lastName')}</p>
        <p><label>Date of birth <input type="date" value={v.dateOfBirth} onChange={set('dateOfBirth')} data-testid="intake-dob" /></label> {err('dateOfBirth')}</p>
        <fieldset>
          <legend>Sex</legend>
          {SEX_OPTIONS.map((o) => (
            <label key={o.value}>
              <input type="radio" name="sex" value={o.value} checked={v.sex === o.value} onChange={set('sex')} data-testid={o.testId} /> {o.label}{' '}
            </label>
          ))}
          {err('sex')}
        </fieldset>
        <p><label>Email <input type="email" value={v.email} onChange={set('email')} data-testid="intake-email" /></label> {err('email')}</p>
        <p><label>Phone <input type="tel" value={v.phone} onChange={set('phone')} data-testid="intake-phone" /></label> {err('phone')}</p>
        <p><label>Address <input type="text" value={v.addressLine} onChange={set('addressLine')} data-testid="intake-address" /></label> {err('addressLine')}</p>
        <p><label>City <input type="text" value={v.city} onChange={set('city')} data-testid="intake-city" /></label> {err('city')}</p>
        <p><label>Postal code <input type="text" value={v.postalCode} onChange={set('postalCode')} data-testid="intake-postal-code" /></label> {err('postalCode')}</p>
        <p>
          <label>
            Insurance provider{' '}
            <select value={v.insuranceProvider} onChange={set('insuranceProvider')} data-testid="intake-insurance">
              <option value="">Select…</option>
              {INSURANCE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>{' '}
          {err('insuranceProvider')}
        </p>
        <p><label>Allergies <textarea value={v.allergies} onChange={set('allergies')} data-testid="intake-allergies" /></label> {err('allergies')}</p>
        <p><label><input type="checkbox" checked={v.consentTreatment} onChange={set('consentTreatment')} data-testid="intake-consent" /> I consent to treatment</label> {err('consentTreatment')}</p>
        <button type="submit" data-testid="intake-submit">Submit intake</button>
      </form>
      {success && <p role="status" data-testid="intake-success">{success}</p>}
      {error && <p role="alert" data-testid="intake-error">{error}</p>}
    </section>
  );
}
