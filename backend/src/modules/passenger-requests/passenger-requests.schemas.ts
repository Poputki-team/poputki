import { z } from 'zod';

const DateTimeSchema = z.string().datetime({ offset: true });
const PriceSchema = z.string().regex(/^\d{1,8}(\.\d{1,2})?$/);

export const CreatePassengerRequestSchema = z
    .object({
        fromCityId: z.string().min(1),
        toCityId: z.string().min(1),
        departureFrom: DateTimeSchema,
        departureTo: DateTimeSchema.optional(),
        price: PriceSchema.optional(),
        description: z.string().trim().max(500).nullable().optional(),
    })
    .refine((value) => value.fromCityId !== value.toCityId, {
        path: ['toCityId'],
        message: 'Города отправления и прибытия должны отличаться',
    })
    .refine(
        (value) =>
            !value.departureTo ||
            new Date(value.departureTo).getTime() >=
            new Date(value.departureFrom).getTime(),
        {
            path: ['departureTo'],
            message: 'Конец диапазона не может быть раньше начала',
        },
    )
    .refine((value) => !value.price || Number(value.price) <= 20_000, {
        path: ['price'],
        message: 'Цена не может быть больше 20 000 рублей',
    });

const UpdatePassengerRequestFieldsSchema = z
    .object({
        fromCityId: z.string().min(1),
        toCityId: z.string().min(1),
        departureFrom: DateTimeSchema,
        departureTo: DateTimeSchema.nullable(),
        price: PriceSchema.nullable(),
        description: z.string().trim().max(500).nullable(),
        status: z.enum(['ACTIVE', 'CLOSED', 'CANCELLED', 'EXPIRED']),
    })
    .partial();

export const UpdatePassengerRequestSchema = UpdatePassengerRequestFieldsSchema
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
    .refine(
        (value) =>
            !value.departureFrom ||
            !value.departureTo ||
            new Date(value.departureTo).getTime() >=
            new Date(value.departureFrom).getTime(),
        {
            path: ['departureTo'],
            message: 'Конец диапазона не может быть раньше начала',
        },
    )
    .refine((value) => !value.price || Number(value.price) <= 20_000, {
        path: ['price'],
        message: 'Цена не может быть больше 20 000 рублей',
    })
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Укажите хотя бы одно поле для изменения',
    });

export const PassengerRequestSearchSchema = z.object({
    fromCityId: z.string().optional(),
    toCityId: z.string().optional(),
    date: z.string().date().optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    offset: z.coerce.number().int().min(0).default(0),
});