import { describe, expect, it } from 'vitest';
import { check } from '../src/services/lab-explainer/lab-reply.js';

// Pure function: no database and no API key needed.
const a1c = { testName: 'Hemoglobin A1c', value: 5.4, unit: '%', explanation: 'Measures average blood sugar.' };
const ferritin = { testName: 'Ferritin', value: null, unit: 'ng/mL', explanation: 'There is not enough information.' };

describe('check', () => {
  it('accepts a valid reply', () => {
    expect(check(JSON.stringify(a1c))).toStrictEqual(a1c);
  });

  it('accepts a reply for a result with no value', () => {
    expect(check(JSON.stringify(ferritin))).toStrictEqual(ferritin);
  });

  it('returns null for a cut-off reply', () => {
    expect(check('{"testName":"Hemoglobin A1c","value":5.4,"unit":"%","expl')).toBeNull();
  });

  it('returns null when the value is a string', () => {
    expect(check(JSON.stringify({ ...a1c, value: '5.4' }))).toBeNull();
  });
});
