import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config({ path: '../.env' })

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8000),
  API_V1_PREFIX: z.string().default('/api/v1'),
  FRONTEND_ORIGINS: z.string().default('http://localhost:5173'),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_JWT_ISSUER: z.string().url().optional(),
  SUPABASE_JWT_AUDIENCE: z.string().default('authenticated'),
  SUPABASE_STORAGE_BUCKET: z.string().default('design-submissions'),
  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),
})

const result = schema.safeParse(process.env)
if (!result.success) {
  throw new Error(`Invalid backend environment: ${result.error.message}`)
}

export const config = {
  ...result.data,
  frontendOrigins: result.data.FRONTEND_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
}
