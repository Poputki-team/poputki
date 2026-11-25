import 'dotenv/config';
import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const envSchema = z.object({
	NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
	PORT: z.coerce.number().int().positive().default(3001),
	DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
	FRONTEND_URL: z.string().url().default('http://localhost:5173'),

	VK_CLIENT_ID: z.string().min(1, 'VK_CLIENT_ID is required'),
	VK_REDIRECT_URI: z.string().url('VK_REDIRECT_URI must be a valid URL'),
	/** Нужен только для конфиденциального приложения VK ID. */
	VK_SERVICE_TOKEN: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
	/** Не используется в OAuth 2.1 VK ID, но пусть лежит для полноты настроек приложения. */
	VK_CLIENT_SECRET: z.preprocess(emptyToUndefined, z.string().min(1).optional()),

	JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
	COOKIE_SECURE: z
		.enum(['true', 'false'])
		.default('false')
		.transform((value) => value === 'true'),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);

export const isProd = env.NODE_ENV === 'production';
