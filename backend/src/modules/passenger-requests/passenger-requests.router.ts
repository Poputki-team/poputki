import { Prisma } from '@prisma/client';
import { Router } from 'express';

import { requireAuth } from '../../common/middleware/require-auth.js';
import { prisma } from '../../infrastructure/prisma/prisma.js';
import {
    CreatePassengerRequestSchema,
    PassengerRequestSearchSchema,
    UpdatePassengerRequestSchema,
} from './passenger-requests.schemas.js';

export const passengerRequestsRouter = Router();

const requestInclude = {
    passenger: {
        select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
            phone: true,
            vkUrl: true,
        },
    },
    fromCity: true,
    toCity: true,
} satisfies Prisma.PassengerRequestInclude;

function getParam(value: string | string[] | undefined): string | null {
    return typeof value === 'string' ? value : null;
}

function details(error: {
    issues: Array<{ path: PropertyKey[]; message: string }>;
}) {
    return error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
    }));
}

function serializeRequest<
    T extends { price: Prisma.Decimal | null },
>(request: T) {
    return {
        ...request,
        price: request.price?.toFixed(2) ?? null,
    };
}

async function validateRoute(fromCityId: string, toCityId: string) {
    const [fromCity, toCity] = await Promise.all([
        prisma.city.findUnique({ where: { id: fromCityId } }),
        prisma.city.findUnique({ where: { id: toCityId } }),
    ]);

    if (!fromCity || !toCity) {
        return {
            valid: false as const,
            code: 'CITY_NOT_FOUND' as const,
        };
    }

    const from = fromCity.name.trim().toLocaleLowerCase('ru-RU');
    const to = toCity.name.trim().toLocaleLowerCase('ru-RU');

    const allowed =
        (from === 'пермь' && to === 'юго-камский') ||
        (from === 'юго-камский' && to === 'пермь');

    if (!allowed) {
        return {
            valid: false as const,
            code: 'ROUTE_NOT_ALLOWED' as const,
        };
    }

    return {
        valid: true as const,
        fromCity,
        toCity,
    };
}

passengerRequestsRouter.get('/', async (request, response, next) => {
    try {
        const parsed = PassengerRequestSearchSchema.safeParse(request.query);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Некорректные параметры поиска',
                    details: details(parsed.error),
                },
            });
            return;
        }

        const { fromCityId, toCityId, date, limit, offset } = parsed.data;

        const requests = await prisma.passengerRequest.findMany({
            where: {
                status: 'ACTIVE',
                ...(fromCityId ? { fromCityId } : {}),
                ...(toCityId ? { toCityId } : {}),
                ...(date
                    ? {
                        departureFrom: {
                            gte: new Date(`${date}T00:00:00.000Z`),
                            lt: new Date(
                                new Date(`${date}T00:00:00.000Z`).getTime() +
                                86_400_000,
                            ),
                        },
                    }
                    : {
                        departureFrom: { gt: new Date() },
                    }),
            },
            include: requestInclude,
            orderBy: { departureFrom: 'asc' },
            take: limit,
            skip: offset,
        });

        response.status(200).json({
            requests: requests.map(serializeRequest),
            limit,
            offset,
        });
    } catch (error) {
        next(error);
    }
});

passengerRequestsRouter.get(
    '/me',
    requireAuth,
    async (_request, response, next) => {
        try {
            const user = response.locals.user;

            const requests = await prisma.passengerRequest.findMany({
                where: { passengerId: user.id },
                include: requestInclude,
                orderBy: { departureFrom: 'desc' },
            });

            response.status(200).json({
                requests: requests.map(serializeRequest),
            });
        } catch (error) {
            next(error);
        }
    },
);

passengerRequestsRouter.get(
    '/:id',
    async (request, response, next) => {
        try {
            const requestId = getParam(request.params.id);

            if (!requestId) {
                response.status(400).json({
                    error: {
                        code: 'INVALID_REQUEST_ID',
                        message: 'Некорректный ID объявления',
                    },
                });
                return;
            }

            const passengerRequest =
                await prisma.passengerRequest.findUnique({
                    where: { id: requestId },
                    include: requestInclude,
                });

            if (!passengerRequest) {
                response.status(404).json({
                    error: {
                        code: 'PASSENGER_REQUEST_NOT_FOUND',
                        message: 'Объявление попутчика не найдено',
                    },
                });
                return;
            }

            response.status(200).json({
                request: serializeRequest(passengerRequest),
            });
        } catch (error) {
            next(error);
        }
    },
);

