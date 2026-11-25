import { createHash } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/db.js';

const app = createApp();
const TEST_VK_ID = '999000111';

type VkUser = {
	user_id: string;
	first_name: string;
	last_name: string;
	avatar: string;
	email: string;
};

let userFixture: VkUser;
let pendingChallenge: string | null = null;
let tokenExchangeCalls = 0;

/** Подменяем только HTTP-запросы к VK ID, БД остаётся настоящей. */
function mockVkApi() {
	const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
		const url =
			typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

		if (url === 'https://id.vk.ru/oauth2/auth') {
			tokenExchangeCalls += 1;
			const body = new URLSearchParams(String(init?.body ?? ''));
			const verifier = body.get('code_verifier') ?? '';
			const actualChallenge = createHash('sha256').update(verifier).digest('base64url');

			if (!pendingChallenge || actualChallenge !== pendingChallenge) {
				return Response.json(
					{ error: 'invalid_grant', error_description: 'PKCE challenge mismatch' },
					{ status: 400 },
				);
			}

			return Response.json({
				access_token: 'vk-access-token',
				refresh_token: 'vk-refresh-token',
				token_type: 'Bearer',
				expires_in: 3600,
				user_id: Number(TEST_VK_ID),
				state: body.get('state'),
			});
		}

		if (url === 'https://id.vk.ru/oauth2/user_info') {
			const body = new URLSearchParams(String(init?.body ?? ''));
			if (body.get('access_token') !== 'vk-access-token') {
				return Response.json(
					{ error: 'invalid_token', error_description: 'bad access token' },
					{ status: 401 },
				);
			}
			return Response.json({ user: userFixture });
		}

		throw new Error(`Unexpected fetch call: ${url}`);
	});

	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

async function startLogin(agent: ReturnType<typeof request.agent>) {
	const response = await agent.get('/api/auth/vk/start').expect(302);
	const location = new URL(response.headers.location as string);
	pendingChallenge = location.searchParams.get('code_challenge');
	return {
		location,
		state: location.searchParams.get('state') ?? '',
	};
}

async function finishLogin(agent: ReturnType<typeof request.agent>, state: string) {
	return agent
		.get('/api/auth/vk/callback')
		.query({ code: 'test-authorization-code', state, device_id: 'test-device-id' })
		.expect(302);
}

beforeEach(async () => {
	await prisma.user.deleteMany({ where: { vkId: TEST_VK_ID } });
	userFixture = {
		user_id: TEST_VK_ID,
		first_name: 'Иван',
		last_name: 'Петров',
		avatar: 'https://example.com/avatar.jpg',
		email: 'ivan@example.com',
	};
	pendingChallenge = null;
	tokenExchangeCalls = 0;
	mockVkApi();
});

afterEach(() => {
	vi.unstubAllGlobals();
});

afterAll(async () => {
	await prisma.user.deleteMany({ where: { vkId: TEST_VK_ID } });
	await prisma.$disconnect();
});

describe('VK ID OAuth', () => {
	it('builds a valid VK ID authorize URL with PKCE and state', async () => {
		const agent = request.agent(app);
		const { location, state } = await startLogin(agent);

		expect(`${location.origin}${location.pathname}`).toBe('https://id.vk.ru/authorize');
		expect(location.searchParams.get('response_type')).toBe('code');
		expect(location.searchParams.get('client_id')).toBe('test-client-id');
		expect(location.searchParams.get('redirect_uri')).toBe(
			'http://localhost/api/auth/vk/callback',
		);
		expect(location.searchParams.get('code_challenge_method')).toBe('S256');
		expect(location.searchParams.get('code_challenge')).toBeTruthy();
		expect(location.searchParams.get('scope')).toBe('email');
		expect(state.length).toBeGreaterThanOrEqual(32);
	});

	it('saves the VK profile to the database and authorizes the session', async () => {
		const agent = request.agent(app);
		const { state } = await startLogin(agent);
		const callback = await finishLogin(agent, state);

		expect(callback.headers.location).toContain('auth=ok');
		expect(tokenExchangeCalls).toBe(1);

		const user = await prisma.user.findUnique({ where: { vkId: TEST_VK_ID } });
		expect(user).not.toBeNull();
		expect(user).toMatchObject({
			vkId: TEST_VK_ID,
			firstName: 'Иван',
			lastName: 'Петров',
			email: 'ivan@example.com',
			avatarUrl: 'https://example.com/avatar.jpg',
		});

		const me = await agent.get('/api/auth/me').expect(200);
		expect(me.body.user.id).toBe(user?.id);
		expect(me.body.user.vkId).toBe(TEST_VK_ID);

		await agent.post('/api/auth/logout').expect(204);
		await agent.get('/api/auth/me').expect(401);
	});

	it('updates an existing user instead of creating a duplicate', async () => {
		const agent = request.agent(app);

		const first = await startLogin(agent);
		await finishLogin(agent, first.state);

		userFixture = { ...userFixture, first_name: 'Пётр', email: 'petr@example.com' };
		const second = await startLogin(agent);
		await finishLogin(agent, second.state);

		const users = await prisma.user.findMany({ where: { vkId: TEST_VK_ID } });
		expect(users).toHaveLength(1);
		expect(users[0]).toMatchObject({
			firstName: 'Пётр',
			email: 'petr@example.com',
		});
	});

	it('rejects a callback with a forged state and does not write to the database', async () => {
		const agent = request.agent(app);
		await startLogin(agent);

		const response = await agent
			.get('/api/auth/vk/callback')
			.query({ code: 'code', state: 'x'.repeat(43), device_id: 'device' })
			.expect(302);

		expect(response.headers.location).toContain('auth=error');
		expect(response.headers.location).toContain('reason=state');
		expect(tokenExchangeCalls).toBe(0);
		expect(await prisma.user.findUnique({ where: { vkId: TEST_VK_ID } })).toBeNull();
	});
});
