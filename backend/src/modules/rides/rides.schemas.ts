import { z } from 'zod';

export const RideAmenities = [
    'animals',
    'smoking',
    'luggage',
    'music',
    'childSeat',
    'wifi',
] as const;

export const CreateRideSchema = z
    .object({
        fromCityId: z.string().min(1),
        toCityId: z.string().min(1),
        carId: z.string().min(1),
        departureAt: z.string().datetime({ offset: true }),
        price: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/),
        seatsTotal: z.number().int().min(1).max(6),
        description: z.string().trim().max(500).optional(),
        amenities: z.array(z.enum(RideAmenities)).default([]),
    })
    .refine((value) => value.fromCityId !== value.toCityId, {
        path: ['toCityId'],
        message: 'Города отправления и прибытия должны отличаться',
    })
    .refine((value) => new Date(value.departureAt).getTime() > Date.now(), {
        path: ['departureAt'],
        message: 'Дата отправления указана неверное',
    })
    .refine((value) => Number(value.price) >= 100 && Number(value.price) <= 20_000, {
        path: ['price'],
        message: 'Цена должна быть от 100 до 20 000 рублей',
    });

export const RideSearchSchema = z.object({
    fromCityId: z.string().min(1).optional(),
    toCityId: z.string().min(1).optional(),
    date: z.string().date().optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    offset: z.coerce.number().int().min(0).default(0),
});

export type CreateRideInput = z.infer<typeof CreateRideSchema>;

export const UpdateRideSchema = z
    .object({
        fromCityId: z.string().min(1).optional(),
        toCityId: z.string().min(1).optional(),
        carId: z.string().min(1).optional(),
        departureAt: z.string().datetime({ offset: true }).optional(),
        price: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).optional(),
        seatsTotal: z.number().int().min(1).max(6).optional(),
        description: z.string().trim().max(500).nullable().optional(),
        amenities: z.array(z.enum(RideAmenities)).optional(),
    })
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Укажите хотя бы одно поле для изменения',
    });