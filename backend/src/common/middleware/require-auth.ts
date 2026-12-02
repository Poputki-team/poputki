import type { RequestHandler } from 'express';

import { env } from '../../config/env.js';
import { getUserBySessionToken } from '../../modules/auth/session.service.js';

function getCookieValue(
    cookieHeader: string | undefined,
    cookieName: string
): string | null {
    if (!cookieHeader) return null;

    const prefix = `${cookieName}=`;
    const cookie = cookieHeader
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(prefix));

    if (!cookie) return null;

    return decodeURIComponent(cookie.slice(prefix.length));
}

export const requireAuth: RequestHandler = async (
    request,
    response,
    next
) => {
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
            response.status(401).json({
                error: {
                    code: 'UNAUTHENTICATED',
                    message: 'Сессия отсутствует или истекла',
                },
            });
            return;
        }

        response.locals.user = user;
        next();
    } catch (error) {
        next(error);
    }
};