import { beforeEach, expect, test, vi } from 'vitest';
import { getPatientLabResults, postJson, setAuthToken } from '../src/api';

// A fake fetch, so no server is needed. It records what request() sends.
const fakeFetch = vi.fn();

// The headers of the last call. new Headers(...) reads both a plain object and a Headers object.
const sentHeaders = () => new Headers(fakeFetch.mock.lastCall?.[1]?.headers);

beforeEach(() => {
  fakeFetch.mockReset().mockResolvedValue({ ok: true, json: async () => ({ labResults: [] }) });
  vi.stubGlobal('fetch', fakeFetch);
  setAuthToken(null); // every test starts logged out
});

test('logged out: no Authorization header', async () => {
  await getPatientLabResults(1);
  expect(sentHeaders().get('Authorization')).toBeNull();
});

test('logged in: a GET sends the token', async () => {
  setAuthToken('abc123');
  await getPatientLabResults(1);
  expect(sentHeaders().get('Authorization')).toBe('Bearer abc123');
});

test('logged in: a POST sends the token and keeps its Content-Type', async () => {
  setAuthToken('abc123');
  await postJson('/api/appointments', { patientId: 1 });
  expect(sentHeaders().get('Authorization')).toBe('Bearer abc123');
  expect(sentHeaders().get('Content-Type')).toBe('application/json');
});
