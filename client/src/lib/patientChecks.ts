import type { PatientListItem } from "../../../server/src/domain/types";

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

export function mostCommonFirstName(patients: PatientListItem[]): string | null {
    const map = new Map<string, number>();

    for (const p of patients) {
        if(!p.firstName) continue;
        const firstName = p.firstName.toLocaleLowerCase();
        const count = (map.get(firstName) ?? 0) + 1;
        map.set(firstName, count);
    }
    // sort with comparator then map to array of first names and get the first
    return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([firstName,]) => firstName)[0] ?? null;
}