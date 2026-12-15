import { expect, test } from 'vitest';
import { commonTimes } from '../src/lib/commonTimes';

test('returns the times that are in both lists', () => {
  expect(commonTimes(['09:00', '10:00', '11:00'], ['10:00', '11:00', '12:00'])).toEqual(['10:00', '11:00']);
});

test('returns nothing when no time matches', () => {
  expect(commonTimes(['09:00', '11:00'], ['10:00', '12:00'])).toEqual([]);
});

test('returns nothing when a list is empty', () => {
  expect(commonTimes([], ['09:00'])).toEqual([]);
  expect(commonTimes(['09:00'], [])).toEqual([]);
});
