import { expect, test } from 'vitest';
import type { LabResult } from '../src/domain/types.js';
import { hasJudgement, hasRange, textRepeatsResult } from '../src/services/lab-explainer/reply-checks.js';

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

test.each([
  'Measures low-density lipoprotein.',
  'Measures high-density lipoprotein.',
  'This is a low-dose test.',
  'Measures high-sensitivity CRP.',
  "LDL is often called the 'bad' cholesterol. Your result is 128 mg/dL.",
  'LDL is often called "bad" cholesterol. Your result is 128 mg/dL.',
])('allowed: %s', (text) => {
  expect(hasJudgement(text)).toBe(false);
});

test.each([
  'Your result is low.',
  'Your result is low-normal.',
  'Your result is below average.',
  'Your result is normal.',
  'Measures low-density lipoprotein. Your result is low.',
  'You have bad cholesterol.',
  "LDL is the 'bad' cholesterol. Your result is bad.",
])('judgement: %s', (text) => {
  expect(hasJudgement(text)).toBe(true);
});

test.each([
  'Measures average blood sugar. Your result is 5.4 %.',
  'Measures 25-hydroxy vitamin D.',
  'Shows the average over the last 2 to 3 months.',
  '...last 2 to 3 month.',
  '... in 2-5 sec.',
  '... in 2-5 second',
  '...3 - 15 minute....'
])('allowed, no range: %s', (text) => {
  expect(hasRange(text)).toBeFalsy();
});

test.each([
  'The usual range is 3.5–5.0. (long dash)',
  'The usual range is 3.5-5.0 %. (hyphen)',
  'Usually 4.0 to 5.6 %.',
  'Most people are between 4.0 and 5.6',
  'Shows the last 2 to 3 months. Usually 4.0 to 5.6 %.'
])('range: %s', (text) => {
  expect(hasRange(text)).toBeTruthy();
})