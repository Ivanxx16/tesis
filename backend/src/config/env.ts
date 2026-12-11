import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatorio'),
  EVIDENCE_STORAGE_PATH: z.string().min(1).default('../storage/evidences'),
  SESSION_COOKIE_NAME: z.string().min(1).default('tesis_sid'),
  CSRF_COOKIE_NAME: z.string().min(1).default('tesis_csrf'),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(8),
  SESSION_IDLE_MINUTES: z.coerce.number().int().positive().default(45),
  MAX_EVIDENCE_SIZE_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Error en variables de entorno:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
