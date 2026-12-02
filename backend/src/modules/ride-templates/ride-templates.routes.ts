import { Prisma } from '@prisma/client';
import { Router } from 'express';

import { requireAuth } from '../../common/middleware/require-auth.js';
import { prisma } from '../../infrastructure/prisma/prisma.js';
import { PublishRideTemplateSchema } from './ride-templates.schemas.js';

export const rideTemplatesRouter = Router();

rideTemplatesRouter.use(requireAuth);

rideTemplatesRouter.get('/me', async (_request, response, next) => {
    try {
        const user = response.locals.user;
        const templates = await prisma.rideTemplate.findMany({
            where: { driverId: user.id },
            include: { car: true, fromCity: true, toCity: true },
            orderBy: { updatedAt: 'desc' },
        });

        response.json({
            templates: templates.map((template) => ({
                ...template,
                price: template.price.toFixed(2),
            })),
        });
    } catch (error) {
        next(error);
    }
});

rideTemplatesRouter.post('/', async (request, response, next) => {
    try {
        const { CreateRideTemplateSchema } = await import('./ride-templates.schemas.js');
        const parsed = CreateRideTemplateSchema.safeParse(request.body);

        if (!parsed.success) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Проверьте данные шаблона',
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
            prisma.car.findFirst({ where: { id: input.carId, ownerId: user.id } }),
        ]);

        if (!fromCity || !toCity || !car) {
            response.status(400).json({
                error: {
                    code: 'INVALID_TEMPLATE_REFERENCE',
                    message: 'Проверьте города и автомобиль',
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
            },
            include: { car: true, fromCity: true, toCity: true },
        });

        response.status(201).json({
            template: { ...template, price: template.price.toFixed(2) },
        });
    } catch (error) {
        next(error);
    }
});

rideTemplatesRouter.post('/:id/publish', async (request, response, next) => {
    try {
        const parsed = PublishRideTemplateSchema.safeParse(request.body);

        if (!parsed.success || new Date(parsed.data?.departureAt ?? '').getTime() <= Date.now()) {
            response.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Укажите дату отправления в будущем',
                },
            });
            return;
        }

        const user = response.locals.user;
        const template = await prisma.rideTemplate.findFirst({
            where: { id: request.params.id, driverId: user.id, isActive: true },
        });

        if (!template) {
            response.status(404).json({
                error: { code: 'TEMPLATE_NOT_FOUND', message: 'Активный шаблон не найден' },
            });
            return;
        }

        const ride = await prisma.ride.create({
            data: {
                driverId: user.id,
                templateId: template.id,
                fromCityId: template.fromCityId,
                toCityId: template.toCityId,
                carId: template.carId,
                departureAt: new Date(parsed.data.departureAt),
                price: template.price,
                seatsTotal: template.seatsTotal,
                seatsAvailable: template.seatsTotal,
                description: template.description,
                amenities: template.amenities,
                status: 'PUBLISHED',
            },
            include: {
                driver: {
                    select: { id: true, firstName: true, lastName: true, avatarUrl: true, vkUrl: true },
                },
                car: true,
                fromCity: true,
                toCity: true,
            },
        });

        response.status(201).json({
            ride: { ...ride, price: ride.price.toFixed(2) },
        });
    } catch (error) {
        next(error);
    }
});