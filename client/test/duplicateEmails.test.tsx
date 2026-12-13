import { describe, expect, it } from 'vitest';
import type { PatientListItem } from '../src/api';
import { duplicateEmails, firstUniqueLastName } from '../src/lib/patientChecks';

// Builds a fake patient with only the field these tests care about (email).
const p = (id: number, email: string | null): PatientListItem => ({
  id, firstName: 'Test', lastName: `Patient${id}`, dateOfBirth: '1990-01-01', email, phone: null, appointmentCount: 0,
});

describe('duplicateEmails', () => {
  it('is [] for an empty list', () => {
    expect(duplicateEmails([])).toEqual([]);
  });

  it('is [] when every email is different', () => {
    expect(duplicateEmails([p(1, 'a@clinic.test'), p(2, 'b@clinic.test')])).toEqual([]);
  });

  it('treats emails that differ only in letter case as the same, and returns them lowercased', () => {
    expect(duplicateEmails([p(1, 'Ann@Clinic.test'), p(2, 'ann@clinic.test')])).toEqual(['ann@clinic.test']);
  });

  it('ignores patients with no email (two NULLs are not a duplicate)', () => {
    expect(duplicateEmails([p(1, null), p(2, null), p(3, 'a@clinic.test')])).toEqual([]);
  });

  it('lists each duplicate once, in the order it was first seen', () => {
    const patients = [
      p(1, 'b@clinic.test'), p(2, 'a@clinic.test'), p(3, 'b@clinic.test'),
      p(4, 'a@clinic.test'), p(5, 'b@clinic.test'), p(6, 'c@clinic.test'),
    ];
    expect(duplicateEmails(patients)).toEqual(['b@clinic.test', 'a@clinic.test']);
  });
});
