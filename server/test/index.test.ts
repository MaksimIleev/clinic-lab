import { spawn } from 'node:child_process';
import { createServer, type Server } from 'node:net';
import { afterEach, expect, test } from 'vitest';

let blocker: Server | undefined;
afterEach(() => new Promise<void>((done) => (blocker ? blocker.close(() => done()) : done())));

function runApi(port: number): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn('npx', ['tsx', 'server/src/index.ts'], { env: { ...process.env, PORT: String(port) } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    const timer = setTimeout(() => child.kill(), 8_000);
    child.on('exit', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

test('API exits 1 naming the port when it is already in use', async () => {
  blocker = createServer();
  await new Promise<void>((done) => blocker!.listen(3998, done));
  const r = await runApi(3998);
  expect(r.code).toBe(1);
  expect(r.stderr).toMatch(/3998.*in use/);
  expect(r.stdout).not.toMatch(/API on/);
}, 15_000);
