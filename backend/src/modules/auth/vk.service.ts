import { timingSafeEqual } from 'node:crypto';

import { env } from '../../config/env.js';
import { prisma } from '../../infrastructure/prisma/prisma.js';
import { randomToken } from './pkce.js';
import { createSession, sessionCookieOptions } from './session.service.js';
import {
    VkTokenResponseSchema,
    VkUserInfoResponseSchema,
} from './vk.schemas.js';

const VK_AUTHORIZE_URL = 'https://id.vk.ru/authorize';
const VK_AUTH_URL = 'https://id.vk.ru/oauth2/auth';
const VK_USER_INFO_URL = 'https://id.vk.ru/oauth2/user_info';

const VK_REQUEST_TIMEOUT_MS = 10_000;

export const vkStateCookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/api/auth',
    maxAge: env.VK_STATE_TTL_SECONDS * 1000,
};

export function createVkState(): string {
    return randomToken(32);
}

export function buildAuthorizeUrl(params: {
    state: string;
    codeChallenge: string;
}): string {
    const url = new URL(VK_AUTHORIZE_URL);

    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', env.VK_CLIENT_ID);
    url.searchParams.set('redirect_uri', env.VK_REDIRECT_URI);
    url.searchParams.set('state', params.state);
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');

    return url.toString();
}

export function matchesVkState(expected: string, actual: string): boolean {
    const expectedBuffer = Buffer.from(expected);
    const actualBuffer = Buffer.from(actual);

    return (
        expectedBuffer.length === actualBuffer.length &&
        timingSafeEqual(expectedBuffer, actualBuffer)
    );
}

async function postForm(url: string, data: URLSearchParams): Promise<unknown> {
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'content-type': 'application/x-www-form-urlencoded',
        },
        body: data,
        signal: AbortSignal.timeout(VK_REQUEST_TIMEOUT_MS),
    });

    const body: unknown = await response.json().catch(() => null);

    if (!response.ok) {
        // Не логируем тело ответа: оно может содержать чувствительную информацию.
        throw new Error(`VK request failed with status ${response.status}`);
    }

    return body;
}

export async function exchangeVkCode(input: {
    code: string;
    state: string;
    deviceId: string;
    codeVerifier: string;
}) {
    const tokenBody = new URLSearchParams({
        grant_type: 'authorization_code',
        code: input.code,
        code_verifier: input.codeVerifier,
        redirect_uri: env.VK_REDIRECT_URI,
        client_id: env.VK_CLIENT_ID,
        device_id: input.deviceId,
        state: input.state,
    });

    // service_token нужен только конфиденциальному приложению.
    if (env.VK_SERVICE_TOKEN) {
        tokenBody.set('service_token', env.VK_SERVICE_TOKEN);
    }

    const tokenResult = VkTokenResponseSchema.safeParse(
        await postForm(VK_AUTH_URL, tokenBody)
    );

    if (!tokenResult.success || tokenResult.data.state !== input.state) {
        throw new Error('VK token response is invalid');
    }

    const userInfoBody = new URLSearchParams({
        client_id: env.VK_CLIENT_ID,
        access_token: tokenResult.data.access_token,
    });

    const userInfoResult = VkUserInfoResponseSchema.safeParse(
        await postForm(VK_USER_INFO_URL, userInfoBody)
    );

    if (!userInfoResult.success) {
        throw new Error('VK user info response is invalid');
    }

    const vkUser = userInfoResult.data.user;
    const vkId = String(vkUser.user_id);

    const user = await prisma.user.upsert({
        where: { vkId },
        update: {
            firstName: vkUser.first_name,
            lastName: vkUser.last_name,
            ...(vkUser.avatar ? { avatarUrl: vkUser.avatar } : {}),
            ...(vkUser.phone ? { phone: vkUser.phone } : {}),
        },
        create: {
            vkId,
            firstName: vkUser.first_name,
            lastName: vkUser.last_name,
            avatarUrl: vkUser.avatar ?? null,
            phone: vkUser.phone ?? null,
            vkUrl: `https://vk.com/id${vkId}`,
        },
    });

    const session = await createSession(user.id);

    return {
        user,
        session,
        sessionCookieOptions,
    };
}