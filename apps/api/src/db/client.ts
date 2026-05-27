import { Pool } from 'pg';
import { appEnv } from '../config/env.js';

let pool: Pool | null = null;

export function getDbClient(): Pool | null {
  if (!appEnv.DATABASE_URL) return null;
  if (!pool) {
    pool = new Pool({ connectionString: appEnv.DATABASE_URL, max: 5 });
  }
  return pool;
}

export async function healthCheck(): Promise<'configured' | 'missing' | 'unreachable'> {
  const client = getDbClient();
  if (!client) return 'missing';
  try {
    await client.query('select 1');
    return 'configured';
  } catch {
    return 'unreachable';
  }
}
