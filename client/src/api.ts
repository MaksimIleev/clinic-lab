export type Health = { status: string; db: string };

// GET /api/health. The API answers 503 with a JSON body when the DB is down, so read the body either way.
export async function getHealth(): Promise<Health> {
  const res = await fetch('/api/health');
  return (await res.json()) as Health;
}
