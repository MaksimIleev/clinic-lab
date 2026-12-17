import { describe, expect, it } from 'vitest';
import { sortByAppointmentsDesc, totalAppointments } from '../src/lib/patientStats';
import { mostCommonFirstName } from '../src/lib/patientChecks';
import type { PatientListItem } from '../../server/src/domain/types';

// Builds a fake patient with only the fields these tests care about.
const p = (id: number, appointmentCount: number): PatientListItem => ({
  id, firstName: 'Test', lastName: `Patient${id}`, dateOfBirth: '1990-01-01', email: null, phone: null, appointmentCount,
});

describe('totalAppointments', () => {
  it('adds up appointmentCount across patients', () => {
    expect(totalAppointments([p(1, 2), p(2, 0), p(3, 5)])).toBe(7);
  });
  it('is 0 for an empty list', () => {
    expect(totalAppointments([])).toBe(0);
  });
});

describe('sortByAppointmentsDesc', () => {
  it('puts the most-booked patient first', () => {
    expect(sortByAppointmentsDesc([p(1, 2), p(2, 0), p(3, 5)]).map((x) => x.id)).toEqual([3, 1, 2]);
  });
  it('does not change the input array', () => {
    const input = [p(1, 2), p(2, 0), p(3, 5)];
    const out = sortByAppointmentsDesc(input);
    expect(input.map((x) => x.id)).toEqual([1, 2, 3]); // original order kept
    expect(out).not.toBe(input);                       // a different array object
  });
});

describe('mostCommonFirstName', () => {
  const patient = (id: number, firstName: string): PatientListItem => ({
    id, firstName, lastName: `Patient${id}`, dateOfBirth: '1990-01-01', email: null, phone: null, appointmentCount: 1,
  });
  it('fetch most common first name 1st', () => {
    const input = [
      patient(1, 'Ann'), patient(2, 'Bo'), patient(3, 'ann'), patient(4, 'Bo'), patient(5, 'Cy'),
    ];
    const out = mostCommonFirstName(input);
    expect(out).toEqual('ann');
  });
});
