import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		environment: 'node',
		include: ['tests/**/*.test.ts'],
		fileParallelism: false,
		env: {
			NODE_ENV: 'test',
			PORT: '3999',
			DATABASE_URL:
				process.env.TEST_DATABASE_URL ??
				'postgresql://postgres:postgres@localhost:5433/poputki?schema=public',
			FRONTEND_URL: 'http://localhost:5173',
			VK_CLIENT_ID: 'test-client-id',
			VK_REDIRECT_URI: 'http://localhost/api/auth/vk/callback',
			JWT_SECRET: 'test-secret-test-secret-test-secret-1234',
			COOKIE_SECURE: 'false',
		},
	},
});
