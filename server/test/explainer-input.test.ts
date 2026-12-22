import { describe, expect, it } from 'vitest';
import type { LabResult } from '../src/domain/types.js';
import { toExplainerInput } from '../src/services/lab-explainer/explainer-input.js';

// Pure function: no database and no API key needed.
const a1c: LabResult = { id: 7, visitId: 3, testName: 'Hemoglobin A1c', value: 5.4, unit: '%', status: 'final' };

describe('toExplainerInput', () => {
  it('sends only testName, value, unit and status', () => {
    expect(toExplainerInput(a1c)).toStrictEqual({ testName: 'Hemoglobin A1c', value: 5.4, unit: '%', status: 'final' });
  });

  it('keeps a missing value as null', () => {
    const pending: LabResult = { ...a1c, testName: 'Ferritin', value: null, unit: 'ng/mL', status: 'pending' };
    expect(toExplainerInput(pending)).toStrictEqual({ testName: 'Ferritin', value: null, unit: 'ng/mL', status: 'pending' });
  });
});
