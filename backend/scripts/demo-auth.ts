/**
 * Демонстрация полного OAuth-flow VK ID без реального VK:
 * запросы к id.vk.ru подменяются, PostgreSQL — настоящий.
 *
 * Запуск: npm run demo:auth
 * После запуска запись остаётся в БД — смотрите `npm run db:studio`
 * или `docker compose exec db psql -U postgres -d poputki -c 'select * from users;'`
 */
import { createHash } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/db.js';

const DEMO_VK_ID = '123456789';
const app = createApp();

const userFixture = {
	user_id: DEMO_VK_ID,
	first_name: 'Демо',
	last_name: 'Пользователь',
	avatar: 'https://example.com/demo-avatar.jpg',
	email: 'demo@example.com',
};

let expectedChallenge: string | null = null;

async function startLogin(agent: ReturnType<typeof request.agent>) {
	const response = await agent.get('/api/auth/vk/start').expect(302);
	const url = new URL(response.headers.location as string);
	expectedChallenge = url.searchParams.get('code_challenge');
	console.log('1. Redirect на VK ID:', `${url.origin}${url.pathname}`);
	console.log('   state:', url.searchParams.get('state')?.slice(0, 12) + '…');
	console.log('   code_challenge:', expectedChallenge?.slice(0, 12) + '…');
	return url.searchParams.get('state') ?? '';
}

async function finishLogin(agent: ReturnType<typeof request.agent>, state: string) {
	const response = await agent
		.get('/api/auth/vk/callback')
		.query({ code: 'demo-code', state, device_id: 'demo-device' })
		.expect(302);
	console.log('2. Callback обработан, redirect на фронт:', response.headers.location);
}

async function main() {
	globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
		const url =
			typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
		const body = new URLSearchParams(String(init?.body ?? ''));

		if (url === 'https://id.vk.ru/oauth2/auth') {
			const challenge = createHash('sha256')
				.update(body.get('code_verifier') ?? '')
				.digest('base64url');
			if (challenge !== expectedChallenge) {
				return Response.json({ error: 'invalid_grant' }, { status: 400 });
			}
			return Response.json({
				access_token: 'demo-access-token',
				refresh_token: 'demo-refresh-token',
				user_id: Number(DEMO_VK_ID),
			});
		}

		if (url === 'https://id.vk.ru/oauth2/user_info') {
			return Response.json({ user: userFixture });
		}

		throw new Error(`Unexpected fetch: ${url}`);
	}) as typeof fetch;

	const agent = request.agent(app);
	const state = await startLogin(agent);
	await finishLogin(agent, state);

	const me = await agent.get('/api/auth/me').expect(200);
	console.log('3. /api/auth/me вернул пользователя из БД:', me.body.user.id);

	const user = await prisma.user.findUniqueOrThrow({ where: { vkId: DEMO_VK_ID } });
	console.log('\nЗапись в таблице users:');
	console.log(JSON.stringify(user, null, 2));
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
