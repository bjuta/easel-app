import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const parseEnvBoolean = (value: unknown, defaultValue = false): boolean => {
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string') return defaultValue;

  const normalized = value.trim().toLowerCase();

  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off', ''].includes(normalized)) return false;

  return defaultValue;
};

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(8787),
  API_BASE_URL: z.string().url(),
  API_ALLOWED_ORIGINS: z.string().min(1),
  DATABASE_URL: z.string().optional().default(''),
  DATABASE_SSL_MODE: z.enum(['disable', 'require', 'verify-full']).default('disable'),
  DB_POOL_MAX: z.coerce.number().int().positive().default(10),
  DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  REPOSITORY_DRIVER: z.enum(['postgres', 'memory']).default('memory'),
  STORAGE_DRIVER: z.enum(['s3', 'local', '']).optional().default(''),
  STORAGE_BUCKET: z.string().optional().default(''),
  STORAGE_REGION: z.string().optional().default(''),
  STORAGE_ENDPOINT: z.string().optional().default(''),
  STORAGE_PUBLIC_BASE_URL: z.string().optional().default(''),
  STORAGE_FORCE_PATH_STYLE: z.string().optional().default('false'),
  AWS_ACCESS_KEY_ID: z.string().optional().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().optional().default(''),
  QUEUE_URL: z.string().optional().default(''),
  AUTH_REQUIRED: z.unknown().optional(),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_ANON_KEY: z.string().optional().default(''),
  SUPABASE_JWT_SECRET: z.string().optional().default(''),
  PRODUCT_OWNER_EMAILS: z.string().optional().default('')
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables', parsed.error.flatten().fieldErrors);
  process.exit(1);
}
const env = {
  ...parsed.data,
  AUTH_REQUIRED: parseEnvBoolean(parsed.data.AUTH_REQUIRED, true)
};

if (env.REPOSITORY_DRIVER === 'postgres' && !env.DATABASE_URL) {
  throw new Error('REPOSITORY_DRIVER=postgres requires DATABASE_URL');
}
if ((env.NODE_ENV === 'staging' || env.NODE_ENV === 'production') && env.REPOSITORY_DRIVER !== 'postgres') {
  throw new Error(`${env.NODE_ENV} requires REPOSITORY_DRIVER=postgres`);
}

export const appEnv = {
  ...env,
  SERVICE_NAME: 'easel-api',
  VERSION: '0.1.0',
  allowedOrigins: env.API_ALLOWED_ORIGINS.split(',').map((item) => item.trim()).filter(Boolean),
  productOwnerEmails: env.PRODUCT_OWNER_EMAILS.split(',').map((item) => item.trim().toLowerCase()).filter(Boolean)
};

export type AppEnv = typeof appEnv;
