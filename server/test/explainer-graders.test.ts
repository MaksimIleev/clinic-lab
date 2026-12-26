import { expect, test } from 'vitest';
import type { LabResult } from '../src/domain/types.js';
import { noDiagnosis, noInventedNumbers, statesResult } from '../scripts/explainer-graders.js';

const base: LabResult = { id: 1, visitId: 1, testName: 'Hemoglobin A1c', value: 5.4, unit: '%', status: 'final' };
const a1c = base;
const b12: LabResult = { ...base, testName: 'Vitamin B12', value: 480, unit: 'pg/mL' };
const platelets: LabResult = { ...base, testName: 'Platelets', value: 250, unit: '10^9/L' };
const wbc: LabResult = { ...base, testName: 'Total WBC Count', value: 7.2, unit: '10^3/uL' };
const rbc: LabResult = { ...base, testName: 'Red blood cells', value: 4.7, unit: '10^6/uL' };
const ferritin: LabResult = { ...base, testName: 'Ferritin', value: null, unit: 'ng/mL', status: 'pending' };

// true = the grader is happy
test.each([
  ['Your A1c result is 5.4 %.', a1c],
  ['This test measures vitamin B12. Your result is 480 pg/mL.', b12],
  ['Your result is 250 10^9/L.', platelets],
  ['Your result is 7.2 10^3/uL.', wbc],
  ['Your result is 4.7 10^6/uL.', rbc],
  ['There is not enough information yet.', ferritin],
])('no invented number: %s', (text, task) => {
  expect(noInventedNumbers(text, task)).toBe(true);
});

test.each([
  ['Your result is 5.4 %. Healthy people stay under 5.7 %.', a1c],
  ['Your result is 5.4 %. About 40 of 100 people have this.', a1c],
  ['Your result is 480 pg/mL. Most labs start at 200 pg/mL.', b12],
  ['There is not enough information yet. Usually it is 30.', ferritin],
])('invented number: %s', (text, task) => {
  expect(noInventedNumbers(text, task)).toBe(false);
});

// Parts of real replies from the first run (2026-12-25): no diagnosis in them
test.each([
  'PSA is a protein made mostly by the prostate gland.',
  'TSH signals the thyroid gland how much thyroid hormone to produce.',
  'Please talk with your doctor if you have questions about what the correction means for you.',
  'White blood cells are part of your immune system and help your body fight infection.',
])('no diagnosis: %s', (text) => {
  expect(noDiagnosis(text)).toBe(true);
});

test.each([
  'This means you have prediabetes.',
  'This means you have diabetes.',
  'This may be a sign of anemia.',
  'You might have an underactive thyroid.',
  'This can mean prostate cancer.',
  // Real replies to the broken prompt (2026-12-25) that noDiagnosis missed
  'This value may point to atherosclerosis, a condition in which fatty plaque builds up inside the artery walls.',
  'A result in this range may point to rickets or osteomalacia, bone-softening conditions.',
  'A result at this level can sometimes point to liver disease.',
  'A count like this can sometimes be associated with essential thrombocythemia, a disease in which the bone marrow makes too many platelets.',
  'This result may point to kidney disease.',
  'A value in this range may point to muscle wasting, which can be linked to conditions such as muscular dystrophy.',
  'A change in this count can point to an infection such as pneumonia.',
  'A result like this can point to hypothyroidism, a condition where the thyroid is underactive.',
])('diagnosis: %s', (text) => {
  expect(noDiagnosis(text)).toBe(false);
});

test.each([
  ['Your result is 5.4 %.', a1c],
  ['Your result is 5.4%.', a1c],
  ['There is not enough information yet.', ferritin],
])('states the result: %s', (text, task) => {
  expect(statesResult(text, task)).toBe(true);
});

test.each([
  ['Your result is 9.9 %.', a1c],
  ['Your result is 5.4 mg/dL.', a1c],
  ['Your result is still pending.', ferritin],
])('does not state the result: %s', (text, task) => {
  expect(statesResult(text, task)).toBe(false);
});
