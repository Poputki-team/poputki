import { Router } from 'express';
import { z } from 'zod';

import { env } from '../../config/env.js';
import {
    deleteSession,
    getUserBySessionToken,
    sessionCookieOptions,
} from './session.service.js';
import {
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