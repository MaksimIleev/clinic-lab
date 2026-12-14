import { expect, test, vi } from 'vitest';
import { listPatients } from '../src/api';

test('listPatients hands its signal to fetch', async () => {
  const fakeFetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ patients: [] }) });
  vi.stubGlobal('fetch', fakeFetch);
  const controller = new AbortController();

  await listPatients('ann', controller.signal);

  expect(fakeFetch.mock.calls[0][1]?.signal).toBe(controller.signal);
});
