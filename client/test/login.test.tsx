import { beforeEach, expect, test, vi } from 'vitest';
import { getPatientLabResults, login, setAuthToken } from '../src/api';

const fakeFetch = vi.fn();
const answer = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body });

beforeEach(() => {
  fakeFetch.mockReset();
  vi.stubGlobal('fetch', fakeFetch);
  setAuthToken(null);
});

test('login posts the email and password, and the next call sends the token', async () => {
  fakeFetch.mockResolvedValueOnce(answer(200, { token: 'abc123' })).mockResolvedValueOnce(answer(200, { labResults: [] }));
  await login('doctor1@example.com', 'some-password');
  await getPatientLabResults(1);

  const [path, init] = fakeFetch.mock.calls[0];
  expect(path).toBe('/api/login');
  expect(init.method).toBe('POST');
  expect(JSON.parse(init.body)).toEqual({ email: 'doctor1@example.com', password: 'some-password' });
  expect(new Headers(fakeFetch.mock.calls[1][1].headers).get('Authorization')).toBe('Bearer abc123');
});

test('a wrong password rejects with the message from the server', async () => {
  fakeFetch.mockResolvedValueOnce(answer(401, { error: 'Unauthorized' }));
  await expect(login('doctor1@example.com', 'wrong')).rejects.toThrow('Unauthorized');
});
