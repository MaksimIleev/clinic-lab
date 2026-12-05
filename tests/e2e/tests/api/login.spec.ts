import { expect, test } from '@playwright/test';

test('wrong password is refused', async ({ request }) => {
  const res = await request.post('/api/login', {
    data: { email: 'doctor1@example.com', password: 'some-non-empty-string' },
  });
  expect(res.status()).toBe(401);
  const json = await res.json();
  expect(json).toEqual({ error: 'Unauthorized' });
});