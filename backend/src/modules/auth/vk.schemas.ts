import { z } from 'zod';

export const VkExchangeInputSchema = z.object({
    code: z.string().min(1).max(2_000),
    state: z.string().regex(/^[A-Za-z0-9_-]{32,}$/),
    device_id: z.string().min(1).max(500),
    code_verifier: z.string().regex(/^[A-Za-z0-9_-]{43,128}$/),
});

export const VkTokenResponseSchema = z.object({
    access_token: z.string().min(1),
    user_id: z.union([z.string(), z.number()]),
    state: z.string().min(1),
});

export const VkUserInfoResponseSchema = z.object({
    user: z.object({
        user_id: z.union([z.string(), z.number()]),
        // У части реальных аккаунтов имя/фамилия или аватар могут быть пустыми.
        first_name: z.string().optional().default(''),
        last_name: z.string().optional().default(''),
        avatar: z.string().optional(),
        phone: z.string().optional(),
    }),
});