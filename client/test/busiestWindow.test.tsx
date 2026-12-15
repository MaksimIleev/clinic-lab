import { expect, test } from 'vitest';
import { busiestWindow } from '../src/lib/busiestWindow';

test('finds the best 3 hours in a row', () => {
  expect(busiestWindow([2, 1, 5, 1, 3], 3)).toBe(9);
});

test('the best window can be at the start or at the end', () => {
  expect(busiestWindow([9, 1, 1, 1], 2)).toBe(10);
  expect(busiestWindow([1, 1, 1, 9], 2)).toBe(10);
});

test('window of 1 is the biggest single hour', () => {
  expect(busiestWindow([4, 8, 2], 1)).toBe(8);
});

test('window as long as the list is the whole total', () => {
  expect(busiestWindow([2, 1, 5], 3)).toBe(8);
});

test('returns 0 for an empty list or a window longer than the list', () => {
  expect(busiestWindow([], 3)).toBe(0);
  expect(busiestWindow([1, 2], 3)).toBe(0);
});

test('does not change the list it was given', () => {
  const hours = [2, 1, 5, 1, 3];
  busiestWindow(hours, 3);
  expect(hours).toEqual([2, 1, 5, 1, 3]);
});
