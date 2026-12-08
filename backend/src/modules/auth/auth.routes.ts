import { Router, type Response } from 'express';
import { z } from 'zod';

import { env } from '../../config/env.js';
import { codeChallenge, randomToken } from './pkce.js';
import {
    deleteSession,
    getUserBySessionToken,
    sessionCookieOptions,
} from './session.service.js';
import {
    buildAuthorizeUrl,
    createVkState,
    exchangeVkCode,
    matchesVkState,
    vkStateCookieOptions,
} from './vk.service.js';
import { VkExchangeInputSchema } from './vk.schemas.js';

export const authRouter = Router();

function getCookieValue(
    cookieHeader: string | undefined,
    cookieName: string
): string | null {
    if (!cookieHeader) return null;

    const cookie = cookieHeader
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${cookieName}=`));

    if (!cookie) return null;

    return decodeURIComponent(cookie.slice(cookieName.length + 1));
}

const vkStateCookieSchema = z.object({
    state: z.string().min(32),
    verifier: z.string().min(43),
    next: z.string().optional(),
});

function safeNext(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;

    if (!value.startsWith('/') || value.startsWith('//')) return undefined;

    if (value.includes('\\')) return undefined;

    return value.slice(0, 500);
}

function readVkStateCookie(cookieHeader: string | undefined) {
    const raw = getCookieValue(cookieHeader, env.VK_STATE_COOKIE_NAME);

    if (!raw) return null;

    try {
        const decoded: unknown = JSON.parse(
            Buffer.from(raw, 'base64url').toString('utf8')
        );
        const parsed = vkStateCookieSchema.safeParse(decoded);

        return parsed.success ? parsed.data : null;
    } catch {
        return null;
    }
}

function firstQueryValue(value: unknown): string | undefined {
    return typeof value === 'string' ? value : undefined;
}

function redirectToFrontend(
    response: Response,
    path: string,
    params: Record<string, string> = {}
): void {
    const url = new URL(safeNext(path) ?? '/', env.FRONTEND_URL);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    response.redirect(url.toString());
}

function redirectToLogin(
    response: Response,
    reason: string,
    next?: string
): void {
    const url = new URL('/login', env.FRONTEND_URL);

    url.searchParams.set('auth', 'error');
    url.searchParams.set('reason', reason);

    const safe = safeNext(next);

    if (safe) {
        url.searchParams.set('next', safe);
    }

    response.redirect(url.toString());
}

function publicUser(user: {
    id: string;
    vkId: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    phone: string | null;
    vkUrl: string | null;
    bank: string | null;
    createdAt: Date;
}) {
    return {
        id: user.id,
        vkId: user.vkId,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        vkUrl: user.vkUrl,
        bank: user.bank,
        createdAt: user.createdAt.toISOString(),
    };
}

authRouter.get('/me', async (request, response, next) => {
    try {
        const token = getCookieValue(
            request.headers.cookie,
            env.SESSION_COOKIE_NAME
        );

        if (!token) {
            response.status(401).json({
                error: {
                    code: 'UNAUTHENTICATED',
                    message: 'Необходимо войти в аккаунт',
                },
            });
            return;
        }

        const user = await getUserBySessionToken(token);

        if (!user) {
            response.clearCookie(env.SESSION_COOKIE_NAME, {
                ...sessionCookieOptions,
                maxAge: undefined,
            });

            response.status(401).json({
                error: {
                    code: 'UNAUTHENTICATED',
                    message: 'Сессия отсутствует или истекла',
                },
            });
            return;
        }

        response.status(200).json({ user: publicUser(user) });
    } catch (error) {
        next(error);
    }
});

authRouter.post('/logout', async (request, response, next) => {
    try {
        const token = getCookieValue(
            request.headers.cookie,
            env.SESSION_COOKIE_NAME
        );

        if (token) {
            await deleteSession(token);
        }

        response.clearCookie(env.SESSION_COOKIE_NAME, {
            ...sessionCookieOptions,
            maxAge: undefined,
        });

        response.status(200).json({ success: true });
    } catch (error) {
        next(error);
    }
});

/** Шаг 1: генерируем state + PKCE и уводим пользователя на форму VK ID. */
authRouter.get('/vk/start', (request, response) => {
    const state = createVkState();
    const verifier = randomToken(32);
    const next = safeNext(request.query.next);

    response.cookie(
        env.VK_STATE_COOKIE_NAME,
        Buffer.from(
            JSON.stringify({ state, verifier, ...(next ? { next } : {}) }),
            'utf8'
        ).toString('base64url'),
        vkStateCookieOptions
    );

    response.redirect(
        buildAuthorizeUrl({
            state,
            codeChallenge: codeChallenge(verifier),
        })
    );
});

/** Шаг 2: VK возвращает code + device_id + state, меняем код на токены. */
authRouter.get('/vk/callback', async (request, response) => {
    const saved = readVkStateCookie(request.headers.cookie);

    response.clearCookie(env.VK_STATE_COOKIE_NAME, {
        ...vkStateCookieOptions,
        maxAge: undefined,
    });

    const next = saved?.next;

    if (firstQueryValue(request.query.error)) {
        redirectToLogin(response, 'vk', next);
        return;
    }

    const code = firstQueryValue(request.query.code);
    const state = firstQueryValue(request.query.state);
    const deviceId = firstQueryValue(request.query.device_id);

    if (!saved || !state || !matchesVkState(saved.state, state)) {
        redirectToLogin(response, 'state', next);
        return;
    }

    if (!code || !deviceId) {
        redirectToLogin(response, 'callback', next);
        return;
    }

    try {
        const result = await exchangeVkCode({
            code,
            state,
            deviceId,
            codeVerifier: saved.verifier,
        });

        response.cookie(
            env.SESSION_COOKIE_NAME,
            result.session.token,
            result.sessionCookieOptions
        );

        redirectToFrontend(response, next ?? '/', { auth: 'ok' });
    } catch (error) {
        console.error(
            '[vk-oauth] callback failed:',
            error instanceof Error ? error.message : 'unknown error'
        );

        redirectToLogin(response, 'server', next);
    }
});

authRouter.post('/vk/attempt', (_request, response) => {
    const state = createVkState();

    response.cookie(env.VK_STATE_COOKIE_NAME, state, vkStateCookieOptions);
    response.status(200).json({ state });
});

authRouter.post('/vk/exchange', async (request, response, next) => {
    try {
        const parsed = VkExchangeInputSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Некорректные данные авторизации VK',
                },
            });
            return;
        }

        const expectedState = getCookieValue(
            request.headers.cookie,
            env.VK_STATE_COOKIE_NAME
        );

        const validState =
            expectedState !== null &&
            matchesVkState(expectedState, parsed.data.state);

        response.clearCookie(env.VK_STATE_COOKIE_NAME, {
            ...vkStateCookieOptions,
            maxAge: undefined,
        });

        if (!validState) {
            response.status(400).json({
                error: {
                    code: 'VK_STATE_INVALID',
                    message: 'Попытка авторизации устарела или некорректна',
                },
            });
            return;
        }

        const result = await exchangeVkCode({
            code: parsed.data.code,
            state: parsed.data.state,
            deviceId: parsed.data.device_id,
            codeVerifier: parsed.data.code_verifier,
        });

        response.cookie(
            env.SESSION_COOKIE_NAME,
            result.session.token,
            result.sessionCookieOptions
        );

        response.status(200).json({
            user: publicUser(result.user),
        });
    } catch (error) {
        next(error);
    }
});