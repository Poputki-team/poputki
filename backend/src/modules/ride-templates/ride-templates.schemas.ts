import { z } from 'zod';

const templateFields = {
    fromCityId: z.string().min(1),
    toCityId: z.string().min(1),
    price: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/),
    seatsTotal: z.coerce.number().int().min(1).max(6),
    description: z.string().trim().max(500).nullable().optional(),
    amenities: z.array(z.string().trim().min(1)).default([]),
    departureTime: z.string().regex(/^\d{2}:\d{2}$/),
    departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    fromPoint: z.string().trim().min(1).max(150),
    toPoint: z.string().trim().min(1).max(150),
};

export const CreateRideTemplateSchema = z
    .object(templateFields)
    .refine((value) => value.fromCityId !== value.toCityId, {
        path: ['toCityId'],
        message: 'Города отправления и прибытия должны отличаться',
    })
    .refine((value) => Number(value.price) <= 20_000, {
        path: ['price'],
        message: 'Цена не может быть больше 20 000 рублей',
    });

export const UpdateRideTemplateSchema = z
    .object({
        fromCityId: templateFields.fromCityId.optional(),
        toCityId: templateFields.toCityId.optional(),
        price: templateFields.price.optional(),
        seatsTotal: templateFields.seatsTotal.optional(),
        description: templateFields.description,
        amenities: z.array(z.string().trim().min(1)).optional(),
        isActive: z.boolean().optional(),
        departureTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
        departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        fromPoint: z.string().trim().min(1).max(150).optional(),
        toPoint: z.string().trim().min(1).max(150).optional(),
    })
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Укажите хотя бы одно поле для изменения',
    })
    .refine(
        (value) =>
            value.fromCityId === undefined ||
            value.toCityId === undefined ||
            value.fromCityId !== value.toCityId,
        {
            path: ['toCityId'],
            message: 'Города отправления и прибытия должны отличаться',
        },
    )
    .refine((value) => !value.price || Number(value.price) <= 20_000, {
        path: ['price'],
        message: 'Цена не может быть больше 20 000 рублей',
    });

export const PublishRideTemplateSchema = z.object({
    departureAt: z.string().datetime({ offset: true }),
});