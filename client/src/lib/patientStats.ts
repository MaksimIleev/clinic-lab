import type { PatientListItem } from '../api';


export function totalAppointments(patients: PatientListItem[]): number {
    return patients.reduce((total, item) => total + item.appointmentCount, 0);
}

export function sortByAppointmentsDesc(patients: PatientListItem[]): PatientListItem[] {
    return [...patients].sort((a,b) => b.appointmentCount - a.appointmentCount);
}