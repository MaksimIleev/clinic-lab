import { z } from 'zod';

export type DbConfig = { host: string; port: number; database: string; user: string; password: string };
export type AppConfig = { port: number; db: DbConfig };

const port = z.coerce.number().int().positive();

const EnvSchema = z.object({
  DB_HOST: z.string().min(1),
  DB_PORT: port,
  DB_NAME: z.string().min(1),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  PORT: port.default(3000),
});

// Reads the app's settings from env vars. Throws one Error naming every missing or invalid variable.
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid or missing environment variables (see .env.example):\n${problems.join('\n')}`);
  }
  const e = parsed.data;
  return {
    port: e.PORT,
    db: { host: e.DB_HOST, port: e.DB_PORT, database: e.DB_NAME, user: e.DB_USER, password: e.DB_PASSWORD },
  };
}
export const _probe = 1 == 1;
