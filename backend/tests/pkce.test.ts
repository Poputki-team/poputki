import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { codeChallenge, randomToken, safeEqual } from '../src/modules/auth/pkce.js';

describe('pkce', () => {
    it('генерирует code_verifier длиной 43 символа в base64url', () => {
        const verifier = randomToken(32);

        expect(verifier).toHaveLength(43);
        expect(verifier).toMatch(/^[A-Za-z0-9_-]+$/);
    });

    it('генерирует разные значения на каждый вызов', () => {
        expect(randomToken()).not.toBe(randomToken());
    });

    it('считает code_challenge как BASE64URL(SHA256(verifier))', () => {
        const verifier = randomToken(32);
        const expected = createHash('sha256')
            .update(verifier)
            .digest('base64url');

        expect(codeChallenge(verifier)).toBe(expected);
    });

    it('сравнивает строки constant-time и учитывает длину', () => {
        expect(safeEqual('abc', 'abc')).toBe(true);
        expect(safeEqual('abc', 'abd')).toBe(false);
        expect(safeEqual('abc', 'abcd')).toBe(false);
    });
});
