import { Prisma } from '@prisma/client';
import { Router } from 'express';

import { requireAuth } from '../../common/middleware/require-auth.js';
import { prisma } from '../../infrastructure/prisma/prisma.js';
import {
    CreateRideSchema,
    RideSearchSchema,
    UpdateRideSchema,
} from './rides.schemas.js';

export const ridesRouter = Router();

const rideInclude = {
    driver: {
        select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
            phone: true,
            vkUrl: true,
            bank: true,
        },
    },
    car: true,
    fromCity: true,
    toCity: true,
} satisfies Prisma.RideInclude;

function errorDetails(error: {
    issues: Array<{ path: PropertyKey[]; message: string }>;
}) {
    return error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
    }));
}

function getParam(value: string | string[] | undefined): string | null {
    return typeof value === 'string' ? value : null;
}

function serializeRide<T extends { price: Prisma.Decimal }>(ride: T) {
    return {
        ...ride,
        price: ride.price.toFixed(2),
    };
}

async function isAllowedRoute(fromCityId: string, toCityId: string) {
    const [fromCity, toCity] = await Promise.all([
        prisma.city.findUnique({ where: { id: fromCityId } }),
        prisma.city.findUnique({ where: { id: toCityId } }),
    ]);

    if (!fromCity || !toCity) {
        return { valid: false as const, reason: 'CITY_NOT_FOUND' as const };
    }

    const from = fromCity.name.trim().toLocaleLowerCase('ru-RU');
    const to = toCity.name.trim().toLocaleLowerCase('ru-RU');

    const valid =
        (from === 'пермь' && to === 'юго-камский') ||
        (from === 'юго-камский' && to === 'пермь');

    if (!valid) {
        return { valid: false as const, reason: 'ROUTE_NOT_ALLOWED' as const };
    }

    return { valid: true as const, fromCity, toCity };
}

ridesRouter.get('/', async (request, response, next) => {
    try {
        const parsed = RideSearchSchema.safeParse(request.query);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Некорректные параметры поиска',
                    details: errorDetails(parsed.error),
                },
            });
            return;
        }

        const { fromCityId, toCityId, date, limit, offset } = parsed.data;

        const rides = await prisma.ride.findMany({
            where: {
                status: {
                    in: ['PUBLISHED', 'FULL'],
                },
                ...(fromCityId ? { fromCityId } : {}),
                ...(toCityId ? { toCityId } : {}),
                departureAt: date
                    ? {
                        gte: new Date(`${date}T00:00:00.000Z`),
                        lt: new Date(
                            new Date(`${date}T00:00:00.000Z`).getTime() + 86_400_000
                        ),
                    }
                    : {
                        gt: new Date(),
                    },
            },
            include: rideInclude,
            orderBy: { departureAt: 'asc' },
            take: limit,
            skip: offset,
        });

        response.status(200).json({
            rides: rides.map(serializeRide),
            limit,
            offset,
        });
    } catch (error) {
        next(error);
    }
});

ridesRouter.get('/me', requireAuth, async (_request, response, next) => {
    try {
        const user = response.locals.user;

        const rides = await prisma.ride.findMany({
            where: { driverId: user.id },
            include: rideInclude,
            orderBy: { departureAt: 'asc' },
        });

        response.status(200).json({
            rides: rides.map(serializeRide),
        });
    } catch (error) {
        next(error);
    }
});

ridesRouter.get('/:id', async (request, response, next) => {
    try {
        const rideId = getParam(request.params.id);

        if (!rideId) {
            response.status(400).json({
                error: {
                    code: 'INVALID_RIDE_ID',
                    message: 'Некорректный ID поездки',
                },
            });
            return;
        }

        const ride = await prisma.ride.findUnique({
            where: { id: rideId },
            include: rideInclude,
        });

        if (!ride) {
            response.status(404).json({
                error: {
                    code: 'RIDE_NOT_FOUND',
                    message: 'Поездка не найдена',
                },
            });
            return;
        }

        response.status(200).json({ ride: serializeRide(ride) });
    } catch (error) {
        next(error);
    }
});

ridesRouter.post('/', requireAuth, async (request, response, next) => {
    try {
        const parsed = CreateRideSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Проверьте данные поездки',
                    details: errorDetails(parsed.error),
                },
            });
            return;
        }

        const user = response.locals.user;
        const input = parsed.data;

        const route = await isAllowedRoute(input.fromCityId, input.toCityId);

        if (!route.valid) {
            response.status(400).json({
                error: {
                    code: route.reason,
                    message:
                        route.reason === 'CITY_NOT_FOUND'
                            ? 'Населённый пункт не найден'
                            : 'Пока доступны только маршруты Пермь — Юго-Камский',
                },
            });
            return;
        }

        const car = await prisma.car.findFirst({
            where: {
                id: input.carId,
                ownerId: user.id,
            },
        });

        if (!car) {
            response.status(400).json({
                error: {
                    code: 'CAR_NOT_FOUND',
                    message: 'Автомобиль не найден среди ваших автомобилей',
                },
            });
            return;
        }

        const ride = await prisma.ride.create({
            data: {
                driverId: user.id,
                fromCityId: input.fromCityId,
                toCityId: input.toCityId,
                carId: input.carId,
                departureAt: new Date(input.departureAt),
                price: new Prisma.Decimal(input.price),
                seatsTotal: input.seatsTotal,
                seatsAvailable: input.seatsTotal,
                status: 'PUBLISHED',
                description: input.description ?? null,
                amenities: input.amenities,
            },
            include: rideInclude,
        });

        response.status(201).json({
            ride: serializeRide(ride),
        });
    } catch (error) {
        next(error);
    }
});

