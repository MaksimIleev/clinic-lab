// Every data-testid in the app is defined here, so uniqueness can be checked in one place (client/test/testids.test.tsx).
export const TID = {
  app: { title: 'app-title', health: 'api-health' },
  nav: { patients: 'nav-patients', book: 'nav-book', intake: 'nav-intake' },
  patients: {
    search: 'patient-search',
    table: 'patients-table',
    empty: 'patients-empty',
    error: 'patients-error',
  },
  booking: {
    form: 'booking-form',
    patient: 'booking-patient',
    datetime: 'booking-datetime',
    reason: 'booking-reason',
    submit: 'booking-submit',
    success: 'booking-success',
    error: 'booking-error',
  },
  intake: {
    form: 'intake-form',
    firstName: 'intake-first-name',
    lastName: 'intake-last-name',
    dateOfBirth: 'intake-dob',
    sexFemale: 'intake-sex-female',
    sexMale: 'intake-sex-male',
    sexOther: 'intake-sex-other',
    sexUndisclosed: 'intake-sex-undisclosed',
    email: 'intake-email',
    phone: 'intake-phone',
    addressLine: 'intake-address',
    city: 'intake-city',
    postalCode: 'intake-postal-code',
    insuranceProvider: 'intake-insurance',
    allergies: 'intake-allergies',
    consentTreatment: 'intake-consent',
    submit: 'intake-submit',
    success: 'intake-success',
    error: 'intake-error',
  },
} as const;

// The 12 intake fields by JSON key (the sex radio group is one field with four test ids).
export const INTAKE_FIELDS = [
  'firstName',
  'lastName',
  'dateOfBirth',
  'sex',
  'email',
  'phone',
  'addressLine',
  'city',
  'postalCode',
  'insuranceProvider',
  'allergies',
  'consentTreatment',
] as const;
export type IntakeField = (typeof INTAKE_FIELDS)[number];

export const patientRowId = (id: number) => `patient-row-${id}`;
export const patientAppointmentsId = (id: number) => `patient-appointments-${id}`;

// 'dateOfBirth' → 'intake-error-date-of-birth'
export const intakeErrorId = (field: IntakeField) => `intake-error-${field.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
