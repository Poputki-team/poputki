import { Prisma } from '@prisma/client';
import { Router } from 'express';

import { requireAuth } from '../../common/middleware/require-auth.js';
import { prisma } from '../../infrastructure/prisma/prisma.js';
import {
    CreateRideTemplateSchema,
    PublishRideTemplateSchema,
    UpdateRideTemplateSchema,
} from './ride-templates.schemas.js';

export const rideTemplatesRouter = Router();

const templateInclude = {
    car: true,
    fromCity: true,
    toCity: true,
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
} satisfies Prisma.RideTemplateInclude;

function getId(value: string | string[] | undefined): string | null {
    return typeof value === 'string' ? value : null;
}

function validationDetails(error: {
    issues: Array<{ path: PropertyKey[]; message: string }>;
}) {
    return error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
    }));
}

function serializeTemplate<
    T extends { price: Prisma.Decimal },
>(template: T) {
    return {
        ...template,
        price: template.price.toFixed(2),
    };
}

async function validateRoute(fromCityId: string, toCityId: string) {
    const [fromCity, toCity] = await Promise.all([
        prisma.city.findUnique({ where: { id: fromCityId } }),
        prisma.city.findUnique({ where: { id: toCityId } }),
    ]);

    if (!fromCity || !toCity) {
        return { valid: false as const, reason: 'CITY_NOT_FOUND' as const };
    }

    const from = fromCity.name.trim().toLocaleLowerCase('ru-RU');
    const to = toCity.name.trim().toLocaleLowerCase('ru-RU');

    const allowed =
        (from === 'пермь' && to === 'юго-камский') ||
        (from === 'юго-камский' && to === 'пермь');

    if (!allowed) {
        return { valid: false as const, reason: 'ROUTE_NOT_ALLOWED' as const };
    }

    return { valid: true as const };
}

rideTemplatesRouter.use(requireAuth);

rideTemplatesRouter.get('/me', async (_request, response, next) => {
    try {
        const user = response.locals.user;

        const templates = await prisma.rideTemplate.findMany({
            where: { driverId: user.id },
            include: templateInclude,
            orderBy: { updatedAt: 'desc' },
        });

        response.status(200).json({
            templates: templates.map(serializeTemplate),
        });
    } catch (error) {
        next(error);
    }
});

rideTemplatesRouter.post('/', async (request, response, next) => {
    try {
        const parsed = CreateRideTemplateSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Проверьте данные шаблона',
                    details: validationDetails(parsed.error),
                },
            });
            return;
        }

        const user = response.locals.user;
        const input = parsed.data;

        const route = await validateRoute(input.fromCityId, input.toCityId);

        if (!route.valid) {
            response.status(400).json({
                error: {
                    code: route.reason,
                    message:
                        route.reason === 'CITY_NOT_FOUND'
                            ? 'Населённый пункт не найден'
                            : 'Доступны только маршруты Пермь — Юго-Камский',
                },
            });
            return;
        }

        const car = await prisma.car.findFirst({
            where: { id: input.carId, ownerId: user.id },
            select: { id: true },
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

        const template = await prisma.rideTemplate.create({
            data: {
                driverId: user.id,
                fromCityId: input.fromCityId,
                toCityId: input.toCityId,
                carId: input.carId,
                price: new Prisma.Decimal(input.price),
                seatsTotal: input.seatsTotal,
                description: input.description ?? null,
                amenities: input.amenities,
                departureTime: input.departureTime,
                fromPoint: input.fromPoint,
                toPoint: input.toPoint,
            },
            include: templateInclude,
        });

        response.status(201).json({
            template: serializeTemplate(template),
        });
    } catch (error) {
        next(error);
    }
});

