import type { Response } from 'express';
import type { z } from 'zod';

// 400 { error: 'Validation failed', fields: { <key>: <message> } }; the first message per key wins.
export function sendValidationError(res: Response, err: z.ZodError): void {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? 'body');
    fields[key] ??= issue.message;
  }
  res.status(400).json({ error: 'Validation failed', fields });
}

// True if y-m-d is a real calendar date (rejects 2031-02-30).
export function isRealDate(y: number, m: number, d: number): boolean {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
