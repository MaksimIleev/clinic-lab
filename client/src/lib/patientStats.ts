import type { PatientListItem } from "../../../server/src/domain/types";

export function totalAppointments(patients: PatientListItem[]): number {
    return patients.reduce((total, item) => total + item.appointmentCount, 0);
}

export function sortByAppointmentsDesc(patients: PatientListItem[]): PatientListItem[] {
    return [...patients].sort((a,b) => b.appointmentCount - a.appointmentCount);
}

export function countMissingEmail(patients: PatientListItem[]): number {
  return patients.reduce((count, patient) => {
    return !patient.email ? count + 1 : count;
}, 0);
}