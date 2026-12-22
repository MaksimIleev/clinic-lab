import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, test, vi } from 'vitest';
import type { LabResult } from '../src/domain/types.js';
import { explainLabResult } from '../src/services/lab-explainer/explain-lab-result.js';

const a1c: LabResult = { id: 7, visitId: 3, testName: 'Hemoglobin A1c', value: 5.4, unit: '%', status: 'final' };
const good = { testName: 'Hemoglobin A1c', value: 5.4, unit: '%', explanation: 'Measures average blood sugar.' };

// A fake client that always gives the reply you choose.
// vi.fn() makes a function that records its calls, so a test can check what was sent.
// `as unknown as Anthropic` is needed because the fake has only the one method we use.
function fakeClient(stop_reason: string, text: string) {
  const create = vi.fn(async () => ({ stop_reason, content: [{ type: 'text', text }] }));
  return { client: { messages: { create } } as unknown as Anthropic, create };
}

describe('explainLabResult', () => {
  test('normal reply containing `good` returns `good`', async() => {
     const fake = fakeClient('end_turn', JSON.stringify(good));
     const reply = await explainLabResult(fake.client, a1c);
     expect(reply).toEqual(good);
  });

  test('refusal returns null, even when the text is valid JSON', async() => {
     const fake = fakeClient('refusal', JSON.stringify(good));
     const reply = await explainLabResult(fake.client, a1c);
     expect(reply).toEqual(null);
  });
});