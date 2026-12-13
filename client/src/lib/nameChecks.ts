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