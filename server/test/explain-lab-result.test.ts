import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, test, vi } from 'vitest';
import type { LabResult } from '../src/domain/types.js';
import { explainLabResult } from '../src/services/lab-explainer/explain-lab-result.js';
import { messageFor } from '../src/services/lab-explainer/explain-outcome.js';

const a1c: LabResult = { id: 7, visitId: 3, testName: 'Hemoglobin A1c', value: 5.4, unit: '%', status: 'final' };
const good = { testName: 'Hemoglobin A1c', value: 5.4, unit: '%', explanation: 'Measures average blood sugar. Your result is 5.4 %.' };
const fallback = 'Explanation not available. Please ask the clinic.';

// A fake client that always gives the reply you choose.
// vi.fn() makes a function that records its calls, so a test can check what was sent.
// `as unknown as Anthropic` is needed because the fake has only the one method we use.
function fakeClient(replies: ReturnType<typeof message>[]) {
  const create = vi.fn();
  for (const r of replies)
    create.mockResolvedValueOnce(r);
  return { client: { messages: { create } } as unknown as Anthropic, create };
}
// fake API reply
function message(stop_reason: string, text: string) {
  return { stop_reason, content: [{ type: 'text', text }] };
}

describe('explainLabResult', () => {
  test('normal reply containing `good` returns `good`', async() => {
     const mock = fakeClient([message('end_turn', JSON.stringify(good))]);
     const outcome = await explainLabResult(mock.client, a1c);
     expect(outcome).toEqual({ kind: 'ok', reply: good });
  });

  test('refusal returns refused, even when the text is valid JSON', async() => {
     const mock = fakeClient([message('refusal', JSON.stringify(good))]);
     const outcome = await explainLabResult(mock.client, a1c);
     expect(outcome).toEqual({ kind: 'refused' });
     expect(messageFor(outcome)).equal(fallback);
  });

  test('a broken reply is retried once, then ok', async () => {
    const mock = fakeClient([
      message('end_turn', 'not json'),
      message('end_turn', JSON.stringify(good))
    ]);
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'ok', reply: good });
    expect(messageFor(outcome)).equal(good.explanation);
    expect(mock.create).toHaveBeenCalledTimes(2);
  });

  test('two broken replies end in the fallback', async () => {
    const mock = fakeClient([
      message('end_turn', 'not json'),
      message('end_turn', 'not json')
    ]);
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'invalid_reply' });
    expect(messageFor(outcome)).equal(fallback);
    expect(mock.create).toHaveBeenCalledTimes(2);
  });

  test('max_tokens twice: retried once, then the fallback', async () => {
    const mock = fakeClient([
      message('max_tokens', '{"testName": "Hemo'),
      message('max_tokens', '{"testName": "Hemo')
    ]);
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'cut_off' });
    expect(messageFor(outcome)).equal(fallback);
    expect(mock.create).toHaveBeenCalledTimes(2);
  });

  test('a wrong value, then a wrong unit: retried once, then invalid_reply', async() => {
    const wrongValue = { ...good, value: 9.9 };
    const wrongUnit = { ...good, unit: 'mg/dL' };

    const mock = fakeClient([
      message('end_turn', JSON.stringify(wrongValue)),
      message('end_turn', JSON.stringify(wrongUnit))
    ]);
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'invalid_reply' });
    expect(messageFor(outcome)).toEqual(fallback);
    expect(mock.create).toHaveBeenCalledTimes(2);
  });

  test('right fields but a wrong value in the text: retried once, then ok', async() => {
    const wrongValue = { ...good, explanation: 'Measures average blood sugar. Your result is 9.9 %.' };

    const mock = fakeClient([
      message('end_turn', JSON.stringify(wrongValue)),
      message('end_turn', JSON.stringify(good))
    ]);
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'ok', reply: good});
    expect(messageFor(outcome)).equal(good.explanation);
    expect(mock.create).toHaveBeenCalledTimes(2);
  })

  test('a judgement in the text, twice: retried once, then invalid_reply', async() => {
    const hasJudgement = { ...good, explanation: '...your result is below average - 5.4 %.' };

    const mock = fakeClient([
      message('end_turn', JSON.stringify(hasJudgement)),
      message('end_turn', JSON.stringify(hasJudgement))
    ]);
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'invalid_reply'});
    expect(messageFor(outcome)).equal(fallback);
    expect(mock.create).toHaveBeenCalledTimes(2);
  });

  test('a reference range in the text, twice: retried once, then invalid_reply', async() => {
    const hasRange = { ...good, explanation: '...result text and range 3.5 - 5.4 %.' };

    const mock = fakeClient([
      message('end_turn', JSON.stringify(hasRange)),
      message('end_turn', JSON.stringify(hasRange))
    ]);
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'invalid_reply'});
    expect(messageFor(outcome)).equal(fallback);
    expect(mock.create).toHaveBeenCalledTimes(2);
  });

  test('a failed API call ends in the fallback', async() => {
    const mock = fakeClient([]);
    mock.create.mockRejectedValueOnce(
      new Anthropic.APIConnectionError({ message: 'Connection error.'})
    );
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'api_error' });
    expect(messageFor(outcome)).toBe(fallback);
    expect(mock.create).toHaveBeenCalledTimes(1);
  });

  test('a 429 ends in the fallback', async() => {
    const mock = fakeClient([]);
    mock.create.mockRejectedValueOnce(
      new Anthropic.RateLimitError(429, {}, 'Rate limited', new Headers())
    );
    const outcome = await explainLabResult(mock.client, a1c);
    expect(outcome).toEqual({ kind: 'api_error' });
    expect(messageFor(outcome)).toBe(fallback);
    expect(mock.create).toHaveBeenCalledTimes(1);
  });
});