ridesRouter.patch('/:id', requireAuth, async (request, response, next) => {
    try {
        const rideId = getParam(request.params.id);

        if (!rideId) {
            response.status(400).json({
                error: {
                    code: 'INVALID_RIDE_ID',
                    message: 'Некорректный ID поездки',
                },
            });
            return;
        }

        const parsed = UpdateRideSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Проверьте данные поездки',
                    details: errorDetails(parsed.error),
                },
            });
            return;
        }

        const user = response.locals.user;
        const currentRide = await prisma.ride.findFirst({
            where: {
                id: rideId,
                driverId: user.id,
            },
        });

        if (!currentRide) {
            response.status(404).json({
                error: {
                    code: 'RIDE_NOT_FOUND',
                    message: 'Поездка не найдена',
                },
            });
            return;
        }

        if (['CANCELLED', 'COMPLETED', 'EXPIRED'].includes(currentRide.status)) {
            response.status(409).json({
                error: {
                    code: 'RIDE_NOT_EDITABLE',
                    message: 'Эту поездку нельзя изменить',
                },
            });
            return;
        }

        const input = parsed.data;
        const fromCityId = input.fromCityId ?? currentRide.fromCityId;
        const toCityId = input.toCityId ?? currentRide.toCityId;

        const route = await isAllowedRoute(fromCityId, toCityId);

        if (!route.valid) {
            response.status(400).json({
                error: {
                    code: route.reason,
                    message: 'Доступны только маршруты Пермь — Юго-Камский',
                },
            });
            return;
        }

        if (input.carId) {
            const car = await prisma.car.findFirst({
                where: {
                    id: input.carId,
                    ownerId: user.id,
                },
            });

            if (!car) {
                response.status(400).json({
                    error: {
                        code: 'CAR_NOT_FOUND',
                        message: 'Автомобиль не найден среди ваших автомобилей',
                    },
                });
                return;
            }
        }

        const nextSeatsTotal = input.seatsTotal ?? currentRide.seatsTotal;
        const acceptedSeats =
            currentRide.seatsTotal - currentRide.seatsAvailable;

        if (nextSeatsTotal < acceptedSeats) {
            response.status(409).json({
                error: {
                    code: 'SEATS_ALREADY_ACCEPTED',
                    message: 'Нельзя уменьшить количество мест ниже уже занятых',
                },
            });
            return;
        }

        const nextSeatsAvailable =
            nextSeatsTotal - acceptedSeats;

        const ride = await prisma.ride.update({
            where: { id: currentRide.id },
            data: {
                fromCityId,
                toCityId,
                ...(input.carId !== undefined ? { carId: input.carId } : {}),
                ...(input.departureAt !== undefined
                    ? { departureAt: new Date(input.departureAt) }
                    : {}),
                ...(input.price !== undefined
                    ? { price: new Prisma.Decimal(input.price) }
                    : {}),
                ...(input.seatsTotal !== undefined
                    ? {
                        seatsTotal: nextSeatsTotal,
                        seatsAvailable: nextSeatsAvailable,
                        status: nextSeatsAvailable === 0 ? 'FULL' : 'PUBLISHED',
                    }
                    : {}),
                ...(input.description !== undefined
                    ? { description: input.description }
                    : {}),
                ...(input.amenities !== undefined
                    ? { amenities: input.amenities }
                    : {}),
            },
            include: rideInclude,
        });

        response.status(200).json({
            ride: serializeRide(ride),
        });
    } catch (error) {
        next(error);
    }
});

ridesRouter.delete('/:id', requireAuth, async (request, response, next) => {
    try {
        const rideId = getParam(request.params.id);

        if (!rideId) {
            response.status(400).json({
                error: {
                    code: 'INVALID_RIDE_ID',
                    message: 'Некорректный ID поездки',
                },
            });
            return;
        }

        const user = response.locals.user;

        const ride = await prisma.ride.findFirst({
            where: {
                id: rideId,
                driverId: user.id,
            },
            select: { id: true },
        });

        if (!ride) {
            response.status(404).json({
                error: {
                    code: 'RIDE_NOT_FOUND',
                    message: 'Поездка не найдена',
                },
            });
            return;
        }

        await prisma.ride.delete({
            where: { id: ride.id },
        });

        response.status(204).send();
    } catch (error) {
        next(error);
    }
});