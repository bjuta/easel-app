import { Pool } from 'pg';
import { appEnv } from '../config/env.js';

let pool: Pool | null = null;
let lastCheckAt: string | null = null;

function sslConfig() {
  if (!appEnv.DATABASE_SSL_MODE || appEnv.DATABASE_SSL_MODE === 'disable') return undefined;
  return { rejectUnauthorized: appEnv.DATABASE_SSL_MODE === 'verify-full' };
}

export function getDbClient(): Pool | null {
  if (!appEnv.DATABASE_URL) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: appEnv.DATABASE_URL,
      max: appEnv.DB_POOL_MAX,
      connectionTimeoutMillis: appEnv.DB_CONNECTION_TIMEOUT_MS,
      ssl: sslConfig()
    });
  }
  return pool;
}

export async function healthCheck(): Promise<'missing' | 'reachable' | 'unreachable'> {
  const client = getDbClient();
  if (!client) return 'missing';
  try {
    await client.query('select 1');
    lastCheckAt = new Date().toISOString();
    return 'reachable';
  } catch {
    lastCheckAt = new Date().toISOString();
    return 'unreachable';
  }
}

export function getLastDbCheckAt(): string | null {
  return lastCheckAt;
}
