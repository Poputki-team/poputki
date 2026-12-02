import { z } from 'zod';

export const UpdateProfileSchema = z
    .object({
        firstName: z.string().trim().min(1).max(60).optional(),
        lastName: z.string().trim().min(1).max(60).optional(),
        phone: z
            .string()
            .trim()
            .max(20)
            .nullable()
            .optional(),
        vkUrl: z
            .string()
            .trim()
            .url()
            .max(300)
            .nullable()
            .optional(),
        bank: z.string().trim().max(50).nullable().optional(),
    })
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Укажите хотя бы одно поле для изменения',
    });

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;