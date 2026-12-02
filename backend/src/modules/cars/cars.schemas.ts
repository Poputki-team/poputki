import { z } from 'zod';

export const CarInputSchema = z.object({
    make: z.string().trim().min(1).max(80),
    model: z.string().trim().min(1).max(80),
    color: z.string().trim().min(1).max(50),
    year: z.number().int().min(1900).max(2026).nullable().optional(),
});

export const CarPatchSchema = CarInputSchema.partial().refine(
    (value) => Object.keys(value).length > 0,
    { message: 'Укажите хотя бы одно поле для изменения' }
);