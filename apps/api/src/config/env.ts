import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(8787),
  API_BASE_URL: z.string().url(),
  API_ALLOWED_ORIGINS: z.string().min(1),
  DATABASE_URL: z.string().optional().default(''),
  STORAGE_BUCKET: z.string().optional().default(''),
  STORAGE_REGION: z.string().optional().default(''),
  STORAGE_ENDPOINT: z.string().optional().default(''),
  QUEUE_URL: z.string().optional().default(''),
  AUTH_REQUIRED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_ANON_KEY: z.string().optional().default(''),
  SUPABASE_JWT_SECRET: z.string().optional().default('')
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

const requiredInProduction = [
  'API_BASE_URL',
  'API_ALLOWED_ORIGINS',
  'DATABASE_URL',
  'STORAGE_BUCKET',
  'STORAGE_REGION',
  'STORAGE_ENDPOINT',
  'QUEUE_URL'
] as const;

if (env.NODE_ENV === 'production') {
  for (const key of requiredInProduction) {
    if (!env[key]) {
      throw new Error(`Missing required environment variable for ${env.NODE_ENV}: ${key}`);
    }
  }
}

export const appEnv = {
  ...env,
  SERVICE_NAME: 'easel-api',
  VERSION: '0.1.0',
  allowedOrigins: env.API_ALLOWED_ORIGINS.split(',').map((item) => item.trim()).filter(Boolean)
};

export type AppEnv = typeof appEnv;
