import { expect, test } from 'vitest';
import type { LabResult } from '../src/domain/types.js';
import { textRepeatsResult } from '../src/services/lab-explainer/reply-checks.js';

const a1c: LabResult = { id: 7, visitId: 3, testName: 'Hemoglobin A1c', value: 5.4, unit: '%', status: 'final' };

test('the right number passes', () => {
  expect(textRepeatsResult('Your result is 5.4 %.', a1c)).toBe(true);
});

test('15.4 does not count as 5.4', () => {
  expect(textRepeatsResult('Your result is 15.4 %.', a1c)).toBe(false);
});

test('504 does not count as 5.4', () => {
  expect(textRepeatsResult('Your result is 504 %.', a1c)).toBe(false);
});

test('5.4 ml does not count as 5.4 %', () => {
  expect(textRepeatsResult('Your result is 5.4 ml.', a1c)).toBe(false);
});

test('no value: a text with a number is blocked', () => {
  const result = { ...a1c, value: null, unit: 'ng/ml' };
  expect(textRepeatsResult('Not enough information. 30 ng/mL', result)).toBe(false);
});