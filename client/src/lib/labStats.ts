import type { LabResult } from '../../../server/src/domain/types';

// How many results have status 'pending'. Use reduce.
export function countPending(results: LabResult[]): number {
    return results.reduce((total: number, current: LabResult) => current.status === 'pending' ? total + 1: total, 0)
}