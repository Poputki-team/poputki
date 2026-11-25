import { Router, type Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { env } from '../env.js';
import { codeChallenge, randomToken, safeEqual } from '../auth/pkce.js';
import { createSessionToken, readSessionToken, sessionCookieOptions } from '../auth/session.js';
import { buildAuthorizeUrl, exchangeCode, fetchUserInfo, VkAuthError } from '../auth/vk.js';

const STATE_COOKIE = 'vk_oauth';
const SESSION_COOKIE = 'session';
const STATE_TTL_MS = 10 * 60 * 1000;

const oauthStateSchema = z.object({
	state: z.string().min(32),
	verifier: z.string().min(43),
	next: z.string().optional(),
});

function encodeState(value: z.infer<typeof oauthStateSchema>): string {
	return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

function decodeState(raw: unknown): z.infer<typeof oauthStateSchema> | null {
	if (typeof raw !== 'string') return null;
	try {
		const parsed: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
		return oauthStateSchema.parse(parsed);
	} catch {
		return null;
	}
}

function safeNext(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	if (!value.startsWith('/') || value.startsWith('//')) return undefined;
	if (value.includes('\\')) return undefined;
	return value.slice(0, 500);
}

function redirectToFrontend(
	res: Response,
	params: Record<string, string>,
	nextPath?: string,
): void {
	const path = safeNext(nextPath) ?? '/';
	const url = new URL(path, env.FRONTEND_URL);
	for (const [key, value] of Object.entries(params)) {
		url.searchParams.set(key, value);
	}
	res.redirect(url.toString());
}

function firstQueryValue(value: unknown): string | undefined {
	return typeof value === 'string' ? value : undefined;
}

function normalizeVkUrl(value: string): string {
	const trimmed = value.trim();
	if (/^(www\.)?vk\.(com|ru)\//i.test(trimmed)) return `https://${trimmed}`;
	return trimmed;
}

function emptyToNull(value: unknown): unknown {
	if (value === '' || value === null) return null;
	return value;
}

const profileSchema = z.object({
	firstName: z.string().trim().min(1, 'Имя не может быть пустым').max(60).optional(),
	lastName: z.string().trim().min(1, 'Фамилия не может быть пустой').max(60).optional(),
	vkUrl: z.preprocess(
		(value) => {
			const cleared = emptyToNull(value);
			return typeof cleared === 'string' ? normalizeVkUrl(cleared) : cleared;
		},
		z
			.string()
			.trim()
			.max(200)
			.refine(
				(value) => /^https?:\/\/(www\.)?vk\.(com|ru)\/\S+$/i.test(value),
				'Ссылка должна вести на профиль VK',
			)
			.nullable()
			.optional(),
	),
	phone: z.preprocess(
		emptyToNull,
		z
			.string()
			.trim()
			.regex(/^\+?[\d\s()-]{10,20}$/, 'Некорректный номер телефона')
			.nullable()
			.optional(),
	),
	bank: z.preprocess(
		emptyToNull,
		z.string().trim().max(40, 'Название банка слишком длинное').nullable().optional(),
	),
});

export const authRouter = Router();

/** Шаг 1: генерируем PKCE + state и уводим пользователя на форму VK ID. */
authRouter.get('/vk/start', (req, res) => {
	const state = randomToken(32);
	const verifier = randomToken(32);
	const next = safeNext(req.query.next);

	res.cookie(STATE_COOKIE, encodeState({ state, verifier, ...(next ? { next } : {}) }), {
		httpOnly: true,
		sameSite: 'lax',
		secure: env.COOKIE_SECURE,
		path: '/',
		maxAge: STATE_TTL_MS,
	});

	res.redirect(buildAuthorizeUrl({ state, codeChallenge: codeChallenge(verifier) }));
});

/** Шаг 2: VK возвращает code + device_id + state, меняем code на токены и сохраняем юзера. */
authRouter.get('/vk/callback', async (req, res) => {
	const saved = decodeState(req.cookies?.[STATE_COOKIE]);
	const next = safeNext(saved?.next);
	res.clearCookie(STATE_COOKIE, { path: '/' });

	const vkError = firstQueryValue(req.query.error);
	if (vkError) {
		console.warn('[vk-oauth] user cancelled or VK returned error:', vkError);
		redirectToFrontend(res, { auth: 'error', reason: 'vk' }, next);
		return;
	}

	const code = firstQueryValue(req.query.code);
	const state = firstQueryValue(req.query.state);
	const deviceId = firstQueryValue(req.query.device_id);

	if (!saved || !state || !safeEqual(saved.state, state)) {
		redirectToFrontend(res, { auth: 'error', reason: 'state' }, next);
		return;
	}

	if (!code || !deviceId) {
		redirectToFrontend(res, { auth: 'error', reason: 'callback' }, next);
		return;
	}

	try {
		const tokens = await exchangeCode({
			code,
			codeVerifier: saved.verifier,
			deviceId,
			state,
		});
		const profile = await fetchUserInfo(tokens.access_token);

		const user = await prisma.user.upsert({
			where: { vkId: profile.user_id },
			create: {
				vkId: profile.user_id,
				firstName: profile.first_name ?? '',
				lastName: profile.last_name ?? '',
				avatarUrl: profile.avatar,
				email: profile.email,
			},
			update: {
				firstName: profile.first_name ?? '',
				lastName: profile.last_name ?? '',
				avatarUrl: profile.avatar,
				email: profile.email,
			},
		});

		const sessionToken = await createSessionToken(user.id);
		res.cookie(SESSION_COOKIE, sessionToken, sessionCookieOptions);
		redirectToFrontend(res, { auth: 'ok' }, next);
	} catch (error) {
		if (error instanceof VkAuthError) {
			console.error('[vk-oauth] VK error:', error.code, error.message);
		} else {
			console.error('[vk-oauth] callback failed:', error);
		}
		redirectToFrontend(res, { auth: 'error', reason: 'server' }, next);
	}
});

/** Текущий пользователь из JWT-cookie. */
authRouter.get('/me', async (req, res) => {
	const token = req.cookies?.[SESSION_COOKIE];
	const userId = typeof token === 'string' ? await readSessionToken(token) : null;

	if (!userId) {
		res.status(401).json({ error: 'unauthorized' });
		return;
	}

	const user = await prisma.user.findUnique({ where: { id: userId } });
	if (!user) {
		res.clearCookie(SESSION_COOKIE, { path: '/' });
		res.status(401).json({ error: 'unauthorized' });
		return;
	}

	res.json({ user });
});

/** Обновление профиля попутчика: имя, VK, телефон и банк для переводов. */
authRouter.patch('/me', async (req, res) => {
	const token = req.cookies?.[SESSION_COOKIE];
	const userId = typeof token === 'string' ? await readSessionToken(token) : null;

	if (!userId) {
		res.status(401).json({ error: 'unauthorized' });
		return;
	}

	const parsed = profileSchema.safeParse(req.body);
	if (!parsed.success) {
		res.status(400).json({
			error: 'validation_error',
			issues: parsed.error.issues.map((issue) => ({
				path: issue.path.join('.'),
				message: issue.message,
			})),
		});
		return;
	}

	try {
		const user = await prisma.user.update({ where: { id: userId }, data: parsed.data });
		res.json({ user });
	} catch (error) {
		if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2025') {
			res.clearCookie(SESSION_COOKIE, { path: '/' });
			res.status(401).json({ error: 'unauthorized' });
			return;
		}
		throw error;
	}
});

authRouter.post('/logout', (_req, res) => {
	res.clearCookie(SESSION_COOKIE, { path: '/' });
	res.status(204).end();
});
