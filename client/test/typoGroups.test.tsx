import { describe, expect, it } from 'vitest';
import { typoGroups } from '../src/lib/nameChecks';

// Each group = last names that use the same letters in a different order (possible typo),
// lowercased, each spelling once, in first-seen order. Groups in the order their first name was seen.
describe('typoGroups', () => {
  it('is [] for an empty list', () => {
    expect(typoGroups([])).toEqual([]);
  });

  it('is [] when no two names share the same letters', () => {
    expect(typoGroups(['Kim', 'Lee'])).toEqual([]);
  });

  it('groups two spellings with swapped letters, ignoring letter case', () => {
    expect(typoGroups(['Nguyen', 'Nugyen'])).toEqual([['nguyen', 'nugyen']]);
  });

  it('does not report the same name written twice (that is not a typo)', () => {
    expect(typoGroups(['Nguyen', 'nguyen', 'NGUYEN'])).toEqual([]);
  });

  it('returns several groups, each spelling once, in first-seen order', () => {
    expect(typoGroups(['Kim', 'Nguyen', 'Lee', 'Mik', 'nugyen', 'NGUYEN', 'Ele'])).toEqual([
      ['kim', 'mik'],
      ['nguyen', 'nugyen'],
      ['lee', 'ele'],
    ]);
  });
});
