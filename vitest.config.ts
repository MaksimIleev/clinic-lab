import 'dotenv/config';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['server/test/**/*.test.ts', 'client/test/**/*.test.tsx'],
    globals: false,
    // Tests share one disposable database (clinic_lab), so run files one at a time.
    fileParallelism: false,
  },
});
