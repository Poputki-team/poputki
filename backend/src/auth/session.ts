import { SignJWT, jwtVerify } from 'jose';
import { env } from '../env.js';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 дней
const secret = new TextEncoder().encode(env.JWT_SECRET);

export async function createSessionToken(userId: string): Promise<string> {
	return new SignJWT({})
		.setProtectedHeader({ alg: 'HS256' })
		.setSubject(userId)
		.setIssuedAt()
		.setExpirationTime(`${SESSION_TTL_SECONDS}s`)
		.sign(secret);
}

export async function readSessionToken(token: string): Promise<string | null> {
	try {
		const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
		return typeof payload.sub === 'string' ? payload.sub : null;
	} catch {
		return null;
	}
}

export const sessionCookieOptions = {
	httpOnly: true,
	sameSite: 'lax' as const,
	secure: env.COOKIE_SECURE,
	path: '/',
	maxAge: SESSION_TTL_SECONDS * 1000,
};
