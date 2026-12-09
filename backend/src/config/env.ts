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

    FRONTEND_URL: z.string().url().default('http://localhost:5173'),

    DATABASE_URL: z.string().url(),

    SESSION_COOKIE_NAME: z.string().default('poputki_session'),

    SESSION_TTL_DAYS: z.coerce
        .number()
        .int()
        .min(1)
        .max(90)
        .default(30),

    VK_CLIENT_ID: z.string().min(1),
    VK_REDIRECT_URI: z.string().url(),

    // Нужен только конфиденциальному приложению VK ID.
    // Для публичного приложения обмен идёт по PKCE, без service_token.
    VK_SERVICE_TOKEN: z.string().min(1).optional(),

    VK_STATE_COOKIE_NAME: z.string().default('poputki_vk_state'),
    VK_STATE_TTL_SECONDS: z.coerce.number().int().min(60).max(600).default(300),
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