// Settings for the Playwright suite. Read from env vars (and .env), validated up front.
import 'dotenv/config';
import { z } from 'zod';

export type E2eEnv = { baseURL: string };

const E2eEnvSchema = z.object({
  E2E_BASE_URL: z.url({ protocol: /^https?$/, error: 'must be an http(s) URL such as http://localhost:5173' }).default('http://localhost:5173'),
});

// Throws one Error naming every invalid variable.
export function loadE2eEnv(env: NodeJS.ProcessEnv = process.env): E2eEnv {
  const parsed = E2eEnvSchema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid E2E environment variables:\n${problems.join('\n')}`);
  }
  return { baseURL: parsed.data.E2E_BASE_URL };
}

export const e2eEnv: E2eEnv = loadE2eEnv();
