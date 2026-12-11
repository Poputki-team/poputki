import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../infrastructure/prisma/prisma.js';

export const feedRouter = Router();

const FeedQuerySchema = z.object({
    role: z.enum(['passenger', 'driver']).default('passenger'),
    direction: z.enum(['yugo-perm', 'perm-yugo']).default('yugo-perm'),
});

function getDirection(fromName: string, toName: string) {
    const from = fromName.trim().toLocaleLowerCase('ru-RU');
    const to = toName.trim().toLocaleLowerCase('ru-RU');

    if (from === 'юго-камский' && to === 'пермь') return 'yugo-perm';
    if (from === 'пермь' && to === 'юго-камский') return 'perm-yugo';

    return null;
}

function formatPrice(price: Prisma.Decimal | null): number | null {
    return price === null ? null : Number(price.toFixed(2));
}

feedRouter.get('/', async (request, response, next) => {
    try {
        const parsed = FeedQuerySchema.safeParse(request.query);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Некорректные параметры ленты',
                    details: parsed.error.issues.map((issue) => ({
                        field: issue.path.join('.'),
                        message: issue.message,
                    })),
                },
            });
            return;
        }

        const { role, direction } = parsed.data;

        if (role === 'passenger') {
            const rides = await prisma.ride.findMany({
                where: {
                    status: { in: ['PUBLISHED', 'FULL'] },
                    departureAt: { gt: new Date() },
                },
                include: {
                    driver: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            avatarUrl: true,
                            phone: true,
                            vkUrl: true,
                        },
                    },
                    fromCity: { select: { name: true } },
                    toCity: { select: { name: true } },
                },
                orderBy: { departureAt: 'asc' },
                take: 100,
            });

            const items = rides
                .filter((ride) => getDirection(ride.fromCity.name, ride.toCity.name) === direction)
                .map((ride) => ({
                    id: ride.id,
                    type: 'driver-ride' as const,
                    role: 'driver' as const,
                    direction,
                    date: ride.departureAt.toISOString().slice(0, 10),
                    departureAt: ride.departureAt.toISOString(),
                    arrivalAt: null,
                    from: ride.fromPoint?.trim() || ride.fromCity.name,
                    to: ride.toPoint?.trim() || ride.toCity.name,
                    price: formatPrice(ride.price),
                    seats: ride.seatsAvailable,
                    description: ride.description,
                    status: ride.status,
                    author: {
                        id: ride.driver.id,
                        firstName: ride.driver.firstName,
                        lastName: ride.driver.lastName,
                        avatarUrl: ride.driver.avatarUrl,
                        phone: ride.driver.phone,
                        vkUrl: ride.driver.vkUrl,
                    },
                }));

            response.status(200).json({ items });
            return;
        }

        const now = new Date();
        const requests = await prisma.passengerRequest.findMany({
            where: {
                status: 'ACTIVE',
                OR: [
                    { departureTo: { gt: now } },
                    { departureTo: null, departureFrom: { gt: now } },
                ],
            },
            include: {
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
                fromCity: { select: { name: true } },
                toCity: { select: { name: true } },
            },
            orderBy: { departureFrom: 'asc' },
            take: 100,
        });

        const items = requests
            .filter(
                (item) => getDirection(item.fromCity.name, item.toCity.name) === direction
            )
            .map((item) => ({
                id: item.id,
                type: 'passenger-request' as const,
                role: 'passenger' as const,
                direction,
                date: item.departureFrom.toISOString().slice(0, 10),
                departureAt: item.departureFrom.toISOString(),
                arrivalAt: item.departureTo?.toISOString() ?? null,
                from: item.fromCity.name,
                to: item.toCity.name,
                price: formatPrice(item.price),
                seats: null,
                description: item.description,
                status: item.status,
                author: {
                    id: item.passenger.id,
                    firstName: item.passenger.firstName,
                    lastName: item.passenger.lastName,
                    avatarUrl: item.passenger.avatarUrl,
                    phone: item.passenger.phone,
                    vkUrl: item.passenger.vkUrl,
                },
            }));

        response.status(200).json({ items });
    } catch (error) {
        next(error);
    }
});