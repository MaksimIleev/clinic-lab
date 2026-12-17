import type { PatientListItem } from "../../../server/src/domain/types";
/**
 *  in ['Nguyen', 'Nugyen'] -> out ['nguyen', 'nugyen']
 *  in ['Nguyen', 'nguyen', 'NGUYEN'] -> out []
 *  in ['Kim', 'Lee'] -> out []
 *  in ['Kim', 'Nguyen', 'Lee', 'Mik', 'nugyen', 'NGUYEN', 'Ele']
 *  -> out ['kim', 'mik'], ['nguyen', 'nugyen'],['lee', 'ele']
 * @param lastNames
 */
export function typoGroups(lastNames: string[]): string[][] {
    const pairs = new Map<string, Set<string>>();

    for (const lastName of lastNames) {
        const spelling = lastName.toLocaleLowerCase();
        const key = [...spelling].sort().join('');
        const group = pairs.get(key) ?? new Set<string>();
        // add spelling to the group
        group.add(spelling);
        // add group into the map
        pairs.set(key, group);
    }
    return [...pairs.entries()].filter(([, values]) => values.size > 1).map(([, group]) => [...group]);
}

// true if a and b use exactly the same letters (case-insensitive), in any order.
export function isAnagram(a: string, b: string): boolean {
  return [...a.toLocaleLowerCase()].sort().join('') === [...b.toLocaleLowerCase()].sort().join('')
}

// For each last name (lowercased), the distinct first names (lowercased) of patients with that last name.
export function firstNamesByLastName(patients: PatientListItem[]): Map<string, Set<string>> {
    const map = new Map<string, Set<string>>();

    for (const patient of patients) {
        const key = patient.lastName.toLowerCase();
        const names = map.get(key) ?? new Set<string>();
        names.add(patient.firstName.toLowerCase())
        map.set(key, names);
    }
    return map;
}