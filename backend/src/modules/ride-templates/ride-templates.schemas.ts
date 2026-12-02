import { z } from 'zod';

import { RideAmenities } from '../rides/rides.schemas.js';

export const CreateRideTemplateSchema = z
    .object({
        fromCityId: z.string().min(1),
        toCityId: z.string().min(1),
        carId: z.string().min(1),
        price: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/),
        seatsTotal: z.number().int().min(1).max(6),
        description: z.string().trim().max(500).optional(),
        amenities: z.array(z.enum(RideAmenities)).default([]),
    })
    .refine((value) => value.fromCityId !== value.toCityId, {
        path: ['toCityId'],
        message: 'Города отправления и прибытия должны отличаться',
    })
    .refine((value) => Number(value.price) >= 100 && Number(value.price) <= 20_000, {
        path: ['price'],
        message: 'Цена должна быть от 100 до 20 000 рублей',
    });

export const UpdateRideTemplateSchema = CreateRideTemplateSchema.partial()
    .extend({ isActive: z.boolean().optional() })
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Укажите хотя бы одно поле для изменения',
    });

export const PublishRideTemplateSchema = z.object({
    departureAt: z.string().datetime({ offset: true }),
});