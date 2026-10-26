import type { DbConfig } from '../config.js';

export const ALLOWED_HOSTS = ['127.0.0.1', 'localhost'] as const;
export const ALLOWED_DATABASES = ['clinic_lab'] as const;

// Limits blast radius: destructive scripts may only touch the local lab database.
export function assertLocalTarget(db: DbConfig): void {
  if (!(ALLOWED_HOSTS as readonly string[]).includes(db.host)) {
    throw new Error(`Refusing to touch host "${db.host}": only ${ALLOWED_HOSTS.join(', ')} are allowed.`);
  }
  if (!(ALLOWED_DATABASES as readonly string[]).includes(db.database)) {
    throw new Error(`Refusing to touch database "${db.database}": only ${ALLOWED_DATABASES.join(', ')} is allowed.`);
  }
}
