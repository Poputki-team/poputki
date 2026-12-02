import { Prisma } from '@prisma/client';
import { Router } from 'express';

import { requireAuth } from '../../common/middleware/require-auth.js';
import { prisma } from '../../infrastructure/prisma/prisma.js';
import { CreateRideSchema, RideSearchSchema } from './rides.schemas.js';

export const ridesRouter = Router();

const rideInclude = {
    driver: {
        select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
            vkUrl: true,
        },
    },
    car: true,
    fromCity: true,
    toCity: true,
} satisfies Prisma.RideInclude;

ridesRouter.get('/', async (request, response, next) => {
    try {
        const parsed = RideSearchSchema.safeParse(request.query);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Некорректные параметры поиска',
                    details: parsed.error.issues.map((issue) => ({
                        field: issue.path.join('.'),
                        message: issue.message,
                    })),
                },
            });
            return;
        }

        const { fromCityId, toCityId, date, limit, offset } = parsed.data;

        const dateFilter = date
            ? {
                gte: new Date(`${date}T00:00:00.000Z`),
                lt: new Date(
                    new Date(`${date}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000
                ),
            }
            : { gt: new Date() };

        const rides = await prisma.ride.findMany({
            where: {
                status: 'PUBLISHED',
                ...(fromCityId ? { fromCityId } : {}),
                ...(toCityId ? { toCityId } : {}),
                departureAt: dateFilter,
            },
            include: rideInclude,
            orderBy: { departureAt: 'asc' },
            take: limit,
            skip: offset,
        });

        response.status(200).json({
            rides: rides.map((ride) => ({
                ...ride,
                price: ride.price.toFixed(2),
            })),
            limit,
            offset,
        });
    } catch (error) {
        next(error);
    }
});

ridesRouter.get('/:id', async (request, response, next) => {
    try {
        const ride = await prisma.ride.findUnique({
            where: { id: request.params.id },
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

        response.status(200).json({
            ride: {
                ...ride,
                price: ride.price.toFixed(2),
            },
        });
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
                    details: parsed.error.issues.map((issue) => ({
                        field: issue.path.join('.'),
                        message: issue.message,
                    })),
                },
            });
            return;
        }

        const user = response.locals.user;
        const input = parsed.data;

        const [fromCity, toCity, car] = await Promise.all([
            prisma.city.findUnique({ where: { id: input.fromCityId } }),
            prisma.city.findUnique({ where: { id: input.toCityId } }),
            prisma.car.findFirst({
                where: { id: input.carId, ownerId: user.id },
            }),
        ]);

        if (!fromCity || !toCity) {
            response.status(400).json({
                error: {
                    code: 'CITY_NOT_FOUND',
                    message: 'Один из населённых пунктов не найден',
                },
            });
            return;
        }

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
            ride: {
                ...ride,
                price: ride.price.toFixed(2),
            },
        });
    } catch (error) {
        next(error);
    }
});