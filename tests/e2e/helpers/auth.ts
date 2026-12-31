import type { APIRequestContext } from '@playwright/test';

// Seeded staff users (server/scripts/seed.ts), one per role. Fake accounts, local test data only.
export const STAFF = {
  doctor: { email: 'doctor1@example.com', password: 'test-password1' },
  front_desk: { email: 'desk1@example.com', password: 'test-password3' },
};

// Logs in through the real POST /api/login and returns the session token.
export async function tokenFor(request: APIRequestContext, role: keyof typeof STAFF): Promise<string> {
  const res = await request.post('/api/login', { data: STAFF[role] });
  if (res.status() !== 200) throw new Error(`Login as ${role} failed with status ${res.status()}`);
  const body = (await res.json()) as { token: string };
  return body.token;
}
