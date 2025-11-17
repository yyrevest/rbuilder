import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables
dotenv.config();

// Environment schema validation
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('3050'),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/templates_api'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  LOG_PRETTY: z.string().transform(val => val === 'true').default('false'),
  API_PREFIX: z.string().default('/api/v1'),
});

// Parse and validate environment variables
const env = envSchema.parse(process.env);

export default env;
