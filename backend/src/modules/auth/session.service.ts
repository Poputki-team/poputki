import { createHash, randomBytes } from 'node:crypto';

import { env } from '../../config/env.js';
import { prisma } from '../../infrastructure/prisma/prisma.js';

const COOKIE_MAX_AGE_MS = env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: string) {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + COOKIE_MAX_AGE_MS);

    await prisma.session.create({
        data: {
            tokenHash,
            userId,
            expiresAt,
        },
    });

    return { token, expiresAt };
}

export async function getUserBySessionToken(token: string) {
    const tokenHash = hashToken(token);

    const session = await prisma.session.findUnique({
        where: { tokenHash },
        include: { user: true },
    });

    if (!session) return null;

    if (session.expiresAt <= new Date()) {
        await prisma.session.delete({ where: { id: session.id } });
        return null;
    }

    return session.user;
}

export async function deleteSession(token: string): Promise<void> {
    const tokenHash = hashToken(token);

    await prisma.session.deleteMany({
        where: { tokenHash },
    });
}

export const sessionCookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: COOKIE_MAX_AGE_MS,
};