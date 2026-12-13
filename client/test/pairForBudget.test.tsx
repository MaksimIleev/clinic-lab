import { describe, expect, it } from 'vitest';
import { pairForBudget } from '../src/lib/pricing';

// pricesCents is sorted ascending. Returns the indexes [i, j] (i < j) of two DIFFERENT items
// whose prices add up to exactly budgetCents, or null if there is no such pair.
describe('pairForBudget', () => {
  const prices = [1500, 2500, 4000, 6000, 9000];

  it('finds the pair that adds up to the budget', () => {
    expect(pairForBudget(prices, 8500)).toEqual([1, 3]);
  });

  it('is null when every pair is too expensive', () => {
    expect(pairForBudget(prices, 1000)).toBeNull();
  });

  it('is null when no pair hits the budget exactly', () => {
    expect(pairForBudget(prices, 8000)).toBeNull();
  });

  it('is null for an empty list or a single item', () => {
    expect(pairForBudget([], 8500)).toBeNull();
    expect(pairForBudget([1500], 3000)).toBeNull();
  });

  it('may use two different items with the same price', () => {
    expect(pairForBudget([2000, 3000, 3000, 5000], 6000)).toEqual([1, 2]);
  });

  it('never uses the same item twice', () => {
    expect(pairForBudget([3000, 4000], 6000)).toBeNull();
  });

  it('works with prices of different digit counts', () => {
    expect(pairForBudget([500, 1500, 10000], 11500)).toEqual([1, 2]);
  });
});
