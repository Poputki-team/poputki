import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** Случайная строка в base64url: 32 байта → 43 символа (требование PKCE: 43–128). */
export function randomToken(bytes = 32): string {
    return randomBytes(bytes).toString('base64url');
}

/** BASE64URL(SHA256(code_verifier)) — code_challenge для PKCE S256. */
export function codeChallenge(verifier: string): string {
    return createHash('sha256').update(verifier).digest('base64url');
}

export function safeEqual(a: string, b: string): boolean {
    const left = Buffer.from(a);
    const right = Buffer.from(b);

    return left.length === right.length && timingSafeEqual(left, right);
}