passengerRequestsRouter.post(
    '/',
    requireAuth,
    async (request, response, next) => {
        try {
            const parsed = CreatePassengerRequestSchema.safeParse(
                request.body,
            );

            if (!parsed.success) {
                response.status(400).json({
                    error: {
                        code: 'VALIDATION_ERROR',
                        message: 'Проверьте данные объявления',
                        details: details(parsed.error),
                    },
                });
                return;
            }

            const user = response.locals.user;
            const input = parsed.data;

            if (new Date(input.departureFrom).getTime() <= Date.now()) {
                response.status(400).json({
                    error: {
                        code: 'DEPARTURE_IN_PAST',
                        message: 'Время отправления должно быть в будущем',
                    },
                });
                return;
            }

            const route = await validateRoute(
                input.fromCityId,
                input.toCityId,
            );

            if (!route.valid) {
                response.status(400).json({
                    error: {
                        code: route.code,
                        message:
                            route.code === 'CITY_NOT_FOUND'
                                ? 'Населённый пункт не найден'
                                : 'Доступны только маршруты Пермь — Юго-Камский',
                    },
                });
                return;
            }

            const passengerRequest =
                await prisma.passengerRequest.create({
                    data: {
                        passengerId: user.id,
                        fromCityId: input.fromCityId,
                        toCityId: input.toCityId,
                        departureFrom: new Date(input.departureFrom),
                        departureTo: input.departureTo
                            ? new Date(input.departureTo)
                            : null,
                        price: input.price
                            ? new Prisma.Decimal(input.price)
                            : null,
                        description: input.description ?? null,
                        status: 'ACTIVE',
                    },
                    include: requestInclude,
                });

            response.status(201).json({
                request: serializeRequest(passengerRequest),
            });
        } catch (error) {
            next(error);
        }
    },
);

passengerRequestsRouter.patch(
    '/:id',
    requireAuth,
    async (request, response, next) => {
        try {
            const requestId = getParam(request.params.id);

            if (!requestId) {
                response.status(400).json({
                    error: {
                        code: 'INVALID_REQUEST_ID',
                        message: 'Некорректный ID объявления',
                    },
                });
                return;
            }

            const parsed = UpdatePassengerRequestSchema.safeParse(
                request.body,
            );

            if (!parsed.success) {
                response.status(400).json({
                    error: {
                        code: 'VALIDATION_ERROR',
                        message: 'Проверьте данные объявления',
                        details: details(parsed.error),
                    },
                });
                return;
            }

            const user = response.locals.user;

            const current =
                await prisma.passengerRequest.findFirst({
                    where: {
                        id: requestId,
                        passengerId: user.id,
                    },
                });

            if (!current) {
                response.status(404).json({
                    error: {
                        code: 'PASSENGER_REQUEST_NOT_FOUND',
                        message: 'Объявление не найдено',
                    },
                });
                return;
            }

            if (current.status !== 'ACTIVE') {
                response.status(409).json({
                    error: {
                        code: 'REQUEST_NOT_EDITABLE',
                        message: 'Это объявление нельзя изменить',
                    },
                });
                return;
            }

            const input = parsed.data;
            const fromCityId = input.fromCityId ?? current.fromCityId;
            const toCityId = input.toCityId ?? current.toCityId;

            const route = await validateRoute(fromCityId, toCityId);

            if (!route.valid) {
                response.status(400).json({
                    error: {
                        code: route.code,
                        message: 'Доступны только маршруты Пермь — Юго-Камский',
                    },
                });
                return;
            }

            const departureFrom = input.departureFrom
                ? new Date(input.departureFrom)
                : current.departureFrom;

            if (
                departureFrom.getTime() <= Date.now() &&
                input.status !== 'CANCELLED'
            ) {
                response.status(400).json({
                    error: {
                        code: 'DEPARTURE_IN_PAST',
                        message: 'Время отправления должно быть в будущем',
                    },
                });
                return;
            }

            const updated =
                await prisma.passengerRequest.update({
                    where: { id: current.id },
                    data: {
                        fromCityId,
                        toCityId,
                        ...(input.departureFrom !== undefined
                            ? { departureFrom }
                            : {}),
                        ...(input.departureTo !== undefined
                            ? {
                                departureTo: input.departureTo
                                    ? new Date(input.departureTo)
                                    : null,
                            }
                            : {}),
                        ...(input.price !== undefined
                            ? {
                                price: input.price
                                    ? new Prisma.Decimal(input.price)
                                    : null,
                            }
                            : {}),
                        ...(input.description !== undefined
                            ? { description: input.description }
                            : {}),
                        ...(input.status !== undefined
                            ? { status: input.status }
                            : {}),
                    },
                    include: requestInclude,
                });

            response.status(200).json({
                request: serializeRequest(updated),
            });
        } catch (error) {
            next(error);
        }
    },
);

passengerRequestsRouter.delete(
    '/:id',
    requireAuth,
    async (request, response, next) => {
        try {
            const requestId = getParam(request.params.id);

            if (!requestId) {
                response.status(400).json({
                    error: {
                        code: 'INVALID_REQUEST_ID',
                        message: 'Некорректный ID объявления',
                    },
                });
                return;
            }

            const user = response.locals.user;

            const result =
                await prisma.passengerRequest.deleteMany({
                    where: {
                        id: requestId,
                        passengerId: user.id,
                    },
                });

            if (result.count === 0) {
                response.status(404).json({
                    error: {
                        code: 'PASSENGER_REQUEST_NOT_FOUND',
                        message: 'Объявление не найдено',
                    },
                });
                return;
            }

            response.status(204).send();
        } catch (error) {
            next(error);
        }
    },
);