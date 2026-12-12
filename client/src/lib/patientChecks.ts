import type { PatientListItem } from '../api';

export function duplicateEmails(patients: PatientListItem[]): string[] {
    const map = new Map<string, number>();
    for (const p of patients) {
        if (!p.email) continue;
        const email = p.email.toLowerCase();
        map.set(email, (map.get(email) ?? 0) + 1);
    }
    return [...map.entries()].filter(([, count]) => count > 1).map(([email]) => email);
}

export function firstUniqueLastName(patients: PatientListItem[]): number|null {
    const map = new Map<string, number[]>();

    for (const p of patients) {
        if (!p.lastName) continue;
        const lastName = p.lastName.toLowerCase();
        const value = map.get(lastName);
        if(!value)
            map.set(lastName, [p.id]);
        else
            map.set(lastName, [...value, p.id])
    }
    return [...map.entries()].filter(([, ids]) => ids.length === 1).map(([, ids]) => ids[0])[0] ?? null;
}