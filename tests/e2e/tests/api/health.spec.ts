import {test, expect} from "@playwright/test";

test('health reports ok', async ({ request }) => {
  // GET /api/health: status and body
  const res = await request.get('/api/health');
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({status: 'ok', db: 'up'})
});