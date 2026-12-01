import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

    PORT: z.coerce
        .number()
        .int()
        .min(1)
        .max(65_535)
        .default(4000),

    CORS_ORIGIN: z
        .string()
        .url()
        .default('http://localhost:5173'),

    DATABASE_URL: z.string().url(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error('Invalid environment variables:');

    for (const issue of parsed.error.issues) {
        console.error(`${issue.path.join('.')}: ${issue.message}`);
    }

    process.exit(1);
}

export const env = parsed.data;