rideTemplatesRouter.patch('/:id', async (request, response, next) => {
    try {
        const templateId = getId(request.params.id);

        if (!templateId) {
            response.status(400).json({
                error: {
                    code: 'INVALID_TEMPLATE_ID',
                    message: 'Некорректный ID шаблона',
                },
            });
            return;
        }

        const parsed = UpdateRideTemplateSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Проверьте данные шаблона',
                    details: validationDetails(parsed.error),
                },
            });
            return;
        }

        const user = response.locals.user;
        const current = await prisma.rideTemplate.findFirst({
            where: { id: templateId, driverId: user.id },
        });

        if (!current) {
            response.status(404).json({
                error: {
                    code: 'TEMPLATE_NOT_FOUND',
                    message: 'Шаблон не найден',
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
                    code: route.reason,
                    message: 'Доступны только маршруты Пермь — Юго-Камский',
                },
            });
            return;
        }

        if (input.carId !== undefined) {
            const car = await prisma.car.findFirst({
                where: { id: input.carId, ownerId: user.id },
                select: { id: true },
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

        const template = await prisma.rideTemplate.update({
            where: { id: current.id },
            data: {
                fromCityId,
                toCityId,
                ...(input.carId !== undefined ? { carId: input.carId } : {}),
                ...(input.price !== undefined
                    ? { price: new Prisma.Decimal(input.price) }
                    : {}),
                ...(input.seatsTotal !== undefined
                    ? { seatsTotal: input.seatsTotal }
                    : {}),
                ...(input.description !== undefined
                    ? { description: input.description }
                    : {}),
                ...(input.amenities !== undefined
                    ? { amenities: input.amenities }
                    : {}),
                ...(input.isActive !== undefined
                    ? { isActive: input.isActive }
                    : {}),
                ...(input.departureTime !== undefined
                    ? { departureTime: input.departureTime }
                    : {}),
                ...(input.fromPoint !== undefined ? { fromPoint: input.fromPoint } : {}),
                ...(input.toPoint !== undefined ? { toPoint: input.toPoint } : {}),
            },
            include: templateInclude,
        });

        response.status(200).json({
            template: serializeTemplate(template),
        });
    } catch (error) {
        next(error);
    }
});

rideTemplatesRouter.delete('/:id', async (request, response, next) => {
    try {
        const templateId = getId(request.params.id);

        if (!templateId) {
            response.status(400).json({
                error: {
                    code: 'INVALID_TEMPLATE_ID',
                    message: 'Некорректный ID шаблона',
                },
            });
            return;
        }

        const user = response.locals.user;

        const template = await prisma.rideTemplate.findFirst({
            where: { id: templateId, driverId: user.id },
            select: { id: true },
        });

        if (!template) {
            response.status(404).json({
                error: {
                    code: 'TEMPLATE_NOT_FOUND',
                    message: 'Шаблон не найден',
                },
            });
            return;
        }

        await prisma.rideTemplate.delete({
            where: { id: template.id },
        });

        response.status(204).send();
    } catch (error) {
        next(error);
    }
});

rideTemplatesRouter.post('/:id/publish', async (request, response, next) => {
    try {
        const templateId = getId(request.params.id);

        if (!templateId) {
            response.status(400).json({
                error: {
                    code: 'INVALID_TEMPLATE_ID',
                    message: 'Некорректный ID шаблона',
                },
            });
            return;
        }

        const parsed = PublishRideTemplateSchema.safeParse(request.body);

        if (
            !parsed.success ||
            new Date(parsed.data?.departureAt ?? '').getTime() <= Date.now()
        ) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Укажите дату отправления в будущем',
                    ...(parsed.success
                        ? {}
                        : { details: validationDetails(parsed.error) }),
                },
            });
            return;
        }

        const user = response.locals.user;

        const template = await prisma.rideTemplate.findFirst({
            where: {
                id: templateId,
                driverId: user.id,
                isActive: true,
            },
        });

        if (!template) {
            response.status(404).json({
                error: {
                    code: 'TEMPLATE_NOT_FOUND',
                    message: 'Активный шаблон не найден',
                },
            });
            return;
        }

        const ride = await prisma.ride.create({
            data: {
                driverId: user.id,
                templateId: template.id,
                fromCityId: template.fromCityId,
                toCityId: template.toCityId,
                fromPoint: template.fromPoint,
                toPoint: template.toPoint,
                carId: template.carId,
                departureAt: new Date(parsed.data.departureAt),
                price: template.price,
                seatsTotal: template.seatsTotal,
                seatsAvailable: template.seatsTotal,
                status: 'PUBLISHED',
                description: template.description,
                amenities: template.amenities,
            },
            include: {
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
            },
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